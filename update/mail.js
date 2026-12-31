// Public mail carries a reader and public data. A recipient always gets a
// fresh trusted rule set from this installation, never code from an upload.
import {unpackEdition,words} from './formats.js?v=27.1'
import {readers} from './readers.js?v=27.1'
import {publicDraft,letter} from './share.js?v=27.1'
import {drawCard} from './art.js?v=27.1'
import {encodePacket,decodePacket,mailMatrix,unpackMailCode,readMailBits,findMailCode} from './codec.js?v=27.1'
import {drawPostcard,POSTCARD} from './postcard.js?v=27.1'

const start=lang=>lang==='en'?'【Muyan Arcade · 001 · LETTER】':'【Muyan Arcade · 001 · 来信】'
const sep=lang=>lang==='en'?'\n【LETTER】\n':'\n【来信】\n'
const end=lang=>lang==='en'?'\n【END】':'\n【正文完】'
const close='\n【/MA1】'
const requireMail=ok=>{if(!ok)throw Error('Invalid letter')}
const langOf=s=>s.startsWith(start('zh'))||s.startsWith('【异时来电')?'zh':'en'

export function readPublicMail(raw) {
  requireMail(typeof raw==='string'&&raw.length<=262144)
  const text=raw.replace(/\r\n?/g,'\n')
  const lang=langOf(text), compact=text.startsWith(start(lang)+'\n')
  requireMail(compact||/^【(?:异时来电|OTHERLINE )\d+\.\d+】\n/.test(text))
  const marker=(compact?close:end(lang))+sep(lang)
  const pos=text.indexOf(marker)
  requireMail(pos>0&&pos===text.lastIndexOf(marker))
  const pre=text.slice(0,pos)
  // Never reinterpret a private attachment, even if a note contains public markers.
  requireMail(!/\n【(?:正文完|END|私档|SAVE|旧摘要|LEGACY|来信|LETTER)】\n/.test(pre))
  const data=text.slice(pos+marker.length), split=data.indexOf('\n')
  requireMail(split>0)
  const credit=data.slice(0,split), body=data.slice(split+1)
  const draft=publicDraft(credit,body,lang)
  requireMail(draft.credit===credit&&draft.body===body.trim())
  const edition=unpackEdition(draft.body)
  if(edition)requireMail((edition.lang==='en')===(lang==='en'))
  return {lang,draft}
}

export function compactLetter(full) {
  const {lang,draft}=readPublicMail(full)
  // Offline reprints use the installed reader, never the uploaded instructions.
  if(full.startsWith(start(lang)))return letter(readers[lang],draft,lang)
  const offset=full.indexOf('\n'+start(lang)+'\n')
  const last=full.indexOf(close+'\n',offset)
  requireMail(offset>0&&last>offset)
  const launcher=full.slice(offset+1,last+close.length)
  return letter(launcher,draft,lang)
}

export function drawMail(canvas,full,options) {
  const compact=compactLetter(full)
  const {draft,lang}=readPublicMail(compact)
  const {quote}=publicDraft(draft.alias,draft.body,lang,options?.quote||'')
  const edition=unpackEdition(draft.body)
  const label={...options,alias:draft.alias,quote:edition?.kind==='challenge'?'':quote,lang:edition?.lang||lang,edition}
  // Keep the original single-code design. A long story can use the older
  // four-tile layout, still carrying the same compact reader and complete draft.
  let grid
  try{grid=mailMatrix(compact)}
  catch(error){
    if(!(error instanceof RangeError))throw error
    drawCard(canvas,encodePacket(compact),{...label,kind:'story'})
    return compact
  }
  drawPostcard(canvas,grid,label)
  return compact
}

