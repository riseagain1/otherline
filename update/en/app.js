import {initMail,storyPNG,verifiedRules} from '../mail.js?v=19.15'
import {initShare} from '../share.js?v=19.15'
import {manager} from './manager.js?v=19.15'
import {readSave,upgrade,legacy,validRules,VERSION} from '../world.js?v=19.15'
import {encodePacket,decodePacket} from '../codec.js?v=19.15'
import {saveImage,ticketPath} from '../saves.js?v=19.15'
import {drawCard} from '../art.js?v=19.15'

const $=id=>document.getElementById(id)
const urls=new Map()
let rules='',state=null,serial=0,edited=false
const hash='03cf0cb1747c44070af8228bcd3898ef6c1be3e4a1a8ab6124d90533a29b846e'
const countLabel=(n,noun)=>n+' '+noun+(n===1?'':'s')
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
 a.href=url;a.download='OTHERLINE-'+VERSION+'-EN-'+name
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
 $('build').textContent=current?(edited?'Create edited copy':'Create a copy'):'Upgrade a copy'
 show('progress',dirty?'Changes are pending on this page. Your original save is untouched.':current?'Current version · v'+VERSION:'Upgrade available · v'+state.game+' → v'+VERSION)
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
  if(!r.ok)throw Error('Unable to read the public file.')
  return await r.text()
 }finally{clearTimeout(timer)}
}
async function check(manual){
 $('check').disabled=true
 show('version','Checking…')
 try{
  const [meta,body]=await Promise.allSettled([publicText('../version.txt'),publicText('latest.txt')])
  if(body.status!=='fulfilled')throw Error('Rules unavailable.')
  const t=body.value
  if(!t.startsWith('【OTHERLINE '+VERSION+'】\n')){show('version','New version available. Refresh this page.',true);return}
  rules=validRules(await verifiedRules(t,hash))
  mailReady(rules)
  const confirmed=meta.status==='fulfilled'&&meta.value.trim()==='OTHERLINE '+VERSION
  show('version','v'+VERSION+(confirmed?(manual?' · Up to date':''):' · Unverified'),!confirmed)
  for(const id of ['pick','ticket','convert','previewStory'])$(id).disabled=false
 }catch{
  show('version',rules?'v'+VERSION+' · Check failed':'Couldn’t load the full rules. Try again.',true)
 }finally{$('check').disabled=false}
}
let loading
$('check').onclick=()=>{loading=check(true)}
const mailReady=initMail({
 lang:'en',version:VERSION,hash,readRules:()=>rules,loadGame:()=>loading,
 loadSnapshot:()=>publicText('v'+VERSION+'.txt'),link,release,show
})
loading=check(false)
async function readFile(file){
 if(file.size>12000000)throw Error('File too large. Choose the original image or full text export.')
 const bytes=new Uint8Array(await file.arrayBuffer())
 if((bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)||(bytes[0]===255&&bytes[1]===216)){
  let im
  try{im=await createImageBitmap(file)}
  catch{throw Error('Can’t read this image. Choose the original PNG or the full text export.')}
  try{
   const w=im.width,h=im.height
   if(w*h>24000000||Math.max(w,h)>8192)throw Error('Image too large. Choose the original save image.')
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0)
   try{return decodePacket(c)}
   catch{throw Error('Couldn’t read all four QR codes. Use the original, uncropped save image or the full text export.')}
  }finally{im.close()}
 }
 if(bytes.length>262144)throw Error('Choose the original save image or full text export.')
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
 catch{throw Error('Choose the original image or a UTF-8 text export.')}
}
$('pick').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const file=$('file').files[0]
 if(!file)return
 clear()
 const n=serial
 show('progress','Checking the save on this device…')
 try{
  const input=readSave(await readFile(file))
  if(n!==serial)return
  renderContacts(input)
  state=input
  const current=state.game===VERSION
  show('progress',current?'Already on v'+VERSION+'. You can create a new copy.':'Upgrade available · v'+state.game+' → v'+VERSION)
  show('stats',countLabel(state.lines.length,'contact')+' · '+countLabel(state.events.length,'event')+' · '+state.lines.reduce((v,l)=>v+l.unread.length,0)+' unread · Revision '+state.revision)
  const missing=state.lines.filter(l=>!(state.schema===1?l:l.clock).lastAt&&l.last?.trim()&&!l.unread.includes(l.last)).length
  show('repair',missing?(state.savedAt?'Last chat time missing for '+countLabel(missing,'contact')+'. We’ll use the original save time as an estimate until you chat again.':'Some chat times are unknown. They’ll stay blank until the next conversation.'):'')
  $('build').textContent=current?'Create a copy':'Upgrade a copy'
  $('review').hidden=false
 }catch(e){if(n===serial)show('progress',e.message,true)}
}
async function png(t,options){
 if(options.kind==='story')return storyPNG(t,options)
 const canvas=document.createElement('canvas')
 let grids
 try{grids=encodePacket(t)}
 catch{throw Error('This save won’t fit in a single image.')}
 try{drawCard(canvas,grids,{...options,lang:'en'})}
 catch{throw Error('Couldn’t create the image.')}
 const file=await new Promise(r=>canvas.toBlob(r,'image/png'))
 if(!file||await readFile(file)!==t)throw Error('Couldn’t verify the new image.')
 return file
}
$('build').onclick=async()=>{
 if(!state)return
 const n=serial
 $('build').disabled=true
 release('downloads');$('output').hidden=true
 show('progress','Checking every timeline…')
 try{
  const after=upgrade(state)
  if(edited){
   after.revision++
   after.savedAt=new Date().toISOString()
  }
  const {mode,image}=await saveImage(rules,after,'en',png)
  if(n!==serial)return
  const name='Save-r'+after.revision
  if(image)link('downloads',image,'Download save PNG',name+'.png',true)
  link('downloads',new Blob([JSON.stringify(after)],{type:'application/json'}),image?'JSON backup':'1. Save JSON',name+'.json',!image)
  // Versioned and on the same origin. No part of the save enters this URL.
  const ticket=document.createElement('a')
  ticket.href='../../'+ticketPath('en')
  ticket.download='OTHERLINE-'+VERSION+'-en-Ticket.png'
  ticket.textContent=image?'Matching ticket PNG':'2. Save matching ticket'
  if(!image)ticket.className='action'
  $('downloads').append(ticket)
  $('savePngHint').hidden=!image
  $('output').hidden=false
  const estimates=after.lines.filter(l=>l.clock.estimated===true).length
  show('repair',estimates?'Last chat time estimated for '+countLabel(estimates,'contact')+'. Each estimate will update when you next chat.':'')
  if(edited)$('actionNote').textContent='Your copy is ready. Download it to keep your changes.'
  const instructions={
   full:'Verified. Send only the save PNG in a new chat. It includes the rules.',
   compact:'Verified. All progress is in this PNG. Send it alone in a new chat. Only add the matching ticket if your AI cannot fetch the public rules.',
   backup:'The image did not fit or failed verification. Download both files and send them together in one message in a new chat.'
  }
  show('progress',instructions[mode],!image)
 }catch(e){if(n===serial)show('progress',e.message,true)}
 finally{$('build').disabled=false}
}
$('ticket').onclick=async()=>{
 $('ticket').disabled=true
 release('ticketOut')
 show('ticketOut','Creating and verifying your ticket…')
 try{
  const image=await png(rules,{kind:'ticket',version:VERSION})
  show('ticketOut')
  link('ticketOut',image,'Download ticket PNG','Ticket.png',true).click()
 }catch{show('ticketOut','Couldn’t verify the ticket. Refresh and try again.',true)}
 finally{$('ticket').disabled=false}
}
$('convert').onclick=async()=>{
 cancelNote()
 const n=noteRevision
 try{
  const packet=legacy(rules,$('summary').value)
  show('legacy','Processing your note…')
  const image=await png(packet,{kind:'save',version:VERSION}).catch(()=>null)
  if(n!==noteRevision)return
  if(!image)throw Error('The image is too large or could not be verified. Keep the complete original note.')
  show('legacy')
  link('legacy',image,'Download private PNG','Legacy.png',true)
 }catch(e){if(n===noteRevision)show('legacy',e.message,true)}
}

initShare({lang:'en',version:VERSION,readRules:()=>validRules(rules),png,link,release,show})
