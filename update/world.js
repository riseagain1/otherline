import {hasRooms,checkRooms,clearRoomTime,focusRoom} from './rooms.js?v=27.2'
// An update never advances a character or reads messages.
export const VERSION='27.2'
// Only these early schema-2 releases and 19.0 allowed an omitted lastAt.
const earlySchema2=['19.1','19.2','19.3','19.4']
// A shared state model. The selected page sets the outgoing wrapper and UI only.
// Never translate a player's text, stored identifiers, facts or event log.
const english=globalThis.document?.documentElement?.lang?.split('-')[0]==='en'
const local=(zh,en)=>english?en:zh
const chinesePacket={header:'异时来电',end:'\n【正文完】',save:'\n【私档】\n',letter:'\n【来信】',legacy:'\n【旧摘要】\n'}
const englishPacket={header:'OTHERLINE ',end:'\n【END】',save:'\n【SAVE】\n',letter:'\n【LETTER】',legacy:'\n【LEGACY】\n'}
const output=english?englishPacket:chinesePacket
const own=(o,k)=>Object.hasOwn(o,k)
const obj=x=>x!==null && typeof x==='object' && !Array.isArray(x)
const str=x=>typeof x==='string' && !!x.trim()
const note=x=>x===null||typeof x==='string'
const list=x=>Array.isArray(x)&&x.every(t=>typeof t==='string')
const integer=x=>Number.isSafeInteger(x)
function must(ok,reason=local('存档不完整。请使用原图或完整导出文本。',"Incomplete save. Use the original image or the full text export.")){if(!ok)throw Error(reason)}
function timestamp(x){
 if(x===null)return true
 if(!str(x)||!/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(x)||!Number.isFinite(Date.parse(x)))return false
 return new Date(x.slice(0,10)+'T00:00Z').toISOString().slice(0,10)===x.slice(0,10)
}
function safe(o,depth=0){
 must(depth<48,local('结构层数太多，请保留原件。',"The save is nested too deeply. Keep the original file."))
 if(!o||typeof o!=='object'){if(typeof o==='number')must(Number.isFinite(o)&&(!Number.isInteger(o)||integer(o)));return}
 for(const key of Object.keys(o)){
  must(!['__proto__','constructor','prototype'].includes(key),local('无法安全处理该存档。',"This save cannot be opened safely."))
  safe(o[key],depth+1)
 }
}
// Build the graph only from explicit links. A contact without a branchId
// gets its own node even if another branch is named after that contact.
function timeline(s){
 const groups=new Map(),contacts=new Map()
 for(const [i,line] of s.lines.entries()){
  // Some chat exports serialize absent optional links as empty strings.
  // Keep the raw values on disk, but never merge those unrelated roots.
  const key=line.branchId||i
  if(!groups.has(key))groups.set(key,{number:i+1,parent:null,label:'',members:[]})
  const group=groups.get(key)
  group.members.push(i+1)
  contacts.set(line.id,{number:i+1,group})
 }
 for(const line of s.lines){
  const {group}=contacts.get(line.id)
  if(line.parentId!=null&&line.parentId!==''){
   const source=contacts.get(line.parentId)
   must(source&&source.group!==group,local('分岔来源不存在或指向同一条时间线。',"A fork points to a missing contact or to its own timeline."))
   must(group.parent===null||group.parent===source.number,local('同一条时间线的分岔来源不一致。',"The same timeline has conflicting origins."))
   group.parent=source.number
  }
  const label=line.forkLabel?.trim()
  if(label){
   must(!group.label||group.label===label,local('同一条时间线的分岔名称不一致。',"This timeline has conflicting fork names."))
   group.label=label
  }
 }
 // Iterative traversal also catches cycles created by grouping different years.
 const done=new Set()
 for(const group of groups.values()){
  if(done.has(group))continue
  const path=new Set()
  let node=group
  while(node&&!done.has(node)){
   must(!path.has(node),local('时间线的分岔来源形成循环。',"The timeline contains a circular link."))
   path.add(node)
   node=node.parent===null?null:contacts.get(s.lines[node.parent-1].id).group
  }
  for(const part of path)done.add(part)
 }
 let invitation=null
 if(s.invite!=null){
  const t=s.invite
  must(obj(t)&&contacts.has(t.from)&&str(t.label),local('分岔邀请不完整或来源不存在。',"An invitation is missing its topic or source."))
  invitation={from:contacts.get(t.from).number,label:t.label.trim()}
 }
 return {branches:[...groups.values()],invitation}
}
// A save contains story state only. Platform task handles, permissions and
// instructions have no representation in calls or self. Only a human-readable
// reminder to check Scheduled can travel with a private copy.
// Compare against the format boundary, not the latest patch, on later upgrades.
const supportsCalls=s=>!s.game.startsWith('19.')
const supportsEvolution=s=>supportsCalls(s)&&!s.game.startsWith('20.')
const fields=(v,keys)=>obj(v)&&Object.keys(v).every(k=>keys.includes(k))
// Beliefs, priorities, experiences, blind spots, speech habits, private
// memories and changes (each change and its cause share one string).
const evolutionLimits={b:5,p:3,x:5,f:2,v:3,m:5,c:3}
function checkEvolution(s){
 function countPoints(key,items,limit){
  const reason=local('人格记录 '+key+' 最多 '+limit+' 条，每条须为非空文本且不超过 64 个 Unicode 码点。请保留原档。',
   'Invalid personality data in '+key+'. Use up to '+limit+' nonblank strings of at most 64 Unicode code points each. Keep the original save.')
  must(Array.isArray(items)&&items.length<=limit,reason)
  let total=0
  for(const item of items){
   must(str(item),reason)
   const size=Array.from(item).length
   must(size<=64,reason)
   total+=size
  }
  return total
 }
 if(own(s,'origin'))must(countPoints('origin',s.origin,5)<=160,
  local('共同起点 origin 合计不能超过 160 个 Unicode 码点。请保留原档。','Shared origin exceeds 160 Unicode code points in total. Keep the original save.'))
 for(const line of s.lines){
  if(!own(line,'evo'))continue
  must(fields(line.evo,Object.keys(evolutionLimits)),
   local('人格记录 evo 只能包含 b、p、x、f、v、m、c。请保留原档。','Invalid personality record. Only b, p, x, f, v, m and c are allowed in evo. Keep the original save.'))
  let total=0
  for(const [key,items] of Object.entries(line.evo))total+=countPoints(key,items,evolutionLimits[key])
  must(total<=320,local('每位联系人的人格记录合计不能超过 320 个 Unicode 码点。请保留原档。',
   'Personality data exceeds 320 Unicode code points for one contact. Keep the original save.'))
 }
}
// Raw UTF-8 JSON cost only. Each parent already contains other fields, so
// the added comma replaces the two braces around a single-field object.
export function evolutionSummary(state){
 const s=validate(state)
 let contacts=0,bytes=0
 if(supportsEvolution(s)){
  const utf8=new TextEncoder()
  const cost=field=>utf8.encode(JSON.stringify(field)).byteLength-1
  if(own(s,'origin'))bytes+=cost({origin:s.origin})
  for(const line of s.lines){
   if(!own(line,'evo'))continue
   if(Object.values(line.evo).some(items=>items.length))contacts++
   bytes+=cost({evo:line.evo})
  }
 }
 return {contacts,bytes}
}
function checkConnections(s,contacts){
 for(const line of s.lines){
  if(!own(line,'self'))continue
  const role=line.self
  must(fields(role,['goal','limit','bond','reason'])&&Object.values(role).every(v=>typeof v==='string'),
   local('角色记录格式有误，请保留原档。','Invalid contact profile. Keep your original save.'))
 }
 if(!obj(s.extra)||!own(s.extra,'calls'))return
 const calls=s.extra.calls
 const reason=local('连接记录格式有误。存档不能携带平台任务或授权。','Invalid connection record. Saves cannot carry platform tasks or permissions.')
 must(fields(calls,['mode','blocked','asked','review','queue']),reason)
 const {mode='local',blocked=[],asked=false,review=false,queue=[]}=calls
 must(['local','paused','off'].includes(mode)&&typeof asked==='boolean'&&typeof review==='boolean'&&Array.isArray(queue),reason)
 must(list(blocked)&&new Set(blocked).size===blocked.length&&blocked.every(id=>contacts.has(id)),
  local('已断开联系人的编号缺失或重复。','A disconnected contact is missing or repeated.'))
 const seen=new Set(), linked=new Map()
 const counts=new Map(s.lines.map(l=>[l.id,l.unread.length]))
 for(const item of queue){
  must(fields(item,['id','line','why','at','kind','state','slot'])&&str(item.id)&&!seen.has(item.id)&&contacts.has(item.line),
   local('来电编号缺失、重复或指向不存在的联系人。','Missing or duplicate call ID, or unknown contact.'))
  must(str(item.why)&&timestamp(item.at)&&['promise','spark'].includes(item.kind)&&
   ['pending','unread','done','void'].includes(item.state),reason)
  if(own(item,'slot')){
   const used=linked.get(item.line)??new Set()
   must(item.state==='unread'&&integer(item.slot)&&item.slot>=0&&item.slot<counts.get(item.line)&&!used.has(item.slot),reason)
   used.add(item.slot)
   linked.set(item.line,used)
  }
  seen.add(item.id)
 }
}
// Expose original contact numbers only, never a name, private motive or text.
// This is a read-only inventory. A pending item does not mean a task exists.
export function connectionSummary(state){
 const s=validate(state)
 const calls=supportsCalls(s)?s.extra?.calls:undefined
 const mode=calls?.mode??'local'
 const blocked=new Set(calls?.blocked),waiting=new Set()
 for(const item of calls?.queue??[]){
  if(item.state==='pending'||item.state==='unread')waiting.add(item.line)
 }
 const summary={mode,paused:mode==='paused',blocked:[],waiting:[],review:calls?.review===true}
 for(const [i,l] of s.lines.entries()){
  if(blocked.has(l.id))summary.blocked.push(i+1)
  else if(mode==='local'&&!l.archived&&waiting.has(l.id))summary.waiting.push(i+1)
 }
 return summary
}
function retirePending(calls,lineId){
 for(const call of calls?.queue??[]){
  if((lineId===null||call.line===lineId)&&call.state==='pending')call.state='void'
 }
}
// Stage an offline copy. The caller stamps a new revision when downloading it.
// A disconnected copy cannot alter any existing task on the player's account.
export function disconnect(state,lineId=null){
 const copy=state?.game===VERSION?structuredClone(validate(state)):upgrade(state)
 must(lineId===null||copy.lines.some(l=>l.id===lineId),local('找不到这位联系人。','Contact not found.'))
 if(!own(copy,'extra'))copy.extra={}
 else if(!obj(copy.extra))copy.extra={legacyExtra:copy.extra}
 const calls=(copy.extra.calls??={})
 if(lineId===null){
  calls.mode='off'
  calls.asked=true
 }else{
  calls.blocked??=[]
  if(!calls.blocked.includes(lineId))calls.blocked.push(lineId)
 }
 retirePending(calls,lineId)
 clearRoomTime(copy,lineId)
 return validate(copy)
}
const supportsUpdatePrefs=s=>s.game==='26.1'||s.game==='26.2'||hasRooms(s)
const supportsReel=s=>s.game==='24.0'||s.game==='25.0'||s.game==='26.0'||supportsUpdatePrefs(s)
const supportsHint=s=>s.game==='23.0'||supportsReel(s)
// Bookmarks locate player turns in the current chat. A locator carries neither
// transcript nor approval, and must never be used as evidence after a reload.
function checkBookmarks(reel,ids){
 const invalid=local('片段标记有误。请保留原件。','Invalid highlight bookmark. Keep the original.')
 must(obj(reel)&&Object.keys(reel).every(k=>['through','marks'].includes(k)),invalid)
 must(integer(reel.through)&&reel.through>=0&&Array.isArray(reel.marks)&&reel.marks.length<=12,invalid)
 let last=0
 for(const item of reel.marks){
  must(obj(item)&&Object.keys(item).length===2&&ids.has(item.line)&&integer(item.turn)&&
    item.turn>last&&item.turn<=reel.through,invalid)
  last=item.turn
 }
}
// A private position is never a transcript or evidence that a quote was seen.
function checkKeeps(extra){
 const k=extra.keeps,through=extra.reel?.through??0
 const invalid=english?'Invalid bookmark or reminder. Keep the original.':
  globalThis.document?.documentElement?.lang==='zh-HK'?'收藏或提示記錄有誤，請保留原檔。':'收藏或提醒记录有误，请保留原档。'
 must(obj(k)&&Object.keys(k).length===3&&own(k,'turn')&&own(k,'at')&&own(k,'marks')&&
  (k.turn===null?k.at===null:integer(k.turn)&&k.turn>=0&&k.turn<=through&&timestamp(k.at))&&
  Array.isArray(k.marks)&&k.marks.length+(extra.reel?.marks.length??0)<=12,invalid)
 const seen=new Set()
 for(const m of k.marks){
  must(obj(m)&&Object.keys(m).length===3&&own(m,'room')&&own(m,'first')&&own(m,'last'),invalid)
  const room=extra.rooms?.list.find(r=>r.id===m.room),id=JSON.stringify([m.room,m.first,m.last])
  must(room&&integer(m.first)&&integer(m.last)&&m.first>=1&&m.first<=m.last&&m.last<=room.seq&&
   m.last-m.first<10&&!room.unread.some(x=>x.n>=m.first&&x.n<=m.last)&&!seen.has(id),invalid)
  seen.add(id)
 }
}
// Preferences travel only with the private save. Do not deserialize an offer,
// a URL, authorization, a schedule or an installed lobby from an attachment.
function validateUpdatePrefs(p){
 const err=local('更新提醒设置有误，请保留原件。','Invalid update preferences. Keep the original.')
 const version=v=>v===null||typeof v==='string'&&/^\d{1,9}\.\d{1,9}$/.test(v)
 must(obj(p)&&Object.keys(p).length===5&&typeof p.off==='boolean'&&
      version(p.skip)&&version(p.shown)&&timestamp(p.until)&&
      integer(p.count)&&p.count>=0&&p.count<=2&&
      (p.shown===null ? p.count===0&&p.until===null : p.count>0),err)
}
function inspect(s){
 safe(s)
 must(obj(s)&&s.format==='OTHERLINE',local('需要《异时来电》的私人存档。',"Select an OTHERLINE private save."))
 must((s.schema===1&&s.game==='19.0')||(s.schema===2&&[...earlySchema2,'19.5','19.6','19.7','19.8','19.9','19.10','19.11','19.12','19.13','19.14','19.15','20.0','21.0','22.0','22.1','23.0','24.0','25.0','26.0','26.1','26.2','27.0','27.1',VERSION].includes(s.game)),local('版本未知或与格式不符。请保留原件并检查更新。',"Unknown version or format. Keep the original and check for updates."))
 if(supportsUpdatePrefs(s)&&obj(s.extra)&&own(s.extra,'updatePrefs'))validateUpdatePrefs(s.extra.updatePrefs)
 if(supportsHint(s)&&obj(s.extra)&&own(s.extra,'shareHint'))
  must(typeof s.extra.shareHint==='boolean',local('分享提示状态有误。','Invalid sharing hint status.'))
 const allowMissingTime=s.schema===1||earlySchema2.includes(s.game)
 must(str(s.id)&&integer(s.revision)&&s.revision>0&&timestamp(s.savedAt))
 must(obj(s.settings)&&['session','available'].includes(s.settings.memory)&&['story','free'].includes(s.settings.mode)&&typeof s.settings.hidden==='boolean')
 must(note(s.premise)&&note(s.player)&&list(s.open))
 must(Array.isArray(s.lines)&&s.lines.length>0)
 const ids=new Set(),events=new Set()
 for(const l of s.lines){
  must(obj(l)&&str(l.id)&&str(l.name)&&l.id!=='player'&&!ids.has(l.id),local('联系人缺失或编号重复。',"A contact is missing or has a duplicate ID."))
  must(['nick','note'].every(k=>!own(l,k)||note(l[k]))&&(!own(l,'aliases')||list(l.aliases)),local('联系人备注或别名格式不合法。',"Invalid contact name or alias."))
  must(['pinned','archived'].every(k=>!own(l,k)||typeof l[k]==='boolean'),local('联系人分组格式有误。',"Invalid contact group."))
  must(!l.archived||(!l.pinned&&l.id!==s.active),local('当前聊天和置顶联系人不能处于归档状态。',"The current chat and pinned contacts cannot be archived."))
  must(['branchId','parentId'].every(k=>l[k]==null||l[k]===''||str(l[k]))&&(!own(l,'forkLabel')||note(l.forkLabel)),local('时间线标识或分岔名称格式有误。',"Invalid timeline ID or fork label."))
  ids.add(l.id)
  must(s.schema===1?!own(l,'clock'):!['year','skip','lastAt'].some(k=>own(l,k)),local('时间记录冲突，原件未修改。',"Conflicting clocks. Your original is untouched."))
  const c=s.schema===1?l:l.clock
  must(obj(c)&&(integer(c.year)||c.year===null)&&(c.skip===null||integer(c.skip)&&c.skip>=0),local('时间记录缺失或不合法。',"A clock is missing or invalid."))
  must(timestamp(c.lastAt)||(!own(c,'lastAt')&&allowMissingTime),local('最后交谈时间不合法。',"Invalid time of last contact."))
  if(s.schema===2&&own(c,'estimated'))must(typeof c.estimated==='boolean'&&(!c.estimated||str(c.lastAt)),local('时间估计标记不合法。',"Invalid estimated time."))
  must(note(l.last)&&['facts','unknown','pending','unread'].every(k=>list(l[k])))
 }
 must(ids.has(s.active)&&(s.previous===null||ids.has(s.previous)),local('找不到当前或上一个联系人。',"The current or previous contact is missing."))
 if(hasRooms(s)&&obj(s.extra)&&own(s.extra,'rooms'))checkRooms(s.extra.rooms,ids)
 if(supportsReel(s)&&obj(s.extra)&&own(s.extra,'reel'))checkBookmarks(s.extra.reel,ids)
 if((s.game==='27.1'||s.game===VERSION)&&obj(s.extra)&&own(s.extra,'keeps'))checkKeeps(s.extra)
 if(supportsCalls(s))checkConnections(s,ids)
 if(supportsEvolution(s))checkEvolution(s)
 ids.add('player')
 must(Array.isArray(s.events))
 for(const e of s.events){
  must(obj(e)&&str(e.id)&&!events.has(e.id)&&ids.has(e.from)&&ids.has(e.to)&&note(e.text)&&note(e.effect),local('传话或事件引用不完整。',"An event or relay has an invalid reference."))
  events.add(e.id)
 }
 return timeline(s)
}
export function validate(s){
 inspect(s)
 return s
}
function timeLabel(year){
 if(english){
  if(year===null)return 'Time unknown'
  if(!year)return 'Today'
  if(Math.abs(year)===1)return year>0?'Next year today':'Last year today'
  return year>0?'In '+year+' years':Math.abs(year)+' years ago'
 }
 if(year===null)return '时间未知'
 if(year===0)return '今天'
 if(Math.abs(year)===1)return year>0?'明年今天':'去年今天'
 const n=Math.abs(year)
 return ('零一两三四五六七八九十'[n]??n)+(year>0?'年后':'年前')
}
function defaultLabel(year,ordinal){
 if(english){
  if(year===1&&ordinal===2)return 'Another me'
  if(ordinal>1)return 'Another version of me'
  if(year===null)return 'Another me'
  if(Math.abs(year)===1)return year>0?'Me next year':'Me last year'
  return 'Me '+timeLabel(year).toLowerCase()
 }
 if(year===1&&ordinal===2)return '另一个我'
 const base=year===1?'明年的我':year===-1?'去年的我':year===null?'另一个我':timeLabel(year)+'的我'
 return ordinal===1?base:'又一个我'
}
function preview(line){
 const latest=line.unread.at(-1)
 const msg=str(latest)?latest:line.last
 if(!str(msg))return local('暂无消息','No messages yet')
 const chars=Array.from(msg.trim().split(/[\r\n]/,1)[0].trimEnd())
 return chars.length>26?chars.slice(0,25).join('')+'…':chars.join('')
}
// Creation order is permanent, including lines with explicit nicknames.
// Neither a preview nor a migration promotes a legacy location into a name.
function contactRows(s){
 const ordinals=new Map(),names=new Map()
 const rows=s.lines.map((line,i)=>{
  const {year,skip}=s.schema===1?line:line.clock
  const ordinal=(ordinals.get(year)??0)+1
  ordinals.set(year,ordinal)
  const label=line.nick?.trim()||line.note?.trim()||defaultLabel(year,ordinal)
  names.set(label,(names.get(label)??0)+1)
  const time=timeLabel(year)+(skip?' · +'+skip+local('天',skip===1?' day':' days'):'')
  return {id:line.id,number:i+1,label,time,current:line.id===s.active,unread:line.unread.length,preview:preview(line)}
 })
 for(const row of rows){
  if(names.get(row.label)>1){
   do{row.label+=local('（'+row.number+'）',' ('+row.number+')')}while(names.has(row.label))
   names.set(row.label,1)
  }
 }
 return rows
}
export function roster(state){
 return contactRows(validate(state))
}
// Caller supplies a real current instant. Without it, no contact is inferred
// to be asleep. Routing and grouping never modify a save or mark anything read.
export function organize(state,now=null){
 must(timestamp(now),local('请使用带时区的当前时间。',"Use a time with a time zone."))
 const {branches,invitation}=inspect(state),rows=contactRows(state)
 const pinned=[],active=[],sleeping=[],archived=[],times=[]
 const instant=now===null?null:Date.parse(now)
 for(const [i,line] of state.lines.entries()){
  const row=rows[i],clock=state.schema===1?line:line.clock
  const last=clock.lastAt&&!clock.estimated?Date.parse(clock.lastAt):null
  times[row.number]=last??-Infinity
  if(line.archived)archived.push(row)
  else if(line.pinned)pinned.push(row)
  else if(!row.current&&instant!==null&&last!==null&&instant-last>=7*86400000)sleeping.push(row)
  else active.push(row)
 }
 active.sort((a,b)=>b.current-a.current||times[b.number]-times[a.number]||a.number-b.number)
 const more=active.splice(5)
 for(const branch of branches)branch.members=branch.members.map(n=>rows[n-1])
 return {pinned,active,more,sleeping,archived,branches,invitation}
}
// Stage an edit on a copy. Creating a new revision or upgrading is separate.
export function manage(state,id,action){
 const next=structuredClone(validate(state)),line=next.lines.find(l=>l.id===id)
 must(line,local('找不到这位联系人。',"Contact not found."))
 switch(action){
  case 'pin':
   must(!line.archived,local('请先唤醒这位联系人，再置顶。',"Wake this contact before pinning."))
   line.pinned=true
   break
  case 'unpin':
   if(line.pinned)line.pinned=false
   break
  case 'archive':
   must(id!==next.active,local('请先切换到其他联系人，再归档当前聊天。',"Switch away before archiving the current chat."))
   if(line.pinned)line.pinned=false
   if(!line.archived)clearRoomTime(next,id)
   line.archived=true
   // The editor can retire a local invitation but cannot cancel a live task.
   // Keep any review warning, past results and unread messages intact.
   if(supportsCalls(next))retirePending(next.extra?.calls,id)
   break
  case 'wake':
   if(line.archived){clearRoomTime(next,id);line.archived=false}
   break
  default: throw Error(local('无法识别的联系人操作。',"Unknown contact action."))
 }
 return validate(next)
}
export function readSave(raw){
 let t=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim()
 must(t.length<=262144,local('文本过大，请保留原件。',"File too large. Keep the original file."))
 // Chat exports may wrap a single private JSON object in Markdown. Never
 // search for JSON inside a story, a broken packet or a mixed transcript.
 const standalone=t.replace(/^【(?:私档|SAVE)】[ \t]*\n/,'').trim()
 const fenced=/^```(?:json)?[ \t]*\n([\s\S]*)\n```$/i.exec(standalone)
 const plain=(fenced?fenced[1]:standalone).trim()
 if(plain.startsWith('{'))t=plain
 let data=t,version
 if(!t.startsWith('{')){
  if(/^(?:MA1:|【Muyan Arcade )/.test(t))throw Error(local('这是公开分享卡或大厅卡带。请到「拆信」打开故事，或选择私人存档续聊。',"This is a shared story or an arcade pass. Open a story under “Open a card” or choose a private save to resume."))
  if(/^OL1[ \t]*[｜|]/.test(t))throw Error(local('回执无法恢复时间线，请使用私人存档。',"A receipt cannot restore a game. Use a private save."))
  const packet=t.startsWith('【OTHERLINE ')?englishPacket:chinesePacket
  const n=t.indexOf(packet.end)
  must(n>0,local('需要私人原图或导出文本。旧版摘要请使用下方入口。',"Select a private save or use the old notes option below."))
  const tail=t.slice(n+packet.end.length)
  must(tail,local('这里没有私人进度，请选择个人通讯录存档。',"No private progress found. Select a private save to resume."))
  must(!tail.startsWith(packet.letter),local('这是公开分享卡，不能恢复私人进度。',"A shared story cannot restore private progress."))
  must(tail.startsWith(packet.save),local('此文件没有完整私档。请检查文件类型。',"Incomplete save. Check the file type."))
  version=t.match(/^【(?:异时来电|OTHERLINE )([\d.]+)】\n/)?.[1]
  must(version,local('规则版本缺失。',"Missing rule version."))
  data=tail.slice(packet.save.length)
 }
 let s
 try{s=JSON.parse(data)}catch{throw Error(local('存档 JSON 无法解析，请重新导出。',"Invalid save JSON. Try a fresh export."))}
 must(!version||s?.game===version,local('规则与私档版本不匹配。',"The rules and save versions do not match."))
 return validate(s)
}
const stable=o=>JSON.stringify(o,(_,x)=>obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
// last records an actual exchange. A pending notification alone is not a visit.
const contacted=l=>str(l.last)&&!l.unread.includes(l.last)
function fillMissing(s){
 for(const l of s.lines){
  const c=l.clock
  if(c.lastAt!=null)continue
  c.lastAt=null
  // A prior save is only a lower bound on absences, never an exact chat time.
  if(s.savedAt&&contacted(l)){
   c.lastAt=s.savedAt
   c.estimated=true
  }
 }
}
export function upgrade(input){
 const before=validate(input),after=structuredClone(before)
 // Preserve extensions from before each field was defined as uninterpreted
 // data, even if their shape matches the newer field exactly.
 const moved=[]
 function reserve(select,key,alias){
  const entry=select(after)
  if(!obj(entry)||!own(entry,key))return
  while(own(entry,alias))alias+='_'
  entry[alias]=entry[key]
  delete entry[key]
  moved.push({select,key,alias})
 }
 if(before.game!=='27.1'&&before.game!==VERSION)reserve(s=>s.extra,'keeps','legacyKeeps')
 if(!hasRooms(before))reserve(s=>s.extra,'rooms','legacyRooms')
 if(!supportsUpdatePrefs(before))reserve(s=>s.extra,'updatePrefs','legacyUpdatePrefs')
 if(!supportsHint(before))reserve(s=>s.extra,'shareHint','legacyShareHint')
 if(!supportsReel(before))reserve(s=>s.extra,'reel','legacyReel')
 if(!supportsCalls(before)){
  reserve(s=>s.extra,'calls','legacyCalls')
  after.lines.forEach((_,i)=>reserve(s=>s.lines[i],'self','legacySelf'))
 }
 if(!supportsEvolution(before)){
  reserve(s=>s,'origin','legacyOrigin')
  after.lines.forEach((_,i)=>reserve(s=>s.lines[i],'evo','legacyEvo'))
 }
 if(after.schema===1){
  for(const line of after.lines){
   const {year,skip,lastAt}=line
   line.clock={year,skip,lastAt}
   delete line.year;delete line.skip;delete line.lastAt
  }
  after.schema=2
 }
 after.game=VERSION
 fillMissing(after)
 validate(after)
 // Undo only the permitted changes, and compare all other data including extensions.
 const round=structuredClone(after)
 for(const {select,key,alias} of moved){
  const entry=select(round)
  entry[key]=entry[alias]
  delete entry[alias]
 }
 round.game=before.game;round.schema=before.schema
 for(const [i,l] of round.lines.entries()){
  const source=before.lines[i],c=l.clock
  const old=before.schema===1?source:source.clock
  if(old.lastAt==null){
   const anchor=contacted(source)?before.savedAt:null
   must(c.lastAt===anchor,local('时间修复核对失败，请保留原件。',"Clock repair failed. Keep your original."))
   if(anchor){
    must(c.estimated===true)
    if(before.schema===2&&own(old,'estimated'))c.estimated=old.estimated
    else delete c.estimated
   }
   if(own(old,'lastAt'))c.lastAt=null
   else delete c.lastAt
  }
  if(before.schema===1){Object.assign(l,c);delete l.clock}
 }
 must(stable(before)===stable(round),local('迁移前后记录不一致，请保留原件。',"Save verification failed. Keep your original."))
 return after
}
function language(lang) {
 if(lang===undefined)return output
 must(lang==='zh'||lang==='en')
 return lang==='zh'?chinesePacket:englishPacket
}
export function validRules(t,lang){
 const packet=language(lang)
 must(t.startsWith('【'+packet.header+VERSION+'】\n')&&t.endsWith(packet.end)&&t.indexOf(packet.end)===t.length-packet.end.length,local('规则尚未同步。请刷新后再试。',"The rules have not synced. Refresh and try again."))
 return t
}
// Keep just one audited loader line. Never copy the game or an input URL to a save.
export function readerHeader(rules,lang){
 const en=language(lang)===englishPacket
 const lines=validRules(rules,lang).split('\n')
 const matches=lines.filter(l=>l.startsWith(en?'PRIVATE SAVE.':'私人读档器。'))
 const line=matches[0]
 const urls=['https://muyan-play.mrdoom.chatgpt.site/001/load/'+(en?'en':'zh')+'/'+VERSION,
             'https://riseagain1.github.io/otherline/update/'+(en?'en/':'')+'v'+VERSION+'.txt',
             'https://riseagain1.github.io/MUYAN-ARCADE/'+(en?'?lang=en':'')+'#pass']
 const sections=en?['TEXT','CONTACTS','CHOICES','IDENTITY','CONNECTIONS','PRIVATE SAVES','CARDS']:['文字操作','联系人','分岔','人格演化','连接','私档','制图']
 must(matches.length===1&&line.includes('Muyan Arcade · 001 · v'+VERSION)&&
   stable(line.match(/https?:\/\/\S+/g))===stable(urls)&&sections.every(section=>lines.includes(section)),
   local('读档器和版本不匹配。请刷新后再试。','Save reader mismatch. Refresh and retry.'))
 return [lines[0],line,lines.at(-1)].join('\n')
}
export function pack(rules,state,lang){
 must(validate(state).game===VERSION)
 return readerHeader(rules,lang)+language(lang).save+JSON.stringify(state)
}
export function legacy(rules,summary,lang){
 const t=summary.trim()
 must(t&&t.length<=120000&&!/(?:^|\n)[ \t]*(?:MA1:|【Muyan Arcade |【(?:正文完|来信|私档|旧摘要|END|LETTER|SAVE|LEGACY)】|OL1[ \t]*[｜|]|【(?:异时来电|OTHERLINE )[\d.]+】)/.test(t)&&!t.startsWith('{'),local('请只粘贴旧分线摘要，回执、分享卡或完整文件不能放在这里。',"Paste old notes only. Exclude receipts, shared stories and full saves."))
 return readerHeader(rules,lang)+language(lang).legacy+t
}
// Only a new save increments the revision. Preserve earlier anchors first.
export function checkpoint(input,now){
 must(input?.game===VERSION&&timestamp(now),local('请检查版本与存档时间。',"Check the game version and save time."))
 const s=upgrade(input)
 if(now!==null){
  const instant=Date.parse(now)
  must((s.savedAt===null||instant>=Date.parse(s.savedAt))&&s.lines.every(l=>!l.clock.lastAt||instant>=Date.parse(l.clock.lastAt)),local('时钟早于已有记录，请核对时间。',"This time precedes an existing record. Check your clock."))
 }
 s.savedAt=now;s.revision++
 fillMissing(s)
 return validate(s)
}
// Calculate local days using the player's current offset, even if the old time is UTC.
function localDays(lastAt,now){
 const today=Date.parse(now.slice(0,10)+'T00:00:00'+now.match(/Z$|[+-]\d\d:\d\d$/)[0])
 return Math.max(0,Math.ceil((today-Date.parse(lastAt))/86400000))
}
export function visit(input,id,now,jump=false){
 const s=focusRoom(validate(input),null),l=s.lines.find(x=>x.id===id)
 must(s.game===VERSION&&l&&timestamp(now)&&now!==null,local('请提供当前版本、可用的当地时间与联系人。',"Use the current release, a valid time and a contact."))
 must(!l.archived,local('请先唤醒这位联系人。',"Wake this contact first."))
 const {lastAt}=l.clock
 const backwards=lastAt!==null&&Date.parse(now)<Date.parse(lastAt)
 const elapsed=lastAt===null||backwards?null:localDays(lastAt,now)
 const extra=jump&&!backwards?Math.max(0,3-(elapsed??0)):0
 if(extra)l.clock.skip=(l.clock.skip??0)+extra
 if(!backwards){
  l.clock.lastAt=now
  delete l.clock.estimated
 }
 if(s.active!==id){s.previous=s.active;s.active=id}
 return {state:validate(s),elapsed,extra}
}
