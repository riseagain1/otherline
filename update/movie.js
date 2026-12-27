// In-memory, single-track ISO BMFF. Baseline H.264, AVC format, constant frame
// duration and no reordering. Reject incompatible output instead of guessing.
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
export const W=720,H=1280,FPS=24
const valid=ok=>{if(!ok)throw Error('Invalid video output')}
function mp4(config,frames,keys){
  valid(config?.length>=7&&config[0]===1&&keys[0]===1)
  const filetype=box('ftyp',ascii('isom'),uint(512),ascii('isomiso2avc1mp41'))
  const length=frames.length,duration=uint(length*1000),clock=join(zeros(8),uint(FPS*1000),duration)
  const header=full('mvhd',0,clock,uint(65536),word(256),zeros(10),matrix,zeros(24),uint(2))
  const track=full('tkhd',7,zeros(8),uint(1),zeros(4),duration,zeros(16),matrix,uint(W*65536),uint(H*65536))
  const media=full('mdhd',0,clock,word(0x55c4),zeros(2))
  const handler=full('hdlr',0,zeros(4),ascii('vide'),zeros(12),ascii('VideoHandler'),bytes(0))
  const image=box('avc1',zeros(6),word(1),zeros(16),word(W),word(H),uint(72*65536),uint(72*65536),
    zeros(4),word(1),zeros(32),word(24),word(65535),box('avcC',config))
  const info=full('vmhd',1,zeros(8)),data=box('dinf',full('dref',0,uint(1),full('url ',1)))
  const samples=[
    full('stsd',0,uint(1),image),
    full('stts',0,uint(1),uint(length),uint(1000)),
    full('stss',0,uint(keys.length),...keys.map(uint)),
    full('stsc',0,uint(1),uint(1),uint(length),uint(1)),
    full('stsz',0,uint(0),uint(length),...frames.map(f=>uint(f.length)))
  ]
  function movie(offset){
    const table=box('stbl',...samples,full('stco',0,uint(1),uint(offset)))
    const mdia=box('mdia',media,handler,box('minf',info,data,table))
    return box('moov',header,box('trak',track,mdia))
  }
  const moov=movie(filetype.length+movie(0).length+8)
  const mdat=join(uint(8+frames.reduce((s,f)=>s+f.length,0)),ascii('mdat'))
  return new Blob([filetype,moov,mdat,...frames],{type:'video/mp4'})
}
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const safe=signal=>{if(signal.aborted)throw new DOMException('Cancelled','AbortError')}
const time=i=>Math.round(i*1000000/FPS)
const mediaTypes=['video/mp4;codecs=avc1.42E01F','video/mp4;codecs=avc1','video/mp4']
async function supported(){
  if(!globalThis.VideoEncoder||!globalThis.VideoFrame)return null
  for(const codec of ['avc1.42001f','avc1.42E01F']){
    const request={codec,width:W,height:H,framerate:FPS,bitrate:3500000,
      latencyMode:'realtime',avc:{format:'avc'}}
    try{if((await VideoEncoder.isConfigSupported(request)).supported)return request}catch{}
  }
  return null
}
const recorderType=()=>globalThis.MediaRecorder&&HTMLCanvasElement.prototype.captureStream&&
  mediaTypes.find(m=>MediaRecorder.isTypeSupported(m))
async function encode(config,canvas,render,count,signal,progress){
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
    return mp4(settings,frames,keys)
  }finally{if(encoder.state!=='closed')encoder.close()}
}
async function record(type,canvas,render,count,signal,progress){
  safe(signal)
  render(0)
  const stream=canvas.captureStream(FPS)
  let recorder,error
  const chunks=[]
  try{
    recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:4000000})
    const done=new Promise(resolve=>{
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      recorder.onerror=e=>{error=e.error||Error('Recording failed');resolve()}
      recorder.onstop=resolve
    })
    recorder.start()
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
async function verify(file,frames,signal){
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
    valid(video.videoWidth===W&&video.videoHeight===H&&Math.abs(video.duration-frames/FPS)<.6)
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
export async function exportMovie(scene,signal,progress){
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const render=i=>scene.draw(canvas,i)
  const count=scene.frames
  try{
    const config=await supported()
    if(config){
      try{
        const file=await encode(config,canvas,render,count,signal,v=>progress(v,false))
        safe(signal);progress(1,false)
        await verify(file,count,signal)
        return file
      }catch{safe(signal)}
    }
    const type=recorderType()
    if(!type)throw Error('MP4 unavailable')
    progress(0,true)
    const file=await record(type,canvas,render,count,signal,v=>progress(v,true))
    safe(signal);progress(1,true)
    await verify(file,count,signal)
    return file
  }finally{canvas.width=canvas.height=0}
}
