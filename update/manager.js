import {organize,manage} from './world.js?v=19.4en1'

const $=id=>document.getElementById(id)
function el(tag,text='',klass=''){
 const item=document.createElement(tag)
 if(klass)item.className=klass
 item.textContent=text
 return item
}
const panels=['chatList','timeline','archiveList']
const actions={pin:'置顶',unpin:'取消置顶',archive:'归档',wake:'唤醒'}
const status=(r,kind='')=>[kind,r.current?'当前聊天':'',r.unread?r.unread+'条未读':''].filter(Boolean).join(' · ')
function button(item,action,onClick){
 const btn=el('button',actions[action],'smallAction')
 btn.type='button'
 btn.dataset.action=action
 btn.setAttribute('aria-label',actions[action]+' '+item.label)
 btn.onclick=()=>onClick(item,action)
 return btn
}
function chat(item,kind,onClick){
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
 const flags=s=>s.lines.map(l=>Number(!!l.pinned)+2*Number(!!l.archived)).join('')
 function edit(row,op){
  if(!data)return
  try{
   const modified=manage(data,row.id,op)
   const dirty=flags(modified)!==flags(original)
   data=dirty?modified:original
   onEdit(data,dirty)
   const label={wake:'已解除归档',archive:'已归档',pin:'已置顶',unpin:'已取消置顶'}[op]
   $('actionNote').textContent=label+' · '+row.label+(dirty?'。生成副本后生效。':'。已恢复原分组。')
   $('undoEdits').hidden=!dirty
   render()
  }catch(e){$('actionNote').textContent=e.message}
 }
 function render(){
  $('roster').replaceChildren()
  $('tree').replaceChildren()
  $('groupStatus').textContent=''
  $('all').hidden=true
  if(!data)return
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
  const add=(items,kind='')=>{for(const item of items)$('roster').append(chat(item,kind,edit))}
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
  $('actionNote').textContent='已恢复原分组。'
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
