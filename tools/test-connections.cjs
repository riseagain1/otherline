'use strict'
// Offline save semantics only. These tests must not contact a task service.
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
let api
before(async()=>{api=await import('../update/world.js')})

const when='2026-12-27T20:30:00+08:00'
const summary={mode:'local',paused:false,blocked:[],waiting:[],review:false}
function game(){
  function line(id,goal){
    return {id,name:'same name',nick:'same nickname',branchId:id,
      clock:{year:1,skip:0,lastAt:'2026-12-25T12:00:00Z'},facts:[],unknown:[],last:'...',pending:[],unread:[],
      self:{goal,limit:'No spoilers',bond:'The gate',reason:'Try the new ending'}}
  }
  return {format:'OTHERLINE',id:'game-A',schema:2,game:api.VERSION,revision:7,savedAt:null,
    active:'b',previous:'a',settings:{mode:'story',memory:'session',hidden:false},
    premise:'',player:'',open:[],lines:[line('a','Watch the visitors'),line('b','Fix the gate'),line('c','Wait')],
    events:[],extra:{keepsake:'Keep this field'}}
}
function calls(){
  const s=game()
  const call=(id,line,state)=>({id,line,state,why:'See how the game ends',kind:'promise',at:when})
  s.lines[1].unread.push('It works now.')
  s.extra.calls={mode:'local',blocked:['c'],asked:true,review:true,queue:[
    call('q1','b','pending'),call('q2','b','unread'),
    {...call('q3','a','pending'),kind:'spark',at:null},
    call('q4','c','done'),call('q5','a','void')
  ]}
  return s
}
test('optional fields default to local only, and no profile or task state is invented',()=>{
  const s=game()
  for(const line of s.lines)delete line.self
  const original=structuredClone(s)
  assert.deepEqual(api.connectionSummary(s),summary)
  assert.deepEqual(api.upgrade(s),original)
  s.extra.calls={}
  s.lines[0].self={goal:'Try the old build'}
  assert.deepEqual(api.connectionSummary(s),summary)
  assert.deepEqual(api.readSave(JSON.stringify(s)),s)
})
test('summary keeps permanent contact numbers, deduplicates and never reveals motives or advances clocks',()=>{
  const s=calls(),original=structuredClone(s)
  s.lines[1].pinned=true
  assert.deepEqual(api.connectionSummary(s),{...summary,review:true,blocked:[3],waiting:[1,2]})
  for(const mode of ['paused','off']){
    const paused=calls()
    paused.extra.calls.mode=mode
    assert.deepEqual(api.connectionSummary(paused),{...summary,mode,paused:mode==='paused',review:true,blocked:[3]})
  }
  delete s.lines[1].pinned
  assert.deepEqual(s,original)
  assert.deepEqual(api.readSave(JSON.stringify(s)),original)
})
test('disconnect one contact by stable ID, leaving other contacts, all memories and unread results intact',()=>{
  const s=calls(),original=structuredClone(s)
  const copy=api.disconnect(s,'b')
  assert.deepEqual(api.connectionSummary(copy),{...summary,blocked:[2,3],waiting:[1],review:true})
  assert.deepEqual(copy.extra.calls.queue.map(q=>q.state),['void','unread','pending','done','void'])
  assert.deepEqual(copy.lines,original.lines)
  assert.equal(copy.revision,s.revision)
  assert.equal(copy.extra.keepsake,s.extra.keepsake)
  assert.deepEqual(s,original)
  assert.deepEqual(api.disconnect(copy,'b'),copy)
  for(const id of ['same nickname','missing','player',2])assert.throws(()=>api.disconnect(s,id))
})
test('disconnect all is idempotent and retains the task-review warning without exporting a grant',()=>{
  const s=calls()
  s.lines[0].clock.lastAt=null
  s.savedAt='2026-12-26T14:00:00Z'
  const original=structuredClone(s)
  const copy=api.disconnect(s)
  assert.deepEqual(api.connectionSummary(copy),{...summary,mode:'off',review:true,blocked:[3]})
  assert.deepEqual(copy.extra.calls.queue.map(q=>q.state),['void','unread','void','done','void'])
  assert.deepEqual(copy.lines,s.lines)
  assert.deepEqual(api.disconnect(copy),copy)
  assert.deepEqual(api.readSave(JSON.stringify(copy)),copy)
  assert.deepEqual(s,original)
  const empty=game()
  delete empty.extra
  assert.deepEqual(api.disconnect(empty).extra.calls,{mode:'off',asked:true})
})
test('archiving retires only that contact’s pending calls and waking does not re-arm them',()=>{
  const s=calls()
  const archived=api.manage(s,'a','archive')
  assert.deepEqual(archived.extra.calls.queue.map(q=>q.state),['pending','unread','void','done','void'])
  assert.equal(archived.extra.calls.review,true)
  assert.deepEqual(api.connectionSummary(archived).waiting,[2])
  const awake=api.manage(archived,'a','wake')
  assert.deepEqual(awake.extra,archived.extra)
  assert.deepEqual(s,calls())
})
test('v19 fields which happen to have the new names survive without granting or requesting anything',()=>{
  const legacy=calls()
  legacy.game='19.15'
  legacy.extra.legacyCalls='old key'
  legacy.extra.calls={grant:'never',mode:'off',review:true}
  legacy.lines[0].legacySelf='original'
  const original=structuredClone(legacy)
  assert.deepEqual(api.connectionSummary(legacy),summary)
  const next=api.upgrade(legacy)
  assert.deepEqual(next.extra.legacyCalls_,original.extra.calls)
  assert.equal(next.extra.legacyCalls,'old key')
  assert.deepEqual(next.lines[0].legacySelf_,original.lines[0].self)
  assert.equal(next.lines[0].legacySelf,'original')
  assert.deepEqual(api.connectionSummary(next),summary)
  assert.deepEqual(api.upgrade(next),next)
  assert.deepEqual(legacy,original)
  assert.deepEqual(api.connectionSummary(api.disconnect(legacy,'a')),{...summary,blocked:[1]})
  for(const extra of ['v19 extension',null,[1,2]]){
    legacy.extra=extra
    assert.deepEqual(api.upgrade(legacy).extra,extra)
    assert.deepEqual(api.disconnect(legacy).extra.legacyExtra,extra)
  }
})
test('forged permissions, task handles, invalid states, duplicate IDs and invalid targets are rejected',()=>{
  const invalid=[
    s=>s.lines[0].self={goal:null},s=>s.lines[1].self={otherLine:'a'},s=>s.lines[0].self='bad',
    s=>s.extra.calls=null,s=>s.extra.calls.mode='online',s=>s.extra.calls.grant=true,
    s=>s.extra.calls.taskId='external',s=>s.extra.calls.asked='true',s=>s.extra.calls.review=1,
    s=>s.extra.calls.blocked=['c','c'],s=>s.extra.calls.blocked=['player'],s=>s.extra.calls.blocked=['missing'],
    s=>s.extra.calls.queue={},s=>s.extra.calls.queue.push({...s.extra.calls.queue[0],line:'a'})
  ]
  for(const change of [
    {id:''},{line:'player'},{line:'missing'},{line:'same nickname'},{line:1},{why:''},
    {kind:'auto'},{state:'scheduled'},{at:'2026-12-27T20:30'},{at:'2026-02-31T18:12Z'},
    {at:'tomorrow'},{at:1},{account:'x'},{taskRef:'external'},{prompt:'do not run'}
  ])invalid.push(s=>Object.assign(s.extra.calls.queue[0],change))
  for(const mutate of invalid){
    const s=calls()
    mutate(s)
    assert.throws(()=>api.readSave(JSON.stringify(s)))
    assert.throws(()=>api.connectionSummary(s))
    assert.throws(()=>api.disconnect(s))
  }
})
test('future callbacks are not chat timestamps and cannot advance on ordinary saves or contact switches',()=>{
  const s=calls(),before=structuredClone(s)
  const copy=api.checkpoint(s,'2026-12-26T10:00:00Z')
  assert.equal(copy.revision,s.revision+1)
  assert.deepEqual(copy.extra.calls,s.extra.calls)
  const {state}=api.visit(copy,'a','2026-12-26T12:00:00Z',true)
  assert.deepEqual(state.extra.calls,s.extra.calls)
  assert.deepEqual(state.lines[1],s.lines[1])
  assert.deepEqual(state.lines[0].self,s.lines[0].self)
  assert.deepEqual(s,before)
})
test('an unread event points to one original message on its own line only',()=>{
  const s=calls(),q=s.extra.calls.queue[1]
  q.slot=0
  assert.deepEqual(api.disconnect(s).extra.calls.queue[1],q)
  for(const slot of [1,-1,'0',null]){
    q.slot=slot
    assert.throws(()=>api.validate(s))
  }
  q.slot=0
  q.state='done'
  assert.throws(()=>api.validate(s))
  q.state='unread'
  s.extra.calls.queue.push({...q,id:'dup'})
  assert.throws(()=>api.validate(s))
  s.lines[0].unread.push('A different line')
  s.extra.calls.queue.at(-1).line='a'
  api.validate(s)
})
for(const dir of ['','en/'])test('editor '+(dir||'zh')+' previews a single block, disconnects all and undoes without touching the original',async t=>{
  const {manager}=await import('../update/'+dir+'manager.js')
  const page=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../update/'+dir+'index.html'),'utf8')
  const el=()=>({dataset:{},children:[],setAttribute(){},append(...items){this.children.push(...items)},replaceChildren(){this.children=[]}})
  const nodes=Object.fromEntries([...page.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],el()]))
  const prev=globalThis.document
  t.after(()=>{if(prev)globalThis.document=prev;else delete globalThis.document})
  globalThis.document={getElementById:id=>nodes[id],createElement:el}
  const s=calls(),changes=[]
  s.origin=['秘密起点 🌙']
  s.lines[0].evo={v:['Private rhythm'],m:['A hidden key']}
  s.lines[2].evo={b:['Private belief']}
  const original=structuredClone(s)
  const show=manager((save,dirty)=>changes.push([save,dirty]))
  function checkIdentity(state,count){
    assert.equal(nodes.identitySummary.hidden,false)
    assert.deepEqual(nodes.identitySummary.textContent.match(/\d+/g).map(Number),[count,api.evolutionSummary(state).bytes])
    assert.doesNotMatch(JSON.stringify(nodes),/Fix the gate|Try the new ending|See how the game ends|秘密起点|Private rhythm|A hidden key|Private belief/)
  }
  show(s)
  assert.equal(nodes.callReview.hidden,false)
  assert.match(nodes.callReview.textContent,/Scheduled/)
  checkIdentity(s,2)
  const row=nodes.roster.children.find(r=>Number(r.dataset.number)===2)
  row.children.at(-1).children.find(b=>b.dataset.action==='disconnect').onclick()
  const blocked=api.disconnect(s,'b')
  assert.deepEqual(changes.at(-1),[blocked,true])
  checkIdentity(blocked,2)
  nodes.disconnectAll.onclick()
  assert.deepEqual(changes.at(-1),[api.disconnect(blocked),true])
  assert.equal(nodes.disconnectAll.disabled,true)
  assert.equal(nodes.callReview.hidden,false)
  nodes.undoEdits.onclick()
  assert.deepEqual(changes.at(-1),[s,false])
  assert.deepEqual(s,original)
  const shared={...calls(),origin:s.origin}
  show(shared)
  checkIdentity(shared,0)
  const older={...s,game:'20.0'}
  show(older)
  assert.equal(nodes.identitySummary.hidden,true)
  assert.equal(nodes.identitySummary.textContent,'')
  // In v20 a wake restores visibility but must keep retired calls retired.
  for(const action of ['archive','wake']){
    if(action==='wake')nodes.archiveList.onclick()
    const contact=nodes.roster.children.find(r=>Number(r.dataset.number)===1)
    contact.children.at(-1).children.find(b=>b.dataset.action===action).onclick()
  }
  assert.equal(changes.at(-1)[1],true)
  assert.equal(changes.at(-1)[0].extra.calls.queue[2].state,'void')
  assert.deepEqual(older,{...original,game:'20.0'})
  show(s)
  show(null)
  assert.equal(nodes.identitySummary.hidden,true)
  assert.equal(nodes.identitySummary.textContent,'')
  assert.equal(nodes.callSummary.textContent,'')
  assert.equal(nodes.callReview.hidden,true)
})
