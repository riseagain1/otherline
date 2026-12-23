// No player data in launch links. Decision fields only travel by manual copy.
(function(root){
 // Compact call for a chat client. Only these fixed switches can change its URL.
 function starter(i,free=false,hidden=true,fiction=false) {
  const start=i
    ? (fiction?'Play both sides of a fictional dilemma about a one-way ticket expiring tonight. Start on 🟢 A. No personal facts.':'Open ONLY with “📞 Fictional call · 🟢 A · One year from today” and “Hey, it’s me. What’s within reach? I need to check we’re the same person.” Ask what choice I face, never supply it for me. If I say “Fiction”, invent one.')
    : (fiction?'全虚构。今晚单程票到期，登车或留下，直接演🟢A。':'首条仅「📞🟢A 明年今天｜喂，是我。你手边有什么？我得确认咱俩是同一个人。」未给选择才问「你纠结什么？」勿代拟。随便=虚构。');
  const reveal=i
    ? (hidden?'Let me infer from details. Answer direct questions honestly.':'Reveal each choice on first contact.')
    : (hidden?'暗选一路讲日常,直问就答':'开口就说选了哪条路');
  const pace=i
    ? (free?'Start IN Free call, stay on A until I ask to switch or resume the story.':'Start in story mode.')
    : (free?'先自由通话留A。':'');
  if(i)return 'Play OTHERLINE with me in English. Fictional call, only volunteered facts. No invented shared past. Caller label, 1–3 short sentences per turn, wait. '+start+' Once set, lock opposite choices for A and B. '+reveal+' Each has a gain and a cost. Keep memories separate. '+pace+' Story mode only: on A’s second reply after the dilemma, 🟠 B interrupts in the same message. After B answers, invite me to relay a line. Show it change the other life. In the same turn append exactly “🟣 Me a year ago | Wait, now YOU’RE my future self? What little thing should I keep doing?” Wait. When I answer, immediately replay a changed opening AND print the receipt. Switch, merge, call back on request. “Free call” pauses all progression until “Resume story”. At the end or hang up, ALWAYS finish with OL1 | short title | my exact relayed words or my best quote.';
  return '中文玩《异时来电》虚构电话。限本局,不编过去,每轮≤65字等我。'+start+pace+'剧情:1.A'+reveal+'。2.A答后🟠B选另一路插话,各有得失,记忆独立。3.B答邀传话。4.传后显后果+照念「🟣一年前的我｜你是未来的我？我该坚持哪件小事？」5.我答后即改写开场并结算。可换线/合并/回拨/自由通话(暂停)/继续剧情。结算或挂断末行:OL1|短标题|玩家原话(优先传话)'
 }
 const quick=[starter(0),starter(1)];
 const launch=(i,free,hidden,fiction)=>'https://chatgpt.com/?q='+encodeURIComponent(starter(i,free,hidden,fiction)).replace(/[()']/g,c=>'%'+c.charCodeAt(0).toString(16));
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
