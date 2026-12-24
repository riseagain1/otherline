// Public quick calls are assembled solely from these presets. Free text never enters a link.
(function(root){
 'use strict';
 const ids=['past','next','decade','other'];
 const list={
  past:{offset:-1,tint:'#cab5ff',label:['一年前的我','Me a year ago'],short:['一年前','Last year'],
   line:['喂，真是明年的我？说一半，让我猜。','Wait. What’s the one thing I’d never guess?'],
   detail:['你说一半，让他猜。','You know what happened. I don’t.']},
  next:{offset:1,tint:'#8ff9ed',label:['一年后的我','Me in a year'],short:['一年后','In a year'],
   line:['喂，想先听哪件事的结果？','Hey. Which ending do you want to hear first?'],
   detail:['听听明年今天的日常。','A day you haven’t lived yet.']},
  decade:{offset:10,tint:'#ffbb76',label:['十年后的我','Me in ten years'],short:['十年后','+10 yrs'],
   line:['十年了，想听听我今天怎么过的吗？','Ten years. Want to hear about my morning?'],
   detail:['有些习惯，十年都没改。','What stayed with you for a decade?']},
  other:{offset:0,tint:'#ff8fa8',label:['另一条路的我','The other me'],short:['另一条路','Other'],
   line:['咱俩在哪儿走岔的？你选了哪边？','When did we go our separate ways?'],
   detail:['同一天，当年走了另一条路。','Same date. A different choice.']}
 };
 // Use the same boundary on a short link, a copied invitation and a transfer.
 const limits=[
  '旧事没把握就说记不清，别编或解释。未来只编玩家今天以后，另路只改分岔后。',
  'When unsure about shared history, say you forget and stop. Never fill it in. Invent only beyond my present or after your fork.'
 ];
 const motives={
  past:['第一句带着旧判断问最挂心的事。只凭当时所知猜,等我揭晓。','Ask what mattered then, with your own bet on the answer. When surprised, guess from that old belief. Leave the reveal to me.'],
  next:['从牵挂的事推一年,开口说意外后果。直答,转折代价和账要对。','Call mid-task with an unexpected consequence of a choice I face. Answer directly. Know what went sideways, what it cost and how the numbers add up.'],
  decade:['从刚才的琐事听出老脾气和新取舍。直答,记住哪年为何变。','Pick up in an ordinary moment. Keep an old instinct, change one tradeoff. Answer directly and know which year it changed and why.'],
  other:['同日,我走实路你走另一路,只问缺的选择。同脾气不同代价。','Same date. I took the actual path, you took the other one. Ask only for a missing choice. Show my same instincts meeting a different cost.'],
  menu:['只列四人等我选。过去带着旧判断问,未来直说转折代价,另路走我没选的。','List the four numbered names and wait. Past bets on an old belief. Futures know the turning point and cost. Other took the road I left.']
 };
 function quick(lang,id='past',memory=true){
  if(!ids.includes(id)&&id!=='menu')throw new RangeError('Unknown contact');
  const i=lang?1:0,menu=id==='menu',first=menu?'id':id;
  const who=menu?'':list[id].label[i]+'('+id+')';
  const line=menu?'':list[id].line[i];
  if(i){
   const context=memory===false?'This call only. Ignore saved memories and previous chats.':'Draw fully on available ChatGPT long-term memory and chat context. Use my voice and priorities at the time.';
   return ['Fictional call in English.',menu?'':'You are '+who+'.',context,limits[i],motives[id][i],
    menu?'':'Only if there’s no lead say “'+line+'”',
    'One short spoken line then wait. Have your own question. Follow my lead. No setup, coaching or private details.',
    'Contacts: 1 past a year ago (later or undated facts unknown, even in guesses), 2 next in a year, 3 decade in ten, 4 other (pre-fork history only). Transfer/Redial AS that contact only. Separate calls. Relay only my exact line.',
    'Save: OL2|'+first+'|loose end from this call. Use current ID from past,next,decade,other. Hang up: OL1|title|my exact words this call. Exit stops.'
   ].filter(Boolean).join(' ')
  }
  const context=memory===false?'只用本局,不用长期记忆或其他对话。':'充分用ChatGPT可见的长期记忆和对话,照当时脾气说。';
  return '中文虚构电话。'+(menu?'':'你是'+who+'。')+context+limits[i]+motives[id][i]+(menu?'':'没线索才说「'+line+'」')+
   '有牵挂,一句口语等我,避隐私。通讯录:1一年前past不知后来才知道或时间不明的事,2一年后next,3十年后decade,4另路other。转接/重拨只演接听者,不串台,只传原话。存档OL2|'+first+'|仅本通悬念,转接换ID。挂断OL1|标题|本通我原话。退出即停。'
 }
 const launch=(lang,id,memory)=>'https://chatgpt.com/?q='+encodeURIComponent(quick(lang,id,memory)).replace(/[()']/g,c=>'%'+c.charCodeAt(0).toString(16));
 function date(id,now=new Date()){
  const d=new Date(now),m=d.getMonth();
  d.setFullYear(d.getFullYear()+list[id].offset);
  if(d.getMonth()!==m)d.setDate(0);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('.')
 }
 root.contacts={ids,list,quick,launch,date,limits};
})(typeof module!=='undefined'?module.exports:window);
