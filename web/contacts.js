// Public calls are assembled solely from these presets. Free text never enters a link.
(function(root){
 'use strict';
 const ids=['past','next','decade','other'];
 const list={
  past:{offset:-1,tint:'#cab5ff',label:['一年前的我','Me a year ago'],short:['一年前','Last year'],
   line:['明年的我？挑件事说一半，让我猜。','Me in a year? Tell me half the story. Let me guess.'],
   detail:['说一半，让我猜。','Tell me half. Let me guess.']},
  next:{offset:1,tint:'#8ff9ed',label:['一年后的我','Me in a year'],short:['一年后','In a year'],
   line:['喂，想先听哪件事的结果？','Hey. Which story do you want the ending to?'],
   detail:['听听明年今天的日常。','A day you haven’t lived yet.']},
  decade:{offset:10,tint:'#ffbb76',label:['十年后的我','Me in ten years'],short:['十年后','+10 yrs'],
   line:['十年了，你最想知道哪件事？','Ten years. What’s the one thing you’d like to know?'],
   detail:['有些习惯，十年都没改。','What stayed with you for a decade?']},
  other:{offset:0,tint:'#ff8fa8',label:['另一条路的我','The other me'],short:['另一条路','Other'],
   line:['喂，那次你选了哪条路？','Hey, which way did you go that time?'],
   detail:['同一天，当年走了另一条路。','Same date. A different choice.']}
 };
 // These limits describe real shared history. A fictional past branch can
 // only begin with something that happened on the call, never retroactively.
 const limits=[
  '旧事不明就直说。未来只编玩家今天以后，另路只改分岔后，不补岔前条件。今天和去年按接听日算，不猜日期。',
  'Past unclear? Say so. Never fill it in. Invent only beyond my present or, for other, after your fork. Never invent pre-fork prerequisites. Today and last year use the receiver’s clock. Never guess dates.'
 ];
 function launch(lang,id='past',memory=true){
  if(!ids.includes(id)&&id!=='menu')throw new RangeError('Unknown contact');
  // Resolve on demand because the protocol itself uses this contact list.
  const protocol=root.OTHERLINE || require('./protocol.js').OTHERLINE;
  return protocol.link(protocol.book(lang?1:0,id,{familiar:memory!==false}))
 }
 function date(id,now=new Date()){
  const d=new Date(now),m=d.getMonth();
  d.setFullYear(d.getFullYear()+list[id].offset);
  if(d.getMonth()!==m)d.setDate(0);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('.')
 }
 root.contacts={ids,list,launch,date,limits};
})(typeof module!=='undefined'?module.exports:window);
