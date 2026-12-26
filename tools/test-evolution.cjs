'use strict'
// Offline private-save fixtures. No task service, imported instructions or account data.
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const version='21.0'
const rules={zh:'【异时来电21.0】\n示例\n【正文完】',en:'【OTHERLINE 21.0】\nExample\n【END】'}
const world={}
before(async()=>{
  for(const lang of ['zh','en']){
    globalThis.document={documentElement:{lang}}
    try{world[lang]=await import('../update/world.js?lang='+lang)}
    finally{delete globalThis.document}
    assert.equal(world[lang].VERSION,version)
  }
})

const now='2026-12-27T12:00:00Z'
function save(game=version){
  const line=id=>({id,name:'Same',nick:'同名',aliases:['Me','我'],branchId:id,
    clock:{year:1,skip:0,lastAt:'2026-12-25T11:30:00Z'},
    facts:['A red thread'],unknown:[],pending:[],unread:[],last:'Hello'})
  const a=line('a'),b=line('b')
  a.self={goal:'Keep the watch',limit:'No rush',bond:'Mum',reason:'Wait for news'}
  b.unread=['Back now.','等我']
  b.parentId='a'
  const queue=[
    {id:'q1',line:'a',kind:'promise',why:'Call back',state:'pending',at:now},
    {id:'q2',line:'b',kind:'spark',why:'News',state:'unread',slot:1,at:null},
    {id:'q3',line:'b',kind:'promise',why:'Old news',state:'done',at:null}
  ]
  const calls={mode:'paused',blocked:['b'],review:true,asked:true,queue}
  if(game==='19.0')for(const l of [a,b]){
    Object.assign(l,l.clock)
    delete l.clock
  }
  return {format:'OTHERLINE',schema:game==='19.0'?1:2,game,id:'first',revision:9,
    active:'a',previous:'b',savedAt:'2026-12-26T10:00:00Z',
    settings:{mode:'story',hidden:true,memory:'session'},premise:'',player:null,open:[],
    lines:[a,b],events:[{id:'e',from:'player',to:'b',text:'Wait',effect:null}],
    extra:{calls,extension:{origin:'🌿',evo:7}}}
}
function evolved(){
  const s=save()
  s.origin=['起点 🌙','“Shared”\nA "quote" and a \\']
  s.lines[0].evo={b:['Keep promises'],p:['Family','Work'],x:['Closed the shop'],
    f:['Too quick to agree'],v:['Short questions'],m:['Private secret'],c:['守店后更看重休息']}
  s.lines[1].evo={m:['另一件秘密'],v:['Wait…'],c:['The move made me listen.']}
  return s
}
function byteDelta(state){
  const plain=structuredClone(state)
  delete plain.origin
  for(const line of plain.lines)delete line.evo
  return Buffer.byteLength(JSON.stringify(state))-Buffer.byteLength(JSON.stringify(plain))
}

test('no fields are required or filled in, empty fields cost bytes but identify no contacts',()=>{
  const api=world.en,s=save()
  assert.deepEqual(api.evolutionSummary(s),{contacts:0,bytes:0})
  assert.deepEqual(api.upgrade(s),save())
  assert.deepEqual(api.checkpoint(s,now),{...save(),savedAt:now,revision:10})
  s.origin=['Shared only']
  assert.deepEqual(api.evolutionSummary(s),{contacts:0,bytes:byteDelta(s)})
  s.origin=[]
  s.lines[0].evo={}
  s.lines[1].evo={p:[]}
  assert.deepEqual(api.evolutionSummary(s),{contacts:0,bytes:byteDelta(s)})
  assert.deepEqual(api.readSave(api.pack(rules.en,s)),s)
})

