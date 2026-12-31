import {mountComposer} from './compose.js?v=27.2'
import {makeEdition} from './editions.js?v=27.2'
import {words} from './formats.js?v=27.2'
// This path takes only the visible public draft. It has no access to the save editor.
const reserved = /【(?:Muyan Arcade[^】]*|\/MA1|厅规完|LOBBY END)】|MA1:|【(?:异时来电[\d.]+|OTHERLINE [\d.]+|私档|旧摘要|正文完|来信|SAVE|LEGACY|END|LETTER)】|(?:OL[12]\s*[|｜]|OL19[A-D]:)|["'](?:format|rooms|legacyRooms_*|members|memories|bonds|plans|recent|who|join|focus|seq|keeps|legacyKeeps_*|room|reel|marks|shareHint|legacyReel_*|savedAt|branchId|lastAt|unread|origin|evo|legacyOrigin_*|legacyEvo_*|calls|blocked|queue|self|goal|limit|bond|reason|why|task_id|automation_id)["']\s*:|["'][bpxfvmc]["']\s*:\s*\[/i
const controls = /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/
const blankName = /^\/?(?:匿名|anonymous)$/i
const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|[^\d])(?:\+?\d[ -]?){10,15}(?!\d)/i

export function publicDraft(handle, story, lang, quote='') {
  const t=(zh,en,hk=zh)=>words(lang)(zh,hk,en)
  const name=handle.trim()
  const body=story.replace(/\r\n?/g,'\n').trim()
  if(!body)throw Error(t('请填入想分享的正文。','Enter the story you want to share.','請填入想分享的正文。'))
  if(controls.test(name)||reserved.test(name)||name.startsWith('/')&&!blankName.test(name))
    throw Error(t('请用单行网名，留空即匿名。','Use a single-line handle or leave it blank.','請用單行網名，留空即匿名。'))
  if(reserved.test(body)||controls.test(body.replace(/[\n\t]/g,''))||/^(?:\{|\[)/.test(body)&&/"(?:schema|lines|settings|events)"\s*:/.test(body))
    throw Error(t('这里只收公开故事。请移除存档、卡带代码和附录标记。','Use only public story text. Remove save data, ticket codes and appendix markers.','只接受公開故事。請移除存檔、啟動碼和附錄標記。'))
  if(contact.test(name)||contact.test(body))
    throw Error(t('好像有电话或邮箱，请检查后移除。','Check for a phone number or email address and remove it.','請移除電話號碼或電郵地址。'))
  quote=quote.trim()
  if(quote&&(controls.test(quote)||!body.includes(quote)||Array.from(quote).length>(lang==='en'?48:22)))
    throw Error(t('请从正文原样摘取不超过 22 字的一行，或留空隐藏剧情。','Choose up to 48 consecutive characters from one line of the story or leave blank.','請從正文摘取不超過 22 字的一行，或留空。'))
  const alias=!name||blankName.test(name)?'':name
  return Object.freeze({alias,credit:alias||t('匿名','Anonymous'),body,quote})
}

export function letter(rules,draft,lang) {
  const {credit,body}=publicDraft(draft.alias,draft.body,lang)
  return rules+(lang==='en'?'\n【LETTER】\n':'\n【来信】\n')+credit+'\n'+body
}

export function initShare({lang,version,readRules,png,link,release,show}) {
  const $=id=>document.getElementById(id)
  const t=(zh,en,hk=zh)=>words(lang)(zh,hk,en)
  const name=$('handle'), cover=$('coverQuote'), story=$('story'), panel=$('shareReview'), create=$('makeCard')
  let draft=null,composer=null
  function reset(){
    draft=null
    composer?.reset()
    panel.hidden=true
    create.disabled=false
    release('shareLinks')
    for(const id of ['publicText','publicName','publicQuote','shareStatus'])show(id)
  }
  function clear(){ name.value=cover.value=story.value='';reset();composer?.clear() }
  function read(){ return composer?composer.read():publicDraft(name.value,story.value,lang,cover.value) }
  function open(){ if(location.hash==='#share')$('share').open=true }
  composer=mountComposer(lang,reset,stillApproved,{link,release})
  // The enhanced editor uses bundled readers, independent of the full rules
  // check for private saves. A failed version fetch must not block a local cut.
  if(composer)$('previewStory').disabled=false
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
      show('publicQuote',draft.quote?t('卡面摘句　','On the cover · ','卡面摘句　')+draft.quote:'')
      show('publicText',draft.body)
      composer?.review(draft)
      panel.hidden=false
      if(composer)composer.focus()
      else $('publicName').focus()
    }catch(e){reset();show('shareStatus',e instanceof RangeError?t('请缩短阅读图中的对话。','Choose a shorter excerpt for the reading image.','請縮短閱讀圖內的對話。'):e.message,true)}
  }
  function stillApproved(approved){
    if(!approved||draft!==approved)return false
    try{
      const live=read()
      if(JSON.stringify(live)===JSON.stringify(approved))return true
    }catch{ /* Revoke a preview even if a field changed without an input event. */ }
    reset()
    show('shareStatus',t('内容已变动，请重新预览。','The draft changed. Preview it again.','內容已更改。請重新預覽。'),true)
    return false
  }
  function approvedPacket(approved){
    if(!stillApproved(approved))return
    try{return letter(readRules(),approved,lang)}
    catch(e){show('shareStatus',e.message,true)}
  }
  create.onclick=async()=>{
    const approved=draft
    const packet=composer?stillApproved(approved):approvedPacket(approved)
    if(!packet||create.disabled)return
    create.disabled=true
    release('shareLinks')
    show('shareStatus',t('正在本机制作并回读…','Creating and checking the card on this device…','正在本機製作並核對圖片…'))
    try{
      if(composer){
        const {reading,interactive}=await makeEdition(approved)
        if(!stillApproved(approved))return
        const base={moment:'Moment',challenge:'Crossroads',letter:'Letter',film:'Film'}[approved.kind]
        if(reading)link('shareLinks',reading,t('保存阅读图 PNG','Save reading PNG','儲存閱讀圖 PNG'),base+'.png',true)
        if(interactive)link('shareLinks',interactive,t('保存互动原图 PNG','Save playable PNG','儲存互動原圖 PNG'),base+'-Play.png',!reading)
        show('shareStatus',interactive?t('互动卡已回读。把原图单独发给 AI，选 /2 或 /3 参与故事。','Card verified. Send the original to your AI and try /2 or /3.','已核對互動卡。把原圖單獨傳給 AI，選 /2 或 /3 參與故事。'):
          t('阅读图不含互动码，直接分享即可。','Your reading image contains no code.','閱讀圖沒有互動碼，可以直接分享。'))
        return
      }
      const image=await png(packet,{kind:'story',version,alias:approved.alias,quote:approved.quote,lang})
      if(!stillApproved(approved))return
      if(!image)throw Error('PNG unavailable')
      link('shareLinks',image,t('保存分享卡 PNG','Download card PNG'),'Story.png',true)
      show('shareStatus',t('分享卡已回读。把原图发给 AI，没打开就补发「拆信」。/1 读故事，/5 开新局，/大厅 看游戏。','Card verified. Send the original to your AI. If needed, add “Open letter”. Use /1 to read, /5 to play or /lobby for the arcade.'))
    }catch{
      if(stillApproved(approved))show('shareStatus',t('故事太长或图片未能通过核验。原稿完整保留在本页，请重试或另选一段公开内容。','The story is too long or the image could not be verified. Your entire draft is still here. Retry or choose a shorter excerpt.','故事太長或圖片未能通過核對。完整原稿已保留，請重試或另選片段。'),true)
    }finally{if(draft===approved)create.disabled=false}
  }
}