// Each image has one known QR region. Sample the center of every module
// even after scaling. Try a normal QR scan for cards drawn by another host.
export function readMailImage(canvas) {
  const {width:w,height:h}=canvas
  requireMail(Math.min(w,h)>=240&&Math.max(w,h)<=8192&&w*h<=24000000)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const {width,height,x,y,side}=POSTCARD
  const sx=w/width,sy=h/height,left=Math.floor(x*sx),top=Math.floor(y*sy)
  const crop=ctx.getImageData(left,top,Math.ceil(side*sx),Math.ceil(side*sy))
  const {data}=crop
  function decode(code) {
    const value=unpackMailCode(code)
    requireMail(value.startsWith(start(langOf(value))+'\n'))
    readPublicMail(value)
    return value
  }
  for(let n=177;n>=21;n-=4){
    const scale=Math.floor(side/(n+8)),pad=Math.floor((side-scale*n)/2)
    function bit(i,j){
      const u=Math.floor((x+pad+scale*(i+.5))*sx)-left
      const v=Math.floor((y+pad+scale*(j+.5))*sy)-top
      const k=4*(v*crop.width+u)
      return data[k+3]>127&&3*data[k]+6*data[k+1]+data[k+2]<1280
    }
    let errors=0
    for(let j=0;j<7;j++)for(let i=0;i<7;i++)
      if(bit(i,j)!==(Math.max(Math.abs(i-3),Math.abs(j-3))!==2))errors++
    if(errors>6)continue
    const grid=new Uint8ClampedArray(n*n)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)grid[j*n+i]=Number(bit(i,j))
    try{return decode(readMailBits(grid,n))}catch{}
  }
  try{return decode(findMailCode(crop))}catch{}
  // Legacy public cards, tickets and saves have four tiles. Accept only letters.
  try{const t=decodePacket(canvas); readPublicMail(t); return t}catch{}
  if(w*h<=6000000)return decode(findMailCode(ctx.getImageData(0,0,w,h)))
  throw Error('Unrecognized image')
}

export async function mailFile(file){
  requireMail(file&&file.size>0&&file.size<=12000000)
  const bytes=new Uint8Array(await file.arrayBuffer())
  if((bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)||(bytes[0]===255&&bytes[1]===216)){
    const im=await createImageBitmap(file)
    const c=document.createElement('canvas')
    try{
      requireMail(im.width*im.height<=24000000&&Math.max(im.width,im.height)<=8192)
      c.width=im.width;c.height=im.height
      c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0)
      return readMailImage(c)
    }finally{im.close();c.width=c.height=0}
  }
  requireMail(bytes.length<=262144)
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  return text.startsWith('MA1:')?unpackMailCode(text.trim()):text
}

export async function storyPNG(full,options) {
  const canvas=document.createElement('canvas')
  let compact,file
  try{
    compact=drawMail(canvas,full,options)
    file=await new Promise(r=>canvas.toBlob(r,'image/png'))
  }finally{
    // Release the drawing surface before allocating the roundtrip decoder on mobile.
    canvas.width=canvas.height=0
  }
  requireMail(file&&await mailFile(file)===compact)
  return file
}

