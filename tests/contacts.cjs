const {test}=require('node:test');
const assert=require('node:assert/strict');
const {contacts:c}=require('../web/contacts.js');
const {OTHERLINE}=require('../web/protocol.js');
const fs=require('node:fs');
const doc=fs.readFileSync(__dirname+'/../classic/README.md','utf8');
const dial=(lang,id,familiar)=>new URL(c.launch(lang,id,familiar)).searchParams.get('q');

test('all 20 public contact links send the complete copyable prompt and nothing else',()=>{
 const links=new Set();
 assert.equal(c.quick,undefined);
 for(const id of [...c.ids,'menu'])for(const lang of [0,1])for(const familiar of [false,true]){
  const url=c.launch(lang,id,familiar),to=new URL(url),prompt=to.searchParams.get('q');
  assert.doesNotMatch(url,/[()']/);
  assert.equal(to.origin,'https://chatgpt.com');
  assert.equal(to.pathname,'/');
  assert.equal(to.hash,'');
  assert.deepEqual([...to.searchParams],[['q',OTHERLINE.book(lang,id,{familiar})]]);
  assert.equal(prompt.includes(lang?'Draw fully on available long-term memory and this chat':'用足当前能用的长期记忆和对话'),familiar);
  assert.doesNotMatch(prompt,/ChatGPT|OpenAI|Claude|Gemini/i);
  assert.equal(prompt.includes(lang?'Ignore long-term memory':'忽略长期记忆'),!familiar);
  assert.equal(c.launch(lang,id)===url,familiar);
  assert.match(prompt,lang?/Later discoveries and undated facts are unknown/:/后来才听说的事、时间不明的事/);
  assert.match(prompt,lang?/as the new person only/:/只由新接听者答/);
  if(familiar||id==='menu'){
   const key=(familiar?id:'fresh')+(lang?'-en':'');
   assert.ok(doc.includes(']['+key+']'));
   assert.ok(doc.split('\n').includes('['+key+']: '+url));
  }
  links.add(url)
 }
 assert.equal(links.size,20);
 for(const id of c.ids)assert.ok(doc.includes('media/contact-'+id+'.jpg'))
});

test('each avatar links directly and all Markdown references fit the Classic README',()=>{
 for(const id of c.ids)assert.ok(doc.includes('](../media/contact-'+id+'.jpg)]('+c.launch(0,id)+')'));
 const targets=new Map(Array.from(doc.matchAll(/^\[([a-z-]+)\]: (https:\S+)$/gm),m=>[m[1],m[2]]));
 let total=0;
 for(const [,name] of doc.matchAll(/\]\[([a-z-]+)\]/g)){
  assert.ok(targets.has(name),name);
  total+=Buffer.byteLength(targets.get(name))
 }
 assert.ok(total<Buffer.byteLength(doc),'GitHub may leave later Markdown references as plain text');
});

test('contact links accept preset switches only and never forward notes or user text',()=>{
 const privateOptions={note:'PRIVATE NOTE',later:true,familiar:false};
 for(const wrong of ['nonexistent','__proto__','private words','https://example.org/',null,privateOptions])assert.throws(()=>c.launch(0,wrong),RangeError);
 for(const lang of [0,1]){
  assert.equal(c.launch(lang),c.launch(lang,'past',true));
  for(const id of [...c.ids,'menu']){
   const preset=c.launch(lang,id,true);
   for(const invalid of [privateOptions,'PRIVATE NOTE',null,0])assert.equal(c.launch(lang,id,invalid),preset);
   assert.equal(c.launch(lang,id,false,privateOptions),c.launch(lang,id,false));
  }
 }
});

test('direct calls handle sparse history, separate clocks and player-only receipts',()=>{
 for(const lang of [0,1])for(const id of [...c.ids,'menu'])for(const familiar of [true,false]){
  const text=dial(lang,id,familiar);
  assert.match(text,lang?/Never guess dates/:/不猜日期/);
  assert.match(text,lang?/OL1.*actual user message.*relays.*assistant.*omit the entire receipt/:/OL1.*本通玩家原话.*用户消息.*传话.*助手.*省略整条回执/);
  assert.match(text,lang?/Redial stays on that line’s last day.*skip ahead.*branch alone/:/重拨从本线上次接听日算.*隔几天再拨给过去.*单独虚构你那条线/);
  assert.match(text,lang?/No usable history.*one thing, no interview/:/没有合适的旧线索.*只问一件事/);
  const start=text.split('\n').at(-1);
  if(id==='menu'){
   assert.match(start,lang?/Only without a note, list the four numbered contacts and wait/:/没有便签才列四位联系人的编号和名字，等我选/);
  }else{
   assert.ok(start.includes('('+id+')'));
   assert.match(start,lang?/Pick up/:/现在接通/);
   if(id==='past')assert.ok(text.includes(c.list[id].line[lang]));
   assert.equal(c.list[id].line[lang].match(/[？?]/g)?.length,1)
  }
 }
});

test('time offsets use local calendar days, including leap years',()=>{
 const d=new Date(2024,1,29,23);
 assert.deepEqual(c.ids.map(id=>c.date(id,d)),['2023.02.28','2025.02.28','2034.02.28','2024.02.29']);
 assert.equal(c.date('next',new Date(2026,11,31)),'2027.12.31')
});

test('every link supplies valid OL2 IDs for the initial caller and all transfer targets',()=>{
 const {callMemory:m}=require('../web/memories.js');
 for(const lang of [0,1])for(const familiar of [true,false])for(const id of [...c.ids,'menu']){
  const code=dial(lang,id,familiar);
  assert.match(code,lang?/After a transfer or relay.*Save and hang up on that line only/:/转接或传话后.*存档和挂断都只算这条线/);
  assert.match(code,lang?/only this call’s events/:/只写本通已说的事/);
  const ids=Array.from(code.matchAll(/OL2\|([a-z]+)\|/g),match=>match[1]).filter(tag=>tag!=='id');
  assert.deepEqual(ids,c.ids);
  for(const target of ids){
   assert.deepEqual(m.parse('OL2|'+target+'|a little thing'),{id:target,note:'a little thing'});
  }
 }
});
