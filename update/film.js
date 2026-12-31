import {words} from './formats.js?v=27.1'
import {filmPlan,storyboard,suggestions,acrossTimelines,subtitles,shotList,smaller} from './reel.js?v=27.1'
import {makeScene} from './screen.js?v=27.1'
import {publicDraft} from './share.js?v=27.1'
import {passURL} from './launcher.js?v=27.1'
import {prepareScore,exportMovie,W,H,FPS} from './movie.js?v=27.1'

const $=id=>document.getElementById(id)
function node(type,parent,text,props={}){
  const el=document.createElement(type)
  if(text)el.textContent=text
  if(type==='button')el.type='button'
  Object.assign(el,props)
  parent?.append(el)
  return el
}
export function cutter(lang,validate){
  const t=words(lang),text=$('story'),cover=$('coverQuote')
  const desk=node('div',null,'',{id:'cutDesk'})
  text.after(desk)
  const room=node('label',desk,'',{className:'editionTick'})
  const seen=node('input',room,'',{id:'seenGroup',type:'checkbox',autocomplete:'off'})
  node('span',room,t('这是同一个群里我已读过的对话，也选群友之间的片段','呢段係同一個群組入面我睇過嘅對話，亦可選群友之間嘅片段','I read these messages in one group. Include exchanges between other members.'))
  const find=node('button',desk,t('找精彩瞬间','找精彩瞬間','Find highlights'),{className:'outline',id:'findCut'})
  const undo=node('button',desk,t('还原选段前的公开稿','還原選段前的公開稿','Restore earlier draft'),{className:'link',id:'undoCut',hidden:true})
  const message=node('p',desk,'',{id:'cutStatus'})
  message.setAttribute('role','status')
  const items=node('div',desk,'',{id:'cutItems'})
  let before=null
  function clear(){
    seen.checked=false
    before=null;undo.hidden=true
    message.textContent=''
    items.replaceChildren()
  }
  function replace(body){
    if(!before)before={body:text.value,quote:cover.value}
    seen.checked=false
    text.value=body
    if(!body.includes(cover.value))cover.value=''
    text.oninput()
    undo.hidden=false
    items.replaceChildren()
    message.textContent=t('已放回编辑框。可以改动，预览后再确认。','已放回編輯框。可以修改，預覽後再確認。','The excerpt is in the editor. Review or edit it before confirming.')
    text.focus()
  }
  undo.onclick=()=>{
    if(!before)return
    text.value=before.body;cover.value=before.quote
    text.oninput();clear();text.focus()
  }
  text.addEventListener('input',clear)
  seen.onchange=()=>{
    items.replaceChildren()
    message.textContent=''
    text.oninput()
  }
  find.onclick=()=>{
    const live=text.value
    items.replaceChildren()
    try{
      const body=validate().body
      const lines=body.split('\n')
      if(lines.length>500||body.length>30000)throw Error(t('请先选一段较短的公开对话。','請先選一段較短的公開對話。','Start with a shorter public excerpt.'))
      const cuts=suggestions(body,lang,{witnessed:seen.checked})
      message.textContent=cuts.length?
        t('只看你贴的公开对话。点一段，核对原话和说话人。','只會用你貼上嘅公開對話。揀一段，再核對原話同發言人。','Only the public text you pasted was used. Pick a passage and check the words and speakers.'):
        t('没找到明确转折。可手选原话，或直接预览。','找不到明確轉折。可自行選擇原話，或直接預覽。','No clear turn found. Pick your own lines or preview the draft as it stands.')
      for(const cut of cuts){
        const button=node('button',items,'',{className:'cutChoice'})
        const duration=smaller(storyboard({lang,body:cut.body}).frames)
        node('b',button,cut.label+'   /   '+(cut.start+1)+' – '+(cut.end+1)+'   /   '+t('原话约 ','原話約 ','Dialogue ≈ ')+duration)
        node('span',button,cut.body)
        button.onclick=()=>{if(live===text.value)replace(cut.body);else clear()}
        const pair=acrossTimelines(body,cut,lang)
        if(pair){
          const option=node('button',items,'',{className:'cutChoice cutPair'})
          node('b',option,t('一起剪两条线','剪輯兩條路線','Cut both timelines')+'   /   '+(pair.start+1)+' – '+(pair.end+1))
          node('span',option,pair.roles.join('    →    '))
          option.onclick=()=>{if(live===text.value)replace(pair.body);else clear()}
        }
      }
      if(lines.length<2)return
      const manual=node('div',items,'',{className:'trimRange'})
      function select(label,id,selected){
        node('label',manual,label).htmlFor=id
        const s=node('select',manual,'',{id})
        lines.forEach((line,i)=>{if(line.trim())node('option',s,(i+1)+'  '+line,{value:String(i)})})
        s.value=String(selected)
        return s
      }
      const start=select(t('从这句开始','由這句開始','Start on'), 'fromLine',0)
      const end=select(t('到这句结束','到這句結束','End on'),'toLine',lines.length-1)
      node('button',manual,t('用这几句','使用這幾句','Use these lines'),{id:'useLines'}).onclick=()=>{
        if(live!==text.value){clear();return}
        if(+start.value>=+end.value){
          message.textContent=t('结束句要在起始句之后。','結束句要在起始句之後。','Choose an end line after the start.')
          return
        }
        const range=lines.slice(+start.value,+end.value+1)
        if(seen.checked&&(range.length>10||range.some(line=>!line.trim()))){
          message.textContent=t('请选同一场景中连续的 2 至 10 句。','請揀同一場景入面連續嘅 2 至 10 句。','Choose 2 to 10 consecutive messages in one scene.')
          return
        }
        replace(range.join('\n'))
      }
    }catch(e){message.textContent=e.message}
  }
  return {clear,show(kind){clear();desk.hidden=kind!=='moment'&&kind!=='film'}}
}

