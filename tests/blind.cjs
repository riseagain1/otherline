const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {blindCall:b}=require('../web/blind.js');
const {contacts:c}=require('../web/contacts.js');
const file=path=>fs.readFileSync(__dirname+'/../'+path,'utf8');
const readme=file('classic/README.md'),guide=file('classic/BLIND.md'),offline=file('classic/OTHERLINE.html');
test('Each extension has one QR destination and the same full text on each card, page and shortcut',()=>{
 assert.equal(new Set(c.ids.map(id=>b.cards[id].code)).size,4);
 for(const id of c.ids){
  const item=b.cards[id];
  assert.equal(item.stamp.replace(':',''),item.code);
  assert.equal(b.url(id),'https://github.com/riseagain1/otherline/blob/main/call/'+item.code+'.md');
  for(const lang of [0,1]){
   const path='call/'+item.code+(lang?'.en':'')+'.md',md=file(path);
   const clip='media/calls/'+item.code+(lang?'e':'')+'.jpg';
   assert.ok(fs.statSync(__dirname+'/../'+clip).size>8000);
   assert.ok(guide.includes('('+path+')')&&guide.includes('(../'+clip+'?raw=true)'));
   assert.ok(md.includes('(../'+clip+'?raw=true)'));
   const archived=file('classic/'+path);
   assert.equal(md,archived.replace('](../../media/','](../media/').replace('](../BLIND.md','](../classic/BLIND.md'));
   const other=item.code+(lang?'':'.en')+'.md';
   assert.ok(md.includes('['+(lang?' 中文 ':' English ')+']('+other+')'));
   const blocks=Array.from(md.matchAll(/\x60{3}text\n([\s\S]*?)\n\x60{3}/g),m=>m[1]);
   const script=b.prompt(lang,id);
   assert.deepEqual(blocks,[script],path);
   assert.deepEqual(b.visible(lang,id),script.split('\n'),clip);
   assert.match(md,lang?/compressed.*original card.*full prompt/:/压缩.*高清原图.*全文/);
   assert.ok(md.includes('][go]'));
   const href=b.shortcut(lang,id),url=new URL(href);
   assert.deepEqual(md.split('\n').filter(line=>line.startsWith('[go]: ')),['[go]: '+href]);
   assert.equal(url.origin,'https://chatgpt.com');
   assert.deepEqual([...url.searchParams],[['q',script]]);
   assert.equal(b.shortcut(lang,id,'PRIVATE NOTE'),href);
   assert.ok(script.includes(item.cue[lang])&&script.includes(item.law[lang]));
   assert.ok(script.includes('OL2|'+id+'|')&&script.includes('OL1|'));
   assert.match(script,lang?/same ticket, link or opening again.*Redial in three days.*only this line.*once/:/同一张图、同一分机链接、同一开局词.*三天后重拨.*只让这一条线.*一次消息只算一次/);
   assert.match(script,lang?/Transfer.*recipient is active.*Save and hang up on that line only/:/转接.*收话人成为当前接听者.*存档和挂断都只算这条线/);
   assert.match(script,lang?/Omit private details/:/便签和回执避开隐私/);
   assert.doesNotMatch(script,/https?:|ChatGPT|Claude|OpenAI|Gemini|not like me|不像我|明年的我？挑件事说一半|Tell me half the story/i);
   assert.match(md.slice(md.lastIndexOf('\x60\x60\x60')),lang?/same chat.*Redial in three days/:/同一对话.*三天后重拨/);
  }
 }
 for(const bad of ['menu','constructor','__proto__','private','']) {
  assert.throws(()=>b.url(bad));assert.throws(()=>b.prompt(0,bad));assert.throws(()=>b.shortcut(1,bad));
 }
});
test('Blind call instructions recover with the original card or the complete prompt',()=>{
 for(const page of [readme,guide]){
  assert.match(page,/压缩.*高清原图.*完整开局词/);
  assert.match(page,/compressed.*original card.*full prompt/i);
  assert.doesNotMatch(page,/补一句|按图演|just the opening line|one opening line only/i);
 }
 assert.match(guide,/14\.4 秒来电/);
 assert.match(guide,/二维码.*对应分机/);
 assert.match(guide,/QR code.*matching extension.*English/);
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
