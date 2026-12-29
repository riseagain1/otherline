// Offline, fast-start ISO BMFF muxer. WebCodecs supplies H.264 access units
// without frame reordering. Stereo AAC-LC is cut locally from our own score.
import {soundtrack} from './audio.js?v=26.2'
const bytes=(...n)=>new Uint8Array(n)
const word=n=>bytes(n>>>8,n)
const uint=n=>bytes(n>>>24,n>>>16,n>>>8,n)
const zeros=n=>new Uint8Array(n)
const ascii=s=>new TextEncoder().encode(s)
function join(...parts){
  const a=new Uint8Array(parts.reduce((s,b)=>s+b.length,0))
  let i=0
  for(const b of parts){a.set(b,i);i+=b.length}
  return a
}
const box=(name,...body)=>join(uint(8+body.reduce((s,b)=>s+b.length,0)),ascii(name),...body)
const full=(name,flags,...body)=>box(name,uint(flags),...body)
const matrix=join(uint(65536),uint(0),uint(0),uint(0),uint(65536),uint(0),uint(0),uint(0),uint(1073741824))
export const W=1080,H=1920,FPS=24
const valid=ok=>{if(!ok)throw Error('Invalid movie output')}
function videoEntry(video){
  const {width,height,config,keys}=video
  valid(config?.length>=7&&config[0]===1&&keys[0]===1)
  return box('avc1',zeros(6),word(1),zeros(16),word(width),word(height),uint(72*65536),uint(72*65536),
    zeros(4),word(1),zeros(32),word(24),word(65535),box('avcC',config))
}
function audioEntry(id){
  // MPEG-4 descriptors with a two-byte LC / 48 kHz / stereo AudioSpecificConfig.
  function descriptor(type,...data){
    const content=join(...data)
    valid(content.length<128)
    return join(bytes(type,content.length),content)
  }
  const decoder=descriptor(4,bytes(0x40,0x15,0,8,0),uint(384000),uint(128000),descriptor(5,bytes(0x11,0x90)))
  const esds=full('esds',0,descriptor(3,word(id),bytes(0),decoder,descriptor(6,bytes(2))))
  return box('mp4a',zeros(6),word(1),zeros(8),word(2),word(16),zeros(4),uint(48000*65536),esds)
}
function mp4(video,audio,count){
  valid(count>0&&(!video||video.frames.length===count))
  const rate=48000,samples=count*(rate/FPS)
  if(audio)valid(samples===audio.samples&&audio.frames.length===Math.ceil(samples/1024))
  const type=video?'video/mp4':'audio/mp4'
  const filetype=box('ftyp',ascii('isom'),uint(512),ascii('isomiso2mp41'+(video?'avc1':'M4A ')))
  const clock=join(zeros(8),uint(rate),uint(samples))
  const tracks=[video,audio].filter(Boolean).map((track,i)=>{
    const sound=track===audio,id=i+1
    const unit=sound?1024:rate/FPS,length=track.frames.length
    const header=full('tkhd',7,zeros(8),uint(id),zeros(4),uint(samples),zeros(12),
      word(sound?256:0),word(0),matrix,uint(sound?0:track.width*65536),uint(sound?0:track.height*65536))
    const media=full('mdhd',0,clock,word(0x55c4),zeros(2))
    const handler=full('hdlr',0,zeros(4),ascii(sound?'soun':'vide'),zeros(12),ascii(sound?'SoundHandler':'VideoHandler'),bytes(0))
    const info=sound?full('smhd',0,zeros(4)):full('vmhd',1,zeros(8))
    const data=box('dinf',full('dref',0,uint(1),full('url ',1)))
    const remainder=samples%unit
    const duration=remainder?
      full('stts',0,uint(2),uint(length-1),uint(unit),uint(1),uint(remainder)):
      full('stts',0,uint(1),uint(length),uint(unit))
    const tables=[full('stsd',0,uint(1),sound?audioEntry(id):videoEntry(track)),duration]
    if(!sound)tables.push(full('stss',0,uint(track.keys.length),...track.keys.map(uint)))
    tables.push(full('stsz',0,uint(0),uint(length),...track.frames.map(f=>uint(f.length))))
    const offsets=[],runs=[]
    let last=0
    return {
      frames:track.frames,unit,
      add(offset,n){
        offsets.push(offset)
        if(n!==last){last=n;runs.push(join(uint(offsets.length),uint(n),uint(1)))}
      },
      write(start){
        const table=box('stbl',...tables,full('stsc',0,uint(runs.length),...runs),
          full('stco',0,uint(offsets.length),...offsets.map(pos=>uint(start+pos))))
        return box('trak',header,box('mdia',media,handler,box('minf',info,data,table)))
      }
    }
  })
  // Keep the matching audio and video within half a second on disk. This
  // allows mobile players to begin playback before fetching the whole file.
  const chunks=[]
  let offset=0
  for(let t=0;t<samples;t+=rate/2)for(const track of tracks){
    const a=Math.ceil(t/track.unit),b=Math.min(track.frames.length,Math.ceil((t+rate/2)/track.unit))
    if(a>=b)continue
    track.add(offset,b-a)
    for(let i=a;i<b;i++){
      const part=track.frames[i]
      chunks.push(part);offset+=part.length
    }
  }
  const head=full('mvhd',0,clock,uint(65536),word(256),zeros(10),matrix,zeros(24),uint(tracks.length+1))
  const movie=start=>box('moov',head,...tracks.map(track=>track.write(start)))
  const moov=movie(filetype.length+movie(0).length+8)
  return new Blob([filetype,moov,uint(8+offset),ascii('mdat'),...chunks],{type})
}
export async function prepareScore(options,signal){
  if(options.sound===false)return null
  return mp4(null,await soundtrack(options,signal),options.plan.frames)
}
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const safe=signal=>{if(signal.aborted)throw new DOMException('Cancelled','AbortError')}
const time=i=>Math.round(i*1000000/FPS)
async function supported(width,height){
  if(!globalThis.VideoEncoder||!globalThis.VideoFrame)return null
  for(const codec of width===1080?['avc1.420028','avc1.42E028','avc1.4D4028']:['avc1.42001f','avc1.42E01F']){
    const request={codec,width,height,framerate:FPS,bitrate:width===1080?7200000:3500000,
      latencyMode:'realtime',avc:{format:'avc'}}
    try{if((await VideoEncoder.isConfigSupported(request)).supported)return request}catch{}
  }
  return null
}
function recorderType(sound,compact){
  if(!globalThis.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return
  const level=compact?'avc1.42E01F':'avc1.420028'
  const choices=sound?['video/mp4;codecs='+level+',mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2']:
    ['video/mp4;codecs='+level,'video/mp4;codecs=avc1','video/mp4']
  return choices.find(m=>MediaRecorder.isTypeSupported(m))
}
async function encode(config,canvas,render,count,signal,progress,score){
  const frames=[],keys=[]
  let settings,failure
  const encoder=new VideoEncoder({
    output(chunk,meta){
      try{
        const desc=meta.decoderConfig?.description
        if(desc){
          const next=new Uint8Array(desc)
          if(settings)valid(next.length===settings.length&&next.every((b,i)=>b===settings[i]))
          else settings=next.slice()
        }
        valid(chunk.timestamp===time(frames.length)&&chunk.byteLength>0)
        if(chunk.type==='key')keys.push(frames.length+1)
        const data=new Uint8Array(chunk.byteLength)
        chunk.copyTo(data)
        frames.push(data)
      }catch(e){failure=e}
    },
    error:e=>{failure=e}
  })
  try{
    encoder.configure(config)
    for(let i=0;i<count;i++){
      safe(signal)
      if(failure)throw failure
      render(i)
      const frame=new VideoFrame(canvas,{timestamp:time(i),duration:time(i+1)-time(i)})
      try{encoder.encode(frame,{keyFrame:i%(FPS*2)===0})}finally{frame.close()}
      if(i%6===0){progress(i/count);await pause(0)}
      const start=performance.now()
      while(encoder.encodeQueueSize>5){
        safe(signal)
        if(failure)throw failure
        valid(performance.now()-start<10000)
        await pause(4)
      }
    }
    await deadline(encoder.flush(),10000,signal)
    if(failure)throw failure
    valid(frames.length===count)
    return mp4({config:settings,frames,keys,width:canvas.width,height:canvas.height},score,count)
  }finally{if(encoder.state!=='closed')encoder.close()}
}
async function record(type,canvas,render,count,signal,progress,score){
  safe(signal)
  render(0)
  const stream=canvas.captureStream(FPS)
  let recorder,error,context,source
  const chunks=[]
  try{
    if(score){
      context=new AudioContext({sampleRate:48000})
      await deadline(context.resume(),3000,signal)
      const bytes=await mp4(null,score,count).arrayBuffer()
      const buffer=await deadline(context.decodeAudioData(bytes),8000,signal)
      valid(Math.abs(buffer.duration-count/FPS)<.2)
      source=context.createBufferSource()
      source.buffer=buffer
      const output=context.createMediaStreamDestination()
      source.connect(output)
      stream.addTrack(output.stream.getAudioTracks()[0])
    }
    recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:canvas.width===W?7200000:4000000,
      ...(score?{audioBitsPerSecond:144000}:{})})
    const done=new Promise(resolve=>{
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      recorder.onerror=e=>{error=e.error||Error('Recording failed');resolve()}
      recorder.onstop=resolve
    })
    recorder.start()
    source?.start()
    const start=performance.now()
    let last=0
    while(true){
      safe(signal)
      const now=performance.now()-start
      const i=Math.floor(now*FPS/1000)
      // A browser that suspended recording must not publish an incomplete cut.
      valid(!error&&recorder.state==='recording'&&i-last<=FPS/2&&!document.hidden)
      if(i>=count)break
      if(i>last){render(i);progress(i/count);last=i}
      await pause(Math.max(1,(i+1)*1000/FPS-now))
    }
    recorder.stop()
    await deadline(done,8000,signal)
    valid(!error&&chunks.length&&recorder.mimeType.startsWith('video/mp4'))
    return new Blob(chunks,{type:'video/mp4'})
  }finally{
    if(recorder?.state==='recording')recorder.stop()
    for(const t of stream.getTracks())t.stop()
    source?.disconnect()
    if(context)await context.close().catch(()=>{})
  }
}
function deadline(promise,ms,signal){
  safe(signal)
  let timer,abort
  return Promise.race([promise,new Promise((_,reject)=>{
    abort=()=>reject(new DOMException('Cancelled','AbortError'))
    timer=setTimeout(()=>reject(Error('Timeout')),ms)
    signal.addEventListener('abort',abort,{once:true})
  })]).finally(()=>{clearTimeout(timer);signal.removeEventListener('abort',abort)})
}
// Check the declared container and decode real samples on the local playback path.
// Neither renaming WebM nor a successful encoder callback constitutes verification.
async function verify(file,frames,signal,canvas){
  valid(file.size>1024&&new TextDecoder().decode(await file.slice(4,8).arrayBuffer())==='ftyp')
  const video=document.createElement('video'),url=URL.createObjectURL(file)
  const wait=event=>deadline(new Promise((resolve,reject)=>{
    video['on'+event]=resolve
    video.onerror=()=>reject(Error('Playback failed'))
  }),9000,signal)
  video.muted=true;video.playsInline=true;video.preload='auto'
  const thumb=document.createElement('canvas')
  thumb.width=90;thumb.height=160
  const c=thumb.getContext('2d',{willReadFrequently:true})
  try{
    const loaded=wait('loadeddata')
    video.src=url
    await loaded
    valid(video.videoWidth===canvas.width&&video.videoHeight===canvas.height&&Math.abs(video.duration-frames/FPS)<.6)
    for(const fraction of [0,.5,.98]){
      if(fraction){
        const seek=wait('seeked')
        video.currentTime=video.duration*fraction
        await seek
      }
      c.drawImage(video,0,0,90,160)
      const data=c.getImageData(0,0,90,160).data
      let dark=0,light=0
      for(let i=1;i<data.length;i+=4){if(data[i]<80)dark++;if(data[i]>145)light++}
      valid(light>15&&dark>300)
    }
  }finally{
    video.removeAttribute('src');video.load();URL.revokeObjectURL(url)
    thumb.width=thumb.height=0
  }
}
export async function exportMovie(scene,signal,progress,options={}){
  const drawing=document.createElement('canvas')
  drawing.width=W;drawing.height=H
  const compact=options.compact===true
  const canvas=compact?document.createElement('canvas'):drawing
  if(compact){canvas.width=720;canvas.height=1280}
  const c=compact?canvas.getContext('2d',{alpha:false}):null
  if(c){c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'}
  const render=i=>{
    scene.draw(drawing,i)
    if(c)c.drawImage(drawing,0,0,canvas.width,canvas.height)
  }
  const count=scene.frames
  const sound=options.sound!==false&&!!options.plan
  const result=(file,live)=>Object.assign(file,{
    frameWidth:canvas.width,frameHeight:canvas.height,hasAudio:sound,live
  })
  try{
    safe(signal)
    if(options.plan)valid(count===options.plan.frames)
    const config=await supported(canvas.width,canvas.height)
    safe(signal)
    const type=recorderType(sound,compact)
    if(!config&&!type)throw Error('MP4 unavailable')
    const score=sound?await soundtrack(options,signal):null
    safe(signal)
    if(config){
      try{
        const file=await encode(config,canvas,render,count,signal,v=>progress(v,false),score)
        safe(signal);progress(1,false)
        await verify(file,count,signal,canvas)
        return result(file,false)
      }catch(e){safe(signal);if(!type)throw e}
    }
    if(!type)throw Error('MP4 unavailable')
    progress(0,true)
    const file=await record(type,canvas,render,count,signal,v=>progress(v,true),score)
    safe(signal);progress(1,true)
    await verify(file,count,signal,canvas)
    return result(file,true)
  }finally{
    drawing.width=drawing.height=0
    if(compact)canvas.width=canvas.height=0
  }
}
