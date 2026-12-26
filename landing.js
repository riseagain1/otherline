const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
const audio=$('audio'),ring=$('listen')
let lang='zh'
const tr=(zh,en)=>lang==='en'?en:zh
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
function route(){
  const hash=location.hash
  const english=hash==='#english'||hash==='#play-en'||
    (!['#play','#chinese'].includes(hash)&&new URLSearchParams(location.search).get('lang')==='en')
  translate(english)
  // Bookmarked play links go straight to the localized Arcade launcher.
  if(hash==='#play'||hash==='#play-en')location.replace($('launcher').href)
}
// Keep the chosen language on in-page navigation and reload.
for(const a of all('a[href="#guide"],a[href="#story"],a[href="#main"]')){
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

// Count this page once. Language changes and legacy redirects do not send additional requests.
try{
  if(!navigator.globalPrivacyControl && navigator.doNotTrack!=='1' && !document.prerendering &&
     !['#play','#play-en'].includes(location.hash)){
    fetch('https://muyan-play.mrdoom.chatgpt.site/web/home/'+lang,
      {method:'GET',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true}).catch(()=>{})
  }
}catch{}
