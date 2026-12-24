const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Exercise actual call handlers without a browser dependency. Only the fields,
// actions and dialog lifecycle used by the directory are modeled here.
function dialer(lang=0){
 const nodes=new Map(),storage=new Map(),get=id=>nodes.get(id);
 class Field{
  constructor(id){
   assert.ok(!nodes.has(id),'duplicate DOM id '+id);
   this.id=id;this.value='';this.checked=false;this.dataset={};this.children=[];
   nodes.set(id,this)
  }
  set innerHTML(html){
   this.replaceChildren();
   this.markup=html;
   this.addFields(html)
  }
  addFields(html){
   for(const [tag,id] of html.matchAll(/<[^>]+?\bid="([^"]+)"[^>]*>/g)){
    const child=new Field(id);
    child.isInput=tag.startsWith('<input ');
    child.className=tag.match(/class="([^"]+)"/)?.[1]||'';
    child.hidden=/\shidden\b/.test(tag);
    child.placeholder=tag.match(/placeholder="([^"]+)"/)?.[1]||'';
    child.href=tag.match(/href="([^"]+)"/)?.[1];
    this.children.push(child)
   }
  }
  insertAdjacentHTML(where,html){
   assert.equal(this.id,'import');assert.equal(where,'afterend');
   const inner=get('inner');
   inner.markup+=html;inner.addFields(html)
  }
  querySelectorAll(selector){
   if(selector==='[data-uid]:enabled')return [];
   assert.equal(selector,'input, #seed');
   return this.children.filter(child=>child.isInput||child.id==='seed')
  }
  replaceChildren(){
   for(const child of this.children)nodes.delete(child.id);
   this.children=[];this.textContent='';this.markup=''
  }
  showModal(){this.open=true}
  close(){this.open=false;this.listeners?.close?.();get('inner').replaceChildren()}
  setAttribute(key,value){this[key]=value}
  removeAttribute(key){delete this[key]}
  getContext(){return {}}
  focus(){}
  select(){this.selected=true}
  setSelectionRange(start,end){this.range=[start,end]}
  addEventListener(type,fn,options){if(!options?.once)(this.listeners??={})[type]=fn}
 }
 for(const id of ['home','app','inner','sheet','audio','archive','lang','signal','notice'])new Field(id);
 const env={
  document:{body:new Field('body'),documentElement:{},getElementById:get,addEventListener:Field.prototype.addEventListener},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  setTimeout(){},clearTimeout(){},matchMedia:()=>({matches:true}),performance,portraits:{paint(){}},navigator:{},
  requestAnimationFrame(){},scrollTo(){},addEventListener(){}
 };
 env.window=env;vm.createContext(env);
 for(const name of ['episodes','contacts','protocol','bridge','memories','operator','app']){
  const filename=require.resolve('../web/'+name+'.js');
  vm.runInContext(fs.readFileSync(filename,'utf8'),env,{filename})
 }
 const click=id=>{
  const target=get(id);
  assert.ok(target&&!target.disabled&&!target.hidden,id);
  return target.onclick({detail:1})
 };
 const type=(id,text)=>{get(id).value=text;get(id).oninput()};
 if(lang)click('lang');
 return {get,click,type,env,storage}
}

