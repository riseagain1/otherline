// Public mail carries a reader and public data. A recipient always gets a
// fresh trusted rule set from this installation, never code from an upload.
import {readers} from './readers.js?v=19.10'
import {publicDraft,letter} from './share.js?v=19.10'
import {decodePacket,mailMatrix,unpackMailCode,readMailBits,findMailCode} from './codec.js?v=19.10'
import {drawPostcard,POSTCARD} from './postcard.js?v=19.10'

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
  return {lang,draft}
}

export function compactLetter(full) {
  const {lang,draft}=readPublicMail(full)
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
  drawPostcard(canvas,mailMatrix(compact),{...options,alias:draft.alias,quote,lang})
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
    try{
      requireMail(im.width*im.height<=24000000&&Math.max(im.width,im.height)<=8192)
      const c=document.createElement('canvas')
      c.width=im.width;c.height=im.height
      c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0)
      return readMailImage(c)
    }finally{im.close()}
  }
  requireMail(bytes.length<=262144)
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  return text.startsWith('MA1:')?unpackMailCode(text.trim()):text
}

export async function storyPNG(full,options) {
  const canvas=document.createElement('canvas')
  const compact=drawMail(canvas,full,options)
  const file=await new Promise(r=>canvas.toBlob(r,'image/png'))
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
export async function resolveMail(raw,{lang,hash,readRules,loadGame,loadSnapshot}){
  const parsed=readPublicMail(raw), draft=parsed.draft
  const wrap=(rules,full)=>({draft,full,packet:letter(rules,draft,lang)})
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
  const {lang,version,link,release,show,asText}=options
  const $=id=>document.getElementById(id)
  const t=(a,b)=>lang==='en'?b:a
  let serial=0, current=null
  const pick=$('mailFile'),fallback=$('mailFallback'),copy=$('copyMail')
  function clear(){
    serial++
    current=null
    pick.value=fallback.value=''
    $('mailReview').hidden=fallback.hidden=true
    copy.disabled=true
    release('mailLinks')
    for(const id of ['mailName','mailStory','mailStatus','mailCopyStatus'])show(id)
  }
  function open(){if(location.hash==='#receive')$('receive').open=true}
  window.addEventListener('hashchange',open)
  window.addEventListener('pagehide',clear)
  $('clearMail').onclick=clear
  open()
  // The page language selects the trusted wrapper. The credit and story
  // retain their original spelling. Anonymous credits stay anonymous.
  function ready(result){
    current=result
    const {full,packet}=result
    release('mailLinks')
    fallback.hidden=true
    fallback.value=''
    show('mailCopyStatus')
    const label=full?t('下载完整版来信 TXT','Download full letter TXT'):t('下载轻量来信 TXT','Download lightweight letter TXT')
    link('mailLinks',asText(packet),label,full?'Letter.txt':'Letter-Lite.txt',true)
    copy.textContent=full?t('复制来信和完整游戏','Copy letter and full game'):t('复制来信和启动器','Copy letter and launcher')
    copy.disabled=false
    show('mailStatus',full
      ? t('已拆信 · 完整版 v'+version+' 已核验。','Opened · Full v'+version+' verified.')
      : t('已拆信 · 轻量版。未取得可核验的完整版，启动器会在 AI 中重试。','Opened · Lite. The full game could not be verified. The launcher will retry in your AI chat.'))
  }
  pick.onchange=async()=>{
    const file=pick.files?.[0]
    if(!file)return
    clear()
    const n=serial
    show('mailStatus',t('正在本机拆信…','Opening on this device…'))
    try{
      const raw=await mailFile(file)
      if(n!==serial)return
      const result=await resolveMail(raw,options)
      const {draft}=result
      if(n!==serial)return
      show('mailName',draft.alias||t('匿名','Anonymous'))
      show('mailStory',draft.body)
      $('mailReview').hidden=false
      ready(result)
      $('mailName').focus()
    }catch{
      if(n===serial)show('mailStatus',t('未读到完整来信。请选择分享卡原图或配套 TXT，私人存档请用存档入口。','Select an original public story PNG or its full TXT. Use the save tool for private files.'),true)
    }
  }
  copy.onclick=async()=>{
    if(!current||copy.disabled)return
    const n=serial
    const {packet}=current
    fallback.value='';fallback.hidden=true
    try{
      await navigator.clipboard.writeText(packet)
      if(n===serial&&current?.packet===packet)show('mailCopyStatus',t('已复制。直接粘贴到新的 AI 对话即可。','Copied. Paste into a fresh AI chat.'))
    }catch{
      if(n!==serial||current?.packet!==packet)return
      fallback.hidden=false;fallback.value=packet
      fallback.focus();fallback.select()
      show('mailCopyStatus',t('请手动复制选中的完整文字。','Copy the selected text manually.'))
    }
  }
  // A successful manual update can promote a previously opened lite letter.
  return rules=>{
    if(current&&!current.full){
      const {draft}=current
      ready({draft,full:true,packet:letter(rules,draft,lang)})
    }
  }
}
