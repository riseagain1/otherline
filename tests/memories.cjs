const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {callMemory}=require('../web/memories.js');
const ids=['past','next','decade','other'];
const script=fs.readFileSync(require.resolve('../web/memories.js'),'utf8');

function browser(storage){
 const env={window:{},get localStorage(){return storage()}};
 vm.runInNewContext(script,env);
 return env.window.callMemory
}

test('only an OL2 line supplies a note, even inside a formatted closing message',()=>{
 for(const id of ids){
  const note='下次见面，记得问我那辆旧车修好了没。🚲';
  const card='OL2｜ '+id+' | '+note;
  for(const line of [card,'> **'+card+'**','存档： `'+card+'`','「'+card+'」','```text\n'+card+'\n```','**Memory: '+card+'**']){
   const text='🟢 好，改天再聊。\r\nOL1|回程|走吧。\r\n'+line+'\n\n已挂断';
   assert.deepEqual(callMemory.parse(text),{id,note})
  }
  assert.equal(callMemory.make(id,'  '+note+' '),'OL2|'+id+'|'+note)
 }
 for(const id of ['past','next','other','ambiguous']){
  const two='OL2|past|first\nOL2|'+id+'|last';
  assert.equal(callMemory.parse(two),null);
  assert.equal(callMemory.recover(two),null)
 }
 for(const raw of ['OL2|next|good\nOL2|next|','hello OL2|past|a','OL1|past|a','OL2|past|x|y','OL2｜next｜a｜b','OL2|other|\t','OL2|next|hi\t','OL2|next\t|hello',null,{}])
  assert.equal(callMemory.parse(raw),null)
});

test('invented save tags can only yield a draft, with no caller or surrounding dialogue',()=>{
 const m=callMemory;
 for(const [tag,note] of [
  ['YellowUmbrella','书店不卖书也不卖咖啡。周二门口挂一把黄伞。'],
  ['ONE_YEN','下次再问铃铛的事。'],
  ['明年-07','Look for the old sign. 🚲']
 ]){
  const text='已存档\n\n> **OL2｜ '+tag+' | '+note+'**\n\n未完的事：后面的对白不属于便签。';
  assert.equal(m.parse(text),null);
  const draft=m.recover(text);
  assert.deepEqual(draft,{tag,note});
  assert.equal(m.make(draft.tag,draft.note),null);
  assert.equal(m.make('next',draft.note),'OL2|next|'+note)
 }
 let touches=0;
 const preview=browser(()=>{touches++;throw Error('unexpected storage use')});
 assert.equal(preview.recover('OL2|ONE_YEN|hello').note,'hello');
 assert.equal(touches,0)
});

test('recovery never relabels valid contacts or extracts ambiguous or malformed drafts',()=>{
 const draft='OL2|YellowUmbrella|a';
 for(const id of ids){
  const valid='OL2|'+id+'|b';
  assert.equal(callMemory.recover(valid),null);
  assert.equal(callMemory.recover(valid+'\n'+draft),null);
  assert.equal(callMemory.recover(draft+'\n'+valid),null)
 }
 for(const text of [draft+'\n'+draft,draft+'\nOL2|tag|','OL1|ONE_YEN|title','A quote '+draft,
  'OL2|ONE_YEN|a|b','OL2|ONE_YEN|a｜b','OL2|ONE_YEN|\t','OL2|ONE_YEN|','OL2|ONE_YEN|x\u202ey',
  'OL2|ONE_YEN|'+('🌠'.repeat(181)),null,{},true])
  assert.equal(callMemory.recover(text),null);
 for(const tag of ['','__proto__','A/B','A B','<b>','a\u200b','a\t','\u202ea','a'.repeat(49)])
  assert.equal(callMemory.recover('OL2|'+tag+'|sample'),null)
});

test('validate the contact and 180 code points, including non-BMP characters',()=>{
 const m=callMemory,limit='🌠'.repeat(180);
 assert.equal(m.parse(m.make('other',limit)).note,limit);
 for(const note of [limit+'x','好'.repeat(181),true,null,{},'','  ','a|b','a｜b','a\nb','a\rb','a\tb','\u0000','x\u007fy','\ud800','x\u2028y','x\u2029y','x\u202ey','\u200b']){
  assert.equal(m.make('next',note),null);
  assert.equal(m.put('next',note),false);
  if(typeof note==='string'&&!/[\n\r]/.test(note))assert.equal(m.parse('OL2|next|'+note),null)
 }
 for(const id of ['__proto__','menu','unknown','toString','',{},null,42]){
  assert.equal(m.parse('OL2|'+id+'|x'),null);
  assert.equal(m.make(id,'x'),null);
  assert.equal(m.put(id,'x'),false);
  assert.equal(m.read(id),null);
  assert.equal(m.remove(id),false)
 }
});

test('per-contact storage changes only on explicit put and remove',()=>{
 const entries=new Map(),m=browser(()=>({
  getItem:k=>entries.get(k)??null,
  setItem:(k,v)=>entries.set(k,v),
  removeItem:k=>entries.delete(k)
 }));
 m.make('other','hi');m.parse('OL2|other|hi');m.read('other');
 assert.equal(entries.size,0);
 const before=Date.now();
 for(const id of ids){
  assert.ok(m.put(id,'  '+id+' note  '));
  const item=m.read(id);
  assert.equal(item.id,id);assert.equal(item.note,id+' note');
  assert.ok(Number.isSafeInteger(item.at)&&item.at>=before&&item.at<=Date.now())
 }
 assert.equal(entries.size,4);
 for(const s of entries.values())assert.deepEqual(Object.keys(JSON.parse(s)).sort(),['at','id','note']);
 assert.ok(m.put('next','changed'));assert.equal(m.read('next').note,'changed');
 assert.equal(m.put('next','bad|text'),false);assert.equal(m.read('next').note,'changed');
 assert.ok(m.remove('past'));assert.equal(m.read('past'),null);assert.equal(entries.size,3);
 assert.equal(m.read('decade').note,'decade note');
 assert.equal(m.read('other').note,'other note')
});

test('storage denial, malformed timestamps and forged records fail closed',()=>{
 const fail=()=>{throw Error('denied')};
 for(const m of [browser(fail),browser(()=>({getItem:fail,setItem:fail,removeItem:fail}))]){
  assert.equal(m.put('past','hello'),false);assert.equal(m.remove('past'),false);
  assert.equal(m.read('past'),null);assert.equal(m.make('past','hello'),'OL2|past|hello')
 }
 const good={id:'past',note:'hi',at:Date.now()};
 let raw;
 const m=browser(()=>({getItem:()=>raw}));
 for(const record of [null,{},[],{...good,id:'other'},{...good,note:'hi\nmore'},{...good,extra:'x'},{...good,note:42},
  ...[0,-1,1.5,'later',null,Number.MAX_SAFE_INTEGER].map(at=>({...good,at}))]){
  raw=JSON.stringify(record);assert.equal(m.read('past'),null)
 }
 raw='not JSON';assert.equal(m.read('past'),null)
});
