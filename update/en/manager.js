import {roomStats} from '../rooms.js?v=27.2'
import {organize,manage,connectionSummary,disconnect,evolutionSummary} from '../world.js?v=27.2'

const $=id=>document.getElementById(id)
function el(tag,text='',klass=''){
 const item=document.createElement(tag)
 if(klass)item.className=klass
 item.textContent=text
 return item
}
const panels=['chatList','timeline','archiveList']
const actions={disconnect:'Disconnect in copy',pin:'Pin',unpin:'Unpin',archive:'Archive',wake:'Wake'}
const status=(r,kind='')=>[kind,r.current?'Current chat':'',r.unread?r.unread+' unread':''].filter(Boolean).join(' · ')
function button(item,action,onClick){
 const btn=el('button',actions[action],'smallAction')
 btn.type='button'
 btn.dataset.action=action
 btn.setAttribute('aria-label',actions[action]+' '+item.label)
 btn.onclick=()=>onClick(item,action)
 return btn
}
function chat(item,kind,onClick,calls){
 const row=el('div')
 row.dataset.number=item.number
 row.setAttribute('role','listitem')
 row.append(el('b',item.number+' · '+item.label),el('small',item.time),el('em',status(item,kind)),el('span',item.preview))
 const bar=el('div','','tools')
 if(kind==='Archived')bar.append(button(item,'wake',onClick))
 else{
  bar.append(button(item,kind==='Pinned'?'unpin':'pin',onClick))
  if(!item.current)bar.append(button(item,'archive',onClick))
 }
 if(calls.mode==='off'||calls.blocked.includes(item.number))bar.append(el('small','Disconnected'))
 else bar.append(button(item,'disconnect',onClick))
 row.append(bar)
 return row
}
function drawTree(view){
 const node=$('tree')
 const groups=new Map(),labels=new Map(),children=new Map()
 for(const group of view.branches)for(const item of group.members){
  groups.set(item.number,group.number)
  labels.set(item.number,item.label)
 }
 const kind=new Map()
 for(const [items,label] of [[view.pinned,'Pinned'],[view.sleeping,'Asleep'],[view.archived,'Archived']])
  for(const item of items)kind.set(item.number,label)
 for(const group of view.branches){
  const parent=groups.get(group.parent)??null
  if(!children.has(parent))children.set(parent,[])
  children.get(parent).push(group)
 }
 const roots=children.get(null)||[]
 const pending=roots.slice().reverse().map(branch=>({branch,level:0}))
 while(pending.length){
  const {branch:g,level}=pending.pop()
  const card=el('div','','branch tier'+Math.min(level,3))
  const source=g.parent?'Branched from '+g.parent+' · '+labels.get(g.parent):'Origin unrecorded'
  const title=[source,g.label].filter(Boolean).join(' · ')
  card.append(el('small',title))
  for(const item of g.members){
   const entry=el('div','','person')
   entry.append(el('b',item.number+' · '+item.label),el('small',item.time))
   const extra=status(item,kind.get(item.number))
   if(extra)entry.append(el('em',extra))
   card.append(entry)
  }
  node.append(card)
  for(const branch of (children.get(g.number)||[]).slice().reverse())pending.push({branch,level:level+1})
 }
 if(view.invitation){
  const {from,label}=view.invitation
  node.append(el('div','Pending invitation from '+from+' '+labels.get(from)+'\n'+label,'invite'))
 }
}
export function manager(onEdit){
 let data=null,original=null,panel='chatList',full=false,when=null
 const flags=s=>JSON.stringify([s.lines.map(l=>Number(!!l.pinned)+2*Number(!!l.archived)),s.game.startsWith('19.')?null:s.extra?.calls])
 function edit(row,op){
  if(!data)return
  try{
   const modified=op==='disconnect'?disconnect(data,row.id):manage(data,row.id,op)
   const dirty=flags(modified)!==flags(original)
   data=dirty?modified:original
   onEdit(data,dirty)
   const label={disconnect:'Disconnected in copy',wake:'Restored',archive:'Archived',pin:'Pinned',unpin:'Unpinned'}[op]
   $('actionNote').textContent=label+' '+row.label+(dirty?'. Create a copy to keep your changes.':'. Original settings restored.')
   $('undoEdits').hidden=!dirty
   render()
  }catch(e){$('actionNote').textContent=e.message}
 }
 $('disconnectAll').onclick=()=>edit({id:null,label:'All contacts'},'disconnect')
 function render(){
  $('roster').replaceChildren()
  $('tree').replaceChildren()
  $('groupStatus').textContent=''
  $('roomSummary').hidden=true
  $('roomSummary').textContent=''
  $('all').hidden=true
  if(!data){
   $('identitySummary').hidden=true
   $('identitySummary').textContent=$('callSummary').textContent=$('callReview').textContent=''
   $('callReview').hidden=true
   return
  }
  const identity=evolutionSummary(data)
  const rs=roomStats(data)
  $('roomSummary').hidden=!rs.length
  if(rs.length)$('roomSummary').textContent='Rooms · '+rs.length+' · '+rs.reduce((n,r)=>n+r.unread,0)+' unread · '+rs.reduce((n,r)=>n+r.memories,0)+' memories'
  $('identitySummary').hidden=!identity.bytes
  $('identitySummary').textContent=identity.bytes?'Contacts with personality notes · '+identity.contacts+' · '+identity.bytes+' bytes before compression':''
  const calls=connectionSummary(data)
  const n=calls.waiting.length,b=calls.blocked
  $('callReview').hidden=!calls.review
  $('callReview').textContent=calls.review?'An earlier notification may still be active. Check ChatGPT Scheduled. This page cannot cancel or re-create a task.':''
  $('callSummary').textContent=({local:'In-game only',paused:'Paused',off:'All disconnected'})[calls.mode]+(b.length?' · Blocked #'+b.join(', #'):'')+(n?' · Contacts with pending calls or messages: '+n:'')
  $('disconnectAll').disabled=calls.mode==='off'
  const view=organize(data,when)
  const {pinned,active,more,sleeping,archived}=view
  for(const name of panels)$(name).setAttribute('aria-pressed',String(name===panel))
  const tree=panel==='timeline'
  $('tree').hidden=!tree
  $('roster').hidden=tree
  $('archiveList').textContent='Archived'+(archived.length?' '+archived.length:'')
  const summary=(rows,type)=>rows.length?rows.length+' '+type+(rows.some(r=>r.unread)?' ('+rows.reduce((s,r)=>s+r.unread,0)+' unread)':''):''
  if(tree){
   $('groupStatus').textContent='Each group represents one life across time. Links appear only where your save records a connection.'
   drawTree(view)
   return
  }
  const add=(items,kind='')=>{for(const item of items)$('roster').append(chat(item,kind,edit,calls))}
  if(panel==='archiveList'){
   $('groupStatus').textContent=archived.length?'Wake a contact to use their original number again. Unread messages stay intact.':'No archived contacts yet.'
   add(archived,'Archived')
   return
  }
  add(pinned,'Pinned')
  add(active)
  if(full){add(more);add(sleeping,'Asleep')}
  $('groupStatus').textContent=[summary(pinned,'pinned'),summary(active,'recent'),summary(more,'more'),summary(sleeping,'asleep'),summary(archived,'archived')].filter(Boolean).join(' · ')
  $('all').hidden=!(sleeping.length+more.length)
  $('all').textContent=full?'Show fewer':'Show '+(sleeping.length+more.length)+' more'
 }
 for(const name of panels)$(name).onclick=()=>{panel=name;render()}
 $('all').onclick=()=>{full=!full;render()}
 $('undoEdits').onclick=()=>{
  data=original
  $('undoEdits').hidden=true
  $('actionNote').textContent='Original settings restored.'
  onEdit(data,false)
  render()
 }
 return input=>{
  original=data=input
  panel='chatList';full=false;when=new Date().toISOString()
  $('archiveList').textContent='Archived'
  $('contacts').open=false
  $('contacts').hidden=!data
  $('undoEdits').hidden=true
  $('actionNote').textContent=''
  render()
 }
}