function checkPrivateCopy(feedback,lang){
 const html=feedback.markup;
 assert.match(html,lang?/^Copied.*AI chat.*<a class="link"/:/^已复制.*AI 对话.*粘贴并发送.*<a class="link"/);
 assert.deepEqual([...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['https://chatgpt.com/']);
 assert.match(html,/rel="noopener noreferrer" referrerpolicy="no-referrer"/);
 assert.doesNotMatch(html,/ONE-OFF-NOTE|PRIVATE|Return to the platform/);
}

test('all contacts lead with the full prompt and keep both ChatGPT shortcuts secondary',()=>{
 for(const lang of [0,1]){
  const {get,click,env,storage}=dialer(lang);
  const {contacts,OTHERLINE}=env,initial=[...storage];
  const obsolete=/更像我|不像我|熟人模式|Sound like me|Not like me|Familiar mode|<(input|textarea)\b/i;
  for(const id of contacts.ids){
   click('pick-'+id);
   const markup=get('app').markup;
   assert.doesNotMatch(markup,obsolete);
   assert.match(markup,lang?/AI chat that knows you.*Asks to use memory if available/:/熟悉你的 AI 对话.*默认请 AI 参考可用记忆，没有也能聊/);
   assert.ok(get('memoryInfo')&&markup.indexOf('id="memoryInfo"')<markup.indexOf('id="copyHere"'));
   assert.ok(markup.indexOf('id="copyHere"')<markup.indexOf('id="dial"'));
   assert.equal(get('copyHere')['aria-describedby'],'memoryInfo');
   assert.match(get('copyHere').className,/\bprimary\b/);
   assert.match(markup,lang?/Copy full prompt.*New ChatGPT chat/:/复制完整开局词.*ChatGPT 新对话/);
   assert.equal(get('dial').className,'link');
   assert.equal(get('dial').href,contacts.launch(lang,id,true));
   assert.ok(!get('resumeSaved'));
   click('guide');
   assert.doesNotMatch(get('inner').markup,obsolete);
   assert.match(get('inner').markup,lang?/read or export/:/不会读取或导出/);
   assert.match(get('inner').markup,lang?/chat back and forth by text.*No memory\?/:/能来回发文字的 AI.*没有记忆也能聊/);
   assert.match(get('inner').markup,lang?/“Save” before hanging up.*just the OL2 line.*OL1 receipt/:/挂断前先说「存档」.*只把 OL2 那一行.*OL1 回执/);
   assert.match(get('inner').markup,lang?/Copy prompt without memory.*New ChatGPT chat without memory/:/这通不用记忆 · 复制开局词.*ChatGPT 新对话 · 这通不用记忆/);
   assert.equal(get('copyOnce').href,undefined);
   assert.equal(get('copyOnce')['aria-describedby'],'onceInfo');
   assert.equal(get('dialOnce').href,contacts.launch(lang,id,false));
   assert.notEqual(get('dialOnce').href,get('dial').href);
   const onceText=new URL(get('dialOnce').href).searchParams.get('q');
   click('dialOnce');
   assert.equal(get('raw').value,onceText);
   assert.equal(get('raw').value,OTHERLINE.book(lang,id,{familiar:false}));
   assert.match(get('inner').markup,lang?/link fails.*any AI chat/:/链接打不开.*你选的 AI 对话/);
   click('close');
   assert.equal(get('dial').href,contacts.launch(lang,id,true));
   const directText=new URL(get('dial').href).searchParams.get('q');
   click('dial');
   assert.equal(get('raw').value,directText);
   assert.equal(get('raw').value,OTHERLINE.book(lang,id));
   assert.notEqual(get('raw').value,OTHERLINE.book(lang,id,{familiar:false}));
   click('close')
  }
  assert.deepEqual([...storage],initial)
 }
});

test('voice stays on the ChatGPT path and an optional text reminder is a separate manual request',async()=>{
 for(const lang of [0,1]){
  const {get,click,env,storage}=dialer(lang),line=env.operatorLine,copies=[];
  env.navigator.clipboard={writeText:async text=>copies.push(text)};
  env.callMemory.put('next','PRIVATE-CALL');
  click('pick-next');
  const before=[...storage],textHref=get('dial').href;
  assert.ok(get('resumeSaved'));
  assert.match(get('app').markup,lang?/Play by text.*ChatGPT Voice/:/文字玩法.*ChatGPT 语音/);
  assert.equal(get('operator').href,undefined);
  click('operator');
  assert.equal(get('operatorNew').href,line.launch(lang));
  assert.equal(new URL(get('operatorNew').href).searchParams.get('q'),get('raw').value);
  assert.notEqual(get('operatorNew').href,textHref);
  assert.match(get('inner').markup,lang?/Operator, connect me.*Call back.*other AIs, use text/:/喂，帮我接通.*帮我回拨.*其他 AI 暂用文字玩法/);
  assert.doesNotMatch(get('inner').markup,/PRIVATE-CALL/);
  assert.equal(get('raw').value,line.prompt(lang));
  assert.equal(copies.length,0);
  await click('copy');
  assert.match(get('feedback').textContent,lang?/original ChatGPT chat/:/原来的 ChatGPT 对话/);
  click('reminderInfo');
  assert.equal(get('raw').value,line.reminder(lang));
  assert.match(get('inner').markup,lang?/ChatGPT to confirm creation.*one text reminder.*won’t start a voice call/:/ChatGPT 确认创建.*一次文字提醒.*不会自动拨号/);
  assert.match(get('inner').markup,lang?/Redial in three days.*Call back, three days later/:/三天后重拨.*帮我回拨，接三天后那通/);
  assert.doesNotMatch(get('inner').markup,/href=|PRIVATE-CALL/);
  assert.equal(copies.length,1);
  await click('copy');
  assert.match(get('feedback').textContent,lang?/Copied only/:/仅已复制/);
  assert.deepEqual(copies,[line.prompt(lang),line.reminder(lang)]);
  assert.doesNotMatch(copies.join(''),/PRIVATE-CALL/);
  click('operatorBack');
  assert.equal(get('raw').value,line.prompt(lang));
  click('close');
  assert.equal(get('dial').href,textHref);
  assert.deepEqual([...storage],before)
 }
});

test('voice and reminder copy failures offer only the relevant ChatGPT text',async()=>{
 const {get,click,env}=dialer();
 click('operator');
 let reject;
 env.navigator.clipboard={writeText:()=>new Promise((_,fail)=>{reject=fail})};
 const pending=click('copy');
 click('reminderInfo');
 reject();await pending;
 assert.ok(!get('manual').open);
 delete env.navigator.clipboard;
 for(const script of [env.operatorLine.reminder(0),env.operatorLine.prompt(0)]){
  await click('copy');
  assert.ok(get('manual').open&&get('raw').selected);
  assert.equal(get('raw').value,script);
  assert.match(get('feedback').textContent,/原来的 ChatGPT 对话/);
  if(get('operatorBack'))click('operatorBack')
 }
});

test('the archive opens the film with a direct full-story link in the selected language',()=>{
 for(const lang of [0,1]){
  const {click,get,env}=dialer(lang);
  click('archive');
  assert.match(get('inner').markup,lang?/Import a call receipt.*Watch The First Six Words/:/导入通话回执.*观看短片《前六个字》/);
  assert.doesNotMatch(get('inner').markup,/ChatGPT|三天后|Three Days Later|49 秒|49 sec/);
  click('preview');
  const film=get('inner').markup;
  assert.match(film,lang?/OTHERLINE · The First Six Words/:/异时来电 · 前六个字/);
  for(const source of ['film.mp4','film.en.vtt','film.zh.vtt'])assert.ok(film.includes('src="'+source+'"'));
  assert.deepEqual([...new URL(get('movieStart').href).searchParams],[['q',env.OTHERLINE.prompt(lang)]]);
  assert.equal(get('saveTicket').href,'return-ticket.jpg');
  assert.match(film,/download="OTHERLINE-Return-Ticket.jpg"/);
  let paused=false;
  get('movie').pause=()=>{paused=true};
  click('movieStart');
  assert.equal(paused,true);
  click('close');click('archive');click('import');
  assert.ok(get('token'));
  assert.doesNotMatch(get('inner').markup,/ChatGPT/);
 }
});

test('unrecognized labels need preview, routing and a separate action to persist',()=>{
 for(const lang of [0,1]){
  const {get,click,type,env}=dialer(lang);
  click('notes');
  const note='Blue umbrella </p><img src=x> and a bell.';
  type('inNote','OL2|YellowUmbrella|'+note);
  assert.equal(get('previewNote').textContent,note);
  assert.ok(!get('inner').markup.includes(note));
  assert.ok(get('keep').disabled&&get('resume').disabled);
  for(const id of env.contacts.ids)assert.equal(get('route-'+id).hidden,false);
  type('inNote','OL2|ONE_YEN|'+note+'\nOL2|ONE_YEN|ambiguous');
  assert.equal(get('routing').hidden,true);
  assert.equal(get('route-next').onclick,null);
  assert.equal(get('keep').disabled,true);
  type('inNote','OL2|ONE_YEN|'+note);
  click('route-next');
  assert.equal(get('editNote').value,note);
  assert.ok(env.contacts.ids.every(id=>!env.callMemory.read(id)));
  click('keep');
  assert.equal(env.callMemory.read('next').note,note);
  assert.equal(env.callMemory.read('past'),null);
  click('close');
  assert.ok(!get('app').markup.includes(note));
  assert.equal(get('dial').href,env.contacts.launch(lang,'next'));
  click('guide');
  assert.equal(get('dialOnce').href,env.contacts.launch(lang,'next',false));
  click('dialOnce');
  assert.ok(!get('raw').value.includes(note));
  click('close');
  assert.equal(get('resumeSaved').href,undefined);
  click('resumeSaved');
  assert.equal(get('returnNote').value,note);
  assert.equal(get('raw').value,env.OTHERLINE.book(lang,'next',{note}));
  assert.ok(!get('inner').markup.includes(note));
  type('returnNote','OL2|past|wrong line');
  assert.ok(get('copy').disabled&&get('manual').hidden);
  assert.equal(get('raw').value,'');
  type('returnNote','one call only');
  assert.ok(get('raw').value.includes('one call only'));
  assert.ok(!get('copy').disabled&&!get('manual').hidden);
  assert.ok(!get('inner').markup.includes('href='));
  click('close');click('dial');
  assert.ok(!get('raw').value.includes('one call only')&&!get('raw').value.includes(note));
  assert.equal(env.callMemory.read('next').note,note);
  click('bringNote');
  type('inNote','OL2|past|just for the past');
  for(const id of env.contacts.ids)assert.equal(get('route-'+id).hidden,id!=='past');
  assert.equal(get('keep').disabled,true);
  click('route-past');
  click('resume');
  assert.ok(get('raw').value.includes('just for the past'));
  assert.ok(!get('raw').value.includes(note));
  assert.equal(env.callMemory.read('past'),null)
 }
});

test('an OL1 line stays out of the poster until the player claims it or writes their own',()=>{
 for(const lang of [0,1]){
  const {get,click,type,env,storage}=dialer(lang),before=[...storage],posters=[];
  let edit;
  env.poster=(title,quote,source,fields)=>{
   posters.push([title,quote]);
   edit=()=>env.editReceipt(title,quote,fields)
  };
  const title='</label><img src=x>',quote='PRIVATE </p><img src=x>',mine=lang?'Save my seat.':'留个座。';
  click('receipt');
  assert.match(get('inner').markup,lang?/just the OL1 line/:/只需挂断时的 OL1 那一行/);
  assert.doesNotMatch(get('inner').markup,/ChatGPT|whole ending|整段结局/);
  assert.ok(get('receiptOffer').hidden);
  type('token','A caller spoke.\n**OL1｜'+title+'｜'+quote+'**');
  assert.equal(get('receiptTitle').value,title);
  assert.equal(get('receiptQuote').value,'');
  assert.equal(get('previewQuote').textContent,quote);
  assert.ok(!get('receiptOffer').hidden);
  assert.match(get('inner').markup,lang?/I said this/:/这是我说的/);
  assert.doesNotMatch(get('inner').markup,/PRIVATE|<img|href=/);
  click('make');
  assert.deepEqual(posters,[]);
  click('useQuote');
  assert.equal(get('receiptQuote').value,quote);
  assert.ok(get('receiptOffer').hidden);
  click('make');
  assert.deepEqual(posters,[[title,quote]]);
  edit();
  assert.equal(get('token').value,'');
  assert.equal(get('receiptQuote').value,quote);
  type('token','OL1|New|Someone else');
  assert.equal(get('receiptQuote').value,'');
  type('receiptQuote',mine);click('make');
  assert.deepEqual(posters.at(-1),['New',mine]);
  edit();type('token','OL1|Last|Caller');
  assert.equal(get('receiptQuote').value,mine);
  click('close');click('receipt');
  type('receiptQuote',mine);click('make');
  assert.deepEqual(posters.at(-1),[lang?'A Year from Today':'明年今天',mine]);
  assert.deepEqual([...storage],before)
 }
});

test('replacing or clearing a receipt drops old suggestions and adopted lines but keeps player edits',()=>{
 for(const lang of [0,1]){
  const {get,click,type,env}=dialer(lang),posters=[];
  env.poster=(title,quote)=>posters.push([title,quote]);
  click('receipt');
  const first='OL1|First|Old line',second='OL1|Second|New line';
  type('token',first);
  const stale=get('useQuote').onclick;
  type('token',second);stale();
  assert.equal(get('receiptQuote').value,'');
  assert.equal(get('previewQuote').textContent,'New line');
  click('useQuote');type('token',first);
  assert.equal(get('receiptQuote').value,'');
  assert.equal(get('previewQuote').textContent,'Old line');
  for(const invalid of ['',first+'|extra','OL1|Missing|','OL1|Long|'+'x'.repeat(151)]){
   type('token',first);click('useQuote');type('token',invalid);
   assert.equal(get('receiptTitle').value,'');
   assert.equal(get('receiptQuote').value,'');
   assert.equal(get('previewQuote').textContent,'');
   assert.ok(get('receiptOffer').hidden);
   assert.equal(get('useQuote').onclick,null);
   click('make')
  }
  assert.deepEqual(posters,[]);
  type('token','END 03 · Legacy\n“Caller text.”');
  assert.equal(get('receiptTitle').value,'Legacy');
  assert.equal(get('receiptQuote').value,'');
  assert.ok(get('receiptOffer').hidden);
  type('token',first);
  const pending=get('useQuote').onclick;
  type('receiptTitle','Second');type('receiptQuote','New line');pending();
  assert.equal(get('receiptQuote').value,'New line');
  for(const value of [second,'',first]){
   type('token',value);
   assert.ok(get('receiptOffer').hidden);
   assert.equal(get('receiptTitle').value,'Second');
   assert.equal(get('receiptQuote').value,'New line')
  }
  click('make');
  assert.deepEqual(posters,[['Second','New line']])
 }
});

test('notes stay out of links and unsaved drafts stay local until an explicit copy',async()=>{
 const {get,click,type,env,storage}=dialer();
 click('notes');
 type('editNote','PRIVATE-THREAD');
 click('resume');
 assert.ok(get('raw').value.includes('PRIVATE-THREAD'));
 assert.ok(!get('inner').markup.includes('PRIVATE-THREAD'));
 await click('copy');
 assert.ok(get('raw').selected&&get('manual').open);
 let finish;
 env.navigator.clipboard={writeText:()=>new Promise(resolve=>{finish=resolve})};
 const stale=click('copy');
 type('returnNote','updated draft');
 finish();await stale;
 assert.ok(!get('copy').hidden);
 const pending=click('copy');
 click('close');click('pick-decade');click('dial');
 finish();await pending;
 assert.ok(!get('copy').hidden);
 assert.ok(!get('raw').value.includes('updated draft'));
 assert.ok(!get('raw').value.includes('PRIVATE-THREAD'));
 let saved;
 env.navigator.clipboard.writeText=async text=>{saved=text};
 click('bringNote');type('editNote','ONE-OFF-NOTE');click('resume');
 assert.equal(saved,undefined);
 await click('copy');
 assert.equal(saved,env.OTHERLINE.book(0,'decade',{note:'ONE-OFF-NOTE'}));
 checkPrivateCopy(get('feedback'),0);
 assert.doesNotMatch(get('inner').markup,/href=|ChatGPT/);
 assert.equal(storage.size,0)
});

test('two futures defaults to memory, keeps private story details out of links and leaves contacts unchanged',async()=>{
 for(const lang of [0,1]){
  const {get,click,type,env}=dialer(lang),writes=[];
  env.navigator.clipboard={writeText:async text=>writes.push(text)};
  const choose=i=>{
   for(let j=0;j<3;j++)get('mode'+j).checked=i===j;
   get('mode'+i).oninput()
  };
  click('personal');
  assert.ok(get('mode2').checked);
  assert.ok(get('inner').markup.indexOf('id="copy"')<get('inner').markup.indexOf('id="instant"'));
  assert.equal(get('copy').className,'primary');
  assert.equal(get('instant').className,'secondary');
  assert.match(get('inner').markup,lang?/New ChatGPT chat/:/ChatGPT 新对话/);
  assert.equal(get('instant').href,env.bridge.launch(lang,false,true,false,true));
  assert.equal(get('raw').value,env.OTHERLINE.prompt(lang,'','',true,false,true,false));
  assert.doesNotMatch(get('raw').value,/ChatGPT|https?:\/\//);
  for(const mode of [2,0,1])for(const free of [true,false])for(const hidden of [false,true]){
   get('free').checked=free;
   get('hiddenChoice').checked=hidden;
   choose(mode);
   assert.equal(get('instant').href,env.bridge.launch(lang,free,hidden,mode===0,mode===2));
   assert.equal(get('raw').value,env.OTHERLINE.prompt(lang,'','',mode===2,free,hidden,mode===0));
   assert.equal(new URL(get('instant').href).searchParams.get('q'),get('raw').value);
   assert.equal(get('feedback').textContent,'');
   assert.equal(get('copy').className,'primary');
   await click('copy');
   assert.equal(writes.at(-1),get('raw').value);
   assert.match(get('feedback').textContent,lang?/Copied.*AI chat/:/已复制.*AI 对话/);
   assert.doesNotMatch(get('feedback').textContent,/ChatGPT/);
  }
  type('seed','PRIVATE-CHOICE');
  assert.equal(get('instant').href,undefined);
  choose(2);
  assert.ok(get('instant').hidden);
  assert.equal(get('instant').href,undefined);
  assert.ok(get('raw').value.includes('PRIVATE-CHOICE'));
  assert.equal(get('copy').className,'primary');
  assert.match(get('handoff').textContent,lang?/chosen AI.*out of links/:/你选的 AI.*不会放进链接/);
  assert.equal(writes.length,12);
  await click('copy');
  assert.equal(writes.at(-1),get('raw').value);
  checkPrivateCopy(get('feedback'),lang);
  choose(0);
  assert.equal(get('feedback').markup,'');
  assert.equal(get('instant').href,env.bridge.launch(lang,false,true,true,false));
  assert.ok(!get('raw').value.includes('PRIVATE-CHOICE'));
  click('close');click('dial');
  assert.equal(get('raw').value,env.OTHERLINE.book(lang,'past'))
 }
});

test('a correct-looking but misaddressed tag needs explicit correction and never moves an existing note',()=>{
 for(const lang of [0,1]){
  const {click,get,env,type}=dialer(lang);
  env.callMemory.put('next','Only for next');
  click('notes');
  for(const id of ['next','past']){
   type('inNote','OL2|'+id+'|What did I say about the van?');
   click('correctTag');
   assert.equal(get('keep').disabled,true);
   for(const k of env.contacts.ids)assert.ok(!get('route-'+k).hidden);
   click('route-past');
   assert.equal(get('editNote').value,'What did I say about the van?');
   assert.equal(env.callMemory.read('past'),null);
   assert.equal(env.callMemory.read('next').note,'Only for next');
  }
  click('keep');
  assert.equal(env.callMemory.read('past').note,'What did I say about the van?');
  assert.equal(env.callMemory.read('next').note,'Only for next')
 }
});

test('deleting a local note leaves other contacts intact and has no external action',()=>{
 for(const lang of [0,1]){
  const {click,get,env}=dialer(lang);
  env.callMemory.put('past','PRIVATE-PAST');
  env.callMemory.put('other','PRIVATE-OTHER');
  click('notes');click('forget');
  assert.match(get('inner').markup,lang?/local note only.*AI chat stays intact/:/只删除本机.*AI 中的对话会保留/);
  assert.doesNotMatch(get('inner').markup,/ChatGPT|href=|PRIVATE/);
  click('cancel');
  assert.equal(get('editNote').value,'PRIVATE-PAST');
  click('forget');click('deleteNote');
  assert.equal(env.callMemory.read('past'),null);
  assert.equal(env.callMemory.read('other').note,'PRIVATE-OTHER');
  assert.ok(!get('resumeSaved'));
 }
});

test('both full prompts are contact-specific and never copy saved notes or change memory preferences',async()=>{
 for(const lang of [0,1]){
  const {get,click,env}=dialer(lang);
  const copied=[];
  env.navigator.clipboard={writeText:async text=>copied.push(text)};
  for(const id of env.contacts.ids)env.callMemory.put(id,'PRIVATE-'+id);
  for(const id of ['next','decade','other','past']){
   click('pick-'+id);
   assert.ok(get('resumeSaved'));
   assert.match(get('app').markup,lang?/Copy full prompt<small>No note/:/复制完整开局词<small>不带便签/);
   assert.equal(get('copyHere').href,undefined);
   const before=copied.length;
   click('guide');
   await click('copyOnce');
   assert.equal(copied.length,before+1);
   assert.match(get('notice').textContent,lang?/Copied the memory-free prompt/:/已复制「这通不用记忆」开局词/);
   assert.equal(copied.at(-1),env.OTHERLINE.book(lang,id,{familiar:false}));
   assert.doesNotMatch(copied.at(-1),/PRIVATE-|ChatGPT|https?:\/\//);
   assert.ok(!get('sheet').open);
   await click('copyHere');
   assert.equal(copied.length,before+2);
   assert.equal(copied.at(-1),env.OTHERLINE.book(lang,id));
   assert.doesNotMatch(copied.at(-1),/PRIVATE-|ChatGPT|https?:\/\//);
   assert.match(get('notice').textContent,lang?/Copied.*AI chat/:/已复制.*AI 对话/);
   assert.doesNotMatch(get('notice').textContent,/ChatGPT/);
   assert.equal(env.callMemory.read(id).note,'PRIVATE-'+id);
   assert.ok(!get('sheet').open)
  }
 }
});
test('manual copy fallback keeps the right caller and ignores a late failure',async()=>{
 const {get,click,env}=dialer();
 let reject;
 env.navigator.clipboard={writeText:()=>new Promise((_,r)=>{reject=r})};
 const pending=click('copyHere');
 click('pick-next');
 reject(new Error('clipboard denied'));
 await pending;
 assert.ok(!get('sheet').open);
 delete env.navigator.clipboard;
 await click('copyHere');
 assert.ok(get('sheet').open&&get('manual').open&&get('raw').selected);
 assert.equal(get('raw').value,env.OTHERLINE.book(0,'next'));
 assert.deepEqual(get('raw').range,[0,get('raw').value.length]);
 assert.equal(get('notice').textContent,undefined)
});

test('denied clipboard still selects the memory-free prompt and never reopens a dismissed guide',async()=>{
 for(const lang of [0,1]){
  const {click,get,env}=dialer(lang);
  let reject;
  env.navigator.clipboard={writeText:()=>new Promise((_,r)=>{reject=r})};
  click('guide');
  const pending=click('copyOnce');
  click('close');click('pick-other');click('guide');
  reject(new Error('clipboard denied'));await pending;
  assert.ok(get('copyOnce')&&!get('raw'));
  env.navigator.clipboard.writeText=async()=>{throw Error('clipboard denied')};
  await click('copyOnce');
  const text=env.OTHERLINE.book(lang,'other',{familiar:false});
  assert.ok(get('sheet').open&&get('manual').open&&get('raw').selected);
  assert.equal(get('raw').value,text);
  assert.deepEqual(get('raw').range,[0,text.length]);
  assert.doesNotMatch(get('inner').markup,/ChatGPT|href=/);
  assert.match(get('inner').markup,lang?/No memory/:/这通不用记忆/);
  assert.match(get('feedback').textContent,lang?/Copy the full text below/:/手动复制下方全文/);
  await click('copy');
  assert.match(get('feedback').textContent,lang?/Copy the full text below/:/手动复制下方全文/);
  assert.deepEqual(get('raw').range,[0,text.length])
 }
});

test('switching AIs carries only the reviewed OL2 note even without storage or long-term memory',async()=>{
 for(const lang of [0,1]){
  const {click,get,type,env,storage}=dialer(lang),before=[...storage],writes=[];
  env.localStorage.setItem=()=>{throw Error('storage denied')};
  env.navigator.clipboard={writeText:async text=>writes.push(text)};
  const note='[2026-04-14] Return to the platform.';
  click('notes');
  assert.doesNotMatch(get('inner').markup,/ChatGPT/);
  type('inNote','PRIVATE-HISTORY\nOL2|past|'+note+'\nOL1|Private|PRIVATE-QUOTE');
  click('keep');
  assert.match(get('noteHint').textContent,lang?/Storage unavailable/:/本机禁止存储/);
  click('resume');
  assert.equal(get('skipMemory').checked,false);
  assert.equal(get('raw').value,env.OTHERLINE.book(lang,'past',{note}));
  assert.match(get('inner').markup,lang?/only this note.*without the chat history/:/只带上面这张便签，不带聊天记录/);
  assert.doesNotMatch(get('inner').markup,/href=|ChatGPT|PRIVATE/);
  get('skipMemory').checked=true;get('skipMemory').oninput();
  assert.equal(writes.length,0);
  for(const later of [false,true]){
   get('laterCall').checked=later;get('laterCall').oninput();
   assert.equal(get('feedback').markup,'');
   await click('copy');
   assert.equal(writes.at(-1),env.OTHERLINE.book(lang,'past',{note,later,familiar:false}));
   assert.doesNotMatch(writes.at(-1),/PRIVATE/);
   checkPrivateCopy(get('feedback'),lang);
  }
  click('close');await click('copyHere');
  assert.equal(writes.at(-1),env.OTHERLINE.book(lang,'past'));
  assert.deepEqual([...storage],before)
 }
});

test('past note can advance three days once, without putting it in a link or changing stored progress',async()=>{
 for(const lang of [0,1]){
  const {get,click,type,env,storage}=dialer(lang);
  const writes=[];
  env.navigator.clipboard={writeText:async v=>writes.push(v)};
  const note='PLAYER-NOTE: might go back before the seats are removed.';
  const now=env.OTHERLINE.book(lang,'past',{note});
  const later=env.OTHERLINE.book(lang,'past',{note,later:true});
  click('notes');type('inNote','OL2|past|'+note);click('keep');
  const before=[...storage];
  const href=get('dial').href;
  assert.ok(!decodeURIComponent(href).includes(note));
  click('resumeSaved');
  assert.equal(get('raw').value,now);
  assert.equal(get('laterCall').checked,false);
  assert.equal(typeof get('laterCall').oninput,'function');
  const skip=checked=>{get('laterCall').checked=checked;get('laterCall').oninput()};
  skip(true);
  assert.equal(get('raw').value,later);
  assert.deepEqual(writes,[]);
  assert.doesNotMatch(get('inner').markup,/PLAYER-NOTE|href=/);
  type('returnNote','OL2|next|not for this call');
  assert.ok(get('copy').disabled);
  assert.equal(get('raw').value,'');
  type('returnNote',note);
  assert.equal(get('raw').value,later);
  await click('copy');assert.deepEqual(writes,[later]);
  skip(false);assert.equal(get('raw').value,now);
  assert.equal(get('copy').hidden,false);
  skip(true);click('close');click('resumeSaved');
  assert.equal(get('raw').value,now);
  assert.equal(get('laterCall').checked,false);
  click('close');
  assert.equal(get('dial').href,href);
  assert.deepEqual([...storage],before);
  for(const id of ['next','decade','other']){
   click('pick-'+id);click('notes');type('inNote','OL2|'+id+'|one-off');
   click('resume');assert.ok(!get('laterCall'));
   assert.doesNotMatch(get('raw').value,/PLAYER-NOTE/);
   click('close')
  }
 }
});

test('the redial date shown in the editor matches the copied day and never changes the saved note',()=>{
 for(const lang of [0,1]){
  const {click,get,type,env}=dialer(lang);
  const note='[2023-12-30] Print a copy.';
  click('notes');type('inNote','OL2|past|'+note);click('keep');click('resumeSaved');
  for(const [skip,day] of [[false,'2023-12-30'],[true,'2024-01-02'],[false,'2023-12-30'],[true,'2024-01-02']]){
   get('laterCall').checked=skip;get('laterCall').oninput();
   assert.ok(get('resumeHint').textContent.includes(day));
   assert.ok(get('raw').value.split('\n').at(-1).includes(day));
   assert.equal(env.callMemory.read('past').note,note)
  }
  type('returnNote','Date unknown.');
  assert.doesNotMatch(get('resumeHint').textContent,/202[34]/);
  assert.doesNotMatch(get('raw').value,/202[34]/);
  assert.equal(env.callMemory.read('past').note,note)
 }
});

test('a paste with two valid notes cannot silently change the active branch or be saved',()=>{
 for(const language of [0,1]){
  const {get,type,click,storage}=dialer(language);
  click('notes');
  const before=[...storage];
  for(const id of ['past','other']){
   type('inNote','OL2|next|A\nOL2|'+id+'|B');
   assert.ok(get('keep').disabled&&get('resume').disabled&&get('routing').hidden);
   assert.equal(get('editNote').value,'');
   assert.deepEqual([...storage],before)
  }
  type('inNote','OL2|past|one day');
  assert.equal(get('editNote').value,'one day');
  assert.equal(get('resume').disabled,false)
 }
});

function blindSetup(lang){
 const d=dialer(lang),{env}=d;
 const clips=[],calls=[],writes=[];
 env.Audio=class {
  constructor(path){assert.equal(path,'ring.mp3');clips.push(this)}
  play(){return Promise.resolve()}
  pause(){this.paused=true}
 };
 env.navigator.clipboard={writeText:async text=>writes.push(text)};
 env.document.createElement=tag=>{
  assert.equal(tag,'canvas');
  return {toDataURL(type){
   assert.equal(this.width,2160);assert.equal(this.height,3840);
   assert.equal(type,'image/jpeg');
   return 'data:image/jpeg;base64,TEST'
  }}
 };
 env.blindCall={
  cards:Object.fromEntries(env.contacts.ids.map(id=>[id,{code:'2359',stamp:'23:59',hook:['线索'+id,'hook '+id]}])),
  paint(canvas,l,id){
   assert.equal(l,lang);canvas.width=2160;canvas.height=3840;
   calls.push(id)
  },
  prompt:(l,id)=>'full text '+l+' '+id
 };
 return {...d,calls,clips,writes}
}

test('blind calls reveal all four cards and only copy on request, without changing a contact or its note',async()=>{
 for(const lang of [0,1]){
  const {click,get,env,calls,clips,storage,writes}=blindSetup(lang);
  click('pick-other');env.callMemory.put('past','PRIVATE-CALL');
  const original=[...storage],href=get('dial').href;
  assert.match(get('app').markup,lang?/Blind call/:/盲接/);
  for(const [n,id] of env.contacts.ids.entries()){
   vm.runInContext('Math.random=()=>'+(n+.5)/4,env);
   click('blind');
   assert.ok(get('hold')&&!get('blindCard'));
   click('hold');
   assert.equal(calls.at(-1),id);
   assert.ok(clips.at(-1).paused);
   assert.equal(get('blindCard').src,get('saveBlind').href);
   assert.ok(get('saveBlind').href.startsWith('data:image/jpeg'));
   assert.ok(get('inner').markup.includes(env.contacts.list[id].label[lang]));
   assert.ok(get('inner').markup.includes(env.blindCall.cards[id].hook[lang]));
   assert.match(get('inner').markup,lang?/same chat.*Redial in three days/:/原对话.*三天后重拨/);
   assert.equal(writes.length,n);
   await click('copy');
   assert.equal(writes.at(-1),env.blindCall.prompt(lang,id));
   click('close');
   assert.equal(get('dial').href,href)
  }
  click('blind');click('hold');click('blindAgain');click('hold');
  assert.notEqual(calls.at(-1),calls.at(-2));
  delete env.navigator.clipboard;
  await click('copy');
  assert.ok(get('manual').open&&get('raw').selected);
  assert.equal(get('raw').value,env.blindCall.prompt(lang,calls.at(-1)));
  assert.deepEqual([...storage],original)
 }
});

test('blind dial stops on blur, dismissal, pointer cancellation and visibility loss, and respects mute',()=>{
 const {get,click,env,calls,clips}=blindSetup(0);
 const event={isPrimary:true,pointerId:6,button:0};
 click('blind');
 let hold=get('hold');
 hold.setPointerCapture=()=>{};
 hold.onpointerdown(event);assert.equal(hold.dataset.ringing,'true');
 hold.onpointercancel(event);hold.onpointerup(event);
 assert.ok(clips.at(-1).paused);
 hold.onpointerdown(event);click('close');hold.onpointerup(event);
 assert.ok(clips.at(-1).paused);
 click('blind');hold=get('hold');
 const key={key:'Enter',preventDefault(){}};
 hold.onkeydown(key);hold.onblur();hold.onkeyup(key);
 assert.ok(clips.at(-1).paused);
 hold.onkeydown(key);env.document.hidden=true;
 env.document.listeners.visibilitychange();env.document.hidden=false;
 hold.onkeyup(key);
 assert.ok(clips.at(-1).paused);assert.deepEqual(calls,[]);
 hold.onkeydown(key);hold.onkeyup(key);assert.equal(calls.length,1);
 click('close');click('audio');click('blind');
 key.key=' ';hold=get('hold');hold.onkeydown(key);hold.onkeyup(key);
 assert.equal(clips.length,5);assert.equal(calls.length,2)
});

test('a short tap can only reveal once and pending timers are cleared on close or backgrounding',()=>{
 const {get,click,env,calls,clips}=blindSetup(1);
 vm.runInContext('lowMotion.matches=false',env);
 const timers=new Set();
 env.setTimeout=fn=>{timers.add(fn);return fn};
 env.clearTimeout=fn=>timers.delete(fn);
 for(const action of ['close','hide','release']){
  click('blind');
  const hold=get('hold'),event={isPrimary:true,pointerId:4,button:0};
  hold.setPointerCapture=()=>{};
  hold.onpointerdown(event);hold.onpointerup(event);hold.onlostpointercapture(event);
  click('hold');
  assert.equal(timers.size,1);
  const [timer]=timers;
  if(action==='close')click('close');
  if(action==='hide'){
   env.document.hidden=true;env.document.listeners.visibilitychange();
   env.document.hidden=false;click('close')
  }
  if(action==='release')timer();
  assert.ok(clips.at(-1).paused);
  assert.equal(timers.size,0);
  timer();
  assert.equal(calls.length,action==='release'?1:0)
 }
});

test('text users can request an optional reminder and return to the same contact and memory choice',async()=>{
 for(const lang of [0,1]){
  const {get,click,env,storage}=dialer(lang),writes=[];
  env.navigator.clipboard={writeText:async v=>writes.push(v)};
  env.callMemory.put('other','PRIVATE-NOTE');
  click('pick-other');
  const before=[...storage];
  for(const from of ['guide','dial','dialOnce']){
   if(from==='dialOnce')click('guide');
   click(from);
   const text=get('raw')?.value,href=get('dialOnce')?.href;
   click('reminderInfo');
   assert.equal(get('raw').value,env.operatorLine.reminder(lang));
   assert.doesNotMatch(get('inner').markup,/href=|PRIVATE-NOTE/);
   assert.match(get('inner').markup,lang?/Back to text play/:/返回文字玩法/);
   click('operatorBack');
   assert.equal(get('raw')?.value,text);
   assert.equal(get('dialOnce')?.href,href);
   assert.equal(get('pick-other').id,'pick-other');
   click('close')
  }
  assert.deepEqual(writes,[]);
  assert.deepEqual([...storage],before)
 }
});
