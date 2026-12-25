const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {bridge}=require('../web/bridge.js');
const {OTHERLINE}=require('../web/protocol.js');
const file=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const classic=name=>file('classic/'+name);
const textBlocks=page=>Array.from(page.matchAll(/\x60{3}text\n([\s\S]*?)\n\x60{3}/g),m=>m[1]);
test('all two-future links send only the complete story and its matching public settings',()=>{
 for(let lang=0;lang<=1;lang++){
  const unique=new Set();
  for(const free of [true,false])for(const hidden of [true,false])for(const fiction of [true,false])for(const memory of [true,false]){
   const url=new URL(bridge.launch(lang,free,hidden,fiction,memory));
   assert.equal(url.origin,'https://chatgpt.com');
   assert.deepEqual([...url.searchParams],[['q',OTHERLINE.prompt(lang,'','',memory,free,hidden,fiction)]]);
   assert.doesNotMatch(url.href,/[()]/);
   const p=url.searchParams.get('q');
   assert.match(p,/🟢.*🟠.*🟣.*OL1/s);
   const settings=p.slice((lang?OTHERLINE.en:OTHERLINE.zh).length);
   const source=lang?(fiction?'Fiction':memory?'Available memory':'This game only'):(fiction?'虚构':memory?'可用记忆':'只用本局');
   assert.ok(settings.includes(JSON.stringify(source)));
   assert.doesNotMatch(settings,/Decision =|Object =|物品 =|分岔 =/);
   if(memory||fiction)assert.equal(url.href,bridge.launch(lang,free,hidden,fiction));
   unique.add(p)
  }
  assert.equal(unique.size,12);
 }
});
test('Classic README, copyable rules and offline build match source',()=>{
 const readme=classic('README.md'), html=classic('OTHERLINE.html');
 const dial=require('../web/contacts.js').contacts.launch;
 const first=readme.indexOf('[▶ 前六个字 · 55 秒](../web/film.mp4)');
 assert.ok(first>=0&&first<120);
 assert.ok(readme.indexOf('[接通一年前的我][past]')>first);
 assert.ok(readme.includes('[past]: '+dial(0,'past')));
 const stories=classic('STORIES.md');
 const past=classic('CALL.md');
 const {contacts}=require('../web/contacts.js');
 assert.ok(past.includes(contacts.list.past.line[0]));
 assert.ok(past.includes('OL2|past|'));
 for(const other of ['next','decade','other'])assert.ok(!past.includes(contacts.list[other].line[0]));
 assert.equal(past,file('call/past.md'));
 assert.ok(readme.includes('(CALL.md)'));
 assert.ok(readme.includes('(STORIES.md)'));
 assert.doesNotMatch(readme,/简版|长版开局|shorter prompt/i);
 for(const lang of [0,1]){
  const invitation=classic(lang?'CALL.en.md':'CALL.md');
  assert.equal(invitation,OTHERLINE.invitation(lang)+'\n');
  assert.equal(invitation.trim(),new URL(dial(lang,'past')).searchParams.get('q'));
  assert.ok(invitation.includes(contacts.list.past.line[lang]));
  assert.ok(invitation.includes(lang?'available long-term memory':'当前能用的长期记忆'));
  assert.match(invitation,lang?/Later discoveries and undated facts/:/后来才听说的事、时间不明/);
  assert.doesNotMatch(invitation,/ChatGPT|Claude|Gemini|OpenAI/i);
  assert.match(invitation,/OL2\|past\|.*next.*decade.*other.*OL1\|/s);
  assert.match(invitation.trim().split('\n').at(-1),/\(past\)/);
  for(const id of contacts.ids.slice(1))assert.ok(!invitation.includes(contacts.list[id].line[lang]))
 }
 assert.match(past,/当时已经知道/);
 assert.match(past,/实在没线索才说/);
 for(const path of ['CALL.md','CALL.en.md','CONTACTS.zh.md','CONTACTS.en.md','PLAY.zh.md','PLAY.en.md','README.md','STORIES.md','OTHERLINE.html']){
  for(const doc of [file(path),classic(path)]) assert.doesNotMatch(doc,/更像我|不像我|熟人模式|Sound like me|Not like me|Familiar mode|More like me|首轮逐字/i,path);
 }
 for(const asset of ['contacts','memories','portraits'])assert.ok(html.includes(file('web/'+asset+'.js')));
 for(const lang of [0,1]){
  const spec=lang?OTHERLINE.en:OTHERLINE.zh;
  assert.deepEqual(textBlocks(classic(lang?'PLAY.en.md':'PLAY.zh.md')),[OTHERLINE.prompt(lang)]);
  const directory=OTHERLINE.book(lang,'menu');
  assert.equal(classic(lang?'CONTACTS.en.md':'CONTACTS.zh.md'),directory+'\n');
  assert.ok(readme.includes('(CONTACTS.'+(lang?'en':'zh')+'.md)'));
  assert.ok(html.includes(spec));
  assert.ok(html.includes(file('web/protocol.js')));
  for(const variant of [[false,true,false],[true,true,false],[false,true,true]])
    assert.ok(stories.includes(']('+bridge.launch(lang,...variant)+')'));
 }
 assert.ok(html.includes(file('web/app.js').replace('const showFilm=true;','const showFilm=false;').replace(/'(ring|door|booth)\.mp3'/g,(_,fx)=>"'data:audio/mpeg;base64,"+fs.readFileSync(__dirname+'/../web/'+fx+'.mp3').toString('base64')+"'")));
 assert.ok(html.includes('const showFilm=false;'));
 assert.doesNotMatch(html,/<script src=/);
 assert.equal(html.match(/data:audio\/mpeg/g).length,3);
 assert.ok(html.includes(file('web/bridge.js')));
 assert.ok(html.includes(file('web/style.css')));
});

