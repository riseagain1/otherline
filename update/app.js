import {initMail,storyPNG,verifiedRules} from './mail.js?v=19.15'
import {initShare} from './share.js?v=19.15'
import {manager} from './manager.js?v=19.15'
import {readSave,upgrade,legacy,validRules,VERSION} from './world.js?v=19.15'
import {encodePacket,decodePacket} from './codec.js?v=19.15'
import {saveImage,ticketPath} from './saves.js?v=19.15'
import {drawCard} from './art.js?v=19.15'

const $=id=>document.getElementById(id)
const urls=new Map()
let rules='',state=null,serial=0,edited=false
const hash='e2ea1c40836a3d61b1f1b58909293a4726d2c44336c2824b1bbb2402deb4cac1'
function show(id,text='',error=false){
 const node=$(id)
 node.textContent=text
 node.classList.toggle('error',error)
}
function release(id){
 for(const url of urls.get(id)||[])URL.revokeObjectURL(url)
 urls.delete(id)
 $(id).replaceChildren()
}
function link(id,blob,label,name,primary=false){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 if(!urls.has(id))urls.set(id,[])
 urls.get(id).push(url)
 a.href=url;a.download='OTHERLINE-'+VERSION+'-'+name
 if(primary)a.className='action'
 a.textContent=label
 $(id).append(a)
 return a
}
const renderContacts=manager((next,dirty)=>{
 serial++
 state=next
 edited=dirty
 release('downloads')
 $('output').hidden=true
 $('build').disabled=false
 const current=state.game===VERSION
 $('build').textContent=current?(edited?'保存为新副本':'重新生成副本'):'确认升级并生成副本'
 show('progress',dirty?'分组更改仅保留在本页，原档未改动。':current?'当前为 V'+VERSION:'可以升级　V'+state.game+' → V'+VERSION)
})
function clear(){
 serial++;state=null;edited=false;renderContacts(null)
 $('build').disabled=false;show('repair')
 $('file').value=''
 $('review').hidden=$('output').hidden=true
 release('downloads');show('progress');show('stats')
}
$('clear').onclick=clear
let noteRevision=0
function cancelNote(){noteRevision++;release('legacy')}
function wipe(){
 cancelNote();$('summary').value=''
}
$('wipe').onclick=wipe
$('summary').oninput=cancelNote
window.addEventListener('pagehide',()=>{clear();wipe();release('ticketOut')})
// Fetch only fixed public files. Reading a private archive never starts a fetch.
async function publicText(filename){
 const abort=new AbortController()
 const timer=setTimeout(()=>abort.abort(),10000)
 try{
  const r=await fetch(filename,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:abort.signal})
  if(!r.ok)throw Error('暂时无法读取')
  return await r.text()
 }finally{clearTimeout(timer)}
}
async function check(manual){
 $('check').disabled=true
 show('version','核对中…')
 try{
  const [meta,body]=await Promise.allSettled([publicText('version.txt'),publicText('latest.txt')])
  if(body.status!=='fulfilled')throw Error('没有取得规则')
  const t=body.value
  if(!t.startsWith('【异时来电'+VERSION+'】\n')){show('version','版本有变，请刷新页面',true);return}
  rules=validRules(await verifiedRules(t,hash))
  mailReady(rules)
  const confirmed=meta.status==='fulfilled'&&meta.value.trim()==='OTHERLINE '+VERSION
  show('version','V'+VERSION+(confirmed?(manual?' · 已是最新':''):' · 版本未核实'),!confirmed)
  for(const id of ['pick','ticket','convert','previewStory'])$(id).disabled=false
 }catch{
  show('version',rules?'V'+VERSION+' · 检查失败':'暂未取得完整规则，请重试',true)
 }finally{$('check').disabled=false}
}
let loading
$('check').onclick=()=>{loading=check(true)}
const mailReady=initMail({
 lang:'zh',version:VERSION,hash,readRules:()=>rules,loadGame:()=>loading,
 loadSnapshot:()=>publicText('v'+VERSION+'.txt'),link,release,show
})
loading=check(false)
async function readFile(file){
 if(file.size>12000000)throw Error('文件太大。请用存档原图或完整导出文本。')
 const bytes=new Uint8Array(await file.arrayBuffer())
 if((bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)||(bytes[0]===255&&bytes[1]===216)){
  const im=await createImageBitmap(file)
  try{
   const w=im.width,h=im.height
   if(w*h>24000000||Math.max(w,h)>8192)throw Error('图片尺寸过大。请使用存档原图。')
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0)
   return decodePacket(c)
  }finally{im.close()}
 }
 if(bytes.length>262144)throw Error('请使用存档原图或完整导出文本。')
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
 catch{throw Error('文件无法识别，请选取存档原图或 UTF-8 文本。')}
}
$('pick').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const file=$('file').files[0]
 if(!file)return
 clear()
 const n=serial
 show('progress','正在本机检查存档…')
 try{
  const input=readSave(await readFile(file))
  if(n!==serial)return
  renderContacts(input)
  state=input
  const current=state.game===VERSION
  show('progress',current?'这份存档已经是 V'+VERSION+'，可以重新制图。':'可以升级　V'+state.game+' → V'+VERSION)
  show('stats',state.lines.length+' 位联系人　·　'+state.events.length+' 条事件　·　'+state.lines.reduce((v,l)=>v+l.unread.length,0)+' 条未读　·　修订 '+state.revision)
  const missing=state.lines.filter(l=>!(state.schema===1?l:l.clock).lastAt&&l.last?.trim()&&!l.unread.includes(l.last)).length
  show('repair',missing?(state.savedAt?missing+' 位联系人缺少聊天时间。生成副本时会暂用原存档时间估算，下次聊天再校准。':'原档没有足够的时间信息。保留空值，等下次对话重新计时。'):'')
  $('build').textContent=current?'重新生成副本':'确认升级并生成副本'
  $('review').hidden=false
 }catch(e){if(n===serial)show('progress',e.message,true)}
}
async function png(t,options){
 if(options.kind==='story')return storyPNG(t,options)
 const canvas=document.createElement('canvas')
 drawCard(canvas,encodePacket(t),options)
 const file=await new Promise(r=>canvas.toBlob(r,'image/png'))
 if(!file||await readFile(file)!==t)throw Error('制图回读失败。')
 return file
}
$('build').onclick=async()=>{
 if(!state)return
 const n=serial
 $('build').disabled=true
 release('downloads');$('output').hidden=true
 show('progress','正在核对每条时间线…')
 try{
  const after=upgrade(state)
  if(edited){
   after.revision++
   after.savedAt=new Date().toISOString()
  }
  const {mode,image}=await saveImage(rules,after,'zh',png)
  if(n!==serial)return
  const name='Save-r'+after.revision
  if(image)link('downloads',image,'保存存档原图',name+'.png',true)
  link('downloads',new Blob([JSON.stringify(after)],{type:'application/json'}),image?'备份 JSON':'1. 保存完整 JSON',name+'.json',!image)
  // Versioned and on the same origin. No part of the save enters this URL.
  const ticket=document.createElement('a')
  ticket.href='../'+ticketPath('zh')
  ticket.download='OTHERLINE-'+VERSION+'-zh-Ticket.png'
  ticket.textContent=image?'备用同版主票':'2. 保存同版主票'
  if(!image)ticket.className='action'
  $('downloads').append(ticket)
  $('savePngHint').hidden=!image
  $('output').hidden=false
  const estimates=after.lines.filter(l=>l.clock.estimated===true).length
  show('repair',estimates?estimates+' 位联系人使用估算时间。下次与该联系人聊天时，以真实消息时间为准。':'')
  if(edited)$('actionNote').textContent='已生成新副本，记得保存到设备。'
  const instructions={
   full:'已回读核对。存档图内含进度和规则。新对话只发存档原图，无需开机。',
   compact:'已回读核对，进度完整。新对话只发存档原图。若 AI 取不到同版公开规则，再补发备用主票。',
   backup:'存档超出单图容量或图像未通过校验。请保存下方两个文件，在新对话里用同一条消息发送。'
  }
  show('progress',instructions[mode],!image)
 }catch(e){if(n===serial)show('progress',e.message,true)}
 finally{$('build').disabled=false}
}
$('ticket').onclick=async()=>{
 $('ticket').disabled=true
 release('ticketOut')
 show('ticketOut','正在生成并核对主票…')
 try{
  const image=await png(rules,{kind:'ticket',version:VERSION})
  show('ticketOut')
  link('ticketOut',image,'下载完整主票 PNG','Ticket.png',true).click()
 }catch{show('ticketOut','未能核对主票图片，请刷新后再试。',true)}
 finally{$('ticket').disabled=false}
}
$('convert').onclick=async()=>{
 cancelNote()
 const n=noteRevision
 try{
  const packet=legacy(rules,$('summary').value)
  show('legacy','正在生成并回读旧摘要图…')
  const image=await png(packet,{kind:'save',version:VERSION}).catch(()=>null)
  if(n!==noteRevision)return
  if(!image)throw Error('旧摘要太长或图片核验失败，请保留完整原件。')
  show('legacy')
  link('legacy',image,'保存私人摘要图 PNG','Legacy.png',true)
 }catch(e){if(n===noteRevision)show('legacy',e.message,true)}
}

initShare({lang:'zh',version:VERSION,readRules:()=>validRules(rules),png,link,release,show})
