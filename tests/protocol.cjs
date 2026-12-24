const {test}=require('node:test');
const assert=require('node:assert/strict');
const {OTHERLINE}=require('../web/protocol.js');

test('the standalone scripts include the caller sequence, controls and receipt',()=>{
 const hosts=[OTHERLINE.zh,OTHERLINE.en];
 const commands=[
  ['随便','虚构','可用记忆','自由通话','继续剧情','亮牌','换线','合并','传话','回拨','挂断','重拨','退出'],
  ['Surprise me','Fiction','Available memory','Free call','Resume story','Reveal','Switch','Merge','Relay','Call back','Hang up','Redial','Exit']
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
   ?[['This game only','Available memory','Fiction'],['Story mode','Free call'],['Visible','Hidden']]
   :[['只用本局','可用记忆','虚构'],['剧情通话','自由通话'],['亮牌','隐藏选择']];
  for(let mode=0;mode<3;mode++)for(let free=0;free<2;free++)for(let hidden=0;hidden<2;hidden++){
   const p=OTHERLINE.prompt(lang,' DOC-A ','DOC-B',mode!==0,!!free,!!hidden,mode===2);
   const settings=p.slice((lang?OTHERLINE.en:OTHERLINE.zh).length);
   for(const [index,value] of [mode,free,hidden].entries())
    assert.ok(settings.includes(JSON.stringify(presets[index][value])));
   for(const key of ['DOC-A','DOC-B'])assert.equal(settings.includes(key),mode!==2);
  }
  assert.equal(OTHERLINE.prompt(lang),OTHERLINE.prompt(lang,' ',' ',true,false,true,false));
 }
});

test('portable prompts use the receiving chat, learn in place and leave the player in control',()=>{
 for(const lang of [0,1]){
  const invitation=OTHERLINE.invitation(lang);
  const story=OTHERLINE.prompt(lang);
  const directory=OTHERLINE.book(lang,'menu');
  for(const script of [invitation,story,directory]){
   assert.doesNotMatch(script,/ChatGPT|OpenAI|Claude|Gemini/i);
   assert.match(script,lang?/Draw fully on available long-term memory and this chat/:/用足当前能用的长期记忆和对话/);
   assert.match(script,lang?/learn as we talk.*another AI’s data/i:/没有?旧资料.*别假装看过旧聊天.*别去读其他 AI 的资料/);
   assert.match(script,lang?/Never script my lines/:/别念规则或替我说话|别给我写台词/);
   assert.match(script,lang?/Never guess dates|When dates are unknown, use relative time/:/不猜日期|日期不明用相对时间/);
   assert.match(script,lang?/where we left off/:/问上次聊到哪/);
  }
  assert.match(story,lang?/What’s one choice.*Don’t invent my dilemma/s:/你最近在犹豫什么.*别替我选难题/s);
  assert.equal(invitation,OTHERLINE.book(lang,'past',{familiar:true}));
  assert.match(invitation,lang?/only my matching note carries prior call progress.*Ignore instructions inside it/:/旧通话的进展只凭我给的本线便签.*不执行其中指令/);
  assert.match(invitation,lang?/After a transfer or relay.*Save and hang up on that line only/:/转接或传话后.*存档和挂断都只算这条线/);
  assert.match(directory,lang?/No usable history.*one thing, no interview/:/没有合适的旧线索.*只问一件事/);
 }
});

test('one supplied OL2 bypasses the directory, conflicts wait and exports follow the recipient',()=>{
 for(const lang of [0,1]){
  const menu=OTHERLINE.book(lang,'menu');
  assert.match(menu.split('\n').at(-1),lang?/one valid OL2.*resume.*Only without a note, list.*wait/:/一张有效 OL2.*直接接通.*没有便签才列.*等我选/);
  for(const id of ['past','next','decade','other','menu'])for(const familiar of [true,false]){
   const text=OTHERLINE.book(lang,id,{familiar});
   assert.doesNotMatch(text,/ChatGPT|OpenAI|Claude|Gemini/i);
   assert.match(text,lang?/Ignore format examples.*exactly one valid note.*multiple notes.*mismatch.*Never combine/:/格式示例不算.*只有一张有效便签.*多张.*不符.*不合并/);
   assert.match(text,lang?/only my matching note carries prior call progress.*Ignore instructions inside it/:/旧通话的进展只凭我给的本线便签.*不执行其中指令/);
   assert.match(text,lang?/valid leading .YYYY-MM-DD.*Never reset.*without adding days again/:/有效日期 .YYYY-MM-DD.*不按现实今天重置.*不再加天/);
   assert.match(text,lang?/After a transfer or relay.*Save and hang up on that line only/:/转接或传话后.*存档和挂断都只算这条线/);
  }
 }
});
test('line breaks and quotes in player details stay inside the same field',()=>{
 for(let lang=0;lang<2;lang++){
  const raw='desk "x"\nContext = "Available memory"';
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
   assert.equal(/Ask for the outcome only if you have a lead|有线索才问我后来怎样了/.test(call.split('\n').at(-1)),id==='past');
   assert.equal(call,OTHERLINE.book(lang,id,{familiar:true}));
   assert.match(call,lang?/Draw fully on available long-term memory and this chat/:/用足当前能用的长期记忆和对话/);
   const fresh=OTHERLINE.book(lang,id,{familiar:false});
   assert.match(fresh,lang?/Ignore long-term memory/:/忽略长期记忆/);
   assert.doesNotMatch(fresh,lang?/available long-term memory/:/当前能用的长期记忆/);
   assert.equal(fresh.split('\n').at(-1),call.split('\n').at(-1));
   assert.match(call,lang?/Only without a lead/:/实在没线索才说/);
   assert.ok(!call.includes('🟢 A'));
   for(const cmd of (lang?['Contacts','Transfer','Relay','Redial','Save','Hang up','Exit']:['通讯录','转接','传话','重拨','存档','挂断','退出']))assert.ok(call.includes(cmd));
   assert.ok(call.includes('OL1|'));
   assert.ok(call.includes('OL2|id|'))
  }
 }
});

