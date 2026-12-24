// A contact keeps one player-approved note. Parsing and reading never write.
(function(root){
 'use strict';
 const contacts=new Set(['past','next','decade','other']);
 const key=id=>'otherline.memory.v1.'+id;

 function clean(note){
  if(typeof note!=='string'||/[|｜\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}\u200b\ufeff]/u.test(note))return null;
  const value=note.trim();
  return value.length<=360&&Array.from(value).length<=180&&/[^\s\p{Cf}]/u.test(value)?value:null
 }
 function make(id,note){
  const value=clean(note);
  return contacts.has(id)&&value?'OL2|'+id+'|'+value:null
 }
 function unframe(line){
  let value=line.trim().replace(/^(?:[>#*•-]+ +)+/,'');
  for(let i=0;i<6;i++){
   const bare=value.replace(/^(?:💾 *)?(?:通话存档|存档码?|(?:call )?memory|save) *[:：] */i,'');
   const wrapper=bare.match(/^(\x60{1,3}|\*{1,3}|__|")(.+)\1$/);
   const next=wrapper?wrapper[2]:bare.replace(/^(?:「(.+)」|“(.+)”)$/,'$1$2');
   if(next===value)break;
   value=next.trim()
  }
  return value
 }
 // Strict imports keep the last card. An unaddressed draft must be unambiguous.
 function card(text,single){
  if(typeof text!=='string')return null;
  const lines=text.split(/\r\n?|\n/);
  let result=null;
  for(let i=lines.length-1;i>=0;i--){
   if(!lines[i].includes('OL2'))continue;
   const line=unframe(lines[i]);
   if(!/^OL2 *[|｜]/.test(line))continue;
   if(result||/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(lines[i]))return null;
   const parts=line.split(/[|｜]/);
   if(parts.length!==3)return null;
   const tag=parts[1].trim(),note=clean(parts[2]);
   if(!note)return null;
   result={tag,note};
   if(!single)break
  }
  return result
 }
 function parse(text){
  const draft=card(text,false);
  return draft&&contacts.has(draft.tag)?{id:draft.tag,note:draft.note}:null
 }
 // Some hosts invent a story title in the contact slot. Only surface the
 // draft for explicit review. Its tag is display text, never a storage key.
 function recover(text){
  const draft=card(text,true);
  if(!draft||contacts.has(draft.tag))return null;
  return /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,47}$/u.test(draft.tag)?draft:null
 }
 function read(id){
  if(!contacts.has(id))return null;
  try{
   const item=JSON.parse(localStorage.getItem(key(id)));
   if(!item||item.id!==id||Object.keys(item).length!==3||!clean(item.note))return null;
   const at=item.at;
   return Number.isSafeInteger(at)&&at>0&&at<=8640000000000000?{id,note:item.note.trim(),at}:null
  }catch{return null}
 }
 function put(id,note){
  const value=clean(note);
  if(!contacts.has(id)||!value)return false;
  try{
   localStorage.setItem(key(id),JSON.stringify({id,note:value,at:Date.now()}));
   return true
  }catch{return false}
 }
 function remove(id){
  if(!contacts.has(id))return false;
  try{localStorage.removeItem(key(id));return true}catch{return false}
 }
 root.callMemory={parse,recover,make,read,put,remove}
})(typeof module!=='undefined'?module.exports:window);
