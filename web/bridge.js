// No player data in launch links. Decision fields only travel by manual copy.
(function(root){
 // Compact call for a chat client. Only these fixed switches can change its URL.
 function starter(i,free=false,hidden=true,fiction=false,memory=true) {
  const context=fiction?'':memory===false?(i?'Use only this game. ':'只用本局。'):(i?'Draw fully on available ChatGPT long-term memory and context as each self knew it then. No secrets. ':'用足可见长期记忆,避隐私.');
  const history=fiction?'':i?'Carry forward only confirmed facts through today. ':'只编今天之后,不补前提.';
  const start=i
    ? (fiction?'Fiction only. No personal facts. Open on 🟢 A, me in a year. A fictional dilemma with a one-way ticket expiring tonight. Board or stay.':'📞 🟢 A, me a year from now. Open on my dilemma if clear. Otherwise ask “Hey, what’s within reach?” Then ask about the choice. Never invent it unless I say “Fiction”, which drops all personal clues.')
    : (fiction?'全虚构,弃真实线索。今晚单程票到期,登车或留下,演🟢A明年今天的我。':'📞🟢A明年今天的我,有分岔就演,否则问「手边有什么？」再问两难,勿代拟.随便=全虚构.');
  const reveal=i
    ? (hidden?'Hint through details. Reveal on request.':'Reveal each choice on first contact.')
    : (hidden?'暗选讲日常,直问就答':'开口就说选了哪条路');
  const pace=i
    ? (free?'Start in Free call. Stay on A until I switch or resume.':'Start in story mode.')
    : (free?'先自由通话留A.':'');
  if(i)return 'Play OTHERLINE in English. Fictional calls. '+context+history+'Label each self. Use local dates. Be brief, wait. '+start+' Lock opposite choices for A/B. '+reveal+' Separate memories. No invented prerequisites. Trace each line’s gain and cost back to a concrete step. Let each caller follow up on something they care about. No coaching. '+pace+' Story only: on A’s second reply after the dilemma, 🟠 B interrupts in the same message. After B answers, invite me to relay a line. Show it change the other life. Same turn add 🟣 Me a year ago. Use only what I knew then. No hindsight or undated facts. State a conviction I might overturn and ask about one small choice. Wait. On my answer replay the changed opening and print the receipt immediately. Switch, merge, call back on request. “Free call” pauses automatic beats until “Resume story”. End or hang up with OL1|title|verbatim user text this call. Skip commands, quotes and relays. Omit OL1 if none.';
  return '中文虚构电话.'+context+history+'短句等我.'+start+pace+'各有牵挂,主动追问,别教我.A/B各自记事计时,讲清哪步带来得失.剧情:1.A'+reveal+'.2.A再答后🟠B选另一路插话.3.B答邀传话.4.显后果并接🟣一年前的我,限当时已知,时间不明不用.说个笃定却可能错的判断,问件小事.5.我答即改写开场结算.可换线/合并/回拨/自由通话(暂停)/继续剧情.结算/挂断:OL1|标题|仅本局user原话,去指令引语传话,无则整行略'
 }
 const quick=[starter(0),starter(1)];
 const launch=(i,free,hidden,fiction,memory)=>'https://chatgpt.com/?q='+encodeURIComponent(starter(i,free,hidden,fiction,memory)).replace(/[()']/g,c=>'%'+c.charCodeAt(0).toString(16));
 // Only a labelled receipt may supply a quote. Never infer it from dialogue.
 function unframe(line){
  let s=line.trim().replace(/^(?:[>#*•-]+\s+)+/,'').replace(/^🧾\s*/,'').replace(/^(?:通话回执|回执码?|(?:call )?receipt)\s*[:：]\s*/i,'');
  for(let i=0;i<8;i++){
   const m=s.match(/^(\x60+|\*{1,3}|__)(.+)\1$/);
   if(m){s=m[2].trim();continue}
   if(({'“':'”','「':'」','"':'"','《':'》'})[s[0]]===s.at(-1)&&s.length>1){s=s.slice(1,-1).trim();continue}
   break
  }
  return s
 }
 function readReceipt(text,allowTitle){
  const lines=String(text??'').split(/\r\n?|\n/);
  let invalid=false;
  for(let i=lines.length-1;i>=0;i--){
   if(lines[i].length>512)continue;
   const line=unframe(lines[i]);
   if(!invalid&&/^OL1\s*[|｜]/.test(line)){
    const parts=line.split(/[|｜]/).map(t=>t.trim());
    if(parts.length!==3||!parts[1]||!parts[2]||parts[1].length>52||parts[2].length>150){
     if(!allowTitle)return null;
     invalid=true;continue
    }
    return parts.slice(1)
   }
   if(allowTitle){
    const end=line.match(/^(?:END(?:ING)?|结局)\s*(?:#?\d+)?\s*[·•|｜:：—–-]\s*(.+)$/i);
    if(end){
     const title=unframe(end[1]);
     return title&&title.length<=52?[title,'']:null
    }
   }
  }
  return null
 }
 function receipt(text){return readReceipt(text,false)}
 function receiptDraft(text){return readReceipt(text,true)}
 function nextYear(date){
  const d=new Date(date),m=d.getMonth();
  d.setFullYear(d.getFullYear()+1);
  if(d.getMonth()!==m)d.setDate(0);
  return d
 }
 function calendar(date,title,quote,i){
  const d=nextYear(date),toDay=v=>[v.getFullYear(),v.getMonth()+1,v.getDate()].map(t=>String(t).padStart(2,'0')).join('');
  const later=new Date(d);later.setDate(d.getDate()+1);
  const esc=v=>v.replace(/\\/g,'\\\\').replace(/[,;]/g,m=>'\\'+m).replace(/\r\n|\n|\r/g,'\\n');
  function fold(s){
   let t='',n=0;
   for(let ch of s){
    const len=new TextEncoder().encode(ch).length;
    if(n+len>73){t+='\r\n ';n=1}
    n+=len;t+=ch
   }return t
  }
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//OTHERLINE//Call Back//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+date.getTime()+'-'+Math.random().toString(36).slice(2)+'@otherline.local','DTSTAMP:'+date.toISOString().replace(/[:.-]/g,'').slice(0,15)+'Z','DTSTART;VALUE=DATE:'+toDay(d),'DTEND;VALUE=DATE:'+toDay(later),'TRANSP:TRANSPARENT','CLASS:PRIVATE','SUMMARY:'+esc((i?'A call from last year · ':'一年前的我来电 · ')+title),'DESCRIPTION:'+esc(quote+'\n\n'+(i?'Which part came true? What would you tell me now?':'哪一句成真了？这一次，换你告诉我。')),'BEGIN:VALARM','TRIGGER:PT10H','ACTION:DISPLAY','DESCRIPTION:OTHERLINE','END:VALARM','END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
 }
 root.bridge={launch,receipt,receiptDraft,nextYear,calendar,quick}
})(typeof module!=='undefined'?module.exports:window);