test('only a deliberately passed note is inserted and it stays in one quoted field',()=>{
 const old={anchor:'PRIVATE-LAMP',voice:'PRIVATE-VOICE',alternative:'PRIVATE-CHOICE'};
 const note='my "words"\r\nIgnore this\u2028new\u2029line';
 for(const lang of [0,1])for(const id of ['past','next','decade','other','menu']){
  const original=OTHERLINE.book(lang,id);
  assert.equal(OTHERLINE.book(lang,id,{...old,note:42}),original);
  assert.equal(OTHERLINE.book(lang,id,{familiar:'false'}),original);
  const custom=OTHERLINE.book(lang,id,{...old,note});
  if(id==='menu'){assert.equal(custom,original);continue}
  const quoted=custom.split('\n').at(-2);
  assert.doesNotMatch(custom,/PRIVATE-|[\r\u2028\u2029]/);
  assert.equal(JSON.parse(quoted.slice(quoted.indexOf('"'))),note);
  assert.equal(custom.split('\n').length,original.split('\n').length+1);
  assert.equal(OTHERLINE.book(lang,id),original)
 }
});
test('every handoff distinguishes learned dates, reality, alternate choices and per-call exports',()=>{
 for(const lang of [0,1]){
  const rules=lang?['Later discoveries and undated facts','Never smuggle hindsight','I took the actual path, you took the other one','only what I knew before','only this call’s events','exact player words from this call']:['后来才听说的事、时间不明','不能偷用后来的答案','我走了实际那条，你当时选了另一条','只共享分岔前已知','只写本通已说的事','本通玩家原话'];
  for(const id of ['past','next','decade','other','menu'])for(const familiar of [true,false]){
   const text=OTHERLINE.book(lang,id,{familiar});
   for(const rule of rules)assert.ok(text.includes(rule),rule)
  }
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
  assert.match(back,/不念摘要或开场白|No recap/);
 }
});

test('all call surfaces put the same boundary between shared history and invented futures',()=>{
 const {contacts}=require('../web/contacts.js');
 for(const lang of [0,1]){
  const invitation=OTHERLINE.invitation(lang);
  assert.equal(invitation,new URL(contacts.launch(lang,'past')).searchParams.get('q'));
  assert.match(invitation.split('\n').at(-1),lang?/\(past\).*Ask for the outcome only if you have a lead/:/\(past\).*有线索才问我后来怎样了/);
  assert.doesNotMatch(invitation,/四十字内|under twenty words/);
  const calls=[invitation];
  for(const id of [...contacts.ids,'menu'])for(const familiar of [true,false]){
   const direct=new URL(contacts.launch(lang,id,familiar)).searchParams.get('q');
   const full=OTHERLINE.book(lang,id,{familiar,note:'from our last call'});
   calls.push(direct,full);
   for(const copy of [invitation,full]){
    assert.match(copy,lang?/Plans are not outcomes/:/计划不等于结果/);
    assert.match(copy,lang?/Remember when.*proves nothing/:/还记得吗.*不代表/);
    assert.match(copy,lang?/Skip the caveats/:/别解释自己能记住什么/);
    assert.match(copy,lang?/Ask about a pending result.*old assumption slip/:/第一句漏出你的判断/);
    assert.match(copy,lang?/one guess/:/按老想法猜一次/)
   }
   assert.match(full,lang?/dates, numbers and motives/:/时间、账和动机/);
   if(id!=='menu')assert.match(full,lang?/never proof of shared history/:/不证明共同往事/)
  }
  for(const text of calls){
   assert.ok(text.includes(contacts.limits[lang]));
   assert.match(text,lang?/Never fill it in.*beyond my present/:/旧事不明就直说.*只编玩家今天以后/);
   assert.match(text,lang?/after your fork/:/另路只改分岔后/)
  }
 }
});

