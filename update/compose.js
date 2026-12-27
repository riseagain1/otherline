import {types,words} from './formats.js?v=23.0'
import {edition,readingPreview} from './editions.js?v=23.0'
const $=id=>document.getElementById(id)
function node(tag,parent,text,attrs={}){
  const el=document.createElement(tag)
  if(text)el.textContent=text
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
  parent?.append(el)
  return el
}
// Enhance both the existing archive forms and the standalone HK mail page.
export function mountComposer(lang,reset){
  const root=$('share')
  if(!root?.ownerDocument)return null // Plain form consumers keep the classic single-card path.
  const t=words(lang),en=lang==='en'
  node('link',document.head,'',{rel:'stylesheet',href:new URL('cards.css?v=23.0',import.meta.url).href})
  const choices=types(lang), handle=$('handle'), story=$('story'),cover=$('coverQuote')
  const languageLinks=(id)=>{
    const nav=node('nav',null,'',{class:'mailLanguages','aria-label':t('制卡与拆信语言','製卡及拆信語言','Card language')})
    for(const [code,title,path] of [['zh','简体','./'],['hk','香港繁體','hk/'],['en','English','en/']]){
      const el=node('a',nav,title,{href:new URL(path+'#'+id,import.meta.url).href,lang:code==='zh'?'zh-Hans':code==='hk'?'zh-HK':'en'})
      if(code===lang)el.setAttribute('aria-current','page')
    }
    $(id).querySelector('summary').after(nav)
  }
  languageLinks('receive');languageLinks('share')
  const questionLabel=t('问题','問題','Question')
  const wrap=node('div',null,'',{class:'letterDesk'})
  const label=root.querySelector('label[for="handle"]')
  label.before(wrap)
  const picker=node('div',wrap,'',{class:'formatPicker',role:'group','aria-label':t('分享形式','分享形式','Sharing format')})
  const description=node('p',wrap,'',{class:'formatHelp'})
  const buttons={}
  let kind='letter'
  const formats={
    moment:t('把对话按原顺序逐行贴上，保留说话者和原有时间。默认只做阅读图。','請按原來次序逐行貼上對話，保留說話者及原有時間。預設只製作閱讀圖。','Paste the actual messages in order, one per line, keeping the speakers and any timestamps. The default image has no code.'),
    challenge:t('选两条真的见过的路。只有自己亲自选过，才设答案。只想口头揭晓就选「只发问题」。','挑兩個見過的選項。只有自己選過，才設定答案。如想親自揭曉，請選「只發問題」。','Use two real alternatives. Only set an answer if you actually chose one. Pick “Question only” to reveal the answer yourself.'),
    letter:t('像给一位朋友写信那样，留下你想问他的一句话。可以把正文和互动码分开发，也可以只发信封。','像給朋友寫信那樣，留下一個想問對方的問題。可以分開傳送正文和互動碼，也可以只寄信封。','Write to one friend. End on a question they can answer. Share the letter and the playable card separately, or keep the cover sealed.'),
    film:t('在游戏里发「/拍短片」，能制片和验播的 AI 才能交付 MP4。这里制作随片互动卡，视频本身不能拆信。','在遊戲裏傳送「/拍短片」，能製片和驗播的 AI 才會交付 MP4。這裏只製作短片的互動卡，影片本身不能拆信。','Send /film in the game. Only an AI that can make and check video can deliver an MP4. This page makes a companion card. Video files cannot be opened as letters.')
  }
  const placeholder=t('我：钥匙还了吗？\n明年的我 · 23:17：还了。','我：鎖匙還了嗎？\n明年的我 · 23:17：還了。','Me: Did you give the key back?\nMe next year · 23:17: I did.')
  for(const [key,title] of Object.entries(choices)){
    const b=buttons[key]=node('button',picker,'',{type:'button','data-format':key})
    node('span',b,'0'+Object.keys(buttons).length)
    node('b',b,title)
    b.onclick=()=>select(key)
  }
  const questions=node('div',wrap,'',{id:'crossroadsFields'})
  function field(id,title,cap){
    node('label',questions,title,{for:id})
    const input=node('input',questions,'',{id,type:'text','dir':'auto',spellcheck:'false',autocomplete:'off'})
    input.oninput=reset
    input.placeholder=t('最多 '+cap+' 字','最多 '+cap+' 字','Up to '+cap+' characters')
    return input
  }
  const q=field('forkQuestion',questionLabel,en?90:34)
  const a=field('forkA',t('选项 A','選項 A','Option A'),en?44:18)
  const b=field('forkB',t('选项 B','選項 B','Option B'),en?44:18)
  node('label',questions,t('我当时的选择','我當時的選擇','My original choice'),{for:'forkAnswer'})
  const answer=node('select',questions,'',{id:'forkAnswer'})
  for(const [key,title] of [
    ['?',t('开放题，不设答案','開放題，不設答案','Open question, no answer')],
    ['A',t('我亲自选了 A','我親自選了 A','I chose A')],
    ['B',t('我亲自选了 B','我親自選了 B','I chose B')],
    ['only',t('只发问题，不附故事、答案或码','只發問題，不附故事、答案或碼','Question only, no story, answer or code')]
  ])node('option',answer,title,{value:key})
  function tick(id,text){
    const w=node('label',null,'',{class:'editionTick'})
    const check=node('input',w,'',{type:'checkbox',id})
    node('span',w,text);$('previewStory').before(w)
    check.onchange=()=>select(kind)
    return check
  }
  const attach=tick('attachEdition',t('另附一张互动原图','另附一張互動原圖','Add a separate playable card'))
  const hidden=tick('sealedEdition',t('只制作信封，封面不摘句，不生成正文阅读图','只製作信封，封面不摘句，不產生正文閱讀圖','Sealed cover only, without a quote or separate reading image'))
  const output=node('div',null,'',{id:'editionOutput'})
  $('publicText').after(output)
  answer.onchange=()=>select(kind)
  function select(target){
    reset()
    kind=target
    for(const [key,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(key===kind))
    description.textContent=formats[kind]
    const quiz=kind==='challenge', only=quiz&&answer.value==='only'
    questions.hidden=!quiz
    story.hidden=root.querySelector('label[for="story"]').hidden=only
    const storyLabel=root.querySelector('label[for="story"]')
    storyLabel.textContent=quiz?
      (answer.value==='?'?t('选择后展示的故事（选填）','作選擇後顯示的故事（選填）','Story shown after choosing (optional)'):t('揭晓后展示的原文（含你的选择依据）','揭曉後顯示的原文（包括你的選擇依據）','Story after the reveal, including your actual choice')):
      t('公开正文','公開正文','Public text')
    story.placeholder=kind==='moment'?placeholder:''
    const noCover=quiz||kind==='letter'&&hidden.checked||kind==='moment'&&!attach.checked
    cover.hidden=root.querySelector('label[for="coverQuote"]').hidden=noCover
    attach.parentElement.hidden=kind!=='moment'
    hidden.parentElement.hidden=kind!=='letter'
    $('makeCard').textContent=t('确认制作 PNG','確認製作 PNG','Confirm and create PNG')
  }
  function read(){
    const challenge=kind==='challenge'
    const only=challenge&&answer.value==='only'
    const d=edition({kind,lang,alias:handle.value,body:only?'':story.value,quote:cover.hidden?'':cover.value,
      question:challenge?q.value:'',a:challenge?a.value:'',b:challenge?b.value:'',answer:only?'?':answer.value})
    return Object.freeze({...d,only,attach:kind==='moment'&&attach.checked,hidden:kind==='letter'&&hidden.checked})
  }
  function review(d){
    output.replaceChildren()
    if(d.kind==='challenge'){
      $('publicText').textContent=[d.question,'A. '+d.a,'B. '+d.b,d.body].filter(Boolean).join('\n')
      if(d.answer!=='?')node('p',output,t('码内答案可被读取','碼內答案可被讀取','Decodable answer')+' · '+d.answer)
    }
    const image=readingPreview(d)
    const code=!(d.kind==='moment'&&!d.attach||d.only)
    const note=t('阅读图 · 不含码','閱讀圖 · 不含碼','Reading image · no code')
    const info=t('互动原图 · 包含上方公开稿','互動原圖 · 包含以上公開稿','Playable card · includes the text above')
    const long=t('正文较长，仅做完整互动卡。','正文較長，只製作完整互動卡。','Too long for a reading image. Creating a full playable card only.')
    if(!image&&d.kind==='letter'&&!d.hidden)node('p',output,long)
    node('p',output,[image?note:'',code?info:''].filter(Boolean).join('  +  '))
    if(image){
      image.setAttribute('role','img')
      image.setAttribute('aria-label',note)
      output.append(image)
    }
  }
  select(kind)
  return {
    read,review,
    reset:()=>{
      const preview=output.querySelector('canvas')
      if(preview)preview.width=preview.height=0
      output.replaceChildren()
    },
    clear:()=>{
      q.value=a.value=b.value='';answer.value='?';attach.checked=hidden.checked=false;select('letter')
    }
  }
}
