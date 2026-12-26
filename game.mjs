// Only fetch fixed, same-origin releases. No player input is sent anywhere.
export async function localText(path){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),10000)
  try{
    const response=await fetch(path,{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal})
    if(!response.ok)throw Error('File unavailable')
    return await response.text()
  }finally{clearTimeout(timer)}
}

export function parseRelease(text){
  const release=JSON.parse(text)
  if(!/^\d{1,3}\.\d{1,3}$/.test(release.version)||
     !['zh','en'].every(lang=>/^[a-f0-9]{64}$/.test(release[lang])))throw Error('Invalid release')
  return release
}
export async function getGame(release,lang,read=localText){
  if(!['zh','en'].includes(lang))throw Error('Unknown language')
  const {version}=parseRelease(JSON.stringify(release))
  const dir=lang==='en'?'update/en/':'update/'
  const url=dir+'v'+version+'.txt'
  const head=(lang==='en'?'【OTHERLINE ':'【异时来电')+version+'】\n'
  const tail=lang==='en'?'\n【END】':'\n【正文完】'
  for(const src of [url,dir+'latest.txt']){
    try{
      const text=await read(src)
      if(!text.startsWith(head)||!text.endsWith(tail))continue
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
      if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')===release[lang]){
        return {text,src,lang,version}
      }
    }catch{}
  }
  throw Error('No verified full game')
}

// Ship verified PNGs for direct links. If a CDN serves a stale PNG, rebuild
// it locally from the matching release rather than handing out stale rules.
export async function getTicket(info,lang){
  const release=parseRelease(JSON.stringify(info))
  if(!['zh','en'].includes(lang))throw Error('Unknown language')
  try{
    const response=await fetch('tickets/'+lang+'.png?v='+release.version,{
      credentials:'omit',redirect:'error',signal:AbortSignal.timeout(7000)
    })
    if(!response.ok)throw Error('Unavailable')
    const png=await response.blob()
    if(png.type!=='image/png'||png.size>3000000)throw Error('Invalid ticket')
    const bytes=await crypto.subtle.digest('SHA-256',await png.arrayBuffer())
    if(Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')===info.tickets[lang])return png
  }catch{}
  return makeTicket(await getGame(info,lang))
}

export async function makeTicket({text,lang,version}){
  const [{encodePacket,decodePacket},{drawCard}]=await Promise.all([
    import('./update/codec.js'),import('./update/art.js?v=19.15')
  ])
  const canvas=document.createElement('canvas')
  drawCard(canvas,encodePacket(text),{kind:'ticket',lang,version})
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!png)throw Error('Unable to encode ticket')
  const bitmap=await createImageBitmap(png)
  try{
    const ctx=canvas.getContext('2d')
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(bitmap,0,0)
    if(decodePacket(canvas)!==text)throw Error('Ticket did not round-trip')
    return png
  }finally{bitmap.close()}
}
