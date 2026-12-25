const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {operatorLine:op}=require('../web/operator.js');
const {contacts}=require('../web/contacts.js');
const {OTHERLINE:game}=require('../web/protocol.js');
const {blindCall:blind}=require('../web/blind.js');
const {bridge}=require('../web/bridge.js');
const file=name=>fs.readFileSync(__dirname+'/../'+name,'utf8');
const blocks=text=>Array.from(text.matchAll(/\x60{3}text\n([\s\S]*?)\n\x60{3}/g),m=>m[1]);

test('both classic editions have an isolated ChatGPT Voice page and opt-in reminder',()=>{
 const home=file('classic/README.md');
 for(const i of [0,1]){
  const path=i?'LIVE.en.md':'LIVE.zh.md';
  const guide=file('classic/'+path);
  assert.ok(home.includes('('+path+')'));
  assert.match(guide,i?/only in ChatGPT.*other assistants.*text/i:/仅支持 ChatGPT.*其他 AI.*文字/);
  assert.deepEqual(blocks(guide),[op.prompt(i),op.reminder(i)]);
  assert.ok(guide.includes('[live]: '+op.launch(i)));
  const raw='classic/call/live.'+(i?'en':'zh')+'.txt';
  assert.equal(file(raw),op.prompt(i)+'\n');
  assert.ok(guide.includes('(https://raw.githubusercontent.com/riseagain1/otherline/main/'+raw+')'));
  assert.doesNotMatch(guide,/简版|shorter prompt/);
  assert.equal(op.quick,undefined);
  const url=new URL(op.launch(i));
  assert.equal(url.origin,'https://chatgpt.com');
  assert.deepEqual([...url.searchParams],[['q',op.prompt(i)]]);
  assert.equal(op.launch(i,'PRIVATE NOTE'),op.launch(i));
  const s=op.prompt(i);
  assert.match(s,i?/ChatGPT.*Operator, connect me.*Call back, three days later/s:/ChatGPT.*喂，帮我接通.*帮我回拨，接三天后那通/s);
  assert.match(s,i?/channel is unclear/:/渠道不明/);
  assert.doesNotMatch(s,/一次性文字提醒|Set one text reminder/);
  assert.match(op.prompt(i),i?/Text messages always bypass the operator.*Stop. Wait for my next line/s:/文字里永远不演接线员.*立即停住，等我下一句/s);
  assert.match(op.reminder(i),i?/one text reminder.*three real days.*no names.*succeeds/s:/一次性文字提醒.*现实中的三天后.*不引用剧情.*确认成功/s);
  assert.doesNotMatch(op.reminder(i),/https?:|OL2\||PRIVATE NOTE/);
 }
});

test('every portable prompt stays in text without an operator or a real task',()=>{
 const home=file('classic/README.md');
 for(const i of [0,1]){
  const ticket=home.split('\n').find(l=>l.startsWith(i?'[ticket-en]: ':'[ticket]: '));
  const texts=[new URL(ticket.split(' ')[1]).searchParams.get('q'),game.invitation(i),
   game.book(i,'menu'),game.prompt(i),new URL(contacts.launch(i,'menu')).searchParams.get('q')];
  for(const id of contacts.ids){
   texts.push(new URL(blind.shortcut(i,id)).searchParams.get('q'),blind.prompt(i,id));
   for(const memory of [false,true]){
    texts.push(new URL(contacts.launch(i,id,memory)).searchParams.get('q'),game.book(i,id,{familiar:memory}))
   }
  }
  for(let mask=0;mask<16;mask++)
   texts.push(new URL(bridge.launch(i,!!(mask&1),!!(mask&2),!!(mask&4),!!(mask&8))).searchParams.get('q'));
  if(!i)texts.push(file('call/past.md'));
  for(const t of texts){
   assert.match(t,i?/by text/i:/文字/);
   assert.doesNotMatch(t,/ChatGPT|异时通讯局|接线员|帮我接通|语音模式|创建任务|定时任务|operator|schedule a reminder|live voice/i)
  }
 }
});
test('both builds bundle the same local script without access to microphone, storage or network',()=>{
 const src=file('web/operator.js'),index=file('web/index.html');
 assert.ok(index.includes('src="operator.js"'));
 assert.ok(index.indexOf('src="operator.js"')<index.indexOf('src="app.js"'));
 assert.ok(file('OTHERLINE.html').includes(src));
 assert.doesNotMatch(src,/getUserMedia|mediaDevices|localStorage|fetch\(|XMLHttpRequest|\.sendBeacon|\.clipboard|callMemory|setTimeout\(/)
});

test('the full voice instructions keep the rehearsal private in fiction and a callback on the same clock',()=>{
 for(const i of [0,1]){
  const s=op.prompt(i);
  assert.match(s,i?/dictation, quoted phrases.*reminders do not count/:/听写转文字、引用.*收到提醒都不算.*普通「喂」也不触发/);
  assert.match(s,i?/Never forward the line check.*one chat/s:/不要把试线当成这第一句.*整段仍在同一对话/s);
  assert.match(s,i?/memory setting.*No hindsight.*clocks separate/s:/本局的记忆范围.*过去只知当时.*各线分别记事、计时/s);
  assert.match(s,i?/Ordinary redial skips no time.*reminder alone changes nothing.*never adds another three days/s:/普通回拨不跳时间.*不重复加天.*提醒本身不推进剧情/s);
  assert.match(s,i?/No catchphrase mimicry, voice samples, voiceprints or cloning/:/不做声纹识别或音色克隆/);
  assert.match(s,i?/Never initiate a task/:/不主动建任务/);
 }
});

test('the reminder is optional in either language and never claims the call has already advanced',()=>{
 for(const i of [0,1]){
  const r=op.reminder(i);
  assert.match(r,i?/Redial in three days.*Call back, three days later/:/三天后重拨.*帮我回拨，接三天后那通/);
  assert.match(r,i?/unavailable or unsuccessful.*does not advance/:/不支持或失败.*不推进故事/);
  assert.doesNotMatch(r,/那边已经过了三天|have passed on the other end/);
 }
});
