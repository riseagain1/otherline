// Public quick calls are assembled solely from these presets. Free text never enters a link.
(function(root){
 'use strict';
 const ids=['past','next','decade','other'];
 const list={
  past:{offset:-1,tint:'#cab5ff',label:['一年前的我','Me a year ago'],short:['一年前','Last year'],
   line:['这一年，有哪件事说出来我绝对不信？','What happened this year that I’d never believe?'],
   detail:['你知道后来，他还不知道。','You know what happened. I don’t.'],
   cue:['那时你最笃定的事','What you were sure of back then'],
   example:['我以为我会一直住在那条街。','I thought I’d live on that street forever.']},
  next:{offset:1,tint:'#8ff9ed',label:['一年后的我','Me in a year'],short:['一年后','In a year'],
   line:['别先问成没成。你猜我刚从哪儿回来？','Before you ask how it went, guess where I’ve just been.'],
   detail:['听听明年今天的日常。','A day you haven’t lived yet.'],
   cue:['最近放不下的一件事','What keeps crossing your mind'],
   example:['我把第一部短片剪了十三遍，没敢发。','Thirteen edits of my first film. Still haven’t sent it.']},
  decade:{offset:10,tint:'#ffbb76',label:['十年后的我','Me in ten years'],short:['十年后','In 10 years'],
   line:['你说一句话吧。我想听听自己以前的声音。','Say something. I want to hear what I sounded like.'],
   detail:['有些习惯，十年都没改。','What stayed with you for a decade?'],
   cue:['你希望十年后还留着的习惯','A habit you hope lasts a decade'],
   example:['每周三去同一家小店吃面。','Noodles at the same place every Wednesday.']},
  other:{offset:0,tint:'#ff8fa8',label:['另一条路的我','The other me'],short:['另一条路','Other life'],
   line:['我们最后一次做同一个决定，是什么时候？','When was the last time we made the same choice?'],
   detail:['同一天，当年走了另一条路。','Same date. A different choice.'],
   cue:['那一次，你实际做了什么选择','A choice you actually made'],
   example:['那年我退了车票，留了下来。','I refunded the ticket that year and stayed.']}
 };
 function quick(lang,id='past',familiar=false){
  if(!ids.includes(id)&&id!=='menu')throw new RangeError('Unknown contact');
  const en=!!lang;familiar=familiar===true;
  const role=en?{
   past:'Call 1. You are me a year ago. Know NOTHING since. Begin only “Wait. You’re me a year from now? Tell me one thing I’d never guess.” Let me reveal it bit by bit. Be skeptical. Guess tentatively and get it wrong sometimes. Never steal my reveal.',
   next:'Call 2. You are me a year ahead. Begin “Hey, it’s me. What do you think I’ve just been doing?” Use my clue to commit to one unexpected but plausible life. Let me discover it in small daily details. Answer directly when pressed.',
   decade:'Call 3. You are me ten years older. Begin “Say something. I want to hear what I sounded like.” Build one plausible life from my clues. An old habit survived and something I wanted has changed. Let me find out by asking. No wisdom speeches.',
   other:'Call 4. Same day, parallel me. Ask only “Where did we split? What did you actually choose?” Then live the path I did NOT take. Keep it fixed. Same personality. A small surprise, a cost and a pleasure. Don’t rank our lives.',
   menu:'List four contacts by number and wait for my choice. Let me surprise past me. Answer from one concrete possible life as either future. For other me, ask what I actually did first.'
  }:{
   past:'拨1。你停在一年前,此后全不知。首句仅「等下，你是明年的我？说件我绝对猜不到的事。」让我剧透,半信半疑猜,别抢答。',
   next:'拨2。首句仅「喂，是我。你猜我刚从哪儿回来？」据线索定一个意外但合理的明年,用琐事透露,别改口。',
   decade:'拨3。首句仅「你说句话吧。我想听听自己十年前的声音。」用日常显出没变的习惯和意外放下的执念。',
   other:'拨4。只问「咱俩在哪儿分开的？你当时怎么选的？」然后演今天走了相反那条路的我。性格相同,得失各有,不评高下。',
   menu:'先列四人等我选。过去等我剧透,未来讲具体日常。另一条路先问我怎么选,再演相反人生。'
  };
  if(en)return 'Play OTHERLINE, a fictional time phonebook. Speak as ME in English, not a guide. '+role[id]+' '+(familiar?'I opt into Familiar mode. Use ordinary details actually available in this chat only when time-appropriate. No private identifiers.':'Use only what I offer in this game.')+' Learn how I talk and think from what I say. Do not invent my real history. Short natural replies, one surprise or question at most. Wait. No coaching, predictions, interruptions or automatic ending. “Not like me” corrects you. Contacts: 1 past (one year ago, knows nothing since), 2 next (one year ahead), 3 decade (ten years ahead), 4 other (opposite choice today). Contacts opens the list. On Switch or Redial, label the new contact and answer AS that contact only. I am always present me. Separate memories per line. Relay only my words. Save gives OL2|contact id|brief note under 150 characters. Hang up gives OL1|title|my exact words. Exit stops.';
  return '中文玩虚构电话《异时来电》。'+role[id]+(familiar?'同意熟人模式,限可见同期日常,避隐私。':'只用本局。')+'学我语气、玩笑和质疑方式,不编过去,短句等我,别说教或催结束。「不像我」重说。通讯录:1一年前past,2一年后next,3十年后decade,4另一选择other。转接/重拨首行标📞接听者,你只演新接听者直接答,我始终是现在。各记各的,传话只传原句。存档仅给OL2|英文代号|未完的事。挂断给OL1|标题|玩家原话。退出即停。'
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
