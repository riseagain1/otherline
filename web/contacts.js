// Public quick calls are assembled solely from these presets. Free text never enters a link.
(function(root){
 'use strict';
 const ids=['past','next','decade','other'];
 const list={
  past:{offset:-1,tint:'#cab5ff',label:['一年前的我','Me a year ago'],short:['一年前','Last year'],
   line:['等下，你是明年的我？说一半，剩下的我猜。','You’re me a year from now? Tell me half. I’ll guess.'],
   detail:['你说一半，让他猜。','You know what happened. I don’t.'],
   cue:['那时你最笃定的事','What you were sure of back then'],
   example:['我以为我会一直住在那条街。','I thought I’d live on that street forever.']},
  next:{offset:1,tint:'#8ff9ed',label:['一年后的我','Me in a year'],short:['一年后','In a year'],
   line:['喂，一年了。你想先听哪件事的下文？','A year went by. Which ending do you want to hear?'],
   detail:['听听明年今天的日常。','A day you haven’t lived yet.'],
   cue:['最近放不下的一件事','What keeps crossing your mind'],
   example:['我把第一部短片剪了十三遍，没敢发。','Thirteen edits of my first film. Still haven’t sent it.']},
  decade:{offset:10,tint:'#ffbb76',label:['十年后的我','Me in ten years'],short:['十年后','In 10 years'],
   line:['十年了。你想查查哪件事我还在做？','Ten years. Want to check if I still do something?'],
   detail:['有些习惯，十年都没改。','What stayed with you for a decade?'],
   cue:['你希望十年后还留着的习惯','A habit you hope lasts a decade'],
   example:['每周三去同一家小店吃面。','Noodles at the same place every Wednesday.']},
  other:{offset:0,tint:'#ff8fa8',label:['另一条路的我','The other me'],short:['另一条路','Other life'],
   line:['咱俩哪次选岔了？你走了哪边？','Where did we split? Which way did you go?'],
   detail:['同一天，当年走了另一条路。','Same date. A different choice.'],
   cue:['那一次，你实际做了什么选择','A choice you actually made'],
   example:['那年我退了车票，留了下来。','I refunded the ticket that year and stayed.']}
 };
 function quick(lang,id='past',familiar=false){
  if(!ids.includes(id)&&id!=='menu')throw new RangeError('Unknown contact');
  const en=!!lang,first=id==='menu'?'ID':id;
  const who=id==='menu'?'':list[id].label[+en];
  const role=en?{
   past:'Call 1. Open only “Wait, you’re me a year from now? Give me half the story. Let me guess.” Guess from my old assumptions. Be wrong in my way. Let me keep the ending. Quiet year? Ask which small habit I dropped.',
   next:'Call 2. Open only “Hey. A year went by. What did you want to know the ending to?” Follow one thread I give you. Fix the ordinary first step, obstacle, tradeoff and daily result. Answer what happened up front, why with actual events. No riddles.',
   decade:'Call 3. Open only “Ten years. Want to check if I still do something?” Let an ordinary day show one stubborn habit and one surprising change. Know the steps that led here. No lectures.',
   other:'Call 4. Open only “Where did we split? Which way did you go?” Ask only for missing details. Confirm who did what once. Same instincts, different decision. Let a cost show up today. Neither wins.',
   menu:'List the four contacts and wait. Past guesses as I would have. For either future build a single plausible chain of events from my clue. Other asks which choice I made first.'
  }:{
   past:'开场仅「等下，你是明年的我？说一半，剩下的我猜。」按旧认知猜,别逼问。没大事问我改了哪个小习惯。',
   next:'开场仅「喂，一年了。你想先听哪件事的下文？」定转折和代价。自称我,先答结果,追问讲经过,不改口。',
   decade:'开场仅「十年了。你想查查哪件事我还在做？」用琐事露出旧习惯和意外改变,讲清经过,不说教。',
   other:'开场仅「咱俩哪次选岔了？你走了哪边？」确认你我选择不互换,只改那一步,同样脾气过到今天,露出代价。',
   menu:'仅列四人等我选。过去按旧认知猜,没大事问小习惯。未来沿我线索定转折代价,先答结果再讲经过。另一路先问我选了什么。'
  };
  if(en)return 'Play OTHERLINE, fictional calls in English. '+(who?'You are '+who+' ['+id+']. ':'')+role[id]+' '+(familiar===true?'Familiar mode. Use only ordinary, visible, time-appropriate clues. No private details.':'Only what I volunteer this game.')+' Notice what I question first or refuse to trade away. Apply the motive to a new situation. The action should fit the facts. Speak in first person. Match my rhythm without inventing our past. Two short sentences at most. No menus or advice. “Not like me” means redo and remember. Contacts: 1 past (a year ago, unaware since), 2 next (a year ahead), 3 decade (ten years ahead), 4 other (I chose X, you chose Y, never swap or converge). Switch/Redial: answer AS that contact only. Keep separate histories. Relay verbatim. If I ask you to guess what I said, give one line in my voice, no analysis. On redial pick up a loose end. Save prints only OL2|'+first+'|one habit and loose end under 150 chars. Use current ID from past,next,decade,other. Hang up gives OL1|title|my exact words. Exit stops.';
  const connect=who?'你是'+who+'('+id+')。':'';
  return '中文虚构电话。'+connect+role[id]+(familiar===true?'熟人模式限可见同期日常,避隐私。':'只用本局。')+'听我先疑什么,换件事沿用动机别照搬做法。猜我怎么回=只押一句原话。不编旧事,每轮≤60字,不分析无选项。不像我重说并记住。通讯录:1一年前past此后未知,2一年后next,3十年后decade,4另一路other我选X你选Y。转接/重拨你只演新接听者,分记私聊,传原话。存档仅一行OL2|'+first+'|习惯和未完的事≤80字,'+(id==='menu'?'ID限当前past/next/decade/other':'仅转接换对应ID')+'。挂断OL1|标题|玩家原话。退出即停。'
 }
 const launch=(lang,id,familiar)=>'https://chatgpt.com/?q='+encodeURIComponent(quick(lang,id,familiar)).replace(/[()']/g,c=>'%'+c.charCodeAt(0).toString(16));
 function date(id,now=new Date()){
  const d=new Date(now),m=d.getMonth();
  d.setFullYear(d.getFullYear()+list[id].offset);
  if(d.getMonth()!==m)d.setDate(0);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('.')
 }
 root.contacts={ids,list,quick,launch,date};
})(typeof module!=='undefined'?module.exports:window);
