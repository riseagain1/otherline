// The payload remains a normal MA1 letter. No account, lookup table or answer service.
const header=/^〔OL23 · (zh|hk|en) · (moment|challenge|letter|film)〕$/
const prefix='〔OL23'
export const words=(lang)=>(zh,hk,en)=>lang==='en'?en:lang==='hk'?hk:zh
export function types(lang){
  const t=words(lang)
  return {
    moment:t('异时瞬间','異時瞬間','Moment'),
    challenge:t('人生分岔','人生分岔','Crossroads'),
    letter:t('异时来信','異時來信','Letter'),
    film:t('人生短片','人生短片','Short film')
  }
}
export function unpackEdition(body) {
  if(!body.startsWith(prefix))return null
  const rows=body.split('\n'), mark=header.exec(rows.shift())
  const invalid=()=>{throw Error('Invalid edition payload')}
  if(!mark||rows.some(s=>s.includes(prefix)))invalid()
  const [,lang,kind]=mark
  const fields={lang,kind}
  if(kind==='challenge'){
    const [question,a,b,answer]=rows.splice(0,4)
    if(!question?.trim()||!a?.startsWith('A. ')||!b?.startsWith('B. ')||!/^\* [AB?]$/.test(answer))invalid()
    if(!a.slice(3).trim()||!b.slice(3).trim()||a.slice(3).trim()===b.slice(3).trim())invalid()
    Object.assign(fields,{question,a:a.slice(3),b:b.slice(3),answer:answer.slice(2)})
  }
  fields.body=rows.join('\n')
  if(!fields.body.trim()&&fields.answer!=='?')invalid()
  return fields
}
export function encodeEdition(draft) {
  const {lang,kind,question,a,b,answer,body}=draft
  const lines=['〔OL23 · '+lang+' · '+kind+'〕']
  if(kind==='challenge')lines.push(question,'A. '+a,'B. '+b,'* '+answer)
  if(body)lines.push(body)
  return lines.join('\n')
}
export function prepareEdition(source,publicDraft){
  const {kind,lang}=source,t=words(lang)
  if(!['zh','hk','en'].includes(lang)||!Object.hasOwn(types(lang),kind))throw Error('Invalid edition')
  const quiz=kind==='challenge'
  const body=(source.body||'').trim().replace(/\r\n?/g,'\n')
  // The marker is only allowed in the wrapper we produce here.
  if([source.alias,body,source.question,source.a,source.b].some(v=>v?.includes(prefix)))
    throw Error(t('请移除卡片标记。','請移除卡片標記。','Remove card markers.'))
  if(!body&&!quiz)throw Error(t('请填入想分享的正文。','請填入想分享的正文。','Enter the text to share.'))
  const options={}
  if(quiz){
    for(const [key,limit] of [['question',lang==='en'?90:34],['a',lang==='en'?44:18],['b',lang==='en'?44:18]]){
      const value=source[key]?.trim()
      if(!value||/[\r\n\t]/.test(value)||Array.from(value).length>limit)
        throw Error(t('请填写问题和两个选项，问题最多 34 字，选项各 18 字。','請填寫問題及兩個選項，問題最多 34 字，每個選項 18 字。','Enter a question of up to 90 characters and two options of up to 44 each.'))
      options[key]=publicDraft('',value,lang).body
    }
    if(options.a===options.b)throw Error(t('请给出两个不同的选项。','請提供兩個不同的選項。','Choose two different options.'))
    options.answer=source.answer||'?'
    if(!['A','B','?'].includes(options.answer)||(!body&&options.answer!=='?'))
      throw Error(t('请附上当时选择的原话，或改为开放题。','請附上當時選擇的原話，或改為開放題。','Include your actual choice in the story, or leave the question open.'))
  }
  const quote=quiz?'':source.quote||''
  const d=publicDraft(source.alias||'',body||options.question,lang,quote)
  if(Array.from(d.alias).length>36)throw Error(t('请用 36 字以内的网名。','請用 36 字以內的網名。','Use a handle of up to 36 characters.'))
  if(!quiz&&kind==='moment'&&body.split('\n').filter(l=>l.trim()).length<2)
    throw Error(t('请分行粘贴至少两条已公开的消息。','請分行貼上至少兩則已公開的訊息。','Paste at least two messages on separate lines.'))
  const draft={...d,body,lang,kind,...options}
  return Object.freeze({...draft,packetBody:encodeEdition(draft)})
}
