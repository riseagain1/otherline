import {localText,parseRelease,getGame,makeTicket,fullTextFile} from './game.mjs?v=2'

const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
const modal=$('launch'),audio=$('audio'),ring=$('listen')
let lang='zh',game,release,pending,serial=0,download,textURL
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
  game=null
  if(download)URL.revokeObjectURL(download)
  download=null
  if(textURL)URL.revokeObjectURL(textURL)
  textURL=null
  $('manual').hidden=true
  $('manual').value=''
  $('feedback').replaceChildren()
  $('copyGame').disabled=$('png').disabled=true
  $('txt').href=tr('update/latest.txt','update/en/latest.txt')
  $('txt').download=''
}
const filename=(g,ext)=>'OTHERLINE-'+g.version+(g.lang==='en'?'-EN':'')+'-'+ext
async function start(){
  if(!hasDialog){location.href=tr('update/','update/en/');return}
  audio.pause()
  clearDialog()
  const n=serial,chosen=lang
  if(!modal.open)modal.showModal()
  $('feedback').textContent=tr('正在核对完整游戏…','Checking the full game…')
  try{
    const g=await getGame(release||await manifest(),chosen)
    if(n!==serial)return
    game=g
    // Reuse the exact verified bytes without a second network request.
    try{textURL=URL.createObjectURL(fullTextFile(g))}catch{textURL=null}
    $('txt').href=textURL||g.src
    $('txt').download=filename(g,'Full.txt')
    $('copyGame').disabled=$('png').disabled=false
    $('feedback').textContent=''
  }catch{
    if(n!==serial)return
    $('feedback').textContent=tr('暂时无法核对游戏。请下载 TXT 或前往','Could not verify the game. Download the TXT or visit ')
    const link=document.createElement('a')
    link.href=tr('update/','update/en/')
    link.textContent=tr('更新中心','the update center')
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
$('copyGame').onclick=async()=>{
  if(!game)return
  const n=serial
  $('manual').hidden=true
  try{
    await navigator.clipboard.writeText(game.text)
    if(n!==serial)return
    $('feedback').textContent=tr('已复制，粘贴到 AI 新对话后发送。','Copied. Paste and send it in a new AI chat.')
  }catch{
    if(n!==serial)return
    const box=$('manual')
    box.hidden=false
    box.value=game.text
    box.focus()
    box.select()
    $('feedback').textContent=tr('请手动复制下方已选中的全文。','Copy the selected text below.')
  }
}
$('png').onclick=async()=>{
  if(!game||$('png').disabled)return
  const n=serial
  $('png').disabled=true
  $('feedback').textContent=tr('正在生成主票并检查二维码…','Making your ticket and checking the codes…')
  try{
    const png=await makeTicket(game)
    if(n!==serial)return
    if(download)URL.revokeObjectURL(download)
    download=URL.createObjectURL(png)
    const a=document.createElement('a')
    a.href=download
    a.download=filename(game,'Ticket.png')
    a.textContent=tr('主票已核验，点此再次下载','Ticket verified. Download again')
    $('feedback').replaceChildren(a)
    a.click()
  }catch{
    if(n===serial)$('feedback').textContent=tr('没有生成可读的主票，请复制全文或下载 TXT。','Use Copy full game or download the TXT. The ticket could not be verified.')
  }finally{
    if(n===serial)$('png').disabled=false
  }
}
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
