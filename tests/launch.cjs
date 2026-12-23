const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {bridge}=require('../web/bridge.js');
const {OTHERLINE}=require('../web/protocol.js');
const file=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
test('compact mode links use only public presets and fit within 2048 characters',()=>{
 for(let lang=0;lang<=1;lang++){
  const unique=new Set();
  for(const free of [true,false])for(const hidden of [true,false])for(const fiction of [true,false]){
   const url=new URL(bridge.launch(lang,free,hidden,fiction));
   assert.equal(url.origin,'https://chatgpt.com');
   assert.ok(url.href.length<2048);
   assert.doesNotMatch(url.href,/[()]/);
   const p=url.searchParams.get('q');
   assert.match(p,/🟢.*🟠.*🟣.*OL1/s);
   assert.equal(p.includes(lang?'a one-way ticket':'单程票'),fiction);
   unique.add(p)
  }
  assert.equal(unique.size,8);
 }
});
test('README, copyable rules and offline build match source',()=>{
 const readme=file('README.md'), html=file('OTHERLINE.html');
 assert.ok(readme.indexOf(bridge.launch(0))<120);
 for(const lang of [0,1]){
  const spec=lang?OTHERLINE.en:OTHERLINE.zh;
  assert.equal(file('PLAY.'+(lang?'en':'zh')+'.md'),spec+'\n');
  for(const actual of [readme,html])assert.ok(actual.includes(spec));
  for(const variant of [[false,true,false],[true,true,false],[false,true,true]])
    assert.ok(readme.includes(']('+bridge.launch(lang,...variant)+')'));
 }
 assert.ok(html.includes('const showFilm=false;'));
 assert.doesNotMatch(html,/<script src=/);
 assert.equal(html.match(/data:audio\/mpeg/g).length,3);
 assert.ok(html.includes(file('web/bridge.js')));
 assert.ok(html.includes(file('web/style.css')));
});