test('the browser and bundled builds install contact presets before the full scripts',()=>{
 const vm=require('node:vm');
 const html=classic('OTHERLINE.html');
 const tags=Array.from(file('web/index.html').matchAll(/<script src="(\w+\.js)"><\/script>/g),m=>m[1]);
 const scripts=Array.from(html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g),m=>m[1]);
 assert.equal(tags.length,scripts.length);
 assert.ok(tags.indexOf('contacts.js')<tags.indexOf('protocol.js'));
 for(const offline of [false,true]){
  const env={window:{}};
  vm.createContext(env);
  for(const [idx,name] of tags.entries()){
   if(!['protocol.js','contacts.js'].includes(name))continue;
   vm.runInContext(offline?scripts[idx]:file('web/'+name),env,{filename:name})
  }
  for(const lang of [0,1])assert.equal(env.window.OTHERLINE.invitation(lang),OTHERLINE.invitation(lang))
 }
});

test('shared past links keep the full contact rules and address only the past self',()=>{
 const scene=classic('call/past.md'),readme=classic('README.md');
 const {contacts}=require('../web/contacts.js');
 assert.equal(scene,OTHERLINE.book(0,'past')+'\n');
 assert.ok(scene.includes(contacts.limits[0])&&scene.includes(contacts.list.past.line[0]));
 assert.match(scene,/OL2\|past\|.*next.*decade.*other.*OL1\|/s);
 assert.match(scene,/初次接通时，你的今天比我的今天早一年.*重拨从本线上次接听日算/s);
 assert.match(scene,/接听日期时.*\[YYYY-MM-DD\].*不确定就不写日期/);
 const url='https://github.com/riseagain1/otherline/blob/main/classic/call/past.md';
 assert.ok(readme.includes(']('+url+')'));
 assert.deepEqual(textBlocks(readme),[OTHERLINE.prompt(0),scene.trim(),OTHERLINE.prompt(1),OTHERLINE.invitation(1)]);
 assert.doesNotMatch(scene,/只使用本局|熟人模式|不像我|更像我|联系人名/);
 assert.match(scene.trim().split('\n').at(-1),/当前接听者 一年前的我.*只说上面那句开场/)
});

test('both ticket shortcuts carry the exact copyable dialogue and support a three-day return',()=>{
 const readme=classic('README.md');
 for(const [i,key] of ['ticket','ticket-en'].entries()){
  const ref=readme.split('\n').find(l=>l.startsWith('['+key+']: ')).split(' ')[1];
  const url=new URL(ref);
  assert.equal(url.origin,'https://chatgpt.com');
  assert.equal(ref,bridge.launch(i));
  const words=url.searchParams.get('q');
  assert.ok(readme.includes(']['+key+']'));
  assert.ok(readme.includes('```text\n'+words+'\n```'));
  assert.equal(words,OTHERLINE.prompt(i));
  assert.match(words,i?/What’s one choice.*opposite choices.*exact player words/s:/你最近在犹豫什么.*相反选择.*玩家原话/s);
  assert.match(i?OTHERLINE.en:OTHERLINE.zh,i?/resend the ticket.*Redial in three days.*skips no time/:/双程票发回本对话.*三天后重拨.*重拨」不跳时间/);
 }
});

test('the red ticket and its recovery instructions use the full script in either language',()=>{
 const readme=classic('README.md');
 const zh=readme.split('## 换一通电话')[0],en=readme.split('## English\n')[1].split('**[Blind call]')[0];
 for(const section of [zh,classic('STORIES.md')]){
  assert.match(section,/红色双程票.*完整的中文双线剧本/);
  assert.match(section,/压缩.*二维码.*\(PLAY\.zh\.md\).*复制/);
  assert.doesNotMatch(section,/补一句|只问我最近|想玩完整双线剧情/);
 }
 for(const section of [en,file('movie/README.md')]){
  assert.match(section,/red ticket.*full Chinese script/i);
  assert.match(section,/compressed.*(?:copy|paste) the (?:full|entire)/i);
  assert.ok(section.includes('PLAY.en.md)'));
  assert.doesNotMatch(section,/Pick up in English|Ask for English|For the full story/i);
 }
 for(const [lang,section] of [zh,en].entries()){
  assert.deepEqual(textBlocks(section),[OTHERLINE.prompt(lang)]);
 }
});

