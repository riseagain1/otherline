import {roomStats} from './rooms.js?v=27.1'
import {organize,manage,connectionSummary,disconnect,evolutionSummary} from './world.js?v=27.1'

const $=id=>document.getElementById(id)
function el(tag,text='',klass=''){
 const item=document.createElement(tag)
 if(klass)item.className=klass
 item.textContent=text
 return item
}
const panels=['chatList','timeline','archiveList']
const actions={disconnect:'副本中断联',pin:'置顶',unpin:'取消置顶',archive:'归档',wake:'唤醒'}
const status=(r,kind='')=>[kind,r.current?'当前聊天':'',r.unread?r.unread+'条未读':''].filter(Boolean).join(' · ')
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
 row.append(el('b',item.number+'　'+item.label),el('small',item.time),el('em',status(item,kind)),el('span',item.preview))
 const bar=el('div','','tools')
 if(kind==='已归档')bar.append(button(item,'wake',onClick))
 else{
  bar.append(button(item,kind==='置顶'?'unpin':'pin',onClick))
  if(!item.current)bar.append(button(item,'archive',onClick))
 }
 if(calls.mode==='off'||calls.blocked.includes(item.number))bar.append(el('small','已断联'))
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
 for(const [items,label] of [[view.pinned,'置顶'],[view.sleeping,'休眠'],[view.archived,'已归档']])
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
  const source=g.parent?'从 '+g.parent+' '+labels.get(g.parent)+' 分出':'来源未记录'
  const title=[source,g.label].filter(Boolean).join(' · ')
  card.append(el('small',title))
  for(const item of g.members){
   const entry=el('div','','person')
   entry.append(el('b',item.number+'　'+item.label),el('small',item.time))
   const extra=status(item,kind.get(item.number))
   if(extra)entry.append(el('em',extra))
   card.append(entry)
  }
  node.append(card)
  for(const branch of (children.get(g.number)||[]).slice().reverse())pending.push({branch,level:level+1})
 }
 if(view.invitation){
  const {from,label}=view.invitation
  node.append(el('div','待接邀请 · 来自 '+from+' '+labels.get(from)+'\n'+label,'invite'))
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
   const label={disconnect:'将于副本中断联',wake:'已解除归档',archive:'已归档',pin:'已置顶',unpin:'已取消置顶'}[op]
   $('actionNote').textContent=label+' · '+row.label+(dirty?'。生成副本后生效。':'。已恢复原设置。')
   $('undoEdits').hidden=!dirty
   render()
  }catch(e){$('actionNote').textContent=e.message}
 }
 $('disconnectAll').onclick=()=>edit({id:null,label:'所有联系人'},'disconnect')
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
  if(rs.length)$('roomSummary').textContent='群聊 · '+rs.length+' 个 · '+rs.reduce((n,r)=>n+r.unread,0)+' 条未读 · '+rs.reduce((n,r)=>n+r.memories,0)+' 条共同记忆'
  $('identitySummary').hidden=!identity.bytes
  $('identitySummary').textContent=identity.bytes?'人格记录 · 已记录 '+identity.contacts+' 位联系人 · 压缩前共 '+identity.bytes+' 字节':''
  const calls=connectionSummary(data)
  const n=calls.waiting.length,b=calls.blocked
  $('callReview').hidden=!calls.review
  $('callReview').textContent=calls.review?'旧通知可能仍有效，请到 ChatGPT 的 Scheduled 核对。本页无法取消或重建平台任务。':''
  $('callSummary').textContent=({local:'仅局内',paused:'已暂停',off:'全部断联'})[calls.mode]+(b.length?' · 已断联 '+b.join('、')+' 号':'')+(n?' · '+n+' 位有待办或留言':'')
  $('disconnectAll').disabled=calls.mode==='off'
  const view=organize(data,when)
  const {pinned,active,more,sleeping,archived}=view
  for(const name of panels)$(name).setAttribute('aria-pressed',String(name===panel))
  const tree=panel==='timeline'
  $('tree').hidden=!tree
  $('roster').hidden=tree
  $('archiveList').textContent='已归档'+(archived.length?' '+archived.length:'')
  const summary=(rows,type)=>rows.length?type+' '+rows.length+' 人'+(rows.some(r=>r.unread)?'（'+rows.reduce((s,r)=>s+r.unread,0)+' 条未读）':''):''
  if(tree){
   $('groupStatus').textContent='同一组是同一段人生的不同时点。这里只列已记录的关系。'
   drawTree(view)
   return
  }
  const add=(items,kind='')=>{for(const item of items)$('roster').append(chat(item,kind,edit,calls))}
  if(panel==='archiveList'){
   $('groupStatus').textContent=archived.length?'唤醒后可用原编号继续聊，未读会保留。':'还没有归档的联系人。'
   add(archived,'已归档')
   return
  }
  add(pinned,'置顶')
  add(active)
  if(full){add(more);add(sleeping,'休眠')}
  $('groupStatus').textContent=[summary(pinned,'置顶'),summary(active,'最近'),summary(more,'其他'),summary(sleeping,'休眠'),summary(archived,'归档')].filter(Boolean).join(' · ')
  $('all').hidden=!(sleeping.length+more.length)
  $('all').textContent=full?'收起':'展开其余 '+(sleeping.length+more.length)+' 人'
 }
 for(const name of panels)$(name).onclick=()=>{panel=name;render()}
 $('all').onclick=()=>{full=!full;render()}
 $('undoEdits').onclick=()=>{
  data=original
  $('undoEdits').hidden=true
  $('actionNote').textContent='已恢复原设置。'
  onEdit(data,false)
  render()
 }
 return input=>{
  original=data=input
  panel='chatList';full=false;when=new Date().toISOString()
  $('archiveList').textContent='已归档'
  $('contacts').open=false
  $('contacts').hidden=!data
  $('undoEdits').hidden=true
  $('actionNote').textContent=''
  render()
 }
}
