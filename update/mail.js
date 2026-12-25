// Public mail carries a reader and public data. A recipient always gets a
// fresh trusted rule set from this installation, never code from an upload.
import {publicDraft,letter} from './share.js?v=19.7'
import {decodePacket,mailMatrix,unpackMailCode,readMailBits,findMailCode} from './codec.js?v=19.7'
import {drawPostcard,POSTCARD} from './postcard.js?v=19.7'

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

export function initMail({lang,readRules,link,release,show,asText}){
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
  function ready(){
    if(!current)return
    try{
      const full=letter(readRules(),current,lang)
      release('mailLinks')
      link('mailLinks',asText(full),t('下载完整版来信 TXT','Download full letter TXT'),'Letter.txt',true)
      copy.disabled=false
      show('mailStatus',t('已拆信。把完整 TXT 单独发到 AI 新对话。/1 读信，/5 开新局，/大厅 看游戏。','Ready. Send the full TXT alone in a new AI chat. /1 reads, /5 starts fresh, /lobby opens the arcade.'))
    }catch{
      copy.disabled=true
      show('mailStatus',t('原文已在本机打开。暂未取得完整游戏，检查更新后可再复制。','Story opened locally. Check for updates to enable a full game copy.'),true)
    }
  }
  pick.onchange=async()=>{
    const file=pick.files?.[0]
    if(!file)return
    clear()
    const n=serial
    show('mailStatus',t('正在本机拆信…','Opening on this device…'))
    try{
      const {draft}=readPublicMail(await mailFile(file))
      if(n!==serial)return
      current=draft
      show('mailName',draft.alias||t('匿名','Anonymous'))
      show('mailStory',draft.body)
      $('mailReview').hidden=false
      ready()
      $('mailName').focus()
    }catch{
      if(n===serial)show('mailStatus',t('未读到完整来信。请选择分享卡原图或配套 TXT，私人存档请用存档入口。','Select an original public story PNG or its full TXT. Use the save tool for private files.'),true)
    }
  }
  copy.onclick=async()=>{
    if(!current||copy.disabled)return
    const n=serial
    const packet=letter(readRules(),current,lang)
    fallback.value='';fallback.hidden=true
    try{
      await navigator.clipboard.writeText(packet)
      if(n===serial)show('mailCopyStatus',t('已复制。直接粘贴到新的 AI 对话即可。','Copied. Paste into a fresh AI chat.'))
    }catch{
      if(n!==serial)return
      fallback.hidden=false;fallback.value=packet
      fallback.focus();fallback.select()
      show('mailCopyStatus',t('请手动复制选中的完整文字。','Copy the selected text manually.'))
    }
  }
  return ready
}