// Check the exact UTF-8 edition, including the body between the two markers.
export async function verifiedRules(text,hash){
  const bytes=new TextEncoder().encode(text)
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  requireMail(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')===hash)
  return text
}

// Never fetch a URL from a letter. The page supplies the official hash,
// the in-flight edition check and the fixed, same-origin recovery path.
export async function resolveMail(raw,{lang,hash,readRules,loadGame,loadSnapshot,localOnly=false}){
  const parsed=readPublicMail(raw), draft=parsed.draft
  const format=unpackEdition(draft.body)
  // A localized card travels independently. Reprints keep the original reader locale.
  if(format && (format.lang==='en')!==(lang==='en')){
    const target=format.lang==='en'?'en':'zh'
    return {draft,full:false,packet:letter(readers[target],draft,target)}
  }
  const wrap=(rules,full)=>({draft,full,packet:letter(rules,draft,lang)})
  if(localOnly){
    const reprint=format?draft:{...draft,body:'〔OL23 · hk · letter〕\n'+draft.body}
    return {draft,full:false,packet:letter(readers[lang],reprint,lang)}
  }
  if(parsed.lang===lang&&!raw.startsWith(start(lang))){
    const text=raw.replace(/\r\n?/g,'\n')
    const attached=text.slice(0,text.indexOf(end(lang)+sep(lang))+end(lang).length)
    try{return wrap(await verifiedRules(attached,hash),true)}catch{}
  }
  try{
    if(!readRules())await loadGame()
    const rules=readRules()
    if(rules)return wrap(await verifiedRules(rules,hash),true)
  }catch{}
  try{return wrap(await verifiedRules(await loadSnapshot(),hash),true)}
  catch{return wrap(readers[lang],false)}
}

export function initMail(options){
  const {lang,version,link,release,show}=options
  const $=id=>document.getElementById(id)
  const tr=words(options.locale||lang)
  const t=(a,b,h=a)=>tr(a,h,b)
  let serial=0, current=null
  const pick=$('mailFile'),make=$('reissueMail')
  function clear(){
    serial++
    current=null
    pick.value=''
    $('mailReview').hidden=true
    make.disabled=true
    release('mailLinks')
    for(const id of ['mailName','mailStory','mailStatus','mailImageStatus'])show(id)
  }
  function open(){if(location.hash==='#receive')$('receive').open=true}
  window.addEventListener('hashchange',open)
  window.addEventListener('pagehide',clear)
  $('clearMail').onclick=clear
  open()
  // The page language selects the trusted wrapper. The credit and story
  // retain their original spelling. Anonymous credits stay anonymous.
  function present(draft){
    const page=$('mailStory'),format=unpackEdition(draft.body)
    if(format?.kind!=='challenge'){show('mailStory',format?.body??draft.body);return}
    const q=document.createElement('p')
    q.textContent=format.question
    const buttons=document.createElement('div')
    buttons.className='links'
    const result=document.createElement('div')
    result.setAttribute('role','status')
    for(const key of ['A','B']){
      const button=document.createElement('button')
      button.type='button';button.textContent=key+'  '+format[key.toLowerCase()]
      button.onclick=()=>{
        const verdict=format.answer==='?'?tr('你的选择','你的選擇','You picked')+' '+key:
          (key===format.answer?tr('猜对了','猜對了','Exactly'):tr('信里选的是','信裏選的是','The sender chose'))+' '+format.answer
        result.textContent=verdict+(format.body?'\n\n'+format.body:'')
        for(const b of buttons.children)b.disabled=true
      }
      buttons.append(button)
    }
    page.replaceChildren(q,buttons,result)
  }
  function ready(result){
    current=result
    release('mailLinks')
    show('mailImageStatus')
    make.disabled=false
    show('mailStatus',result.full
      ? t('已在本机拆信。','Letter opened on this device.','已在本機拆信。')
      : t('已在本机拆信。暂未取得完整版，新卡会在拆信时重试。','Opened on this device. The full game is unavailable here. The new card will retry in chat.','已在本機拆信。補印卡會在 AI 對話內載入相應語言的規則。'))
  }
  pick.onchange=async()=>{
    const file=pick.files?.[0]
    if(!file)return
    clear()
    const n=serial
    show('mailStatus',t('正在本机拆信…','Opening on this device…','正在本機拆信…'))
    try{
      const raw=await mailFile(file)
      if(n!==serial)return
      const result=await resolveMail(raw,options)
      const {draft}=result
      if(n!==serial)return
      show('mailName',draft.alias||t('匿名','Anonymous'))
      present(draft)
      $('mailReview').hidden=false
      ready(result)
      $('mailName').focus()
    }catch{
      if(n===serial)show('mailStatus',t('未读到完整来信。请选择分享卡原图或旧版来信 TXT，私人存档请用存档入口。','Select an original public story PNG or a legacy letter TXT. Use the save tool for private files.','請選取互動卡 PNG 原圖或舊版來信 TXT。私人存檔請在通訊錄開啟。'),true)
    }
  }
  make.onclick=async()=>{
    const selected=current
    if(!selected||make.disabled)return
    make.disabled=true
    release('mailLinks')
    show('mailImageStatus',t('正在核对新图…','Checking the new image…','正在核對新圖…'))
    try{
      const image=await storyPNG(selected.packet,{lang,version})
      if(current!==selected)return
      link('mailLinks',image,t('保存分享卡 PNG','Download card PNG','儲存互動卡 PNG'),'Letter.png',true)
      show('mailImageStatus',t('已核对署名和完整原文。把新图发到 AI 新对话中拆信。','Credit and story verified. Send the new image in a fresh AI chat.','已核對署名和完整原文。把新圖傳到新的 AI 對話拆信。'))
    }catch{
      if(current===selected)show('mailImageStatus',t('未能核对图片，可能是来信过长。原件未变，仍可在这里读完整故事。','Could not verify the image. This story may be too long. The original is unchanged and the entire story is still available here.','未能核對圖片，可能是來信過長。原件不變，仍可在這裏讀完整故事。'),true)
    }finally{if(current===selected)make.disabled=false}
  }
  // A successful manual update can promote a previously opened lite letter.
  return rules=>{
    const kind=current&&unpackEdition(current.draft.body)
    if(current&&!current.full&&(!kind||(kind.lang==='en')===(lang==='en'))){
      const {draft}=current
      ready({draft,full:true,packet:letter(rules,draft,lang)})
    }
  }
}