test('classic scans retain their original scripts and the public PLAY address remains linked',()=>{
 const readme=classic('README.md');
 for(const [i,lang] of ['zh','en'].entries()){
  const path='PLAY.'+lang+'.md',page=classic(path),header=page.split('\x60\x60\x60text')[0];
  assert.ok(readme.includes(']('+path+')'));
  assert.match(header,/^# .+\n\n\*\*\[[^\]]*ChatGPT[^\]]*\]\[play\]\*\*/);
  assert.ok(header.includes(i?'[中文](PLAY.zh.md)':'[English](PLAY.en.md)'));
  assert.match(header,i?/original chat.*resend the ticket.*Redial in three days/:/原对话.*重发双程票.*三天后重拨/);
  const refs=page.split('\n').filter(l=>l.startsWith('[play]: '));
  assert.deepEqual(refs,['[play]: '+bridge.launch(i)]);
  const link=new URL(refs[0].slice('[play]: '.length));
  assert.deepEqual([...link.searchParams],[['q',OTHERLINE.prompt(i)]]);
  assert.deepEqual(textBlocks(page),[link.searchParams.get('q')]);
 }
});

test('all 19 text launch controls in Classic still point to full game presets',()=>{
 const home=classic('README.md');
 const targets=new Map(Array.from(home.matchAll(/^\[([a-z-]+)\]: (https:\S+)$/gm),m=>[m[1],m[2]]));
 const links=Array.from(home.matchAll(/\]\[([a-z-]+)\]/g),m=>targets.get(m[1]));
 for(const [,url] of home.matchAll(/\]\((https:\/\/chatgpt\.com\/\?q=[^)]*)\)/g))links.push(url);
 assert.equal(links.length,19);
 assert.equal(new Set(links).size,14);
 const {contacts}=require('../web/contacts.js');
 for(const lang of [0,1]){
  assert.ok(links.includes(bridge.launch(lang)));
  for(const id of [...contacts.ids,'menu'])assert.ok(links.includes(contacts.launch(lang,id)));
  assert.ok(links.includes(contacts.launch(lang,'menu',false)));
 }
});

test('the current trailer, its return ticket and the bonus short stay separate',()=>{
 const home=classic('README.md'),stories=classic('STORIES.md');
 for(const page of [home,stories]){
  assert.match(page,/前六个字.*55 秒.*web\/film.mp4/);
  assert.match(page,/三天后》.*media\/three-days.mp4/);
  assert.ok(page.includes('media/return-ticket.jpg?raw=true'));
  assert.ok(page.includes('(PLAY.zh.md)'));
 }
 for(const dest of ['web/film','media/three-days']){
  assert.ok(fs.statSync(__dirname+'/../'+dest+'.mp4').size>100000);
  for(const lang of ['zh','en']){
   const vtt=file(dest+'.'+lang+'.vtt');
   assert.ok(vtt.startsWith('WEBVTT'));
   assert.match(vtt,dest==='web/film'?/Shanghai|上海/:/theater|剧场/);
  }
 }
 assert.ok(fs.statSync(__dirname+'/../media/return-ticket.jpg').size>50000);
});

test('both classic past openings work without external access',()=>{
 const readme=classic('README.md');
 const extracts=textBlocks(readme);
 assert.equal(extracts[1],file('call/past.md').trim());
 assert.equal(extracts.at(-1),classic('CALL.en.md').trim());
 for(const src of [extracts[1],extracts.at(-1),classic('CONTACTS.zh.md'),classic('CONTACTS.en.md'),...textBlocks(classic('PLAY.en.md')),...textBlocks(classic('PLAY.zh.md'))]){
  assert.doesNotMatch(src,/https?:\/\/|ChatGPT|Gemini|Claude|OpenAI/i);
  assert.match(src,/OL1/)
 }
 assert.match(readme,/最懂你的对话 AI.*不用它打开链接/);
 assert.match(readme,/ChatGPT 新对话.*快捷入口/);
 assert.match(readme,/OL2.*新对话/);
});

test('classic bookmarks, QR codes, plain prompts and offline downloads still resolve',()=>{
 for(const name of ['CALL.md','CONTACTS.zh.md','call/past.md','call/live.zh.txt','OTHERLINE.html']){
  assert.equal(file(name),classic(name),name+' differs from the Classic edition');
 }
 for(const name of ['BLIND.md','STORIES.md','LIVE.zh.md']){
  assert.ok(file(name).includes('](classic/'+name+')'),name+' must link to its archived guide');
 }
 // The printed red ticket cannot be redirected to a different game.
 assert.deepEqual(textBlocks(file('PLAY.zh.md')),[OTHERLINE.prompt(0)]);
 assert.ok(file('PLAY.zh.md').includes('](classic/PLAY.en.md)'));
 assert.ok(file('PLAY.zh.md').includes('](classic/README.md)'));
 assert.ok(classic('README.md').includes('](../README.md)'));
 assert.ok(classic('README.md').includes('](../README.md#english)'));
 assert.doesNotMatch(classic('README.md'),/Muyan Arcade|\/update\/latest\.txt|\/shareall/);
});
