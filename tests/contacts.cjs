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
  assert.equal(prompt.includes(lang?'available ChatGPT long-term memory':'可见的长期记忆'),familiar);
  assert.equal(prompt.includes(lang?'Ignore saved memories':'不用长期记忆'),!familiar);
  assert.equal(c.launch(lang,id)===url,familiar);
  assert.equal(prompt.includes(lang?'Only if there’s no lead':'没线索才说'),id!=='menu');
  assert.match(prompt,lang?/later or undated facts unknown/:/不知后来才知道或时间不明/);
  assert.ok(prompt.includes(lang?'AS that contact':'你只演新接听者'));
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
   assert.match(code,/current ID|转接换对应ID/);
   assert.match(code,/from this call|仅本通/);
   assert.doesNotMatch(code,/英文代号|contact id/);
   if(!lang)assert.ok(code.includes(c.list[id].line[0]));
  }
  assert.match(c.quick(lang,'menu',familiar),/past.*next.*decade.*other.*OL2\|id\|/);
 }
});