export function stagePicker(lang,reset){
  const t=words(lang)
  const tray=node('fieldset',null,'',{id:'filmStages'})
  node('legend',tray,t('画面场景','畫面場景','Setting'))
  const choices=node('div',tray)
  const themes=[
    ['harbour',t('海港电话亭','海港電話亭','Harbour phone box')],
    ['pixel',t('像素星河','像素星河','Pixel galaxy')],
    ['comic',t('家庭街机','家庭街機','Family arcade')],
    ['rail',t('雨夜站台','雨夜月台','Rainy platform')]
  ]
  let selected='harbour'
  function choose(mode){
    selected=mode
    for(const button of choices.children)button.setAttribute('aria-pressed',String(button.dataset.mode===mode))
  }
  for(const [mode,title] of themes){
    const button=node('button',choices)
    button.dataset.mode=mode
    node('span',button)
    node('b',button,title)
    button.onclick=()=>{
      if(selected===mode)return
      reset();choose(mode)
    }
  }
  node('label',tray,t('片名 · 可留空','片名 · 可留空','Title · optional'),{htmlFor:'filmTitle'})
  const title=node('input',tray,'',{id:'filmTitle',type:'text',maxLength:lang==='en'?42:18,autocomplete:'off'})
  node('label',tray,t('画质与声音','畫質與聲音','Picture and sound'),{htmlFor:'filmQuality'})
  const quality=node('select',tray,'',{id:'filmQuality'})
  node('option',quality,t('1080p · 电影配乐与音效','1080p · 電影配樂及音效','1080p · Score and effects'),{value:'cinema'})
  node('option',quality,t('1080p · 静音','1080p · 靜音','1080p · Silent'),{value:'silent'})
  node('option',quality,t('720p · 静音兼容版','720p · 靜音兼容版','720p · Silent compatibility mode'),{value:'compact'})
  node('p',tray,t('片尾 4 秒附公共启动卡，观众截图发给 AI 就能进入大厅。不会附带你的存档。','片尾 4 秒附公開啟動卡，觀眾可以截圖傳給 AI 進入大廳。不會附上你的存檔。','The last 4 seconds show a public Arcade pass. Viewers can send a screenshot to their AI to open the lobby. Your save stays private.'))
  quality.onchange=title.oninput=()=>reset()
  $('cutDesk').after(tray)
  choose(selected)
  return {
    mode:()=>selected,
    label:()=>themes.find(([key])=>key===selected)[1],
    show:kind=>{tray.hidden=kind!=='film'},
    options:()=>({
      title:title.value.trim()?publicDraft('',title.value,lang).body:'',
      sound:quality.value==='cinema',compact:quality.value==='compact'
    }),
    reset:()=>{choose('harbour');title.value='';quality.value='cinema'}
  }
}
export function projector(lang,approved,{link,release}){
  const t=words(lang)
  const panel=node('section',null,'',{id:'filmReview',hidden:true})
  $('shareReview').prepend(panel)
  let dispose=()=>{}
  function reset(){
    dispose()
    dispose=()=>{}
    panel.hidden=true
    panel.replaceChildren()
  }
  function review(draft){
    reset()
    panel.hidden=false
    const heading=node('h3',panel,t('短片预览','短片預覽','Film preview'),{tabIndex:-1})
    let plan,scene
    try{
      plan=filmPlan(draft)
      scene=makeScene(plan,draft.mode)
    }catch(e){
      node('p',panel,e.message+' '+t('仍可单独制作互动卡。','仍可單獨製作互動卡。','You can still make the companion card.'),{className:'error'})
      return
    }
    node('p',panel,draft.setting+'    /    9∶16    /    '+smaller(plan.frames)+'    /    '+(plan.compact?'720p':'1080p')+' · '+(plan.sound?t('配乐与音效','配樂及音效','Score and effects'):t('静音','靜音','Silent')))
    const grid=node('div',panel,'',{className:'filmGrid'})
    const player=node('div',grid,'',{className:'filmPlayer'})
    const canvas=node('canvas',player,'',{id:'filmCanvas',width:W,height:H})
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',heading.textContent)
    const play=node('button',player,'',{id:'playCut'})
    const next=node('input',player,'',{type:'range',min:0,max:plan.frames-1,step:1,value:0,id:'seekCut'})
    next.setAttribute('aria-label',t('预览进度','預覽進度','Preview position'))
    const elapsed=node('output',player)
    const list=node('div',grid,'',{id:'filmShots'})
    const playing=t('暂停','暫停','Pause'),ready=t('播放','播放','Play')
    const shots=plan.shots.map((s,i)=>{
      const button=node('button',list)
      node('b',button,smaller(s.first)+' – '+smaller(s.end))
      node('span',button,s.speaker||t('片尾','片尾','End card'))
      node('div',button,s.text)
      button.onclick=()=>{stop();seek(s.first)}
      return button
    })
    let frame=0,active=-1,request=0,job=null,valid=true
    const options={plan,mode:draft.mode,sound:plan.sound,compact:plan.compact}
    const playerLoad=new AbortController()
    const track=new Audio()
    let trackURL=''
    const notice=node('p',player,'',{hidden:true})
    const muted=()=>{if(valid){
      notice.textContent=t('暂时无法试听，请检查连接或选择静音版。','暫時無法試聽，請檢查連線或改選靜音版。','Audio preview unavailable. Check your connection or choose a silent cut.')
      notice.hidden=false
    }}
    if(plan.sound){
      play.disabled=true
      prepareScore(options,playerLoad.signal).then(file=>{
        if(!valid)return
        track.src=trackURL=URL.createObjectURL(file)
        track.preload='auto'
      }).catch(muted).finally(()=>{if(valid)play.disabled=false})
    }
    function seek(f){
      frame=Math.min(f,plan.frames-1)
      const i=scene.draw(canvas,frame)
      if(i!==active){
        shots[active]?.removeAttribute('aria-current')
        shots[i].setAttribute('aria-current','true')
        active=i
        const b=shots[i]
        if(request&&(b.offsetTop<list.scrollTop||b.offsetTop+b.offsetHeight>list.scrollTop+list.clientHeight))list.scrollTop=b.offsetTop
      }
      next.value=String(frame)
      elapsed.textContent=smaller(frame)
    }
    function stop(){
      if(request)cancelAnimationFrame(request)
      request=0;track.pause()
      play.textContent=ready
    }
    next.oninput=()=>{stop();seek(+next.value)}
    play.onclick=()=>{
      if(request){stop();return}
      video.pause()
      if(frame===plan.frames-1)seek(0)
      if(trackURL){
        track.currentTime=frame/FPS
        track.play().then(()=>notice.hidden=true).catch(e=>{if(e.name!=='AbortError')muted()})
      }
      const start=performance.now()-frame*1000/FPS
      play.textContent=playing
      function tick(now){
        if(!valid)return
        const f=Math.max(0,Math.floor((trackURL&&!track.paused&&!track.ended?track.currentTime:(now-start)/1000)*FPS))
        if(f!==frame)seek(f)
        if(f>=plan.frames-1||document.hidden){stop();return}
        request=requestAnimationFrame(tick)
      }
      request=requestAnimationFrame(tick)
    }
    stop();seek(0)
    node('p',panel,t('先核对每句原话与角色、片尾和署名。确认后在本机制作，保持页面打开。','請先核對每句原話及角色、片尾和署名。確認後在本機製作，請保持頁面開啟。','Check the words, speakers, closing shot and credit. Keep this page open while your device renders the film.'))
    const actions=node('div',panel,'',{className:'links'})
    const start=node('button',actions,t('确认制作短片','確認製作短片','Confirm and render film'),{id:'renderFilm'})
    const cancel=node('button',actions,t('停止制作','停止製作','Cancel render'),{id:'cancelFilm',className:'link',hidden:true})
    const status=node('div',panel,'',{id:'filmStatus'})
    status.setAttribute('role','status')
    const video=node('video',panel,'',{hidden:true,controls:false,playsInline:true,muted:false,id:'filmResult'})
    const links=node('div',panel,'',{className:'links',id:'filmLinks'})
    video.onplay=stop
    const forward=node('button',panel,t('分享视频','分享影片','Share video'),{hidden:true,id:'shareMovie'})
    node('a',panel,t('单独保存 Arcade 启动卡','另存 Arcade 啟動卡','Save the Arcade pass separately'),{className:'passDownload',href:passURL(lang),download:'MUYAN-Arcade-08-'+lang+'.png'})
    function scrap(){
      forward.onclick=null;forward.hidden=true
      if(video.hasAttribute('src')){video.pause();video.removeAttribute('src');video.load()}
      video.hidden=true
      release('filmLinks')
    }
    cancel.onclick=()=>job?.abort()
    dispose=()=>{
      valid=false
      stop();job?.abort();scrap();scene.dispose()
      playerLoad.abort()
      if(trackURL){track.removeAttribute('src');track.load();URL.revokeObjectURL(trackURL)}
      canvas.width=canvas.height=0
    }
    start.onclick=async()=>{
      if(job||!valid||!approved(draft))return
      stop();scrap()
      const task=job=new AbortController()
      const still=()=>valid&&!task.signal.aborted&&approved(draft)
      start.disabled=true;cancel.hidden=false
      status.textContent=t('正在本机制作…','正在本機製作…','Rendering on this device…')
      try{
        // The exports deliberately contain only the visible approved lines.
        const plain=(s,type)=>new Blob([s],{type:type+';charset=utf-8'})
        link(links.id,plain(subtitles(plan),'application/x-subrip'),t('字幕 SRT','字幕 SRT','Captions SRT'),'Film.srt')
        link(links.id,plain(draft.setting+'\n'+shotList(plan),'text/plain'),t('分镜 TXT','分鏡 TXT','Shot list TXT'),'Film.txt')
        const cover=document.createElement('canvas')
        cover.width=W;cover.height=H
        try{
          scene.draw(cover,0)
          const image=await new Promise(r=>cover.toBlob(r,'image/png'))
          if(!still())return
          if(image)link(links.id,image,t('封面 PNG','封面 PNG','Cover PNG'),'Film-Cover.png')
        }finally{cover.width=cover.height=0}
        let prev=-1
        const movie=await exportMovie(scene,task.signal,(ratio,live)=>{
          if(!valid)return
          const n=Math.floor(ratio*100)
          if(n===prev)return
          prev=n
          status.textContent=n===100?t('正在核对影片…','正在核對影片…','Checking playback…'):
            (live?t('正在实时录制，请勿离开页面','正在即時錄製，請勿離開頁面','Recording in real time. Stay on this page'):
              t('正在本机制作','正在本機製作','Rendering locally'))+'  '+n+'%'
        },options)
        if(!still())return
        link(links.id,movie,t('保存短片 MP4','儲存短片 MP4','Save film MP4'),'Film.mp4',true)
        const file=links.lastElementChild
        links.prepend(file)
        video.src=file.href;video.controls=true;video.hidden=false
        status.textContent=movie.frameWidth+' × '+movie.frameHeight+'   /   '+(movie.hasAudio?t('有声','有聲','Sound'):t('静音','靜音','Silent'))+'  ·  '+t('已验播。片尾可开新游戏，想让朋友接着聊，请另发互动卡。','已試播。片尾可以開新遊戲，想朋友接住傾，請另傳互動卡。','Playback checked. The last frame starts a new game. Send the companion PNG to continue this exchange.')
        if(navigator.canShare&&navigator.share){
          const data={files:[new File([movie],file.download,{type:'video/mp4'})]}
          let supported=false
          try{supported=navigator.canShare(data)}catch{}
          if(supported){
            forward.hidden=false
            forward.onclick=async()=>{
              try{await navigator.share(data)}catch(e){
                if(e.name!=='AbortError'&&valid)status.textContent=t('请先保存 MP4 再分享。','請先儲存 MP4 再分享。','Save the MP4 before sharing.')
              }
            }
          }
        }
      }catch{
        if(still())status.textContent=t('未能制作或验播 MP4，尚未出片。可保存字幕和分镜，或选择 720p 静音兼容版再试。','未能製作或試播 MP4，尚未出片。可儲存字幕及分鏡，或選 720p 靜音兼容版再試。','No MP4 was produced. Save the captions and shot list, or try 720p silent compatibility mode.')
      }finally{
        if(valid&&task.signal.aborted){scrap();status.textContent=t('已停止制作。','已停止製作。','Render cancelled.')}
        start.disabled=false;cancel.hidden=true;job=null
      }
    }
  }
  return {review,reset,focus:()=>panel.querySelector('h3')?.focus()}
}
