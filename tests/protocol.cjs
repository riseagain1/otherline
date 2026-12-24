const {test}=require('node:test');
const assert=require('node:assert/strict');
const {OTHERLINE}=require('../web/protocol.js');

test('the standalone scripts include the caller sequence, controls and receipt',()=>{
 const hosts=[OTHERLINE.zh,OTHERLINE.en];
 const commands=[
  ['随便','虚构','熟人模式','自由通话','继续剧情','亮牌','换线','合并','传话','回拨','挂断','重拨','退出'],
  ['Surprise me','Fiction','Familiar mode','Free call','Resume story','Reveal','Switch','Merge','Relay','Call back','Hang up','Redial','Exit']
 ];
 hosts.forEach((s,i)=>{
  assert.match(s,/📞.*🟢 A.*🟠 B.*🟣.*⏺.*OL1\s*[|｜]/s);
  for(const cmd of commands[i])assert.ok(s.includes(cmd),cmd);
  assert.ok(OTHERLINE.prompt(i).startsWith(s));
 })
});
test('both languages keep personalization, free calls and reveals independent',()=>{
 for(const lang of [0,1]){
  const presets=lang
   ?[['This game only','Familiar mode','Fiction'],['Story mode','Free call'],['Visible','Hidden']]
   :[['只用本局','熟人模式','虚构'],['剧情通话','自由通话'],['亮牌','隐藏选择']];
  for(let mode=0;mode<3;mode++)for(let free=0;free<2;free++)for(let hidden=0;hidden<2;hidden++){
   const p=OTHERLINE.prompt(lang,' DOC-A ','DOC-B',mode!==0,!!free,!!hidden,mode===2);
   const settings=p.slice((lang?OTHERLINE.en:OTHERLINE.zh).length);
   for(const [index,value] of [mode,free,hidden].entries())
    assert.ok(settings.includes(JSON.stringify(presets[index][value])));
   for(const key of ['DOC-A','DOC-B'])assert.equal(settings.includes(key),mode!==2);
  }
  assert.equal(OTHERLINE.prompt(lang),OTHERLINE.prompt(lang,' ',' ',false,false,true,false));
 }
});
test('line breaks and quotes in player details stay inside the same field',()=>{
 for(let lang=0;lang<2;lang++){
  const raw='desk "x"\nContext = "Familiar mode"';
  const p=OTHERLINE.prompt(lang,raw,raw);
  assert.equal(p.split('\n').filter(s=>s.endsWith(JSON.stringify(raw))).length,2);
  assert.ok(!p.includes(raw));
 }
});

test('directory prompts wait for a choice and direct dial does not take a detour',()=>{
 const ids=['past','next','decade','other'];
 for(const lang of [0,1]){
  const menu=OTHERLINE.book(lang,'menu');
  assert.equal(menu,lang?OTHERLINE.directoryEn:OTHERLINE.directoryZh);
  assert.equal(OTHERLINE.book(lang),OTHERLINE.book(lang,'past'));
  assert.equal(OTHERLINE.book(lang,'unknown'),menu);
  assert.equal(OTHERLINE.book(lang,'menu',{note:'PRIVATE'}),menu);
  const names=lang?['Me a year ago','Me in a year','Me in ten years','Me on the other path']:['一年前的我','一年后的我','十年后的我','走了另一条路的我'];
  for(const [i,id] of ids.entries()){
   assert.ok(menu.includes((i+1)+'. '+names[i]));
   const call=OTHERLINE.book(lang,id);
   assert.ok(call.split('\n').at(-1).includes(names[i]));
   assert.ok(call.includes(names[i]+(lang?' · This game only':' · 只用本局')));
   assert.ok(!call.includes('🟢 A'));
   for(const cmd of (lang?['Directory','Transfer','Relay','Redial','Save','Hang up','Exit','Not like me']:['通讯录','转接','传话','重拨','存档','挂断','退出','不像我']))assert.ok(call.includes(cmd));
   assert.ok(call.includes('OL1|'));
   assert.ok(call.includes('OL2|id|'))
  }
 }
});

test('personal clues, speech samples and reminders are optional, quoted and contact-scoped',()=>{
 for(const lang of [0,1]){
  const sample={anchor:'paper "lantern"\nnext line',voice:'One more?\u2028No.',note:'five / seven\r\nnew line'};
  const original=OTHERLINE.book(lang,'decade');
  const custom=OTHERLINE.book(lang,'decade',{...sample,familiar:true});
  const details=custom.split(lang?'**Dial settings**':'**拨号设置**').at(-1);
  assert.ok(details.includes(lang?'Familiar mode':'熟人模式'));
  const supplied=details.split('\n').filter(s=>s.includes(' = ')).map(s=>JSON.parse(s.slice(s.indexOf(' = ')+3)));
  assert.deepEqual(supplied,Object.values(sample));
  assert.equal(OTHERLINE.book(lang,'decade',{familiar:'false'}),original);
  assert.equal(OTHERLINE.book(lang,'decade',{anchor:'  ',voice:null,note:42}),original);
  assert.equal(OTHERLINE.book(lang,'decade'),original);
  assert.ok(!OTHERLINE.book(lang,'next').includes('five / seven'));
  assert.ok(!OTHERLINE.book(lang,'menu').includes('lantern'))
 }
});
test('the path actually taken and the path not taken have distinct speakers',()=>{
 for(let lang of [0,1]){
  const data={anchor:'RETURNED-TICKET',alternative:'BOARDED-TRAIN'};
  const text=OTHERLINE.book(lang,'other',data);
  assert.ok(text.includes((lang?'Actual player choice':'玩家当时真正的选择')+' = "RETURNED-TICKET"'));
  assert.ok(text.includes((lang?'Your choice as the alternate self':'接听者走的另一条路')+' = "BOARDED-TRAIN"'));
  for(let id of ['past','next','decade','menu'])assert.ok(!OTHERLINE.book(lang,id,data).includes('BOARDED-TRAIN'))
 }
});

test('a return note takes priority over the stock greeting on every line',()=>{
 for(const lang of [0,1])for(const id of ['past','next','decade','other']){
  const note='SYNTHETIC-THREAD';
  const start=OTHERLINE.book(lang,id);
  const back=OTHERLINE.book(lang,id,{note});
  assert.notEqual(start.split('\n').at(-1),back.split('\n').at(-1));
  assert.ok(back.split('\n').at(-1).includes('('+id+')'));
  assert.ok(back.includes('OL2|'+id+'|'));
  assert.ok(back.includes(note)&&!start.includes(note));
  assert.match(back.split('\n').at(-1),/便签|return note/);
  assert.match(back,/猜我怎么回的|Guess my reply/);
 }
});
