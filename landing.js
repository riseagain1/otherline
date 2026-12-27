const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
const audio=$('audio'),ring=$('listen')
let lang='zh'
const tr=(zh,en)=>lang==='en'?en:zh
const paths=all('[data-en]')
for(const a of paths)a.dataset.zh=a.getAttribute('href')
function translate(en){
  lang=en?'en':'zh'
  updateReplayLabel()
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
// Replay the five displayed lines only. No media request or autoplay.
const playCut=$('cutPlay'),beats=all('[data-beat]')
const duration=11
let replayAt=duration,started=0,frame=0
function updateReplayLabel(){
  playCut.dataset.playing=String(Boolean(frame))
  playCut.textContent=frame?tr('暂停','Pause'):replayAt>=duration?tr('回放','Replay'):tr('继续','Resume')
}
function drawCut(){
  for(const line of beats)line.classList.toggle('later',Number(line.dataset.beat)>replayAt)
  $('cutClock').textContent='00:'+String(Math.floor(replayAt)).padStart(2,'0')
  $('cutFill').style.transform='scaleX('+replayAt/duration+')'
}
function pauseCut(){
  if(frame)cancelAnimationFrame(frame)
  frame=0
  updateReplayLabel()
}
function nextBeat(now){
  replayAt=Math.min(duration,Math.max(0,(now-started)/1000))
  drawCut()
  if(replayAt<duration)frame=requestAnimationFrame(nextBeat)
  else pauseCut()
}
if(beats.length&&typeof requestAnimationFrame==='function'){
  $('cutControls').hidden=false
  playCut.onclick=()=>{
    if(frame)return pauseCut()
    if(replayAt>=duration)replayAt=0
    started=performance.now()-1000*replayAt
    drawCut()
    frame=requestAnimationFrame(nextBeat)
    updateReplayLabel()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseCut()})
  window.addEventListener('pagehide',pauseCut)
}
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
