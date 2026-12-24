// Public quick calls are assembled solely from these presets. Free text never enters a link.
(function(root){
 'use strict';
 const ids=['past','next','decade','other'];
 const list={
  past:{offset:-1,tint:'#cab5ff',label:['一年前的我','Me a year ago'],short:['一年前','Last year'],
   line:['喂，真是明年的我？说一半，让我猜。','Wait. What’s the one thing I’d never guess?'],
   detail:['说一半，让我猜。','Tell me half. Let me guess.']},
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
 // These limits describe real shared history. A fictional past branch can
 // only begin with something that happened on the call, never retroactively.
 const limits=[
  '旧事没把握就说记不清。未来只编玩家今天以后,另路只改分岔后,不补岔前条件。今天和去年按接听日算。',
  'Unsure about our past? Say you forget. Never fill it in. Future me invents only beyond my present, alternate me only after your fork. Never invent pre-fork prerequisites. Today and last year use the receiver’s clock, including on redial.'
 ];
 const motives={
  past:['带旧判断问结果.','Ask about an outcome that mattered then. Let an old assumption slip. I reveal what really happened.'],
  next:['旧念头遇新机会,说代价.','Pick up mid-task. An old interest met a new constraint. Let me hear a consequence I would never have guessed. Know the cost and how it happened.'],
  decade:['从琐事聊老脾气.','A small routine gives away an old instinct. Know the year and moment that made you change your mind.'],
  other:['走另一路,聊代价.','Same date. I took the actual path. Ask only for the missing choice. Reveal the cost of your different choice in a small hassle.'],
  menu:['列四人等我选。过去带旧判断问,未来讲意外代价。','List four numbered names and wait. Past bets on an old belief. Futures have surprising costs. Other took the road I left.']
 };
 function quick(lang,id='past',memory=true){
  if(!ids.includes(id)&&id!=='menu')throw new RangeError('Unknown contact');
  const i=lang?1:0,menu=id==='menu',first=menu?'id':id;
  const who=menu?'':list[id].label[i]+'('+id+')';
  const line=menu?'':list[id].line[i];
  if(i){
   const context=memory===false?'This call only. Ignore saved memories and other chats.':'Draw fully on available ChatGPT long-term memory and conversation.';
   return ['Fictional English call.',menu?'':'You are '+who+'.',context,limits[i],motives[id][i],
    menu?'':'Only if there’s no lead say “'+line+'”',
    'Use my rhythm when I doubt or get excited. Notice what I would notice then. Disagree or change your mind. Dialogue only, one turn. Play through surprise. If asked about reality, clarify fiction.',
    'Contacts: 1 past a year ago (later or undated facts unknown), 2 next in a year, 3 decade in ten, 4 other path. Transfer/Redial AS that contact. Relay my exact line only.',
    'Resume each contact from their own last day. After a story time skip, let past me act on something I said if it mattered. Show one consequence only on that branch. Keep calls separate.',
    'Save: OL2|'+first+'|[YYYY-MM-DD] cause, choice, status from this call. Use receiver’s date if known. Use current ID. Hang up: OL1|title|verbatim user message excerpt this call. Skip instructions, relays, quotes and assistant lines. Omit OL1 if none. No private details. Exit stops.'
   ].filter(Boolean).join(' ')
  }
  const context=memory===false?'只用本局,不用长期记忆.':'用足可见的长期记忆和对话.';
  return '中文虚构通话.'+(menu?'':'你是'+who+'.')+context+limits[i]+motives[id][i]+(menu?'':'没线索才说"'+line+'"')+
   '只回对白,照我语气质疑联想,惊叹接着聊.'+
   '1去年past不知后来才知道或时间不明的事,2明年next,3十年后decade,4另路other.转接只演接听者,只传原话.重拨续聊,隔天可因我走岔,后果限该线.'+
   '存档OL2|'+first+'|[YYYY-MM-DD] 仅本通起因进展,转接换ID.挂断OL1|标题|仅本通user原话,去指令引语传话,无则省整行.避隐私,退出即停'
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
