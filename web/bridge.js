// No player data in launch links. Decision fields only travel by manual copy.
(function(root){
 const quick=[
 '接听《异时来电》。和我玩虚构通话，每轮一至三句，等我回答。先说「📞 虚构来电 · 一年后的我。喂，是我。你手边有什么东西？我得确认咱俩是同一个人。」借它问我在犹豫什么。演选择其一的我，两轮后让选另一条路的我打断。都有得失，允许追问、换线、合并。让我传话改变结果。最后一年前的我来电问那件东西，等我答，用原话改写开头。挂断时给一行 OL1｜短标题｜一句话。只用我提供的线索。开始。',
 'Answer OTHERLINE. Play a fictional phone call with me across alternate lives. Use a short caller header, 1–3 spoken sentences, then wait. Open with “📞 Fictional call / Me in a year” and “What’s one thing within reach? I need to check we’re the same person.” Use that object to elicit a dilemma. Play the future me who took one path. Answer directly. After two turns interrupt with a different me who did the opposite, contradict a tiny detail. Both lives have costs and joys. Let me switch, merge and relay one sentence that changes the other line. Then past me calls about that object. Wait for my exact words. Let them change the opening. End with one line OL1 | short title | one sentence. Use only volunteered context. No spoilers or predictions. First call now.'
 ];
 const launch=i=>'https://chatgpt.com/?q='+encodeURIComponent(quick[i]);
 function receipt(text){
  const parts=text.replace(/^[\s*\x60“”「」]+|[\s*\x60“”「」]+$/g,'').split(/[|｜]/).map(t=>t.trim());
  if(parts.length!==3||parts[0]!=='OL1'||!parts[1]||!parts[2]||parts[1].length>52||parts[2].length>150)return null;
  return parts.slice(1)
 }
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
 root.bridge={launch,receipt,nextYear,calendar,quick}
})(typeof module!=='undefined'?module.exports:window);
