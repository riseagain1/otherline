const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {blindCall:b}=require('../web/blind.js');
const {contacts:c}=require('../web/contacts.js');
const file=path=>fs.readFileSync(__dirname+'/../'+path,'utf8');
const readme=file('README.md'),guide=file('BLIND.md'),offline=file('OTHERLINE.html');
test('Each extension has one public QR destination and two language editions with playable text',()=>{
 assert.equal(new Set(c.ids.map(id=>b.cards[id].code)).size,4);
 for(const id of c.ids){
  const item=b.cards[id];
  assert.equal(item.stamp.replace(':',''),item.code);
  assert.equal(b.url(id),'https://github.com/riseagain1/otherline/blob/main/call/'+item.code+'.md');
  for(const lang of [0,1]){
   const path='call/'+item.code+(lang?'.en':'')+'.md',md=file(path);
   const clip='media/calls/'+item.code+(lang?'e':'')+'.jpg';
   assert.ok(fs.statSync(__dirname+'/../'+clip).size>8000);
   assert.ok(guide.includes('('+path+')')&&guide.includes(clip)&&md.includes(clip));
   assert.ok(md.includes('['+(lang?' 中文 ':' English ')+']('));
   const blocks=Array.from(md.matchAll(/\x60{3}text\n([\s\S]*?)\n\x60{3}/g),m=>m[1]);
   assert.deepEqual(blocks,[b.short(lang,id),b.prompt(lang,id),blocks[2]]);
   assert.ok(blocks[2].endsWith('github.com/riseagain1/otherline/blob/main/'+path));
   assert.ok(md.includes('[go]: '+b.shortcut(lang,id)));
   assert.equal(new URL(b.shortcut(lang,id)).searchParams.get('q'),blocks[0]);
   assert.ok(b.shortcut(lang,id).length<2048);
   for(const txt of blocks.slice(0,2)){
    assert.ok(txt.includes(item.cue[lang]));
    assert.ok(txt.includes('OL2|'));
    assert.match(txt,lang?/Redial in three days/:/三天后重拨/);
    assert.doesNotMatch(txt,/https?:|ChatGPT|Claude|OpenAI|Gemini|not like me|不像我/i)
   }
   assert.ok(blocks[1].includes('OL1|'));
   assert.doesNotMatch(blocks[1],/明年的我？挑件事说一半|Tell me half the story/);
   assert.ok(b.visible(lang,id).includes(item.cue[lang]));
   assert.match(b.visible(lang,id).join(' '),lang?/Skip three days.*your side/:/重发此图.*三天.*你那边/);
  }
 }
 for(const bad of ['menu','constructor','__proto__','private','']) {
  assert.throws(()=>b.url(bad));assert.throws(()=>b.prompt(0,bad));assert.throws(()=>b.shortcut(1,bad));
 }
});
test('Card UI and offline build include the same artwork, with no remote assets or hidden user state',()=>{
 const src=file('web/blind.js');
 assert.ok(offline.includes(src));
 assert.ok(offline.indexOf(src)<offline.indexOf('function blindDial('));
 assert.doesNotMatch(src,/localStorage|\.clipboard|fetch\(|callMemory|\.sendBeacon\(/);
 assert.ok(readme.includes('(BLIND.md)')&&readme.includes('(BLIND.md#english)'));
 assert.ok(guide.includes('media/blind.gif')&&guide.includes('media/blind.mp4'));
 for(const ext of ['mp4','gif'])assert.ok(fs.statSync(__dirname+'/../media/blind.'+ext).size>30000)
});
