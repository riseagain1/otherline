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
   this.markup=html;
   this.replaceChildren();
   for(const [tag,id] of html.matchAll(/<[^>]+?\bid="([^"]+)"[^>]*>/g)){
    const child=new Field(id);
    child.isInput=tag.startsWith('<input ');
    child.hidden=/\shidden\b/.test(tag);
    child.href=tag.match(/href="([^"]+)"/)?.[1];
    this.children.push(child)
   }
   if(this.id==='feedback')this.firstChild={focus(){}}
  }
  querySelectorAll(selector){
   assert.equal(selector,'input, #seed');
   return this.children.filter(child=>child.isInput||child.id==='seed')
  }
  replaceChildren(){
   for(const child of this.children)nodes.delete(child.id);
   this.children=[]
  }
  showModal(){this.open=true}
  close(){this.open=false;get('inner').replaceChildren()}
  setAttribute(key,value){this[key]=value}
  removeAttribute(key){delete this[key]}
  getContext(){return {}}
  focus(){}
  select(){this.selected=true}
  addEventListener(){}
 }
 for(const id of ['home','app','inner','sheet','audio','archive','lang','signal','notice'])new Field(id);
 const env={
  document:{body:new Field('body'),documentElement:{},getElementById:get,addEventListener(){}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  setTimeout(){},clearTimeout(){},matchMedia:()=>({matches:true}),performance,portraits:{paint(){}},navigator:{},
  requestAnimationFrame(){},scrollTo(){},addEventListener(){}
 };
 env.window=env;vm.createContext(env);
 for(const name of ['contacts','protocol','bridge','memories','app']){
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

test('every contact dials with available memory by default and the guide offers a single-call exception',()=>{
 for(const lang of [0,1]){
  const {get,click,env,storage}=dialer(lang);
  const {contacts,OTHERLINE}=env,initial=[...storage];
  const obsolete=/更像我|不像我|熟人模式|Sound like me|Not like me|Familiar mode|<(input|textarea)\b/i;
  for(const id of contacts.ids){
   click('pick-'+id);
   const markup=get('app').markup;
   assert.doesNotMatch(markup,obsolete);
   assert.match(markup,lang?/By default, ChatGPT is asked to use available memories/:/默认请 ChatGPT 参考可用的长期记忆/);
   assert.ok(get('memoryInfo')&&markup.indexOf('id="memoryInfo"')<markup.indexOf('id="dial"'));
   assert.equal(get('dial').href,contacts.launch(lang,id,true));
   assert.ok(!get('resumeSaved'));
   click('guide');
   assert.doesNotMatch(get('inner').markup,obsolete);
   assert.match(get('inner').markup,lang?/read or export/:/不会读取或导出/);
   assert.equal(get('dialOnce').href,contacts.launch(lang,id,false));
   assert.notEqual(get('dialOnce').href,get('dial').href);
   click('dialOnce');
   assert.equal(get('raw').value,OTHERLINE.book(lang,id,{familiar:false}));
   click('close');
   assert.equal(get('dial').href,contacts.launch(lang,id,true));
   click('dial');
   assert.equal(get('raw').value,OTHERLINE.book(lang,id));
   assert.notEqual(get('raw').value,OTHERLINE.book(lang,id,{familiar:false}));
   click('close')
  }
  assert.deepEqual([...storage],initial)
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
 assert.match(get('feedback').markup,/href="https:\/\/chatgpt.com\/"/);
 assert.ok(!get('feedback').markup.includes('ONE-OFF-NOTE'));
 assert.equal(storage.size,0)
});

test('two futures defaults to memory, keeps private story details out of links and leaves contacts unchanged',()=>{
 for(const lang of [0,1]){
  const {get,click,type,env}=dialer(lang);
  const choose=i=>{
   for(let j=0;j<3;j++)get('mode'+j).checked=i===j;
   get('mode'+i).oninput()
  };
  click('personal');
  assert.ok(get('mode2').checked);
  assert.equal(get('instant').href,env.bridge.launch(lang,false,true,false,true));
  assert.equal(get('raw').value,env.OTHERLINE.prompt(lang,'','',true,false,true,false));
  for(const mode of [2,0,1])for(const free of [true,false])for(const hidden of [false,true]){
   get('free').checked=free;
   get('hiddenChoice').checked=hidden;
   choose(mode);
   assert.equal(get('instant').href,env.bridge.launch(lang,free,hidden,mode===0,mode===2));
   assert.equal(get('raw').value,env.OTHERLINE.prompt(lang,'','',mode===2,free,hidden,mode===0))
  }
  type('seed','PRIVATE-CHOICE');
  assert.equal(get('instant').href,undefined);
  choose(2);
  assert.ok(get('instant').hidden);
  assert.equal(get('instant').href,undefined);
  assert.ok(get('raw').value.includes('PRIVATE-CHOICE'));
  choose(0);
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

test('copy into an existing chat is contact-specific and never copies saved notes',async()=>{
 for(const lang of [0,1]){
  const {get,click,env}=dialer(lang);
  const copied=[];
  env.navigator.clipboard={writeText:async text=>copied.push(text)};
  for(const id of env.contacts.ids)env.callMemory.put(id,'PRIVATE-'+id);
  for(const id of ['next','decade','other','past']){
   click('pick-'+id);
   assert.ok(get('resumeSaved'));
   assert.equal(get('copyHere').href,undefined);
   const before=copied.length;
   await click('copyHere');
   assert.equal(copied.length,before+1);
   assert.equal(copied.at(-1),env.OTHERLINE.book(lang,id));
   assert.doesNotMatch(copied.at(-1),/PRIVATE-/);
   assert.match(get('notice').textContent,/已复制|Copied/);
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
 assert.equal(get('notice').textContent,undefined)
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
