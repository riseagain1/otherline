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
