import {initMail,storyPNG} from '../mail.js?v=19.7'
import {initShare} from '../share.js?v=19.7'
import {manager} from './manager.js?v=19.7'
import {readSave,upgrade,pack,legacy,validRules,VERSION} from '../world.js?v=19.7'
import {encodePacket,decodePacket} from '../codec.js?v=19.7'
import {drawCard} from '../art.js?v=19.7'

const $=id=>document.getElementById(id)
const urls=new Map()
let rules='',state=null,serial=0,edited=false
const hash='8fb10d49dee22081b21f950345e32e7db96a46ba1f76b81c6f095d13cae70609'
const utf8=new TextEncoder()
const countLabel=(n,noun)=>n+' '+noun+(n===1?'':'s')
const asText=t=>new Blob([t],{type:'text/plain;charset=utf-8'})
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
function wipe(){
 release('legacy');$('summary').value=''
}
$('wipe').onclick=wipe
$('summary').oninput=()=>release('legacy')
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
  const digest=await crypto.subtle.digest('SHA-256',utf8.encode(t))
  if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Incomplete rules.')
  rules=validRules(t)
 mailReady()
  const confirmed=meta.status==='fulfilled'&&meta.value.trim()==='OTHERLINE '+VERSION
  show('version','v'+VERSION+(confirmed?(manual?' · Up to date':''):' · Unverified'),!confirmed)
  for(const id of ['pick','ticket','convert','previewStory'])$(id).disabled=false
 }catch{
  show('version',rules?'v'+VERSION+' · Check failed':'Couldn’t load the full rules. Try again.',true)
 }finally{$('check').disabled=false}
}
$('check').onclick=()=>check(true)
const mailReady=initMail({lang:'en',version:VERSION,readRules:()=>validRules(rules),png,link,release,show,asText})
check(false)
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
  const packet=pack(rules,after)
  const name='Save-r'+after.revision
  let image,error
  try{image=await png(packet,{kind:'save',count:after.lines.length,revision:after.revision,version:VERSION})}
  catch(e){error=e.message}
  if(n!==serial)return
  if(image)link('downloads',image,'Download save image',name+'.png',true)
  link('downloads',asText(packet),'Full text export',name+'.txt',!image)
  link('downloads',new Blob([JSON.stringify(after)],{type:'application/json'}),'JSON backup',name+'.json')
  $('output').hidden=false
  const estimates=after.lines.filter(l=>l.clock.estimated===true).length
  show('repair',estimates?'Last chat time estimated for '+countLabel(estimates,'contact')+'. Each estimate will update when you next chat.':'')
  if(edited)$('actionNote').textContent='Your copy is ready. Download it to keep your changes.'
  show('progress',image?'Save image verified. Checked '+countLabel(after.lines.length,'contact')+' and all events.':error+' Download the full text export to keep every timeline.',!image)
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
 }catch{show('ticketOut','Couldn’t verify the ticket. Use the full prompt to start your game.',true)}
 finally{$('ticket').disabled=false}
}
$('convert').onclick=()=>{
 release('legacy')
 try{
  const t=legacy(rules,$('summary').value)
  link('legacy',asText(t),'Download file for review','Legacy.txt',true)
 }catch(e){show('legacy',e.message,true)}
}

initShare({lang:'en',version:VERSION,readRules:()=>validRules(rules),png,link,release,show,asText})
