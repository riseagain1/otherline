// The chat host narrates the game. These pure operations check, replay and
// transfer its room state. No clocks, network, platform tasks or DM writes.
export const hasRooms=s=>s.game==='27.0'||s.game==='27.1'||s.game==='27.2'
const own=(o,k)=>Object.hasOwn(o,k)
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const shape=(o,keys)=>object(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k))
const text=(s,n)=>typeof s==='string'&&s.trim()!==''&&Array.from(s).length<=n
const integer=Number.isSafeInteger
const sorted=(a,b)=>a.n-b.n
function check(ok){
 if(!ok)throw Error(globalThis.document?.documentElement?.lang?.startsWith('en')
  ?'Invalid group, clock or witness record. Keep the original save.'
  :'群聊、时间或知情记录不完整，请保留原档。')
}
const iso=t=>{
 if(typeof t!=='string'||!/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(t))return false
 return Number.isFinite(Date.parse(t))&&new Date(t.slice(0,10)+'T00:00Z').toISOString().slice(0,10)===t.slice(0,10)
}
const named=x=>typeof x==='string'&&!!x.trim()
export function checkRooms(data,ids){
 check(shape(data,['focus','list'])&&Array.isArray(data.list))
 const keys=new Set()
 for(const r of data.list){
  check(shape(r,['id','name','seq','at','members','recent','unread','memories','bonds','plans']))
  check(named(r.id)&&!keys.has(r.id)&&named(r.name)&&integer(r.seq)&&r.seq>=0&&r.seq<Number.MAX_SAFE_INTEGER)
  check(r.at===null||iso(r.at))
  keys.add(r.id)
  check(Array.isArray(r.members)&&r.members.length>=2)
  const joins=new Map()
  for(const m of r.members){
   check(shape(m,['id','join'])&&m.id!=='player'&&ids.has(m.id)&&!joins.has(m.id))
   check(integer(m.join)&&m.join>=1&&m.join<=r.seq+1)
   joins.set(m.id,m.join)
  }
  const present=(id,n)=>joins.has(id)&&joins.get(id)<=n
  const lines=new Map(),facts=new Map()
  for(const [kind,limit] of [['recent',24],['unread',4],['memories',Infinity]]){
   check(Array.isArray(r[kind])&&r[kind].length<=limit)
   let prior=0
   for(const row of r[kind]){
    check(shape(row,['n','by','who','text'])&&integer(row.n)&&row.n>prior&&row.n<=r.seq)
    prior=row.n
    check(text(row.text,kind==='memories'?160:500))
    check(Array.isArray(row.who)&&new Set(row.who).size===row.who.length&&row.who.every(id=>present(id,row.n)))
    check(row.by==='player'?kind!=='unread':row.who.includes(row.by))
    if(kind==='memories'){
     const line=lines.get(row.n)
     if(line)check(line.by===row.by&&line.who.length===row.who.length&&row.who.every(id=>line.who.includes(id)))
     facts.set(row.n,row)
    }else{
     check(!lines.has(row.n))
     lines.set(row.n,row)
    }
   }
  }
  for(const kind of ['bonds','plans']){
   check(Array.isArray(r[kind]))
   const unique=new Set()
   for(const edge of r[kind]){
    check(shape(edge,['from','to','n','text'])&&text(edge.text,96)&&edge.from!==edge.to)
    check(facts.get(edge.n)?.who.includes(edge.from)&&present(edge.to,edge.n))
    const k=kind==='plans'?edge.from:JSON.stringify([edge.from,edge.to])
    check(!unique.has(k))
    unique.add(k)
   }
  }
 }
 check(data.focus===null||keys.has(data.focus))
}
export function clearRoomTime(s,id=null){
 if(!hasRooms(s))return
 for(const r of s.extra?.rooms?.list??[]){
  if(id===null||r.members.some(m=>m.id===id))r.at=null
 }
}
function paused(s){
 return (s.extra?.calls?.mode??'local')!=='local'
}
function eligible(s){
 const blocked=new Set(s.extra?.calls?.blocked)
 return new Set(paused(s)?[]:s.lines.filter(l=>!l.archived&&!blocked.has(l.id)).map(l=>l.id))
}
function rooms(s){
 check(hasRooms(s))
 const data=object(s.extra)&&own(s.extra,'rooms')?s.extra.rooms:{focus:null,list:[]}
 checkRooms(data,new Set(s.lines.map(l=>l.id)))
 return data
}
function selected(s,id){
 const r=rooms(s).list.find(item=>item.id===id)
 check(r)
 return r
}
// A view is intentionally narrower than an export. A target does not
// automatically learn that someone else trusts them or has a plan for them.
export function perspective(s,id,member){
 const r=selected(s,id)
 check(eligible(s).has(member)&&r.members.some(m=>m.id===member))
 const known=a=>a.filter(item=>item.who.includes(member)).map(({n,by,text})=>({n,by,text}))
 return {lines:known([...r.recent,...r.unread].sort(sorted)),facts:known(r.memories),
  bonds:structuredClone(r.bonds.filter(e=>e.from===member)),plans:structuredClone(r.plans.filter(e=>e.from===member))}
}
export function roomStats(s){
 if(!hasRooms(s))return []
 const allowed=eligible(s)
 const data=rooms(s)
 return data.list.map((r,i)=>({number:i+1,focused:r.id===data.focus,
    members:r.members.length,available:r.members.filter(m=>allowed.has(m.id)).length,
    unread:r.unread.length,memories:r.memories.length}))
}
export function inviteRoom(s,ids){
 const data=rooms(s),available=eligible(s)
 check(Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>available.has(id)))
 const next=structuredClone(s)
 if(!object(next.extra))next.extra=own(next,'extra')?{legacyExtra:next.extra}:{}
 const group=next.extra.rooms??=structuredClone(data)
 if(group.focus!==null){
  const r=group.list.find(r=>r.id===group.focus)
  check(ids.length===1&&!r.members.some(m=>m.id===ids[0])&&r.members.some(m=>available.has(m.id)))
  r.members.push({id:ids[0],join:r.seq+1})
  r.at=null
 }else{
  check(ids.length>=2)
  const matched=group.list.filter(r=>r.members.length===ids.length&&r.members.every(m=>ids.includes(m.id)))
  check(matched.length<=1)
  if(matched.length)group.focus=matched[0].id
  else{
   let number=group.list.length+1
   while(group.list.some(r=>r.id==='g'+number))number++
   group.focus='g'+number
   group.list.push({id:group.focus,name:'G'+number,seq:0,at:null,members:ids.map(id=>({id,join:1})),
    recent:[],unread:[],memories:[],bonds:[],plans:[]})
  }
 }
 rooms(next)
 return next
}
export function focusRoom(s,id){
 const next=structuredClone(s)
 if(id!==null)selected(next,id)
 if(hasRooms(next)&&next.extra?.rooms)next.extra.rooms.focus=id
 return next
}
// Record a line already shown to the player. Reading a message and
// remembering it are separate actions. Neither writes a DM transcript.
export function postRoom(s,row){
 const next=structuredClone(s),r=selected(next,rooms(next).focus)
 const allowed=eligible(next)
 check(shape(row,['by','who','text'])&&Array.isArray(row.who))
 check(r.members.some(m=>allowed.has(m.id))&&row.who.every(id=>allowed.has(id)))
 r.recent.push({...structuredClone(row),n:++r.seq})
 r.recent=r.recent.slice(-24)
 rooms(next)
 return next
}
export function rememberRoom(s,n,summary,{bonds=[],plans=[]}={}){
 const next=structuredClone(s),r=selected(next,rooms(next).focus)
 const row=[...r.recent,...r.unread,...r.memories].find(x=>x.n===n)
 check(row&&Array.isArray(bonds)&&Array.isArray(plans))
 r.memories=r.memories.filter(x=>x.n!==n)
 r.memories.push({...structuredClone(row),text:summary})
 r.memories.sort(sorted)
 for(const [key,edges] of [['bonds',bonds],['plans',plans]]){
  for(const e of edges){
   check(shape(e,['from','to','text']))
   r[key]=r[key].filter(old=>old.from!==e.from||key==='bonds'&&old.to!==e.to)
   r[key].push({...e,n})
  }
 }
 rooms(next)
 return next
}
// Preview lives outside a save. The host must confirm the same review on
// the very next input. There is no cross-game lookup or command dispatch.
export function previewForward(s,to,n){
 const source=selected(s,rooms(s).focus),target=selected(s,to)
 const line=source.recent.find(x=>x.n===n)
 check(source!==target&&line&&!paused(s)&&target.members.some(m=>eligible(s).has(m.id)))
 return {gameId:s.id,from:source.id,to,n,by:line.by,text:line.text,
  destination:target.name,members:target.members.map(m=>m.id),revision:s.revision,
  sourceSeq:source.seq,targetSeq:target.seq}
}
export function forwardRoom(s,review,who,confirmed=false){
 check(confirmed===true&&object(review))
 const current=previewForward(s,review.to,review.n)
 check(JSON.stringify(current)===JSON.stringify(review))
 const next=postRoom(focusRoom(s,current.to),{by:'player',text:current.text,who})
 return focusRoom(next,current.from)
}
// Only an ordinary input in this exact room may consume an interval. Proposal
// contains story data, never the new player text or a scheduled message.
export function roomInput(s,{now=null,reportedMinutes=null,proposal=[]}={}){
 const next=structuredClone(s),r=selected(next,rooms(next).focus)
 check(now===null||iso(now))
 check(reportedMinutes===null||Number.isFinite(reportedMinutes)&&reportedMinutes>=0)
 check(Array.isArray(proposal)&&proposal.length<=4)
 const available=eligible(next)
 const difference=now&&r.at?(Date.parse(now)-Date.parse(r.at))/60000:null
 const gap=difference===null?reportedMinutes:
   difference<0||reportedMinutes!==null&&Math.abs(difference-reportedMinutes)>5?null:difference
 const canSpeak=id=>r.members.some(m=>m.id===id)&&available.has(id)
 const threads=r.plans.filter(p=>canSpeak(p.from)&&canSpeak(p.to))
 const ready=next.settings.mode==='story'&&threads.length>0&&r.seq>0&&!r.unread.length&&
    r.members.filter(m=>canSpeak(m.id)).length>=2&&gap!==null&&gap>=30
 // Ignore a clock rollback. Do not count the same open interval again.
 r.at=paused(next)||next.settings.mode!=='story'||difference!==null&&difference<0?null:now
 if(ready&&proposal.length){
  const participants=new Set(proposal.map(x=>x.by))
  check(participants.size<=2&&[...participants].every(canSpeak))
  const thread=threads.find(p=>participants.has(p.from)&&[...participants].every(id=>id===p.from||id===p.to))
  check(thread)
  // A later continuation needs new evidence, not another copy of this plan.
  r.plans=r.plans.filter(p=>p!==thread)
  for(const row of proposal){
   check(shape(row,['by','text','who'])&&Array.isArray(row.who)&&row.who.every(canSpeak))
   r.unread.push({...structuredClone(row),n:++r.seq})
  }
 }
 rooms(next)
 return {state:next,gap,ready}
}
export function showRoomHistory(s){
 const next=structuredClone(s),r=selected(next,rooms(next).focus)
 check(!paused(s))
 const displayed=r.unread.length?r.unread:r.recent
 const messages=displayed.map(({n,by,text})=>({n,by,text}))
 r.recent=[...r.recent,...r.unread].sort(sorted).slice(-24)
 r.unread=[]
 return {state:next,messages}
}
