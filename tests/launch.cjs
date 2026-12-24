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
 const dial=require('../web/contacts.js').contacts.launch;
 const first=readme.indexOf('[接通一年前的我][past]');
 assert.ok(first>=0&&first<120);
 assert.ok(readme.includes('[past]: '+dial(0,'past')));
 const stories=file('STORIES.md');
 const past=file('CALL.md');
 const {contacts}=require('../web/contacts.js');
 assert.ok(past.includes(contacts.list.past.line[0]));
 assert.ok(past.includes('OL2|past|'));
 for(const other of ['next','decade','other'])assert.ok(!past.includes(contacts.list[other].line[0]));
 assert.ok(past.length<1300);
 assert.ok(readme.includes('https://github.com/riseagain1/otherline/blob/main/CALL.md'));
 assert.ok(readme.includes('(STORIES.md)'));
 assert.ok(!readme.includes('🟢 A')&&!readme.includes('手边有什么'));
 assert.ok(past.includes('首轮逐字说开头的两行就停'));
 for(const asset of ['contacts','memories','portraits'])assert.ok(html.includes(file('web/'+asset+'.js')));
 for(const lang of [0,1]){
  const spec=lang?OTHERLINE.en:OTHERLINE.zh;
  assert.equal(file('PLAY.'+(lang?'en':'zh')+'.md'),spec+'\n');
  const directory=OTHERLINE.book(lang,'menu');
  assert.equal(file('CONTACTS.'+(lang?'en':'zh')+'.md'),directory+'\n');
  assert.ok(readme.includes('(CONTACTS.'+(lang?'en':'zh')+'.md)'));
  assert.ok(html.includes(spec));
  assert.ok(html.includes(file('web/protocol.js')));
  for(const variant of [[false,true,false],[true,true,false],[false,true,true]])
    assert.ok(stories.includes(']('+bridge.launch(lang,...variant)+')'));
 }
 assert.ok(html.includes('const showFilm=false;'));
 assert.doesNotMatch(html,/<script src=/);
 assert.equal(html.match(/data:audio\/mpeg/g).length,3);
 assert.ok(html.includes(file('web/bridge.js')));
 assert.ok(html.includes(file('web/style.css')));
});
