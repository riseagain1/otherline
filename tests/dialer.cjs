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
   this.id=id;this.value='';this.checked=false;this.dataset={};this.children=[];
   nodes.set(id,this)
  }
  set innerHTML(html){
   this.markup=html;
   this.replaceChildren();
   for(const [tag,id] of html.matchAll(/<[^>]+?\bid="([^"]+)"[^>]*>/g)){
    const child=new Field(id);
    child.hidden=/\shidden\b/.test(tag);
    child.href=tag.match(/href="([^"]+)"/)?.[1];
    this.children.push(child)
   }
   if(this.id==='feedback')this.firstChild={focus(){}}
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
 for(const id of ['home','app','inner','sheet','audio','archive','lang','signal'])new Field(id);
 const env={
  document:{body:new Field('body'),documentElement:{},getElementById:get,addEventListener(){}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  matchMedia:()=>({matches:true}),performance,portraits:{paint(){}},navigator:{},
  requestAnimationFrame(){},scrollTo(){},addEventListener(){}
 };
 env.window=env;vm.createContext(env);
 for(const name of ['contacts','protocol','memories','app']){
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
  assert.equal(get('fresh').href,env.contacts.launch(lang,'next'));
  assert.equal(get('dial').href,undefined);
  click('dial');
  assert.equal(get('returnNote').value,note);
  type('returnNote','one call only');
  assert.ok(get('raw').value.includes('one call only'));
  assert.equal(get('preset').href,undefined);
  click('close');click('fresh');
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

test('first reactions stay out of links and storage, clipboard failure selects the current prompt',async()=>{
 const {get,click,type,env,storage}=dialer();
 click('tune');
 const scene=get('scene').textContent;
 click('another');
 assert.notEqual(get('scene').textContent,scene);
 type('voice','PRIVATE-REACTION');
 assert.equal(get('preset').href,undefined);
 assert.ok(get('raw').value.includes('PRIVATE-REACTION'));
 assert.ok(!get('raw').value.includes(get('scene').textContent));
 await click('copy');
 assert.ok(get('raw').selected&&get('manual').open);
 let finish;
 env.navigator.clipboard={writeText:()=>new Promise(resolve=>{finish=resolve})};
 const pending=click('copy');
 click('close');click('pick-decade');click('tune');
 finish();await pending;
 assert.ok(!get('copy').hidden);
 assert.ok(!get('raw').value.includes('PRIVATE-REACTION'));
 type('anchor','ONE-OFF-CLUE');
 let saved;
 env.navigator.clipboard.writeText=async text=>{saved=text};
 await click('copy');
 assert.ok(saved.includes('ONE-OFF-CLUE'));
 assert.match(get('feedback').markup,/href="https:\/\/chatgpt.com\/"/);
 assert.ok(!get('feedback').markup.includes('ONE-OFF-CLUE'));
 assert.equal(storage.size,0)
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
