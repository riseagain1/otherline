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
   assert.equal(blocks.length,2);
   const [script,linkRequest]=blocks;
   assert.equal(script,b.prompt(lang,id));
   assert.ok(linkRequest.endsWith('github.com/riseagain1/otherline/blob/main/'+path));
   const href=b.shortcut(lang,id),url=new URL(href);
   assert.equal(md.split('\n').find(line=>line.startsWith('[go]: ')),'[go]: '+href);
   assert.equal(url.origin,'https://chatgpt.com');
   assert.deepEqual([...url.searchParams],[['q',script]]);
   assert.equal(b.shortcut(lang,id,'PRIVATE NOTE'),href);
   assert.ok(script.includes(item.cue[lang])&&script.includes(item.law[lang]));
   assert.ok(script.includes('OL2|'+id+'|')&&script.includes('OL1|'));
   assert.match(script,lang?/same ticket, link or opening again.*Redial in three days.*only this line.*once/:/同一张图、同一分机链接、同一开局词.*三天后重拨.*只让这一条线.*一次消息只算一次/);
   assert.match(script,lang?/Transfer.*recipient is active.*Save and hang up on that line only/:/转接.*收话人成为当前接听者.*存档和挂断都只算这条线/);
   assert.match(script,lang?/Omit private details/:/便签和回执避开隐私/);
   assert.doesNotMatch(script,/https?:|ChatGPT|Claude|OpenAI|Gemini|not like me|不像我|明年的我？挑件事说一半|Tell me half the story/i);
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
