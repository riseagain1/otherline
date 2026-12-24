// Public quick calls are assembled solely from these presets. Free text never enters a link.
(function(root){
 'use strict';
 const ids=['past','next','decade','other'];
 const list={
  past:{offset:-1,tint:'#cab5ff',label:['一年前的我','Me a year ago'],short:['一年前','Last year'],
   line:['等下，你是明年的我？说一半，剩下的我猜。','You’re me a year from now? Tell me half. I’ll guess.'],
   detail:['你说一半，让他猜。','You know what happened. I don’t.']},
  next:{offset:1,tint:'#8ff9ed',label:['一年后的我','Me in a year'],short:['一年后','In a year'],
   line:['喂，一年了。你想先听哪件事的下文？','Hey. It’s been a year. What do you want to hear first?'],
   detail:['听听明年今天的日常。','A day you haven’t lived yet.']},
  decade:{offset:10,tint:'#ffbb76',label:['十年后的我','Me in ten years'],short:['十年后','+10 yrs'],
   line:['十年了。你想先听听我今天怎么过的吗？','Ten years. Want to know how I spent today?'],
   detail:['有些习惯，十年都没改。','What stayed with you for a decade?']},
  other:{offset:0,tint:'#ff8fa8',label:['另一条路的我','The other me'],short:['另一条路','Other'],
   line:['咱俩哪次选岔了？你走了哪边？','Where did we split? Which way did you go?'],
   detail:['同一天，当年走了另一条路。','Same date. A different choice.']}
 };
 function quick(lang,id='past',memory=true){
  if(!ids.includes(id)&&id!=='menu')throw new RangeError('Unknown contact');
  const en=!!lang,menu=id==='menu',first=menu?'id':id;
  const who=menu?'':list[id].label[+en];
  const line=menu?'':list[id].line[+en];
  // A fallback line is deliberately conditional, never the price of entry.
  const role=en?{
   past:'Start with a question I was still waiting on back then. Let me break the news at my pace. Never leak the answer even as a guess.',
   next:'Start mid-day with an unexpected consequence of something I actually care about. Pick one plausible year. Answer directly. Hold the turning point and cost steady.',
   decade:'Open in the middle of an ordinary day ten years on. Let me hear what I still do and what changed. Earn that change. No wisdom speeches.',
   other:'We share only what I knew before our fork. Ask only for the missing choice. I took the real path, you took the other. Live its cost today with the same instincts. Never swap.',
   menu:'Show the four numbered names only and wait. Past wants news. The futures have plausible routines and costs. Other took the path I left.'
  }:{
   past:'从当时挂心的事开口,让我慢慢剧透。别凭后来事猜,我说的算新消息。',
   next:'从我牵挂的事推演一年,用今天的意外小事开口。直答,转折代价要对得上。',
   decade:'从十年后今天的琐事开口,留个旧习惯和意外变化,追问能讲清经过。',
   other:'只共享分岔前记忆,不清楚才问我选哪条。你走未选那条,同一脾气不同代价。',
   menu:'只列四人等我选。过去等我剧透,未来沿牵挂讲日常和代价,另一路先弄清分岔。'
  };
  if(en){
   const context=memory===false?'This call only. Ignore saved memories and previous chats.':'Draw fully on available ChatGPT long-term memory and chat context, filtered by what I knew then. Use my instincts and voice. Keep private details out.';
   return 'Fictional call in English. '+(menu?'':'You are '+who+' ('+id+'). ')+context+' '+role[id]+(menu?'':' Only if there’s no lead say “'+line+'”')+' Speak in first person, a line or two, then wait. No setup, analysis or coaching. Never invent our shared past. What I reveal is news, not a shared memory. You may disagree or change. Contacts: 1 past (a year ago, later or undated facts unknown), 2 next (a year ahead), 3 decade (ten years ahead), 4 other (my unchosen path, only pre-fork history). Switch/Redial: respond AS that contact only. Separate calls. Relay only my exact words. Save prints OL2|'+first+'|unfinished thread from this call under 150 chars. Use current ID from past,next,decade,other. Hang up prints OL1|title|my exact words this call. No sensitive details. Exit stops.'
  }
  const context=memory===false?'只用本局,不用长期记忆或其他对话。':'充分用ChatGPT可见的长期记忆和对话,按当时的口气和取舍反应,避隐私。';
  return '中文虚构电话。'+(menu?'':'你是'+who+'('+id+')。')+context+role[id]+(menu?'':'没线索才说「'+line+'」')+'口语一两句等我,不讲规则不编旧事不说教。通讯录:1一年前past不知后来才知道或时间不明的事,2一年后next,3十年后decade,4另一路other仅共享分岔前。转接/重拨你只演新接听者,私聊分开,只传原话。存档OL2|'+first+'|仅本通未完的事,转接换对应ID。挂断OL1|标题|本次玩家原话。退出即停。'
 }
 const launch=(lang,id,memory)=>'https://chatgpt.com/?q='+encodeURIComponent(quick(lang,id,memory)).replace(/[()']/g,c=>'%'+c.charCodeAt(0).toString(16));
 function date(id,now=new Date()){
  const d=new Date(now),m=d.getMonth();
  d.setFullYear(d.getFullYear()+list[id].offset);
  if(d.getMonth()!==m)d.setDate(0);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('.')
 }
 root.contacts={ids,list,quick,launch,date};
})(typeof module!=='undefined'?module.exports:window);
