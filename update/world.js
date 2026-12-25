// An update never advances a character or reads messages.
export const VERSION='19.4'
const end='\n【正文完】', own=(o,k)=>Object.hasOwn(o,k)
const obj=x=>x!==null && typeof x==='object' && !Array.isArray(x)
const str=x=>typeof x==='string' && !!x.trim()
const note=x=>x===null||typeof x==='string'
const list=x=>Array.isArray(x)&&x.every(t=>typeof t==='string')
const integer=x=>Number.isSafeInteger(x)
function must(ok,reason='存档不完整。请使用原图或完整导出文本。'){if(!ok)throw Error(reason)}
function timestamp(x){
 if(x===null)return true
 if(!str(x)||!/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(x)||!Number.isFinite(Date.parse(x)))return false
 return new Date(x.slice(0,10)+'T00:00Z').toISOString().slice(0,10)===x.slice(0,10)
}
function safe(o,depth=0){
 must(depth<48,'结构层数太多，请保留原件。')
 if(!o||typeof o!=='object'){if(typeof o==='number')must(Number.isFinite(o)&&(!Number.isInteger(o)||integer(o)));return}
 for(const key of Object.keys(o)){
  must(!['__proto__','constructor','prototype'].includes(key),'无法安全处理该存档。')
  safe(o[key],depth+1)
 }
}
// Build the graph only from explicit links. A contact without a branchId
// gets its own node even if another branch is named after that contact.
function timeline(s){
 const groups=new Map(),contacts=new Map()
 for(const [i,line] of s.lines.entries()){
  const key=line.branchId??i
  if(!groups.has(key))groups.set(key,{number:i+1,parent:null,label:'',members:[]})
  const group=groups.get(key)
  group.members.push(i+1)
  contacts.set(line.id,{number:i+1,group})
 }
 for(const line of s.lines){
  const {group}=contacts.get(line.id)
  if(line.parentId!=null){
   const source=contacts.get(line.parentId)
   must(source&&source.group!==group,'分岔来源不存在或指向同一条时间线。')
   must(group.parent===null||group.parent===source.number,'同一条时间线的分岔来源不一致。')
   group.parent=source.number
  }
  const label=line.forkLabel?.trim()
  if(label){
   must(!group.label||group.label===label,'同一条时间线的分岔名称不一致。')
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
   must(!path.has(node),'时间线的分岔来源形成循环。')
   path.add(node)
   node=node.parent===null?null:contacts.get(s.lines[node.parent-1].id).group
  }
  for(const part of path)done.add(part)
 }
 let invitation=null
 if(s.invite!=null){
  const t=s.invite
  must(obj(t)&&contacts.has(t.from)&&str(t.label),'分岔邀请不完整或来源不存在。')
  invitation={from:contacts.get(t.from).number,label:t.label.trim()}
 }
 return {branches:[...groups.values()],invitation}
}
function inspect(s){
 safe(s)
 must(obj(s)&&s.format==='OTHERLINE','需要《异时来电》的私人存档。')
 must((s.schema===1&&s.game==='19.0')||(s.schema===2&&['19.1','19.2','19.3',VERSION].includes(s.game)),'版本未知或与格式不符。请保留原件并检查更新。')
 must(str(s.id)&&integer(s.revision)&&s.revision>0&&timestamp(s.savedAt))
 must(obj(s.settings)&&['session','available'].includes(s.settings.memory)&&['story','free'].includes(s.settings.mode)&&typeof s.settings.hidden==='boolean')
 must(note(s.premise)&&note(s.player)&&list(s.open))
 must(Array.isArray(s.lines)&&s.lines.length>0)
 const ids=new Set(),events=new Set()
 for(const l of s.lines){
  must(obj(l)&&str(l.id)&&str(l.name)&&l.id!=='player'&&!ids.has(l.id),'联系人缺失或编号重复。')
  must(['nick','note'].every(k=>!own(l,k)||note(l[k]))&&(!own(l,'aliases')||list(l.aliases)),'联系人备注或别名格式不合法。')
  must(['pinned','archived'].every(k=>!own(l,k)||typeof l[k]==='boolean'),'联系人分组格式有误。')
  must(!l.archived||(!l.pinned&&l.id!==s.active),'当前聊天和置顶联系人不能处于归档状态。')
  must(['branchId','parentId'].every(k=>l[k]==null||str(l[k]))&&(!own(l,'forkLabel')||note(l.forkLabel)),'时间线标识或分岔名称格式有误。')
  ids.add(l.id)
  must(s.schema===1?!own(l,'clock'):!['year','skip','lastAt'].some(k=>own(l,k)),'时间记录冲突，原件未修改。')
  const c=s.schema===1?l:l.clock
  must(obj(c)&&(integer(c.year)||c.year===null)&&(c.skip===null||integer(c.skip)&&c.skip>=0),'时间记录缺失或不合法。')
  must(timestamp(c.lastAt)||(!own(c,'lastAt')&&s.game!==VERSION),'最后交谈时间不合法。')
  if(s.schema===2&&own(c,'estimated'))must(typeof c.estimated==='boolean'&&(!c.estimated||str(c.lastAt)),'时间估计标记不合法。')
  must(note(l.last)&&['facts','unknown','pending','unread'].every(k=>list(l[k])))
 }
 must(ids.has(s.active)&&(s.previous===null||ids.has(s.previous)),'找不到当前或上一个联系人。')
 ids.add('player')
 must(Array.isArray(s.events))
 for(const e of s.events){
  must(obj(e)&&str(e.id)&&!events.has(e.id)&&ids.has(e.from)&&ids.has(e.to)&&note(e.text)&&note(e.effect),'传话或事件引用不完整。')
  events.add(e.id)
 }
 return timeline(s)
}
export function validate(s){
 inspect(s)
 return s
}
function timeLabel(year){
 if(year===null)return '时间未知'
 if(year===0)return '今天'
 if(Math.abs(year)===1)return year>0?'明年今天':'去年今天'
 const n=Math.abs(year)
 return ('零一两三四五六七八九十'[n]??n)+(year>0?'年后':'年前')
}
function defaultLabel(year,ordinal){
 if(year===1&&ordinal===2)return '另一个我'
 const base=year===1?'明年的我':year===-1?'去年的我':year===null?'另一个我':timeLabel(year)+'的我'
 return ordinal===1?base:'又一个我'
}
function preview(line){
 const latest=line.unread.at(-1)
 const msg=str(latest)?latest:line.last
 if(!str(msg))return '暂无消息'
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
  const time=timeLabel(year)+(skip?' · +'+skip+'天':'')
  return {id:line.id,number:i+1,label,time,current:line.id===s.active,unread:line.unread.length,preview:preview(line)}
 })
 for(const row of rows){
  if(names.get(row.label)>1){
   do{row.label+='（'+row.number+'）'}while(names.has(row.label))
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
 must(timestamp(now),'请使用带时区的当前时间。')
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
 must(line,'找不到这位联系人。')
 switch(action){
  case 'pin':
   must(!line.archived,'请先唤醒这位联系人，再置顶。')
   line.pinned=true
   break
  case 'unpin':
   if(line.pinned)line.pinned=false
   break
  case 'archive':
   must(id!==next.active,'请先切换到其他联系人，再归档当前聊天。')
   if(line.pinned)line.pinned=false
   line.archived=true
   break
  case 'wake':
   if(line.archived)line.archived=false
   break
  default: throw Error('无法识别的联系人操作。')
 }
 return validate(next)
}
export function readSave(raw){
 const t=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim()
 must(t.length<=262144,'文本过大，请保留原件。')
 let data=t,version
 if(!t.startsWith('{')){
  if(/^OL1[｜|]/.test(t))throw Error('回执无法恢复时间线，请使用私人存档。')
  const n=t.indexOf(end)
  must(n>0,'需要私人原图或导出文本。旧版摘要请使用下方入口。')
  const tail=t.slice(n+end.length)
  must(tail,'这张主票用于开局，请改用个人通讯录存档。')
  must(!tail.startsWith('\n【来信】'),'这是公开分享卡，不能恢复私人进度。')
  must(tail.startsWith('\n【私档】\n'),'此文件没有完整私档。请检查文件类型。')
  version=t.match(/^【异时来电([\d.]+)】\n/)?.[1]
  must(version,'规则版本缺失。')
  data=tail.slice('\n【私档】\n'.length)
 }
 let s
 try{s=JSON.parse(data)}catch{throw Error('存档 JSON 无法解析，请重新导出。')}
 must(!version||s?.game===version,'规则与私档版本不匹配。')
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
 round.game=before.game;round.schema=before.schema
 for(const [i,l] of round.lines.entries()){
  const source=before.lines[i],c=l.clock
  const old=before.schema===1?source:source.clock
  if(old.lastAt==null){
   const anchor=contacted(source)?before.savedAt:null
   must(c.lastAt===anchor,'时间修复核对失败，请保留原件。')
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
 must(stable(before)===stable(round),'迁移前后记录不一致，请保留原件。')
 return after
}
export function validRules(t){
 must(t.startsWith('【异时来电'+VERSION+'】\n')&&t.endsWith(end)&&t.indexOf(end)===t.length-end.length,'规则尚未同步。请刷新后再试。')
 return t
}
export function pack(rules,state){
 must(validate(state).game===VERSION)
 return validRules(rules)+'\n【私档】\n'+JSON.stringify(state)
}
export function legacy(rules,summary){
 const t=summary.trim()
 must(t&&t.length<=120000&&!/(?:^|\n)(?:【(?:正文完|来信|私档|旧摘要)】|OL1[｜|]|【异时来电[\d.]+】)/.test(t)&&!t.startsWith('{'),'请只粘贴旧分线摘要，回执、分享卡或完整文件不能放在这里。')
 return validRules(rules)+'\n【旧摘要】\n'+t
}
// Only a new save increments the revision. Preserve earlier anchors first.
export function checkpoint(input,now){
 must(input?.game===VERSION&&timestamp(now),'请检查版本与存档时间。')
 const s=upgrade(input)
 if(now!==null){
  const instant=Date.parse(now)
  must((s.savedAt===null||instant>=Date.parse(s.savedAt))&&s.lines.every(l=>!l.clock.lastAt||instant>=Date.parse(l.clock.lastAt)),'时钟早于已有记录，请核对时间。')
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
 const s=structuredClone(validate(input)),l=s.lines.find(x=>x.id===id)
 must(s.game===VERSION&&l&&timestamp(now)&&now!==null,'请提供当前版本、可用的当地时间与联系人。')
 must(!l.archived,'请先唤醒这位联系人。')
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
