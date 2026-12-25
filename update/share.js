// This path takes only the visible public draft. It has no access to the save editor.
const reserved = /【(?:Muyan Arcade[^】]*|\/MA1|厅规完|LOBBY END)】|MA1:|【(?:异时来电[\d.]+|OTHERLINE [\d.]+|私档|旧摘要|正文完|来信|SAVE|LEGACY|END|LETTER)】|(?:OL[12]\s*[|｜]|OL19[A-D]:)|["'](?:format|savedAt|branchId|lastAt|unread)["']\s*:/i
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
  const copy=$('copyCard'), fallback=$('copyFallback'), cardText=$('cardText')
  let draft=null
  function clearCopy(){
    fallback.hidden=true
    cardText.value=''
    show('copyStatus')
  }
  function reset(){
    draft=null
    panel.hidden=true
    create.disabled=copy.disabled=false
    clearCopy()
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
  function downloads(packet,image){
    release('shareLinks')
    if(image)link('shareLinks',image,t('保存分享卡 PNG','Download card PNG'),'Story.png',true)
    link('shareLinks',asText(packet),t('下载完整分享卡 TXT','Download full card TXT'),'Story.txt',!image)
  }
  function selectAll(){
    if(fallback.hidden||!stillApproved(draft))return
    cardText.focus()
    cardText.select?.()
    cardText.setSelectionRange?.(0,cardText.value.length)
  }
  $('selectCard').onclick=selectAll
  copy.onclick=async()=>{
    const approved=draft
    const packet=approvedPacket(approved)
    if(!packet||copy.disabled)return
    clearCopy()
    copy.disabled=true
    try{
      // Keep the clipboard write inside the tap, before any asynchronous image work.
      await navigator.clipboard.writeText(packet)
      if(stillApproved(approved))show('copyStatus',t('已复制完整规则、署名和全文。将整段文字粘贴给朋友即可。','Game rules, credit and story copied. Paste the entire card into a message to your friend.'))
    }catch{
      if(!stillApproved(approved))return
      show('copyStatus',t('浏览器未能自动复制。请手动复制下方全文或下载 TXT。','Your browser couldn’t copy the card. Copy the full text below or download the TXT.'),true)
      cardText.value=packet
      fallback.hidden=false
      selectAll()
      if(!$('shareLinks').childElementCount){
        try{downloads(packet)}
        catch{show('copyStatus',t('浏览器无法自动复制或生成下载链接。请手动复制下方全文。','Automatic copying and downloads are unavailable. Copy the full text below manually.'),true)}
      }
    }finally{if(draft===approved)copy.disabled=false}
  }
  create.onclick=async()=>{
    const approved=draft
    const packet=approvedPacket(approved)
    if(!packet||create.disabled)return
    create.disabled=true
    release('shareLinks')
    show('shareStatus',t('正在本机制作并回读…','Creating and checking the card on this device…'))
    try{
      let image
      try{image=await png(packet,{kind:'story',version,alias:approved.alias,quote:approved.quote,lang})}
      catch{ /* Offer the complete text even if the image cannot be verified. */ }
      if(!stillApproved(approved))return
      downloads(packet,image)
      show('shareStatus',image?t('单码已回读。把原图和「拆信」发给 AI。/1 读故事，/5 开新局，/大厅 看游戏。','One code verified. Send the original to AI with “Open letter”. /1 reads, /5 starts fresh, /lobby opens the arcade.'):t('单码装不下或未能核对。请下载 TXT 或复制完整分享卡，启动器、游戏、署名和原文都在。','The story did not fit one code or the image could not be verified. Download the TXT or copy the full card above. Both keep the rules, credit and story.'))
    }catch(e){if(draft===approved)show('shareStatus',e.message,true)}
    finally{if(draft===approved)create.disabled=false}
  }
}
