// This path takes only the visible public draft. It has no access to the save editor.
const reserved = /【(?:Muyan Arcade[^】]*|\/MA1|厅规完|LOBBY END)】|MA1:|【(?:异时来电[\d.]+|OTHERLINE [\d.]+|私档|旧摘要|正文完|来信|SAVE|LEGACY|END|LETTER)】|(?:OL[12]\s*[|｜]|OL19[A-D]:)|["'](?:format|savedAt|branchId|lastAt|unread|origin|evo|legacyOrigin_*|legacyEvo_*|calls|blocked|queue|self|goal|limit|bond|reason|why|task_id|automation_id)["']\s*:|["'][bpxfvmc]["']\s*:\s*\[/i
const controls = /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/
const blankName = /^\/?(?:匿名|anonymous)$/i
const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|[^\d])(?:\+?\d[ -]?){10,15}(?!\d)/i

export function publicDraft(handle, story, lang, quote='') {
  const t=(zh,en)=>lang==='en'?en:zh
  const name=handle.trim()
  const body=story.replace(/\r\n?/g,'\n').trim()
  if(!body)throw Error(t('请填入想分享的正文。','Enter the story you want to share.'))
  if(controls.test(name)||reserved.test(name)||name.startsWith('/')&&!blankName.test(name))
    throw Error(t('请用单行网名，留空即匿名。','Use a single-line handle or leave it blank.'))
  if(reserved.test(body)||controls.test(body.replace(/[\n\t]/g,''))||/^(?:\{|\[)/.test(body)&&/"(?:schema|lines|settings|events)"\s*:/.test(body))
    throw Error(t('这里只收公开故事。请移除存档、卡带代码和附录标记。','Use only public story text. Remove save data, ticket codes and appendix markers.'))
  if(contact.test(name)||contact.test(body))
    throw Error(t('好像有电话或邮箱，请检查后移除。','Check for a phone number or email address and remove it.'))
  quote=quote.trim()
  if(quote&&(controls.test(quote)||!body.includes(quote)||Array.from(quote).length>(lang==='en'?48:22)))
    throw Error(t('请从正文原样摘取不超过 22 字的一行，或留空隐藏剧情。','Choose up to 48 consecutive characters from one line of the story or leave blank.'))
  const alias=!name||blankName.test(name)?'':name
  return Object.freeze({alias,credit:alias||t('匿名','Anonymous'),body,quote})
}

export function letter(rules,draft,lang) {
  const {credit,body}=publicDraft(draft.alias,draft.body,lang)
  return rules+(lang==='en'?'\n【LETTER】\n':'\n【来信】\n')+credit+'\n'+body
}

export function initShare({lang,version,readRules,png,link,release,show}) {
  const $=id=>document.getElementById(id)
  const t=(zh,en)=>lang==='en'?en:zh
  const name=$('handle'), cover=$('coverQuote'), story=$('story'), panel=$('shareReview'), create=$('makeCard')
  let draft=null
  function reset(){
    draft=null
    panel.hidden=true
    create.disabled=false
    release('shareLinks')
    for(const id of ['publicText','publicName','publicQuote','shareStatus'])show(id)
  }
  function clear(){ name.value=cover.value=story.value='';reset() }
  function read(){ return publicDraft(name.value,story.value,lang,cover.value) }
  function open(){ if(location.hash==='#share')$('share').open=true }
  open()
  window.addEventListener('hashchange',open)
  window.addEventListener('pagehide',clear)
  $('clearStory').onclick=clear
  name.oninput=cover.oninput=story.oninput=reset
  $('previewStory').onclick=()=>{
    reset()
    try{
      draft=read()
      show('publicName',draft.credit)
      show('publicQuote',draft.quote?t('卡面摘句　','On the cover · ')+draft.quote:'')
      show('publicText',draft.body)
      panel.hidden=false
      $('publicName').focus()
    }catch(e){show('shareStatus',e.message,true)}
  }
  function stillApproved(approved){
    if(!approved||draft!==approved)return false
    try{
      const live=read()
      if(live.alias===approved.alias&&live.body===approved.body&&live.quote===approved.quote)return true
    }catch{ /* Revoke a preview even if a field changed without an input event. */ }
    reset()
    show('shareStatus',t('内容已变动，请重新预览。','The draft changed. Preview it again.'),true)
    return false
  }
  function approvedPacket(approved){
    if(!stillApproved(approved))return
    try{return letter(readRules(),approved,lang)}
    catch(e){show('shareStatus',e.message,true)}
  }
  create.onclick=async()=>{
    const approved=draft
    const packet=approvedPacket(approved)
    if(!packet||create.disabled)return
    create.disabled=true
    release('shareLinks')
    show('shareStatus',t('正在本机制作并回读…','Creating and checking the card on this device…'))
    try{
      const image=await png(packet,{kind:'story',version,alias:approved.alias,quote:approved.quote,lang})
      if(!stillApproved(approved))return
      if(!image)throw Error('PNG unavailable')
      link('shareLinks',image,t('保存分享卡 PNG','Download card PNG'),'Story.png',true)
      show('shareStatus',t('分享卡已回读。把原图发给 AI，没打开就补发「拆信」。/1 读故事，/5 开新局，/大厅 看游戏。','Card verified. Send the original to your AI. If needed, add “Open letter”. Use /1 to read, /5 to play or /lobby for the arcade.'))
    }catch{
      if(stillApproved(approved))show('shareStatus',t('故事太长或图片未能通过核验。原稿完整保留在本页，请重试或另选一段公开内容。','The story is too long or the image could not be verified. Your entire draft is still here. Retry or choose a shorter excerpt.'),true)
    }finally{if(draft===approved)create.disabled=false}
  }
}
