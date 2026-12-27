// Approved OTHERLINE soundbanks. Browsers without a native AAC encoder can
// still edit the original score, place tactile cues and mux a stereo track.
// Source audio and the layer recipe live in the private production project.
const RATE=48000, AU=1024, BANK=2400, BLOCK=8
const files=Object.freeze({
  harbour:'scores/harbour.aac?v=25.0',pixel:'scores/pixel.aac?v=25.0',
  comic:'scores/comic.aac?v=25.0',rail:'scores/rail.aac?v=25.0'
})
const cache=new Map()
const check=ok=>{if(!ok)throw Error('Invalid score')}
function parse(data){
  const list=[]
  for(let p=0;p<data.length;){
    check(data[p]===255&&data[p+1]===241&&data[p+2]===76&&
      (data[p+3]>>6)===1&&(data[p+6]&3)===0)
    const size=((data[p+3]&3)<<11)|(data[p+4]<<3)|(data[p+5]>>5)
    check(size>8&&size<1100&&p+size<=data.length&&list.length<BANK*6)
    const unit=data.subarray(p+7,p+size)
    // One mono Single Channel Element, no metadata, followed by ID_END.
    const tail=(unit.at(-2)<<8)|unit.at(-1)
    const pad=31-Math.clz32(tail&-tail)
    check((unit[0]>>1)===0&&pad>=0&&pad<=7&&((tail>>pad)&7)===7)
    list.push({unit,bits:unit.length*8-7-pad-3})
    p+=size
  }
  check(list.length===6*BANK)
  return list
}
async function openBank(mode,signal){
  check(Object.hasOwn(files,mode))
  if(cache.has(mode))return cache.get(mode)
  // Only one fixed same-origin GET. No dialogue, handle, time, location,
  // clip length, private save or custom URL enters this request.
  const response=await fetch(new URL(files[mode],import.meta.url),{
    credentials:'omit',mode:'same-origin',redirect:'error',referrerPolicy:'no-referrer',
    cache:'force-cache',signal
  })
  check(response.ok&&Number(response.headers.get('Content-Length'))<=3000000)
  const data=new Uint8Array(await response.arrayBuffer())
  check(data.length<3000000)
  const units=parse(data)
  cache.clear()
  cache.set(mode,units)
  return units
}
// AAC-LC channel_pair_element(), common_window=0. Both channels retain
// their own window, scalefactors and spectrum. global_gain units are 1.5 dB.
// This is an editor for our own fixed banks, not a parser for arbitrary files.
function stereo(left,right,db){
  const out=new Uint8Array(Math.ceil((8+left.bits+right.bits+3)/8))
  out[0]=0x20
  let at=8
  function append(value,count){
    const offset=at>>3,shift=at&7
    out[offset]|=value>>shift
    if(shift+count>8)out[offset+1]=value<<(8-shift)
    at+=count
  }
  for(const {unit,bits} of [left,right]){
    const gain=((unit[0]&1)<<7)|(unit[1]>>1)
    append(Math.max(0,gain-db),8)
    for(let pos=8;pos<bits;pos+=8){
      const i=pos>>3,n=Math.min(8,bits-pos)
      const value=((unit[i]<<7)|(unit[i+1]>>1))&(255<<(8-n))&255
      append(value,n)
    }
  }
  append(224,3)
  return out
}
export async function soundtrack({mode='harbour',plan},signal){
  const samples=plan.frames*(RATE/24),count=Math.ceil(samples/AU),first=BANK-count
  check(Number.isSafeInteger(samples)&&first>=0&&count>0)
  const units=await openBank(mode,signal)
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
  const variation=new Uint8Array(BANK/BLOCK)
  for(const s of plan.shots){
    if(s.launcher||s.coda)continue
    // The two banks put their taps 4 AAC frames apart. Select the nearest
    // accent (within 43 ms) with matching bed samples on both sides.
    const packet=Math.min(BANK-1,first+s.first*RATE/(24*AU))
    variation[Math.floor(packet/BLOCK)]=packet%BLOCK<4?1:2
  }
  const frames=[]
  for(let i=0;i<count;i++){
    const p=first+i
    const index=variation[Math.floor(p/BLOCK)]*2*BANK+p
    const env=Math.min(1,(i+.25)*AU/(.23*RATE),(count-i-.5)*AU/(2.48*RATE))
    const attenuation=Math.max(0,Math.round(-4*Math.log2(env)))
    frames.push(stereo(units[index],units[index+BANK],attenuation))
  }
  return {frames,samples,rate:RATE}
}
