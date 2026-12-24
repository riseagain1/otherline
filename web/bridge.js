// No player data in launch links. Decision fields only travel by manual copy.
(function(root){
 const protocol=root.OTHERLINE || require('./protocol.js').OTHERLINE;
 // No free-text arguments. Only the same preset switches offered in the dialer.
 function launch(lang,free=false,hidden=true,fiction=false,memory=true){
  return protocol.link(protocol.prompt(lang,'','',memory!==false,free,hidden,fiction))
 }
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
 root.bridge={launch,receipt,receiptDraft,nextYear,calendar}
})(typeof module!=='undefined'?module.exports:window);
