// This path takes only the visible public draft. It has no access to the save editor.
const reserved = /【(?:异时来电[\d.]+|OTHERLINE [\d.]+|私档|旧摘要|正文完|来信|SAVE|LEGACY|END|LETTER)】|(?:OL[12]\s*[|｜]|OL19[A-D]:)|["'](?:format|savedAt|branchId|lastAt|unread)["']\s*:/i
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

export function initShare({lang,version,readRules,png,link,release,show,asText}) {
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
  create.onclick=async()=>{
    const approved=draft
    if(!approved)return
    try{
      const live=read()
      if(live.alias!==approved.alias||live.body!==approved.body||live.quote!==approved.quote)throw Error()
    }catch{
      reset()
      show('shareStatus',t('内容已变动，请重新预览。','The draft changed. Preview it again.'),true)
      return
    }
    create.disabled=true
    release('shareLinks')
    show('shareStatus',t('正在本机制作并回读…','Creating and checking the card on this device…'))
    try{
      const packet=letter(readRules(),approved,lang)
      let image
      try{image=await png(packet,{kind:'story',version,alias:approved.alias,quote:approved.quote,lang})}
      catch{ /* Offer the complete text even if the image cannot be verified. */ }
      if(draft!==approved)return
      if(image)link('shareLinks',image,t('保存分享卡 PNG','Download card PNG'),'Story.png',true)
      link('shareLinks',asText(packet),t('完整故事卡 TXT','Full story card TXT'),'Story.txt',!image)
      show('shareStatus',image?t('图片已回读核对。朋友收到后可在 AI 对话里读故事，或发 /5 开新局。','Verified. Friends can read it in their AI chat or send /5 to start their own game.'):t('图片无法完整回读，已保留全文。把 TXT 发给 AI 也能读。','The image could not be verified. The TXT contains the full story and game.'))
    }catch(e){if(draft===approved)show('shareStatus',e.message,true)}
    finally{if(draft===approved)create.disabled=false}
  }
}
