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
  assert.equal(prompt.includes(lang?'Familiar mode':'熟人模式'),familiar);
  assert.ok(prompt.includes(lang?'AS that contact':'你只演新接听者'));
  assert.ok(prompt.includes('OL2')&&prompt.includes('OL1'));
  if(!familiar)assert.ok(doc.includes(']('+url+')'));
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
