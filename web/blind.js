// The four public ticket numbers are identifiers, never the host's clock.
// No canvas, note, clipboard text, player history or local preference travels in a QR.
(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports;
const contacts=node?require('./contacts.js').contacts:root.contacts;
const protocol=node?require('./protocol.js').OTHERLINE:root.OTHERLINE;
const portraits=node?require('./portraits.js').portraits:root.portraits;
const cards={
 past:{code:'2359',stamp:'23:59',hook:['挑件我没见过的，别说名字，让我猜。','Don’t tell me its name. Let me guess.'],
   cue:['让我描述手边的新东西，你来猜。','Ask for a clue. Guess my new object.'],
   law:['不知后来，别编共同往事。','No hindsight. No made-up shared history.']},
 next:{code:'0001',stamp:'00:01',hook:['等等，那东西你还没扔吧？','Wait. You haven’t thrown it away, right?'],
   cue:['先问我最想扔掉手边哪件东西。','Ask what’s near me that I’d throw out.'],
   law:['只编未来，说你为何留着它。','Imagine a future cost of keeping it.']},
 decade:{code:'0740',stamp:'07:40',hook:['十年了，我还留着。你猜是哪件？','Ten years later, I still have it. Guess what.'],
   cue:['先问我手边最舍不得丢什么。','Ask what I couldn’t bear to throw out.'],
   law:['只编未来，聊它后来的新用途。','Imagine a new use for it in ten years.']},
 other:{code:'0317',stamp:'03:17',hook:['要是那天选了另一条路，你还会有它吗？','Would you have it if you’d gone my way?'],
   cue:['问我哪件东西让我想起一次选择。','Ask what nearby object came from a choice.'],
   law:['先听我的选择，再走另一路。','Hear my choice, then take the other path.']}
};
// Fixed monochrome QR matrices. Same target in both languages, 4 quiet modules.
const bits={"2359":"111111101100010001011001001111111100000101001000011100111101000001101110100111111010010000101011101101110101001011101010010101011101101110100101111111010000001011101100000100011101011011110001000001111111101010101010101010101111111000000001101000111101000000000000101101110100001101110110101001011101011010001100001111001001101101001101111101100001101011011111011101100000110110100000000000101010010100110010000001100011100111001101001000111011101010100100100010101100110010000000111100101001000101110000000100100010101011011100000111100110011100100110011010100100110001101000101001011111011011101000111010100111001100111110110010111001010010001110011110010001000111110101000101000100000001100101010011001110000011101001000101000111100000101011000101011101111011111001101100000101000101001011100111110100110101010011111110011000000001011101111011100100011010111111101011001001011011101010000100000101000001100101111100011111101110100111001010011111111110110101110101100011110100111000101101101110101111110111000010001100100100000100001110101110011101110001111111101001101011100101011010100","0001":"111111101000010001011001001111111100000101011000011100111101000001101110100101111010010000101011101101110101101111101010010101011101101110100100011111010000001011101100000100010001011011110001000001111111101010101010101010101111111000000001101000111101000000000000101101110100001101110110101001011101001010001100001111001001101101001110111101100001101011011111011101101000100110100000000000101010010111111100000001100011100111001111001001111111101010100100100010100000100010100000111100101001000100110011000000100010101011011100000111110111011000100110011010100100100001101010101001011111011011011001111100100111001100111110110110111001010010001110011110010001000100111111110101000100000001100111111011010011000011101001000101001111100000001001000101011101111010011011100100010101000101001011101111110101110101010011111110011000000001011101111011100100011010111111101101010000011011101010000100000101100001100101111100011111101110100011010010011111111110110101110101111011110100111000101101101110101111010101000010001100100100000100001010001110011101110001111111101000101011100101011010100","0740":"111111101100010001011001001111111100000101111000011100111101000001101110100101111010010000101011101101110101001011101010010101011101101110100111011111010000001011101100000100010101011011110001000001111111101010101010101010101111111000000001101000111101000000000000101101110101001101110110101001011101011010001100001111001001101101011111111101100001101011011111011111100000100110100000000000101010110010110110000001100011100111001111001010110111101010100100100010100100110011000010111100101001000101010001000100100010101011011100001111100111011000100110011010100100110001101000101001011111011011101000111010100111001100111110110000110001010011001110011110010001100011110001111101000100000001100111110001001111000011101001000101000011111001001001000101011101111010011011101100000101000101001011100111110100110101010011111110011000000001011111111011100100011010111111101011010000011011101010000100000101100000100101111100011111101110100011000010011111111110110101110101110111110100111000101101101110101111110111000010001100100100000100001010111110011101110001111111101000101011100101011010100","0317":"111111100110011111010111001111111100000100111001101101001101000001101110100100001011100001001011101101110100100101100100011001011101101110100111001110100001101011101100000101101000101010000001000001111111101010101010101010101111111000000000011001001100110000000000100101101100111100000111010100000111000000000010000001000111100011011111101110010000011010101110101000000001000111010001110001011011011110111000101111101101101001000110010011001010011011010101010011011101100011010001001101011000110011011001000110011100100101010010111110100111101001010111101011010101010000011001011000101110101010110100110000100001000010110000111101000000100000111111101111100000110110100110111100110101110000010001011011000101001101100111001011111110110001111010110100101100001010101011011101100100110100111010101001111011111011011101111110010000000001101110001010010100011011111111100110110001101010101011110100000101101100101011110100010001101110100110011011101110111111000101110101011010000101001001011100101110100000111001001100000010101100000100111111011111101100000000111111101000011010010100101011010"};
const url=id=>'https://github.com/riseagain1/otherline/blob/main/call/'+checked(id).code+'.md';
function checked(id){
 if(!contacts.ids.includes(id))throw RangeError('Unknown extension');
 return cards[id]
}
function prompt(lang,id){
 const c=checked(id),i=lang?1:0,who=contacts.list[id].label[i];
 const label=c.stamp+' / '+who;
 // Reuse the contact protocol including clock, memory, exit, and attribution.
 const body=protocol.book(i,id).split('\n').slice(0,-1)
  .filter(line=>!/^(没有合适的旧线索|No usable history)/.test(line))
  .map(line=>line.startsWith('1. ')?
    (i?'1. Me a year ago (past). On first pickup, your day is a year before mine. Only use what was known then. Never use later or undated facts, even to guess.':
       '1. 一年前的我 (past)。首通接听日是玩家今天减一年。只用当时已知的事，猜时也不借用后来才知道或时间不明的事。'):line)
  .join('\n').replace(/\n{3,}/g,'\n\n').trim();
 const header=i?'I’m answering OTHERLINE '+label+'. Please play this fictional phone call with me.':'我接听《异时来电》'+label+'。和我玩这通虚构电话。';
 const role=i?'Answer as '+who+' ('+id+'). ':'接听者是'+who+'（'+id+'）。';
 const rules=i?[
  'This extension is a label, not a date. Only use history visible here that your character could know. Let the way I think and speak shape the question.',
  'First contact only. Pick up with one natural line, then wait. '+c.cue[1]+' Ask about one thing without assuming what is near me. Don’t quote a template. If I’ve already named it, react instead. No personal details needed.',
  'Once I answer, keep that object in this call. '+c.law[1]+' Let me influence a small decision. Don’t force it, offer advice or write my part. I can change my mind or talk about something else.',
  'If this line already has a conversation here, sending this same ticket, link or opening again, or saying “Redial in three days”, advances only this line by three story days from its last call. Count one request once. Start with our last plan, if any. Show a small consequence of what I said. Never move the object from my side to yours. You can change plans, never rewrite my life. No recap or new introduction. No visible thread on explicit redial? Ask what we last spoke about.',
  'Answer in English. Give me just your first spoken line.'
 ]:[
  '这四位数是分机号，不是日期。只用这里可见且当时能知道的记忆，按我说话和想事情的习惯接电话。',
  '仅初次接通时，一句家常话就停，留给我回答。'+c.cue[0]+'没有线索前别猜我身边有什么。'+(id==='past'?'听完线索再猜一次。':'')+'不要求照片、姓名或私密信息。若我已经提了东西，直接接话。',
  '我回答之后记住那件东西。'+c.law[0]+'让我的话有机会影响你一个小决定。东西属于谁、在谁那边要分清。没说那时已有就别硬说也在你手里。我想换话题就跟着聊。',
  '同一对话里本分机已经聊过，再次收到同一张图、同一分机链接、同一开局词或「三天后重拨」，只让这一条线从上次接听日过三天。一次消息只算一次。先接上通电话约定的事，没约定再从东西聊起。接起来先讲一句因我上次那句话才会发生的小变化，别把我手里的东西变到你那边。只虚构你那边的新进展，不改写我这边，不报幕，不重复问开场。明确说重拨却没有上文，就问上次聊到哪了。',
  '现在接电话。只说你这一句中文对白。'
 ];
 return [header,body,role+rules.join('\n')].join('\n\n')
}
function visible(lang,id){
 const c=checked(id),who=contacts.list[id].label[lang?1:0];
 return lang?[
   'Play a fictional call as '+who.toLowerCase()+'.',
   'Use available memory. Speak in my voice.',
   c.law[1],c.cue[1],
   'One spoken line. Wait for my reply.',
   'Same card again? Skip three days.',
   'Pick up our plan. Show a change on your side.'
 ]:[
   '请演虚构来电。你是'+who+'。',
   '用已有记忆，学我的语气和思路。',
   c.law[0],c.cue[0],
   '初接只说一句，等我回答。',
   '重发此图，你那边过三天。',
   '先接上次的约定，只说你那边的新变化。'
 ]
}
// A human-readable fallback when the chat can’t open a URL or read images.
function short(lang,id){
 const card=checked(id),i=lang?1:0,name=contacts.list[id].label[i];
 const time=i?[
  'First call one year ago. No hindsight.',
  'First call one year from today. Imagine only what comes after today.',
  'First call ten years from today. Imagine only what comes after today.',
  'Same day, other path. Invent only after the fork.'
 ]:[
  '首通接听日为玩家今天减一年。',
  '首通在一年后。只编玩家今天以后的事。',
  '首通在十年后。只编玩家今天以后的事。',
  '同一天。仅虚构分岔后。'
 ];
 const first=i?'Answer a fictional English call as '+name.toLowerCase()+' ('+id+'). Draw on available memory and how I talk and think. Never invent shared history.':
  '中文虚构电话。你演'+name+'（'+id+'）。用已有记忆，学我的口吻和思路。别编往事。';
 const rules=i?
  ['Start with one line. Wait for me. Let my words affect a small choice.','In this chat, resending this card, link or prompt or saying “Redial in three days” moves your line forward three days, once per message. Follow up on our plan. Show one small change on your side only.',
   'Save OL2|'+id+'|[YYYY-MM-DD] cause, decision and progress. Use the receiver date if known, otherwise omit. Exit stops. Only speak your side.']:
  ['初接一句，听我说完再决定。','本对话重发同图、链接、开局词或说「三天后重拨」，从上回只让你那边过三天，单次只算一次。先接上次约定，只说你那边的小变化。',
   '存档只发 OL2|'+id+'|[YYYY-MM-DD] 起因、决定、进展。接听日保留方括号，未知省略。退出即停。只回你的对白。'];
 return [first,time[contacts.ids.indexOf(id)],card.law[i],card.cue[i],...rules].join(i?' ':'')
}
function shortcut(lang,id){
 const url='https://chatgpt.com/?q='+encodeURIComponent(short(lang,id)).replace(/[()']/g,c=>'%'+c.charCodeAt(0).toString(16));
 if(url.length>=2048)throw RangeError('Opening exceeds shortcut length');
 return url
}
function drawQR(ctx,id,x,y,unit=6){
 const code=checked(id).code,raw=bits[code],n=33;
 ctx.fillStyle='#ffffff';ctx.fillRect(x,y,(n+8)*unit,(n+8)*unit);
 ctx.fillStyle='#050a14';
 for(let j=0;j<raw.length;j++)if(raw[j]==='1')ctx.fillRect(x+((j%n)+4)*unit,y+(Math.floor(j/n)+4)*unit,unit,unit);
}
function paint(canvas,lang,id,options={}){
 const card=checked(id),v=contacts.list[id],i=lang?1:0,idx=contacts.ids.indexOf(id);
 canvas.width=1080;canvas.height=1920;
 const c=canvas.getContext('2d'),{cos,sin,PI}=Math,TAU=PI*2;
 const cycle=(options.t??.58)/3.6,phase=TAU*cycle,X=502,Y=630;
 const tint=v.tint,bright=['#9971FF','#34D9D4','#FF9654','#FA739A'][idx],base=['#20153C','#042534','#361911','#350E28'][idx];
 const ink='#FAFAFF',pale='#CFD6EC';
 function rect(x,y,w,h,col,r=0){c.fillStyle=col;if(!r){c.fillRect(x,y,w,h);return}
  c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fill()}
 function line(x,y,u,z,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,z);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function ring(x,y,r,col,w=1,start=0,end=TAU){c.beginPath();c.arc(x,y,r,start,end);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 function spot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
 function halo(x,y,r,col){let g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,g)}
 const sans='"PingFang SC","Noto Sans CJK SC",system-ui,sans-serif';
 const family={b:'"OSbold",'+sans,r:'"OSreg",'+sans,s:'"OTserif","Songti SC","Noto Serif CJK SC",serif',m:'"OTmono",ui-monospace,monospace'};
 function type(x,y,str,sz,clr=ink,font='b',align='center',max=870){
  c.fillStyle=clr;c.textAlign=align;c.textBaseline='middle';c.font=(font==='r'||font==='m'?'400 ':'700 ')+sz+'px '+family[font];
  const m=c.measureText(str);c.fillText(str,x,y,Math.min(max,Math.ceil(m.width)+2));
 }
 let seed=31592;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 rect(0,0,1080,1920,'#050813');halo(X,Y,920,base+'FF');halo(195,1230,590,'#14254499');halo(704,-130,660,bright+'21');
 for(let j=0;j<570;j++){
  const x=rand()*1080,y=rand()*1910,w=rand()**5*1.75+.42;
  c.globalAlpha=.14+.34*rand()+.12*sin(phase*2+j);
  spot(x,y,w,j%3?tint:ink)
 }
 c.globalAlpha=1;
 // Synchronized scanlines, time-of-call tick marks and mirrored waveforms.
 for(let half of [-1,1])for(let j=0;j<95;j++){
  let s=j/94,x=X+half*(228+j*3.56),h=(4+44*sin(s*PI)**2)*(.6+.4*sin(phase*2-j*.45))*(.15+rand());
  line(x,Y-h,x,Y+h,tint+(j%4?'90':'d8'),1.6)
 }
 for(let k=0;k<3;k++){
  let a=(cycle*2+k/3)%1;
  c.globalAlpha=.32*(1-a);ring(X,Y,218+148*a,tint,1.6)
 }
 c.globalAlpha=1;
 ring(X,Y,222,tint+'4e',1.5);
 for(let j=0;j<120;j++){
  const a=j*TAU/120,major=j%10===0,r=242,s=r-(major?19:6);
  line(X+cos(a)*r,Y+sin(a)*r,X+cos(a)*s,Y+sin(a)*s,tint+(major?'f9':'77'),major?3:1.5)
 }
 for(const a of [phase-1.122,phase+PI-1.122]){
  ring(X,Y,250,tint+'96',2.1,a-.5,a);let x=X+250*cos(a),y=Y+250*sin(a);halo(x,y,32,tint+'e6');spot(x,y,5,ink)
 }
 halo(X,Y,305,bright+'3d');
 if(options.head){
  c.save();c.globalCompositeOperation='screen';c.translate(X,Y);
  if(id==='next')c.scale(-1,1);
  if(id==='other'){
    c.drawImage(options.head,-30,-143,286,286);c.scale(-1,1);c.drawImage(options.head,-30,-143,286,286);
  }else c.drawImage(options.head,-208,-208,416,416);
  c.restore()
 }else{
  const layer=options.createCanvas?options.createCanvas(790,480):document.createElement('canvas');
  layer.width=790;layer.height=480;portraits.paint(layer.getContext('2d'),id,2.16);
  c.drawImage(layer,X-395,Y-240);
 }
 // Keep the role and all visible rules clear of reel buttons and the caption area.
 c.save();c.translate(101,192);c.rotate(.55);for(const x of [-12,12]){c.beginPath();c.ellipse(x,0,17,29,0,0,TAU);c.lineWidth=4;c.strokeStyle=x<0?'#96FFEC':'#FFBA80';c.stroke()}c.restore();
 type(156,189,'O T H E R L I N E',28,ink,'m','left');
 type(923,189,i?'MISSED CALL  /  '+card.stamp:'未接来电  /  '+card.stamp,30,tint,i?'m':'r','right');
 type(X,281,i?'Who will you catch?':'截到谁，就接谁。',i?60:76,ink,'b');
 type(X,359,i?'Send a screenshot to an AI that reads images.':'把截图发给能看图的 AI',i?33:40,tint,'r');
 // Tiny chronograph extension marks, deliberately not displayed as a calendar.
 type(X,926,v.label[i],i?81:90,ink,'s');
 type(X,1012,card.hook[i],i?33:41,tint,'b','center',843);
 // Folded edge of the receiving ticket.
 const left=63,right=927,w=right-left,top=1070,bot=1507;
 const paper=c.createLinearGradient(left,top,right,bot);paper.addColorStop(0,'#F3F5FF');paper.addColorStop(1,['#E6DDF8','#CDEBE8','#F7E6D2','#F4DCE5'][idx]);
 rect(left,top,w,bot-top,paper,24);
 const fg='#0C1021',fg2='#36455D';
 type(left+38,top+46,i?'FICTIONAL CALL  /  PLAY':'异时来电　·　接听单',i?28:31,fg,'b','left');
 type(right-37,top+46,'# '+card.code,30,fg,'m','right');
 line(left+40,top+90,right-38,top+90,'#10152533',2);
 for(const x of [left,right])spot(x,top+90,14,'#090c1c');
 for(let x=left+24;x<right-20;x+=15)spot(x,bot,3.5,'#080d19');
 const rows=visible(i,id);
 rows.forEach((s,j)=>{
   const cut=j<6;
   type(left+37,top+120+j*45,s,i?28:34,fg,j===0||j===3?'b':'r','left',cut?525:793)
 });
 drawQR(c,id,639,1167,6);
 type(762,1438,i?'FULL SCRIPT':'扫码看完整版',i?20:22,fg2,i?'m':'b','center',217);
 type(X,1568,i?'Same image. Same chat. Three days later.':'原图再发一次，那边就过了三天。',i?32:40,tint,'b','center',853);
 type(X,1643,i?'AI FICTION     /     SAME CHAT ONLY':'虚构文字通话    ·    请在同一对话内重发',i?22:26,pale,'r');
}
root.blindCall={cards,prompt,paint,url,visible,short,shortcut}
})(typeof module!=='undefined'?module.exports:window);