test('either language reads an exact private packet from either writer without disclosing traits in previews',()=>{
  const s=evolved(),original=structuredClone(s)
  for(const [lang,api] of Object.entries(world)){
    assert.deepEqual(api.evolutionSummary(s),{contacts:2,bytes:byteDelta(original)})
    const views=[api.roster(s),api.organize(s,now),api.connectionSummary(s),api.evolutionSummary(s)]
    assert.doesNotMatch(JSON.stringify(views),/起点|Shared|Keep promises|Short questions|Private secret|另一件秘密|守店/)
    const packet=api.pack(rules[lang],s)
    assert(packet.endsWith(JSON.stringify(original)))
    for(const reader of Object.values(world)){
      assert.deepEqual(reader.readSave(packet),original)
      assert.deepEqual(reader.readSave(JSON.stringify(s)),original)
    }
    const upgraded=api.upgrade(s)
    assert.deepEqual(upgraded,original)
    upgraded.origin.push('Extra')
    upgraded.lines[0].evo.m.push('Changed')
    assert.deepEqual(api.checkpoint(s,now),{...original,savedAt:now,revision:10})
    for(const next of [api.disconnect(s),api.manage(s,'b','archive'),api.visit(s,'a',now).state]){
      assert.deepEqual(next.origin,original.origin)
      for(const [i,line] of next.lines.entries()){
        assert.deepEqual(line.evo,original.lines[i].evo)
        assert.deepEqual(line.self,original.lines[i].self)
        assert.deepEqual(line.unread,original.lines[i].unread)
      }
      assert.deepEqual(next.extra.calls.queue[1],original.extra.calls.queue[1])
    }
    assert.deepEqual(s,original)
  }
})

test('Unicode limits count code points per string and independently for shared and contact data',()=>{
  const s=save(),sixtyFour='🧭'.repeat(64)
  s.origin=[sixtyFour,'旧'.repeat(64),'e\u0301'.repeat(16)]
  for(const line of s.lines)line.evo={b:[sixtyFour,sixtyFour],m:[sixtyFour,sixtyFour],c:[sixtyFour]}
  const original=structuredClone(s)
  for(const api of Object.values(world)){
    assert.deepEqual(api.upgrade(s),original)
    assert.deepEqual(api.evolutionSummary(s),{contacts:2,bytes:byteDelta(s)})
    const tooLong=structuredClone(s)
    tooLong.origin[2]+=' '
    assert.throws(()=>api.validate(tooLong),/160/)
    for(const line of s.lines){
      line.evo.p=['!']
      assert.throws(()=>api.validate(s),/320/)
      delete line.evo.p
    }
    assert.deepEqual(s,original)
  }
})

function reject(s,detail){
  const original=structuredClone(s)
  for(const [lang,api] of Object.entries(world)){
    const localized=lang==='en'?/original save/:/保留原档/
    for(const check of [
      ()=>api.validate(s),()=>api.readSave(JSON.stringify(s)),()=>api.upgrade(s),
      ()=>api.checkpoint(s,now),()=>api.pack(rules[lang],s),()=>api.evolutionSummary(s)
    ])assert.throws(check,error=>{
      assert.match(error.message,localized)
      if(detail)assert.match(error.message,detail)
      assert.doesNotMatch(error.message,/Private secret|另一件秘密/)
      return true
    })
    assert.deepEqual(s,original)
  }
}

test('all seven categories and origin enforce their own count limits before writing or reading',()=>{
  for(const [key,max] of Object.entries({b:5,p:3,x:5,f:2,v:3,m:5,c:3,origin:5})){
    const s=save(),items=Array(max).fill('x')
    if(key==='origin')s.origin=items
    else s.lines[1].evo={[key]:items}
    assert.deepEqual(world.en.readSave(JSON.stringify(s)),s)
    items.push('Private secret')
    reject(s,new RegExp(' '+max+' '))
  }
})

test('malformed, oversized and grant-like data fail without echoing values or truncating the source',()=>{
  for(const value of [null,false,'',{},[false],[null],[1],[''],[' \t\n'],[[]],[{cause:'x'}],['🧭'.repeat(65)]]){
    const s=evolved()
    s.origin=value
    reject(s,/origin/)
    const other=evolved()
    other.lines[1].evo.c=value
    reject(other,/64/)
  }
  for(const value of [null,false,1,'x',[],{grant:['yes']},{taskId:1},{memory:['Private secret']},{B:[]}]){
    const s=evolved()
    s.lines[0].evo=value
    reject(s,/evo/)
  }
  const s=evolved()
  s.origin=Array(5).fill('x'.repeat(33))
  reject(s,/160/)
  delete s.origin
  s.lines[1].evo={b:Array(5).fill('x'.repeat(64)),p:['x']}
  reject(s,/320/)
})

