const {test}=require('node:test');
const assert=require('node:assert/strict');
const {contacts:c}=require('../web/contacts.js');
const fs=require('node:fs');
const doc=fs.readFileSync(__dirname+'/../README.md','utf8');
test('real contact links are bilingual and use only the public dial settings',()=>{
 const links=new Set();
 for(const id of [...c.ids,'menu'])for(let lang of [0,1])for(const familiar of [false,true]){
  const url=c.launch(lang,id,familiar),to=new URL(url),prompt=to.searchParams.get('q');
  assert.ok(url.length<2048,id+' '+url.length);
  assert.doesNotMatch(url,/[()']/);
  assert.equal(to.origin,'https://chatgpt.com');
  assert.equal(prompt,c.quick(lang,id,familiar));
  assert.equal(prompt.includes(lang?'Draw fully on available long-term memory and chat here':'用足可见的长期记忆和对话'),familiar);
  assert.doesNotMatch(prompt,/ChatGPT|OpenAI|Claude|Gemini/i);
  assert.equal(prompt.includes(lang?'Ignore saved memories':'不用长期记忆'),!familiar);
  assert.equal(c.launch(lang,id)===url,familiar);
  assert.equal(prompt.includes(lang?'Only if there’s no lead':'没线索才说'),id!=='menu');
  assert.match(prompt,lang?/later or undated facts unknown/:/不知后来才知道或时间不明/);
  assert.ok(prompt.includes(lang?'as that contact':'只演接听者'));
  assert.ok(prompt.includes('OL2')&&prompt.includes('OL1'));
  if(familiar||id==='menu'){
   const key=(familiar?id:'fresh')+(lang?'-en':'');
   assert.ok(doc.includes(']['+key+']'));
   assert.ok(doc.split('\n').includes('['+key+']: '+url));
  }
  links.add(url)
 }
 assert.equal(links.size,20);
 for(const wrong of ['nonexistent','__proto__','private words','https://example.org/'])assert.throws(()=>c.launch(0,wrong));
 assert.ok(!c.launch(0,'past','a secret').includes('secret'));
 for(let id of c.ids)assert.ok(doc.includes('media/contact-'+id+'.jpg'))
});
test('quick calls handle sparse history, separate clocks and player-only receipts',()=>{
 for(const lang of [0,1])for(const id of [...c.ids,'menu'])for(const familiar of [true,false]){
  const text=c.quick(lang,id,familiar);
  assert.match(text,lang?/Never guess dates/:/不猜日期/);
  assert.match(text,lang?/verified verbatim user excerpt this call.*relays.*assistant lines.*Omit OL1/:/核对本通user原话.*指令引语传话.*无则省整行/);
  assert.match(text,lang?/Resume on each line’s last day.*explicit time skip.*branch alone/:/重拨续本线.*隔天可因我走岔.*后果限该线/);
  if(id==='menu'){
   assert.match(text,lang?/List four numbered names and wait/:/列四人等我选/);
  }else{
   assert.ok(text.includes(c.list[id].line[lang]));
   assert.equal(c.list[id].line[lang].match(/[？?]/g)?.length,1)
  }
 }
});
test('time offsets use local calendar days, including leap years',()=>{
 const d=new Date(2024,1,29,23);
 assert.deepEqual(c.ids.map(id=>c.date(id,d)),['2023.02.28','2025.02.28','2034.02.28','2024.02.29']);
 assert.equal(c.date('next',new Date(2026,11,31)),'2027.12.31')
});

test('dial settings and transfer rules point to exact OL2 contact IDs',()=>{
 const {callMemory:m}=require('../web/memories.js');
 for(const lang of [0,1])for(const familiar of [true,false]){
  for(const id of c.ids){
   const code=c.quick(lang,id,familiar);
   const saved=code.match(/OL2\|([a-z]+)\|/);
   assert.ok(saved);
   assert.deepEqual(m.parse(saved[0]+'a little thing'),{id,note:'a little thing'});
   assert.match(code,/current ID|转接换ID/);
   assert.match(code,/from this call|仅本通/);
   assert.doesNotMatch(code,/英文代号|contact id/);
   if(!lang)assert.ok(code.includes(c.list[id].line[0]));
  }
  assert.match(c.quick(lang,'menu',familiar),/past.*next.*decade.*other.*OL2\|id\|/);
 }
});
