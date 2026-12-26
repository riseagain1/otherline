import {localText,parseRelease,getTicket} from './game.mjs?v=7'

const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
const modal=$('launch'),audio=$('audio'),ring=$('listen')
let lang='zh',release,pending,serial=0,download
const tr=(zh,en)=>lang==='en'?en:zh
const hasDialog=typeof modal.showModal==='function'
const paths=all('[data-en]')
for(const a of paths)a.dataset.zh=a.getAttribute('href')
function translate(en){
  lang=en?'en':'zh'
  document.documentElement.lang=en?'en':'zh-Hans'
  document.title=tr('异时来电 OTHERLINE · 明年的你发来了一条消息','OTHERLINE · A message from next year')
  for(const a of paths)a.setAttribute('href',a.dataset[lang])
  for(const el of all('[data-label]')){
    if(!el.dataset.cn)el.dataset.cn=el.getAttribute('aria-label')
    el.setAttribute('aria-label',en?el.dataset.label:el.dataset.cn)
  }
  $('language').href=en?'#chinese':'#english'
}
function manifest(){
  if(!pending)pending=localText('release.json').then(parseRelease).then(info=>{
    release=info
    for(const el of all('.edition'))el.textContent='v'+info.version
    return info
  }).catch(error=>{pending=null;throw error})
  return pending
}
function clearDialog(){
  serial++
  if(download)URL.revokeObjectURL(download)
  download=null
  $('sample').removeAttribute('src')
  for(const a of [$('preview'),$('png')]){
    a.removeAttribute('href')
    a.hidden=true
  }
  $('feedback').replaceChildren()
}
async function start(){
  const fallback=tr('tickets/zh.png','tickets/en.png')
  if(!hasDialog){location.href=fallback;return}
  audio.pause()
  clearDialog()
  const n=serial,chosen=lang
  if(!modal.open)modal.showModal()
  $('feedback').textContent=tr('正在核对主票…','Checking your ticket…')
  try{
    const info=release||await manifest()
    const png=await getTicket(info,chosen)
    if(n!==serial)return
    download=URL.createObjectURL(png)
    $('sample').src=download
    $('png').download='OTHERLINE-'+info.version+(chosen==='en'?'-EN':'')+'-Ticket.png'
    for(const a of [$('preview'),$('png')]){
      a.href=download
      a.hidden=false
    }
    $('feedback').textContent=''
  }catch{
    if(n!==serial)return
    $('feedback').textContent=tr('暂时无法核对。','Unable to check the ticket. ')
    const link=document.createElement('a')
    link.href=fallback
    link.textContent=tr('打开官方主票原图','Open the official ticket PNG')
    $('feedback').append(link)
  }
}
for(const a of all('[data-start]')){
  if(hasDialog)a.setAttribute('aria-haspopup','dialog')
  a.addEventListener('click',event=>{
    if(!hasDialog||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
    event.preventDefault()
    start()
  })
}
$('close').onclick=()=>modal.close()
modal.addEventListener('click',event=>{
  if(event.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close()
})
modal.addEventListener('close',()=>{
  if(modal.open)return
  clearDialog()
  if(isPlay())history.replaceState(null,'',location.pathname+location.search+tr('','#english'))
})
const tabs=all('[data-path]')
function selectPath(active){
  tabs.forEach((tab,i)=>{
    tab.setAttribute('aria-pressed',String(i===active))
    tab.setAttribute('aria-controls','thread'+i)
    $('thread'+i).setAttribute('aria-hidden',String(i!==active))
  })
}
tabs.forEach((tab,i)=>tab.onclick=()=>selectPath(i))
selectPath(0)
document.body.classList.add('interactive')
ring.hidden=false
ring.setAttribute('aria-pressed','false')
ring.onclick=async()=>{
  if(!audio.paused){audio.pause();return}
  audio.currentTime=0
  audio.volume=.42
  try{await audio.play()}catch{
    if(audio.error)ring.hidden=true
  }
}
audio.onplay=()=>ring.setAttribute('aria-pressed','true')
audio.onpause=audio.onended=()=>ring.setAttribute('aria-pressed','false')
window.addEventListener('pagehide',()=>audio.pause())
const isPlay=()=>['#play','#play-en'].includes(location.hash)
function route(){
  const hash=location.hash
  const english=hash==='#english'||hash==='#play-en'||
    (!['#play','#chinese'].includes(hash)&&new URLSearchParams(location.search).get('lang')==='en')
  translate(english)
  if(isPlay())start()
  else if(modal.open)modal.close()
}
// Keep the chosen language on in-page navigation and reload.
for(const a of all('a[href="#guide"],a[href="#story"]')){
  a.addEventListener('click',event=>{
    if(lang!=='en'||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
    event.preventDefault()
    history.pushState(null,'',location.pathname+'?lang=en'+a.hash)
    $(a.hash.slice(1)).scrollIntoView()
  })
}
$('language').addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  history.pushState(null,'',location.pathname+$('language').hash)
  route()
})
window.addEventListener('hashchange',route)
route()
manifest().catch(()=>{})