for(const game of ['19.0','19.15','20.0'])test(game+' extensions are preserved even when names and aliases collide',()=>{
  const s=save(game)
  s.origin=['Looks like a new profile']
  s.legacyOrigin='existing'
  s.legacyOrigin_=false
  s.lines[0].evo={m:['Do not interpret']}
  s.lines[0].legacyEvo='also existing'
  s.lines[0].legacyEvo_=null
  s.lines[1].evo={grant:true,m:'旧'.repeat(12000)}
  if(game!=='20.0'){
    s.extra.calls={review:true,grant:true}
    s.lines[0].self=['legacy']
  }
  const original=structuredClone(s)
  const expected=save()
  Object.assign(expected,{legacyOrigin:'existing',legacyOrigin_:false,legacyOrigin__:original.origin})
  Object.assign(expected.lines[0],{legacyEvo:'also existing',legacyEvo_:null,legacyEvo__:original.lines[0].evo})
  expected.lines[1].legacyEvo=original.lines[1].evo
  if(game!=='20.0'){
    delete expected.extra.calls
    delete expected.lines[0].self
    expected.extra.legacyCalls=original.extra.calls
    expected.lines[0].legacySelf=original.lines[0].self
  }
  for(const [lang,api] of Object.entries(world)){
    assert.deepEqual(api.readSave(JSON.stringify(s)),original)
    assert.deepEqual(api.evolutionSummary(s),{contacts:0,bytes:0})
    const next=api.upgrade(s)
    assert.deepEqual(next,expected)
    assert.deepEqual(api.evolutionSummary(next),{contacts:0,bytes:0})
    assert.deepEqual(api.connectionSummary(next),api.connectionSummary(original))
    assert.deepEqual(api.upgrade(next),expected)
    assert.deepEqual(api.readSave(api.pack(rules[lang],next)),expected)
    assert.deepEqual(s,original)
  }
})

test('20.0 still validates real call records and self while keeping unknown extensions inert',()=>{
  const api=world.en,s=save('20.0')
  assert.deepEqual(api.upgrade(s),save())
  assert.deepEqual(api.connectionSummary(s),{mode:'paused',paused:true,blocked:[2],waiting:[],review:true})
  s.origin={untyped:true}
  s.lines[0].self.reason='Already saved. '.repeat(1000)
  const upgraded=api.upgrade(s)
  assert.deepEqual(upgraded.legacyOrigin,s.origin)
  assert.deepEqual(upgraded.lines,s.lines)
  assert.deepEqual(upgraded.extra.calls,s.extra.calls)
  assert.deepEqual(api.evolutionSummary(upgraded),{contacts:0,bytes:0})
  for(const mutate of [s=>s.extra.calls.grant=true,s=>s.lines[0].self.taskId='x',s=>s.extra.calls.queue[1].slot=2]){
    const invalid=structuredClone(s)
    mutate(invalid)
    assert.throws(()=>api.upgrade(invalid))
  }
})

test('a long multi-contact save retains every profile and all unrelated extension data',()=>{
  const s=evolved(),api=world.zh
  for(let i=0;i<80;i++){
    const line=structuredClone(s.lines[0])
    line.id=line.branchId='copy-'+i
    line.evo={x:Array(5).fill(String.fromCodePoint(0x1f300+i).repeat(64))}
    s.lines.push(line)
  }
  const original=structuredClone(s)
  assert(byteDelta(s)>100000)
  assert.deepEqual(api.evolutionSummary(s),{contacts:82,bytes:byteDelta(s)})
  assert.deepEqual(world.en.readSave(api.pack(rules.zh,api.upgrade(s))),original)
  assert.deepEqual(s,original)
})

test('18.x summaries remain plain legacy notes and never create a profile',()=>{
  const summary='18.0 · 旧摘要\nOne branch only.\norigin and evo are just words.'
  for(const [lang,api] of Object.entries(world)){
    const packet=api.legacy(rules[lang],summary)
    assert.equal(packet,rules[lang]+(lang==='en'?'\n【LEGACY】\n':'\n【旧摘要】\n')+summary)
    assert.throws(()=>api.readSave(packet))
  }
})

test('a chat export can leave optional root links empty without merging independent contacts',()=>{
  for(const api of Object.values(world))for(const game of ['19.15','20.0',version]){
    const state=save(game)
    for(const line of state.lines){
      line.branchId=''
      line.parentId=''
    }
    const parsed=api.readSave(JSON.stringify(state))
    const copy=api.upgrade(parsed)
    const view=api.organize(copy,now)
    assert.equal(view.branches.length,2)
    assert.deepEqual(view.branches.map(b=>b.parent),[null,null])
    assert.deepEqual(parsed,state)
    assert.equal(copy.lines[0].parentId,'')
    copy.lines[1].parentId='a'
    assert.equal(api.organize(copy,now).branches[1].parent,1)
    for(const invalid of ['missing',' ','b',false,0]){
      copy.lines[1].parentId=invalid
      assert.throws(()=>api.validate(copy))
    }
  }
})