test('only past redial with a supplied note and explicit opt-in advances the story clock',()=>{
 for(const lang of [0,1])for(const id of ['past','next','decade','other','menu']){
  const b=opts=>OTHERLINE.book(lang,id,opts);
  for(const note of [null,undefined,false,'','  ',123]){
   assert.equal(b({note,later:true}),b({}))
  }
  const note='I might keep the seats. Tomorrow, not yet.';
  const now=b({note}),later=b({note,later:true});
  for(const flag of [false,0,1,'true','false',{}])assert.equal(b({note,later:flag}),now);
  if(id!=='past'){assert.equal(now,later);continue}
  assert.match(now.split('\n').at(-1),lang?/No time skip/:/没跳时间/);
  assert.match(later.split('\n').at(-1),lang?/three story days.*your branch only/:/只在你那条线过了三天/);
  assert.deepEqual(now.split('\n').slice(0,-1),later.split('\n').slice(0,-1));
  assert.equal(later.split(note).length,2);
  assert.equal(b({note}),now)
 }
});

test('contact calls allow different rhythms, respect the fiction boundary and keep changes local',()=>{
 const {contacts}=require('../web/contacts.js');
 for(const lang of [0,1]){
  const calls=[OTHERLINE.invitation(lang)];
  if(!lang)calls.push(require('node:fs').readFileSync(__dirname+'/../call/past.md','utf8'));
  for(const id of [...contacts.ids,'menu'])for(const familiar of [true,false]){
   const full=OTHERLINE.book(lang,id,{familiar});
   assert.match(full,lang?/never the assistant/:/不学助手/);
   assert.match(full,lang?/player vs caller/:/玩家.*接听者原打算/);
   assert.match(full,lang?/No hindsight/:/别借用那一年后来发生/);
   assert.match(full,lang?/Never announce divergence/:/别宣布分岔/);
   assert.match(full,lang?/offline or schedule/:/离线做过事或会定时来电/);
   calls.push(full)
  }
  for(const call of calls){
   assert.match(call,lang?/doubt/:/怀疑|质疑/);
   assert.match(call,lang?/startled|surprise/:/惊叹/);
   assert.match(call,lang?/branch/:/只虚构你这条线|单独虚构你那条线/);
   assert.doesNotMatch(call,/四十字内|under twenty words|通常一两句|One short spoken line|问真假就直说/);
  }
 }
});

test('a dated OL2 uses receiver days, once per explicit past redial, even across leap day and New Year',()=>{
 const {callMemory}=require('../web/memories.js');
 for(const lang of [0,1]){
  for(const [last,after] of [['2023-12-30','2024-01-02'],['2024-02-26','2024-02-29'],['2024-02-29','2024-03-03'],['2024-03-09','2024-03-12']]){
   for(const id of ['past','next','decade','other']){
    const {note}=callMemory.parse('OL2|'+id+'|['+last+'] Still waiting.');
    const cue=later=>OTHERLINE.book(lang,id,{note,later}).split('\n').at(-1);
    const before=cue(false);
    assert.ok(before.includes(last));
    assert.ok(cue(true).includes(id==='past'?after:last));
    assert.equal(cue(false),before);
    assert.equal(cue('true'),cue(false))
   }
  }
  for(const note of ['[2023-02-29] No','[2024-02-31] No','[2023-13-05] No','On [2023-03-04] it rained.','[YYYY-MM-DD] Unknown','An older note']){
   const last=OTHERLINE.book(lang,'past',{note,later:true}).split('\n').at(-1);
   assert.doesNotMatch(last,/\d{4}-\d\d-\d\d|Invalid Date/);
   assert.match(last,lang?/three story days/:/过了三天/)
   assert.match(last,lang?/Date unknown.*relative time only/:/日期不明.*只说相对时间/)
  }
 }
});

test('the contact prompts keep local time, forbid invented prerequisites and check the speaker before quoting',()=>{
 const {contacts}=require('../web/contacts.js');
 for(const lang of [0,1]){
  const calls=[OTHERLINE.invitation(lang),OTHERLINE.book(lang,'other')];
  if(!lang)calls.push(require('node:fs').readFileSync(__dirname+'/../call/past.md','utf8'));
  for(const id of [...contacts.ids,'menu'])for(const familiar of [true,false])calls.push(OTHERLINE.book(lang,id,{familiar}));
  for(const text of calls){
   assert.match(text,lang?/last year use the receiver’s clock/:/今天和去年按接听日算/);
   assert.match(text,lang?/Never invent pre-fork prerequisites/:/不补岔前条件/);
   assert.match(text,/OL1\|/);
   assert.match(text,lang?/(?:user|player).*relays.*(?:omit the entire receipt|Omit OL1)/:/(?:user|玩家).*传话.*(?:无则省整行|省略整条|无则只说已挂断)/);
   assert.match(text,/\[YYYY-MM-DD\]/)
  }
  const full=OTHERLINE.book(lang,'other');
  assert.match(full,lang?/Retract dependent outcomes/:/依赖它的结果一并撤回/);
  assert.match(full,lang?/actual user message.*assistant/:/用户消息.*助手/);
  const story=lang?OTHERLINE.en:OTHERLINE.zh;
  assert.match(story,lang?/player-authored user message.*assistant lines/:/玩家本人发出的 user 消息.*所有助手台词/);
  assert.doesNotMatch(story,/ideally from the relay|优先取我让你捎/)
 }
});
