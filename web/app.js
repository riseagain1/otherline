'use strict';
const $=id=>document.getElementById(id);
const app=$('app'), sheet=$('sheet'), screenArt=$('signal'), face=screenArt.getContext('2d');
const storeKey='otherline.v1';
const save=o=>{try{localStorage.setItem(storeKey,JSON.stringify(o));return true}catch{return false}};
function load(){try{return JSON.parse(localStorage.getItem(storeKey))||{}}catch{return {}}}
let prefs=load(),lang=prefs.lang===1?1:0, sound=prefs.sound!==false, index=prefs.index===1?1:0;
let found=Array.isArray(prefs.found)?prefs.found:[], historySteps=[], key=null, state='home', draft=['','',true,false,true,false];
let fx,ac,phaseChange=0;
const story=()=>window.EPISODES[index], entry=()=>story().nodes[key];
const tr=(zh,en)=>lang?en:zh, loc=pair=>pair[lang];
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const day=()=>window.bridge.nextYear(new Date());
const dateStr=()=>[day().getFullYear(),day().getMonth()+1,day().getDate()].map(v=>('0'+v).slice(v>99?-4:-2)).join('.');
function remember(){save({index,lang,sound,found})}
const arts={
 left:'<path d="m14.5 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="M6 6l12 12M6 18 18 6"/>',
 phone:'<path fill="currentColor" stroke="none" d="M6.7 2.4c-1.9-.7-4.4.9-4.5 3.2-.2 6.4 9.6 16.3 16 16.2 2.6 0 4.3-3 3.2-5.1-.3-.6-4.8-2.4-5.6-2.4-.7 0-1.6 1.1-2.4 2-2.8-1.4-5.3-4-6.1-5.9.9-.8 2.1-1.9 2.1-2.5 0-.8-1.9-5.2-2.7-5.5Z"/>',
 volume:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a5.8 5.8 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
 mute:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6M22 9l-6 6"/>',
 stack:'<path d="M3 5h18M3 12h12M3 19h8"/> <circle cx="19" cy="17" r="2.7"/>',
 log:'<path d="M3 4v5h5M3 9a9 9 0 1 1 .8 8M12 7v6l3 1"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 orbit:'<path stroke="#cab5ff" d="M2.4 10A10 10 0 0 1 10 2.4"/><path stroke="#8ff9ed" d="M14 2.4A10 10 0 0 1 21.6 10"/><path stroke="#ffbb76" d="M21.6 14A10 10 0 0 1 14 21.6"/><path stroke="#ff8fa8" d="M10 21.6A10 10 0 0 1 2.4 14"/><circle fill="currentColor" stroke="none" cx="12" cy="12" r="3"/>',
 rewind:'<path d="M3 4v6h6M3 10l6-5a7.8 7.8 0 1 1-1 13"/>',
 prism:'<path d="M12 2c.7 6.9 3.1 9.3 10 10-6.9.7-9.3 3.1-10 10-.7-6.9-3.1-9.3-10-10C8.9 11.3 11.3 8.9 12 2Z"/><path d="M20 2v4M18 4h4"/>',
 share:'<path d="M12 15V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/>',
 lock:'<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+arts[name]+'</svg>'}
const pulse='<span class="pulse" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
const btn=(id,body,cls='secondary')=>'<button type="button" id="'+id+'" class="'+cls+'">'+body+'</button>';
function bind(id,fn){if($(id))$(id).onclick=fn}
function label(el,s){el.setAttribute('aria-label',s);el.title=s}
function iconButton(id,name,s){return '<button id="'+id+'" aria-label="'+s+'" title="'+s+'">'+icon(name)+'</button>'}
function caller(k){return k==='past'?tr('一年前的我','Me, a year ago'):k==='b'?tr('另一个我','The other me'):tr('一年后的我','Me in a year')}
function ping(hz=600,long=.24){
 if(!sound)return;
 try{
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx)return;
  ac??=new AudioCtx();ac.resume().catch(()=>{});
  for(let i of [1,1.501]){
   const osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+(i-1)*.1;
   osc.frequency.value=hz*i;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.038/i,t+.012);
   g.gain.exponentialRampToValueAtTime(.0001,t+long);osc.connect(g);g.connect(ac.destination);osc.start(t);osc.stop(t+long+.02)
  }
 }catch{}
}
const showFilm=true;
const tracks={door:'door.mp3',ring:'ring.mp3',booth:'booth.mp3'};
function silence(){if(fx){fx.pause();fx=null}}
function play(id,rate=1,fallback=true){
 silence();if(!sound)return;
 fx=new Audio(tracks[id]);fx.volume=.58;fx.playbackRate=rate;
 const clip=fx;
 clip.play().catch(()=>{if(fallback&&fx===clip)ping(430)})
}
function header(){
 document.documentElement.lang=tr('zh-CN','en');$('lang').textContent=tr('EN','中');
 label($('lang'),tr('English','简体中文'));$('audio').innerHTML=icon(sound?'volume':'mute');$('audio').setAttribute('aria-pressed',sound);
 label($('audio'),sound?tr('静音','Mute'):tr('开启音效','Enable sound'));label($('home'),tr('回到通讯录','Back to contacts'));
 $('archive').innerHTML=icon('stack');label($('archive'),tr('结局收藏与玩法','Collection and how to play'))
}
let cancelBlind=null;
function modal(title,content){
 cancelBlind?.();
 $('inner').innerHTML='<div class="modalhead"><h2 id="sheetTitle">'+title+'</h2>'+btn('close',icon('close'),'x')+'</div><div class="panel">'+content+'</div>';
 label($('close'),tr('关闭','Close'));bind('close',()=>sheet.close());
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
sheet.addEventListener('close',()=>{if(!sheet.open){cancelBlind?.();$('inner').replaceChildren()}});
function display(){
 if(state!=='home'){hero=null;document.body.dataset.book='off'}
 header();document.body.dataset.state=state;
 document.body.dataset.line=state==='home'?'':entry().line;
 if(state==='home')home();else if(state==='end')ending();else call();
 window.scrollTo(0,0);phaseChange=performance.now();draw(phaseChange,true)
}
const external=' target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"';
const chatShortcut=()=>tr('ChatGPT 新对话','New ChatGPT chat');
const copiedHint=()=>tr('已复制。到你选的 AI 对话里粘贴并发送。','Copied. Paste and send in the AI chat of your choice.');
const manualHint=()=>tr('请手动复制下方全文，粘贴到你选的 AI 对话里发送。','Copy the full text below, then paste and send it in your chosen AI chat.');
const saveHint=()=>tr('想换 AI？挂断前先说「存档」，只把 OL2 那一行贴回「续聊便签」。','Switching AIs? Say “Save” before hanging up. Paste just the OL2 line into Call note.');
let offline=false;
const directory=window.contacts;
const memory=window.callMemory;
let active='past',hero=null;
const me=()=>directory.list[active];
const contactName=()=>loc(me().label);
const callTitle=familiar=>contactName()+(familiar?'':tr(' · 这通不用记忆',' · No memory'));
function showDirectory(){
 const c=me(),note=memory.read(active);
 const contacts=directory.ids.map(id=>{
  const v=directory.list[id],saved=!!memory.read(id);
  return '<button class="contact" id="pick-'+id+'" style="--accent:'+v.tint+'" aria-pressed="'+(id===active)+'" aria-label="'+esc(loc(v.label)+(saved?tr('，有便签',', note saved'):''))+'"><span class="avatar"><canvas width="120" height="120" aria-hidden="true" id="avatar-'+id+'"></canvas>'+(saved?'<i></i>':'')+'</span><span class="contact-word"><b>'+esc(loc(v.short))+'</b><small>'+esc(loc(v.detail))+'</small></span><span class="bars" aria-hidden="true">'+pulse+'</span></button>'
 }).join('');
 app.innerHTML='<section class="book" style="--tone:'+c.tint+'">'+
 '<div class="directory"><div class="directory-title"><h1>'+tr('跨时间通讯录','Time contacts')+'</h1><button id="guide">'+tr('怎么玩','How to play')+'</button></div><div class="contact-list" role="group" aria-label="'+tr('选择联系人','Choose a contact')+'">'+contacts+'</div></div>'+
 '<div class="selected"><div class="artboard"><canvas id="portrait" width="816" height="480" aria-hidden="true"></canvas></div>'+
 '<div class="identity" aria-live="polite" aria-atomic="true"><p class="timestamp">'+pulse+'<time>'+directory.date(active)+'</time></p><h2>'+esc(contactName())+'</h2><p class="hello">'+esc(loc(c.line))+'</p></div>'+
 '<div class="phone-actions"><p id="memoryInfo"><span>'+tr('文字玩法 · 粘贴到熟悉你的 AI 对话里。','Play by text in an AI chat that knows you.')+'</span>'+
 tr('虚构通话 · 默认请 AI 参考可用记忆，没有也能聊。','Fictional call · Asks to use memory if available.')+'</p>'+
 btn('copyHere',icon('copy')+tr('复制完整开局词','Copy full prompt')+(note?'<small>'+tr('不带便签','No note')+'</small>':''),'primary dial')+
 '<div class="under-call">'+
 '<a class="link" id="dial" aria-describedby="memoryInfo"'+external+' href="'+directory.launch(lang,active)+'">'+chatShortcut()+'</a>'+
 btn('operator',tr('ChatGPT 语音','ChatGPT Voice'),'link')+
 (note?btn('resumeSaved',tr('带便签重拨','Redial with note'),'link'):'')+
 btn('notes',note?tr('管理便签','Edit note'):tr('续聊便签','Call note'),'link')+'</div></div></div>'+
 '<nav class="book-nav" aria-label="'+tr('更多玩法','More ways to play')+'">'+btn('blind',icon('orbit')+tr('盲接','Blind call'),'mini')+btn('personal',tr('双线剧情','Two futures'),'mini')+btn('stories',tr('离线故事','Stories'),'mini')+btn('receipt',tr('做回执','Receipt'),'mini')+'</nav></section>';
 hero=$('portrait').getContext('2d');
 for(const id of directory.ids){
  window.portraits.paint($('avatar-'+id).getContext('2d'),id,2,true);
  bind('pick-'+id,e=>{
   if(active===id)return;
   active=id;display();if(e.detail===0)$('pick-'+id).focus({preventScroll:true})
  })
 }
 bind('guide',guide);bind('notes',editNote);
 bind('blind',()=>blindDial());
 bind('personal',personal);bind('receipt',importer);
 bind('stories',()=>{offline=true;display()});
 bind('dial',()=>afterDial(true));
 bind('operator',showOperator);
 bind('copyHere',()=>copyForChat(true));
 $('copyHere').setAttribute('aria-describedby','memoryInfo');
 label($('copyHere'),tr('复制完整开局词，不带便签','Copy full prompt without a note'));
 bind('resumeSaved',()=>{
  const current=memory.read(active);
  if(current)resumeNote(current.note);
  else editNote()
 })
}
function reminderButton(){
 return btn('reminderInfo',icon('log')+tr('可选 · 三天后文字提醒','Optional reminder in three days'),'link')
}
function showOperator(){
 const line=window.operatorLine;
 modal(tr('ChatGPT 语音','ChatGPT Voice'),
  '<p>'+tr('新对话会带上完整开局词。想接着上次聊，或打开后没看到开局词，就复制全文发到对话里。等 ChatGPT 回复再点语音。','A new chat opens with the full prompt. To continue an existing game or if the chat opens blank, copy and send the full prompt there. Tap Voice after ChatGPT replies.')+'</p>'+
  '<div class="prompt-card operator-cue"><small>'+pulse+tr('异时通讯局 · 首次接线','Time exchange · First call')+'</small><p>'+tr('「喂，帮我接通」','“Operator, connect me”')+'</p>'+
  '<p class="fine">'+tr('先试线，再告诉接线员想找哪个自己。下次说「帮我回拨」就能接着聊。','Try a line, then say which self you want. Next time, say “Call back” to pick up where you left off.')+'</p></div>'+
  '<a class="primary" id="operatorNew"'+external+' href="'+line.launch(lang)+'">'+icon('phone')+tr('在 ChatGPT 新对话中开始','Start a new ChatGPT chat')+'</a>'+
  btn('copy',icon('copy')+tr('复制完整开局词','Copy full prompt'),'secondary')+promptDetails()+
  '<p class="fine">'+tr('请在实时语音里说出口令。听写和打字走文字，其他 AI 暂用文字玩法。试线也在同一对话里，游戏不克隆声音。','Say the phrase in live Voice. Dictation and typing stay in text. For other AIs, use text play. The line check stays in the same chat. No voice cloning.')+'</p>'+
  reminderButton());
 $('raw').value=line.prompt(lang);
 wireCopy({
  success:tr('已复制。回到原来的 ChatGPT 对话，粘贴发送后再点语音。','Copied. Paste and send in the original ChatGPT chat, then tap Voice.'),
  fallback:tr('请复制下方全文，发到原来的 ChatGPT 对话里，再点语音。','Copy the text below into your original ChatGPT chat. Send it, then tap Voice.')
 });
 bind('reminderInfo',()=>showReminder(showOperator))
}
function showReminder(back){
 const review=tr('查看提醒请求','Read reminder request');
 modal(tr('三天后文字提醒','A reminder in three days'),
  '<p>'+tr('想在现实中等三天？退出语音后，把下面的请求发到原来的 ChatGPT 对话里。','Want to wait three real days? Leave Voice, then send this request in the original ChatGPT chat.')+'</p>'+
  '<p class="fine">'+tr('需要账户支持定时任务。只有 ChatGPT 确认创建后才生效。开启通知可收到一次文字提醒，不会自动拨号。','Requires scheduled tasks. Wait for ChatGPT to confirm creation. With notifications on, you can receive one text reminder. It won’t start a voice call.')+'</p>'+
  copyPanel(tr('复制提醒请求','Copy reminder request'),review)+
  '<p>'+tr('收到提醒后回到原对话，打字「三天后重拨」。已发送语音开局词的玩家也可以打开语音，说「帮我回拨，接三天后那通」。','After the reminder, return to your game chat. Type “Redial in three days”. If you sent the voice prompt, you can also open Voice and say “Call back, three days later”.')+'</p>'+
  btn('operatorBack',back===showOperator?tr('返回语音接线','Back to Voice'):tr('返回文字玩法','Back to text play'),'link'));
 $('raw').value=window.operatorLine.reminder(lang);
 label($('raw'),review);
 wireCopy({
  success:tr('仅已复制。发送给 ChatGPT 后，等它确认。','Copied only. Send to ChatGPT and wait for confirmation.'),
  fallback:tr('请手动复制下方请求，发到原来的 ChatGPT 对话里。','Copy the request below and send it in your original ChatGPT chat.')
 });
 bind('operatorBack',back)
}
function blindDial(previous){
 const ready=sound?tr('按住听铃，松手接通','Hold to ring, release to answer'):tr('按住，松手接通 · 已静音','Hold, then release to answer · Muted');
 modal(tr('盲接','Blind call'),
  '<div class="blind-dial"><h3>'+tr('这次，哪个你会接？','Which you will pick up?')+'</h3>'+
  '<p id="blindHint">'+tr('先选一件手边的东西。等电话接通，把它说给另一个你听。','Pick something within reach. When the line opens, tell your other self about it.')+'</p>'+
  btn('hold','<span class="rotor" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'+icon('phone'),'receiver')+
  '<b id="blindStatus" role="status">'+ready+'</b><p class="fine">'+tr('也可以轻点接听','A tap works too.')+'</p></div>');
 const hold=$('hold'),status=$('blindStatus');
 label(hold,tr('接听随机来电','Answer a random call'));
 hold.setAttribute('aria-describedby','blindHint blindStatus');
 hold.focus({preventScroll:true});
 let source=null,start,timer;
 function reset(){
  clearTimeout(timer);cancelBlind=null;
  source=null;hold.dataset.ringing='false';status.textContent=ready;
  silence()
 }
 function press(input){
  if(source!==null||!sheet.open||$('hold')!==hold||document.hidden)return;
  source=input;start=performance.now();cancelBlind=reset;
  hold.dataset.ringing='true';status.textContent=tr('松手接通','Release to answer');
  play('ring',1,false)
 }
 function release(input){
  if(source!==input)return;
  source='released';status.textContent=tr('正在接通…','Connecting…');
  function answer(){
   if(source!=='released')return;
   reset();
   if(!sheet.open||$('hold')!==hold||document.hidden)return;
   const ids=directory.ids.filter(id=>id!==previous);
   blindReveal(ids[Math.floor(Math.random()*ids.length)])
  }
  // Let a quick tap sound briefly, without adding a delay to a long hold.
  const wait=550-(performance.now()-start);
  if(lowMotion.matches||wait<=0)answer();
  else timer=setTimeout(answer,wait)
 }
 hold.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  hold.setPointerCapture(e.pointerId);press(e.pointerId)
 };
 hold.onpointerup=e=>release(e.pointerId);
 hold.onlostpointercapture=hold.onpointercancel=e=>{if(source===e.pointerId)reset()};
 hold.oncontextmenu=e=>e.preventDefault();
 hold.onkeydown=e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  e.preventDefault();if(!e.repeat)press(e.key)
 };
 hold.onkeyup=e=>release(e.key);
 hold.onblur=()=>{if(source===' '||source==='Enter')reset()};
 // Screen readers and browsers without Pointer Events use native activation.
 hold.onclick=e=>{if(!e.detail||!window.PointerEvent){press('tap');release('tap')}}
}
function blindReveal(id){
 const {cards,prompt,paint}=window.blindCall,card=cards[id],contact=directory.list[id];
 const name=loc(contact.label),hook=loc(card.hook);
 const canvas=document.createElement('canvas');
 paint(canvas,lang,id);
 const image=canvas.toDataURL('image/jpeg',.96);
 modal('<span class="blind-stamp" style="color:'+contact.tint+'">'+esc(card.stamp)+'</span>'+esc(name),
  '<div class="blind-result" style="--tone:'+contact.tint+'">'+
  '<img id="blindCard" class="arrive" alt="'+esc(name+' · '+hook)+'">'+
  '<div class="blind-actions"><p class="blind-hook">'+esc(hook)+'</p>'+
  '<p>'+tr('完整开局词已印在图上。保存原图，发给能看图的 AI。若图片被压缩或没有接通，就把同一份全文发到对话里。','Save the original card and send it to a chat that can read images. The full prompt is printed on it. If the image gets compressed or the call doesn’t start, send the same text in full.')+'</p>'+
  '<div class="split"><a id="saveBlind" class="primary" download="OTHERLINE-'+card.code+'-'+tr('zh','en')+'.jpg">'+icon('download')+tr('保存原图','Save card')+'</a>'+
  btn('copy',icon('copy')+tr('复制全文','Copy full text'))+'</div>'+
  '<p class="fine">'+tr('聊聊手边那件东西。聊完，在原对话再发一次这张图，或说「三天后重拨」。那边就过了三天。','Tell them about the object you picked. Then resend this image in the same chat or say “Redial in three days”. Three days will have passed for them.')+'</p>'+
  promptDetails()+btn('blindAgain',icon('rewind')+tr('再盲接一次','Try another call'),'mini')+'</div></div>');
 $('saveBlind').href=$('blindCard').src=image;
 $('raw').value=prompt(lang,id);wireCopy();
 bind('blindAgain',()=>blindDial(id));
 const title=$('sheetTitle');
 title.setAttribute('tabindex','-1');title.focus({preventScroll:true})
}
// Never interpolate a saved note here, even when a resume button is visible.
async function copyForChat(familiar){
 const id=familiar?'copyHere':'copyOnce',target=$(id);
 const text=window.OTHERLINE.book(lang,active,{familiar});
 const current=()=>target===$(id)&&(familiar?!sheet.open:sheet.open);
 try{
  await navigator.clipboard.writeText(text);
 }catch{
  if(!current())return;
  modal(callTitle(familiar),copyPanel());
  $('raw').value=text;wireCopy();selectPrompt();
  return
 }
 if(!current())return;
 if(!familiar)sheet.close();
 const notice=$('notice');
 notice.textContent=familiar?copiedHint():tr('已复制「这通不用记忆」开局词。到你选的 AI 对话里粘贴并发送。','Copied the memory-free prompt. Paste and send in your chosen AI chat.');
 clearTimeout(notice.timer);
 notice.timer=setTimeout(()=>{notice.textContent=''},3800)
}
function opener(){
 return {
  past:tr('「那条消息我最后没发。你呢，还想发吗？」','“I never sent that text. Do you still want to?”'),
  next:tr('「等等，你怎么从我这儿走到那儿的？」','“Wait, how did you get from my life to yours?”'),
  decade:tr('「你刚才在干嘛？就接我电话前那一分钟。」','“What were you doing a minute ago, right before I called?”'),
  other:tr('「你有没有哪一刻，也想过我这边是什么样？」','“Do you ever wonder what it’s like on my side?”')
 }[active]
}
function redialHint(){
 return active==='past'
  ?tr('在原对话说「三天后再拨给一年前的我」。上次那句话，说不定让当年的你改了主意。','In the same chat, try “Redial my past self three days later.” Something you said may have changed their mind.')
  :tr('回原对话说「重拨'+contactName()+'」就能接着聊。','To pick up where you left off, say “Redial '+contactName()+'” in the same chat.')
}
function guide(){
 modal(tr('怎么接通','How to call'),
  '<p>'+tr('能来回发文字的 AI 都可以。把完整开局词发到熟悉你的对话里。没有记忆也能聊，随口说件小事就好。','Any AI that can chat back and forth by text will do. Send the full prompt in a chat that knows you. No memory? Start with a small detail.')+'</p>'+
  '<div class="once"><p class="fine" id="onceInfo">'+tr('下面两种方式只请 AI 参考这通电话。本页不会读取或导出你的记忆，也不会改动账户设置。','Both options below ask the AI to use only this call. This page doesn’t read or export your memories or change your account settings.')+'</p>'+
  btn('copyOnce',icon('copy')+tr('这通不用记忆 · 复制开局词','Copy prompt without memory'),'secondary')+
  '<a class="link" id="dialOnce" aria-describedby="onceInfo"'+external+' href="'+directory.launch(lang,active,false)+'">'+icon('phone')+tr('ChatGPT 新对话 · 这通不用记忆','New ChatGPT chat without memory')+'</a></div>'+
  '<div class="prompt-card"><small>'+esc(contactName())+' · '+tr('试着这样开口','Try saying')+'</small><p>'+esc(opener())+'</p></div>'+
  '<div class="commands">'+[
    [tr('通讯录','Contacts'),tr('选个人转接。','Switch to another contact.')],
    [tr('重拨','Redial'),redialHint()],
    [tr('存档','Save'),saveHint()+tr('核对后选「带便签重拨」，复制到另一个 AI。',' Review it, choose “Redial with note” and copy the prompt to another AI.')],
    [tr('挂断','Hang up'),tr('有合适的原话才留 OL1 回执。说「退出」直接结束。','Get an OL1 receipt if there’s a line of yours to keep. “Exit” simply stops.')]
   ].map(([a,b])=>'<p><strong>'+a+'</strong>'+b+'</p>').join('')+'</div>'+reminderButton());
 bind('reminderInfo',()=>showReminder(guide));
 $('copyOnce').setAttribute('aria-describedby','onceInfo');
 bind('copyOnce',()=>copyForChat(false));
 bind('dialOnce',()=>afterDial(false))
}
function afterDial(familiar){
 modal(callTitle(familiar),'<p>'+tr('如果开局词还在输入框，点发送。链接打不开或对话是空白的？复制同一份完整开局词，到你选的 AI 对话里粘贴发送。','Tap Send if the prompt is still in the box. If the link fails or the chat is blank, copy the same full prompt and send it in any AI chat.')+'</p>'+copyPanel()+
  '<p class="fine">'+redialHint()+(lang?' ':'')+saveHint()+'</p>'+
  btn('bringNote',tr('带回便签','Bring a note back'))+btn('import',tr('做一张回执','Make a receipt'),'link')+reminderButton());
 bind('reminderInfo',()=>showReminder(()=>afterDial(familiar)));
 $('raw').value=window.OTHERLINE.book(lang,active,{familiar});wireCopy();
 bind('bringNote',editNote);bind('import',importer)
}
function resumeNote(note){
 modal(tr('带便签重拨','Redial with note')+' · '+contactName(),
  '<label>'+tr('上次聊到这里','Where we left off')+'<textarea id="returnNote" rows="3" autocomplete="off" spellcheck="false"></textarea></label>'+
  '<p class="fine" id="resumeHint" role="status"></p>'+
  '<div class="switches">'+
  (active==='past'?'<label class="switch"><span><b>'+tr('让那边先过三天','Call three days later')+'</b><small>'+tr('你上次那句话，也许让当年的你改了主意。','Skip ahead in the story to hear if you changed their mind.')+'</small></span><input id="laterCall" type="checkbox" role="switch" autocomplete="off"></label>':'')+
  '<label class="switch"><span><b>'+tr('这通不用记忆','Skip memory this time')+'</b><small>'+tr('只请 AI 参考便签和这通电话。','Ask the AI to use only this note and this call.')+'</small></span><input id="skipMemory" type="checkbox" role="switch" autocomplete="off"></label></div>'+
  '<p>'+tr('换 AI 也能续聊。开局词只带上面这张便签，不带聊天记录。核对后再粘贴发送。便签不会写进链接。','You can switch AIs. The prompt carries only this note from your call, without the chat history. Review it before sending. Notes stay out of links.')+'</p>'+
  copyPanel(tr('复制续聊开局词','Copy to resume')));
 const input=$('returnNote'),later=$('laterCall'),skip=$('skipMemory');
 input.value=note;
 const sync=()=>{
  const valid=!!memory.make(active,input.value);
  const options={note:input.value.trim(),familiar:!skip.checked};
  if(later?.checked)options.later=true;
  const day=valid&&window.OTHERLINE.receiverDay(options.note,options.later);
  const hint=day?tr('对方的今天是 '+day+'。','Their date is '+day+'. '):'';
  $('resumeHint').textContent=valid?hint+tr('修改只对这通电话生效。','Edits apply to this call only.'):tr('请写一行，限 180 字，不含竖线。','Use one line of up to 180 characters with no vertical bars.');
  $('raw').value=valid?window.OTHERLINE.book(lang,active,options):'';
  $('manual').hidden=$('copy').disabled=!valid;
  $('feedback').replaceChildren()
 };
 if(later)later.oninput=sync;
 skip.oninput=input.oninput=sync;sync();wireCopy()
}
function editNote(draft){
 // Click handlers can supply an Event. Only an explicitly routed draft is prefilled.
 const old=memory.read(active),assigned=draft?.id===active&&memory.make(active,draft?.note);
 const initial=assigned?draft.note:old?.note||'';
 modal(tr('续聊便签','Call note')+' · '+contactName(),
  '<p>'+tr('挂断前说「存档」，只贴 OL2 那一行就能换 AI 续聊。也可以自己留一句，无需粘贴聊天记录。','Say “Save” before hanging up. To switch AIs, paste just the OL2 line or write a note yourself. No chat history needed.')+'</p>'+
  '<label>'+tr('导入存档（可选）','Import (optional)')+'<textarea id="inNote" rows="2" autocomplete="off" spellcheck="false" placeholder="OL2|'+active+'|…"></textarea></label>'+
  '<div class="prompt-card" id="routing" hidden><small id="tag" role="status"></small><p id="previewNote"></p>'+
   '<div class="route-to">'+directory.ids.map(id=>btn('route-'+id,esc(loc(directory.list[id].label)),'secondary')).join('')+'</div></div>'+
  btn('correctTag',tr('这行代号写错了，重新选人','Wrong label? Choose a contact'),'mini')+
  '<label id="noteField">'+tr('下次想接着聊什么？','Where did we leave off?')+'<textarea id="editNote" rows="3" autocomplete="off"></textarea></label>'+
  '<p class="fine" id="noteHint" role="status"></p>'+
  btn('resume',tr('带便签重拨','Redial with note'),'primary')+
  btn('keep',old?tr('替换本机便签','Replace local note'):tr('仅保存在本机','Save on this device'))+
  '<p class="fine">'+tr('每人只留一张。本机浏览器明文保存，共用设备请勿留隐私。','One note per contact, stored unencrypted in this browser. Avoid private details on shared devices.')+'</p>'+
  (old?btn('forget',tr('删除这张便签','Delete note'),'mini danger'):''));
 const input=$('inNote'),edit=$('editNote'),hint=$('noteHint');
 edit.value=initial;
 let mismatch=false;
 const correct=$('correctTag');
 correct.hidden=true;
 function check(){
  const valid=!!memory.make(active,edit.value);
  const n=Array.from(edit.value.trim()).length;
  if(!mismatch)hint.textContent=contactName()+' · '+n+' / 180'+(n&&!valid?tr(' · 请用单行文字，不含竖线。',' · Use one line without vertical bars.'):
   old&&edit.value===old.note?' · '+tr('已保存 ','Saved ')+new Date(old.at).toLocaleDateString(lang?'en':'zh-CN'):
   valid?tr(' · 尚未保存',' · Unsaved'):'');
  $('resume').disabled=$('keep').disabled=mismatch||!valid;
  return valid&&!mismatch
 }
 function route(reassign=false){
  const parsed=memory.parse(input.value);
  const incoming=reassign?null:parsed;
  correct.hidden=!incoming;
  correct.onclick=incoming?()=>route(true):null;
  mismatch=!!input.value.trim()&&incoming?.id!==active;
  const pending=mismatch&&(parsed||memory.recover(input.value));
  $('routing').hidden=!pending;
  $('routing').dataset.single=String(!!incoming);
  $('noteField').hidden=$('resume').hidden=$('keep').hidden=!!pending;
  if($('forget'))$('forget').hidden=!!pending;
  $('previewNote').textContent=pending?pending.note:'';
  $('tag').textContent='';
  if(pending){
   $('tag').textContent=reassign?tr('请确认这段话真正属于哪一通电话。','Confirm which call this was really from.'):
    incoming?tr('代号指向另一条线，请核对后再转到','This label points to another call. Review before switching to'):
    tr('无法识别「'+pending.tag+'」。这句话是哪通电话里的？','Unknown label “'+pending.tag+'”. Which call was this?');
   hint.textContent=tr('选好联系人后，还可以修改。不会自动保存。','You can edit the note after choosing a contact. Nothing saves automatically.')
  }else if(mismatch)hint.textContent=tr('请只粘贴一条完整的 OL2，或清空导入框，直接写下便签。','Paste exactly one complete OL2 line, or clear the import and write a note.');
  else edit.value=incoming?incoming.note:initial;
  for(const id of directory.ids){
   const allow=pending&&(!incoming||incoming.id===id);
   const button=$('route-'+id);
   button.hidden=!allow;
   button.onclick=allow?()=>{
    if(active!==id){active=id;display()}
    editNote({id,note:pending.note})
   }:null
  }
  check()
 };
 input.oninput=()=>route();
 edit.oninput=check;check();
 bind('resume',()=>{if(check())resumeNote(edit.value.trim())});
 bind('keep',()=>{
  if(!check())return;
  if(memory.put(active,edit.value)){display();editNote()}
  else hint.textContent=tr('本机禁止存储。仍可点「带便签重拨」。','Storage unavailable. You can still choose Redial with note.')
 });
 bind('forget',()=>{
  modal(tr('删除这张便签？','Delete this note?'),'<p>'+tr('只删除本机这位联系人的便签。AI 中的对话会保留。','Deletes this contact’s local note only. Your AI chat stays intact.')+'</p><div class="split">'+btn('cancel',tr('取消','Cancel'))+btn('deleteNote',tr('确认删除','Delete'),'primary')+'</div>');
  bind('cancel',editNote);bind('deleteNote',()=>{
   if(memory.remove(active)){sheet.close();display()}
   else $('deleteNote').textContent=tr('无法删除','Delete failed')
  })
 })
}
function home(){
 hero=null;document.body.dataset.book=offline?'off':'on';
 if(!offline){showDirectory();return}
 const channel='<div class="channel">'+iconButton('prev','left',tr('上一个故事','Previous story'))+'<div aria-live="polite"><div class="overline">'+tr('离线故事','OFFLINE STORY')+' 0'+(index+1)+' / 02</div><p class="title arrive">'+esc(loc(story().title))+'</p></div>'+iconButton('next','right',tr('下一个故事','Next story'))+'</div>';
 const controls=channel+btn('pickup',icon('phone')+tr('接听','Answer'),'primary')+btn('online',icon('left')+tr('回到通讯录','Back to contacts'),'link');
 app.innerHTML='<section class="incoming"><div class="top arrive"><div class="eyebrow">'+pulse+tr('异时来电','INCOMING CALL')+'</div><h1>'+caller('a')+'</h1><p class="time">'+dateStr()+'</p></div><div class="spacer"></div><div class="dock">'+controls+'</div></section>';
 function cycle(){index=1-index;remember();ping(index?415:554);display()}
 bind('prev',cycle);bind('next',cycle);bind('pickup',start);
 bind('online',()=>{offline=false;display()})
}
function start(){historySteps=[];state='call';key=story().start;play(story().id);display()}
function move(n){
 const old=entry(),next=old.choices[n];if(!next)return;
 historySteps.push({key,choice:n});key=next.to;
 if(entry().end){
  const id=story().id+'.'+key;
  if(!found.includes(id)){found.push(id);remember()}
  silence();ping(329,1.38);ping(494,1.48)
 }else if(entry().line!==old.line)play('ring',entry().line==='b'?1:.83);
 else if(['raw','date','strip','puff'].includes(key))play(story().id);
 else ping(420+historySteps.length*32,.36);
 display()
}
function rewind(){
 const prev=historySteps.pop();if(!prev)return;
 silence();key=prev.key;state='call';ping(277,.52);display()
}
function leave(){
 sheet.close();silence();state='home';key=null;historySteps=[];display()
}
function hang(){
 if(state==='call'&&!entry().end){
  modal(tr('挂断这通电话？','End this call?'),'<p>'+tr('当前通话会从头开始。收集到的结局会保留。','This call will start over. Your collected endings stay saved.')+'</p><div class="split">'+btn('stay',tr('继续聊','Stay'))+btn('leave',tr('挂断','Hang up'),'primary')+'</div>');
  bind('stay',()=>sheet.close());bind('leave',leave)
 }else leave()
}
function footer(){
 return '<div class="row">'+(historySteps.length?btn('rewind',icon('rewind')+tr('回到上句','Undo'),'mini'):'')+btn('trace',icon('log')+tr('通话记录','History'),'mini')+btn('hang',icon('phone')+tr('挂断','End'),'mini hang')+'</div>'
}
function wire(){bind('rewind',rewind);bind('trace',trace);bind('hang',hang)}
function call(){
 const node=entry(),type=node.line,id=type==='a'?'A':type==='b'?'B':'C',prev=historySteps.at(-1);
 const incoming=prev&&story().nodes[prev.key].line!==type;
 let status=node.end?tr('通话尾声','Last words'):incoming?tr('新来电','Incoming'):tr('通话中','On the line');
 let actions=node.end?btn('finish',tr('收下这段记忆','Keep this memory'),'primary'):node.choices.map((ch,i)=>btn('ch'+i,'<span>0'+(i+1)+'</span>'+esc(loc(ch.text)),'option')).join('');
 app.innerHTML='<section class="call"><div class="status">'+pulse+' '+id+' · '+status+'</div><h2>'+caller(type)+'</h2><div class="spacer"></div><div class="lines" aria-live="polite">'+node.say.map((s,i)=>'<p style="--i:'+i+'">'+esc(loc(s))+'</p>').join('')+'</div><div class="answers arrive">'+actions+'</div>'+footer()+'</section>';
 node.choices?.forEach((v,i)=>bind('ch'+i,()=>move(i)));bind('finish',()=>{state='end';display()});wire()
}
function trace(){
 const items=historySteps.concat({key}).map(({key,choice})=>{
  let n=story().nodes[key];return '<div class="log '+n.line+'"><b class="who">'+caller(n.line)+'</b><p>'+n.say.map(t=>esc(loc(t))).join('<br>')+'</p>'+(choice!=null?'<p class="mine">'+esc(loc(n.choices[choice].text))+'</p>':'')+'</div>'
 });
 modal(tr('通话记录','Call history'),items.join(''))
}
function ending(){
 const n=entry();
 app.innerHTML='<section class="end"><div class="eyebrow">'+pulse+tr('通话已结束','CALL ENDED')+'</div><div class="spacer"></div><div class="overline">'+esc(loc(story().title))+' · '+(n.line==='a'?'A':'B')+'</div><h2 class="arrive">'+esc(loc(n.end))+'</h2><p class="quote">'+esc(loc(n.keepsake))+'</p><div class="answers">'+btn('print',icon('share')+tr('生成结局海报','Make my poster'),'primary')+btn('personal',icon('prism')+tr('换成我的人生 · 双线剧情','Play my two futures'))+'</div>'+footer()+'</section>';
 bind('print',()=>poster(loc(n.end),loc(n.keepsake),loc(story().title)));bind('personal',personal);wire()
}
function shelf(){
 let list=window.EPISODES.map(st=>{
  let endings=Object.entries(st.nodes).filter(([,v])=>v.end);
  let buttons=endings.map(([id,node])=>{let uid=st.id+'.'+id;
   return '<button data-uid="'+uid+'" '+(found.includes(uid)?'':'disabled')+'>'+(found.includes(uid)?esc(loc(node.end)):icon('lock')+' '+tr('未接通','Unheard'))+'</button>'}).join('');
  return '<h3 class="stat"><span>'+loc(st.title)+'</span><span>'+endings.filter(([k])=>found.includes(st.id+'.'+k)).length+' / 6</span></h3><div class="shelf">'+buttons+'</div>'
 }).join('');
 modal(tr('我的通话簿','My calls'),'<p>'+tr('这里收藏了离线故事的结局。你也可以把通话里自己说的一句话做成回执。','Find your offline endings here, or turn a line you said on a call into a receipt.')+'</p>'+btn('personal2',icon('prism')+tr('双线剧情','Two futures'),'primary')+btn('import',tr('导入通话回执','Import a call receipt'))+list+'<p class="fine">'+tr('浏览器在本机保留解锁编号、偏好和你选择保存的便签。','This browser keeps preferences, ending IDs and any notes you choose to save.')+'</p>'+(found.length?btn('erase',tr('清除已收集的结局','Clear saved endings'),'mini danger'):''));
 bind('personal2',personal);bind('import',importer);
 if(showFilm){
  $('import').insertAdjacentHTML('afterend',btn('preview',tr('观看短片《前六个字》','Watch The First Six Words')));
  bind('preview',()=>{
   silence();
   modal(tr('异时来电 · 前六个字','OTHERLINE · The First Six Words'),
    '<video id="movie" playsinline autoplay controls preload="metadata" src="film.mp4"><track kind="subtitles" srclang="en" label="English" src="film.en.vtt" '+(lang?'default':'')+'><track kind="captions" srclang="zh" label="简体中文" src="film.zh.vtt"></video>'+
    '<a class="primary" id="movieStart"'+external+' href="'+window.bridge.launch(lang)+'">'+icon('phone')+tr('在 ChatGPT 接听双程票','Start the story in ChatGPT')+'</a>'+
    '<a id="saveTicket" class="link" href="return-ticket.jpg" download="OTHERLINE-Return-Ticket.jpg">'+icon('download')+tr('保存双程票原图 · 完整中文剧本','Save the ticket · Full Chinese script')+'</a>');
   const film=$('movie');film.muted=!sound;
   bind('movieStart',()=>film.pause());
   bind('saveTicket',()=>film.pause());
   sheet.addEventListener('close',()=>{film.pause();film.removeAttribute('src');film.load()},{once:true})
  })
 }
 $('inner').querySelectorAll('[data-uid]:enabled').forEach(b=>b.onclick=()=>{
  const [id,k]=b.dataset.uid.split('.'),s=window.EPISODES.find(st=>st.id===id),n=s.nodes[k];
  poster(loc(n.end),loc(n.keepsake),loc(s.title))
 });
 bind('erase',()=>{modal(tr('清除所有结局？','Clear all endings?'),'<p>'+tr('清除后需要重玩才能解锁。','Replay to find them again.')+'</p><div class="split">'+btn('no',tr('取消','Cancel'))+btn('yes',tr('清除','Clear'))+'</div>');bind('no',shelf);bind('yes',()=>{found=[];remember();shelf()})})
}
function copyPanel(label=tr('复制完整开局词','Copy full prompt'),review){
 return btn('copy',icon('copy')+label,'primary')+promptDetails(review)
}
function promptDetails(review=tr('查看完整开局词','Read the full prompt')){
 return '<div id="feedback" role="status"></div><details id="manual"><summary>'+review+'</summary><textarea id="raw" autocomplete="off" spellcheck="false" aria-label="'+tr('开局词','Prompt')+'" readonly></textarea></details>'
}
function selectPrompt(hint=manualHint()){
 const raw=$('raw');
 $('feedback').textContent=hint;
 $('manual').open=true;
 raw.focus();raw.select();
 raw.setSelectionRange?.(0,raw.value.length)
}
function wireCopy({success,fallback}={}){
 bind('copy',async()=>{
  const raw=$('raw'),out=$('feedback'),v=raw.value;
  const current=()=>raw===$('raw')&&raw.value===v&&sheet.open;
  try{
   await navigator.clipboard.writeText(v);
  }catch{
   if(!current())return;
   selectPrompt(fallback);
   return
  }
  if(!current())return;
  // Private drafts can offer an empty chat after copying, never a prefilled URL.
  if($('returnNote')||$('instant')?.hidden){
   out.innerHTML=esc(copiedHint())+'<a class="link"'+external+' href="https://chatgpt.com/">'+tr('打开 ChatGPT 粘贴','Open ChatGPT to paste')+'</a>'
  }else out.textContent=success||copiedHint()
 })
}
function personal(){
 const modes=lang?['Fiction','This call','Memory']:['全虚构','只用本局','记忆'];
 const hints=lang?['A ticket expires tonight. Will you get on that train? No personal details needed.','Use only what you share here or during this call.','Ask the AI to use available memories. You can play without them too.']:['今晚，最后一班车。你手里有张单程票。全程不用讲自己的事。','只用你在这里写下或在这通电话里说的事。','这通虚构电话会请 AI 参考可用记忆，没有也能聊。'];
 modal(tr('双线剧情','Two futures'),'<p>'+tr('两个未来会同时来电。想随时聊天，请回到通讯录。','Two possible futures will call. For an open-ended conversation, use Contacts.')+'</p>'+
  '<fieldset class="modes"><legend class="unseen">'+tr('素材来源','Story source')+'</legend>'+modes.map((name,i)=>'<label><input type="radio" name="source" id="mode'+i+'" value="'+i+'"><span>'+name+'</span></label>').join('')+'</fieldset>'+
  '<p id="how" class="fine" aria-live="polite"></p>'+
  '<details id="clues"><summary>'+tr('先写下你的难题（可选）','Describe your dilemma (optional)')+'</summary>'+
  '<label>'+tr('我在犹豫……','My decision')+'<textarea id="seed" autocomplete="off" rows="2" maxlength="300" placeholder="'+tr('辞掉琴行的工作，跟他们巡演三个月？','Quit my job at the music shop to go on tour?')+'"></textarea></label><label>'+tr('手边的一件东西','Something within reach')+'<input id="prop" autocomplete="off" maxlength="56" placeholder="'+tr('一根缠着蓝胶带的鼓棒','A drumstick wrapped in blue tape')+'"></label></details>'+
  '<div class="switches">'+[['free',tr('自由通话','Free call'),tr('留在这条线，直到你说「继续剧情」。','Stay on this line until you say “Resume story”.')],['hiddenChoice',tr('隐藏选择','Hide choices'),tr('从细节里猜。也可以直接问他。','Listen for clues, or ask the caller directly.')]].map(([id,name,hint])=>'<label class="switch"><span><b>'+name+'</b><small>'+hint+'</small></span><input id="'+id+'" type="checkbox" role="switch"></label>').join('')+'</div>'+
  '<p id="handoff" class="fine"></p>'+copyPanel()+
  '<a class="secondary" id="instant"'+external+'>'+icon('phone')+chatShortcut()+'</a>');
 $('seed').value=draft[0];$('prop').value=draft[1];$('mode'+(draft[5]?0:draft[2]?2:1)).checked=true;
 $('free').checked=draft[3];$('hiddenChoice').checked=draft[4];
 $('clues').open=!!(draft[0]||draft[1]);
 const sync=()=>{
  const mode=$('mode0').checked?0:$('mode1').checked?1:2;
  const free=$('free').checked,hidden=$('hiddenChoice').checked,fiction=mode===0;
  draft=[$('seed').value,$('prop').value,mode===2,free,hidden,fiction];
  $('how').textContent=hints[mode];$('clues').hidden=fiction;
  $('raw').value=window.OTHERLINE.prompt(lang,...draft);
  const custom=!fiction&&!!(draft[0].trim()||draft[1].trim());
  $('instant').hidden=custom;
  if(custom)$('instant').removeAttribute('href');
  else $('instant').href=window.bridge.launch(lang,free,hidden,fiction,mode===2);
  $('handoff').textContent=custom
    ?tr('开局词包含你写的内容。请核对后发到你选的 AI 对话里，内容不会放进链接。','The prompt includes your details. Review it before sending to your chosen AI. Your words stay out of links.')
    :tr('新对话会带上完整开局词。想继续旧对话或打开后是空白，请复制全文发送。','New chats include the full prompt. To use an existing chat or if the chat opens blank, copy and send the same text.');
  $('feedback').replaceChildren()
 };
 $('inner').querySelectorAll('input, #seed').forEach(el=>el.oninput=sync);sync();wireCopy()
}
function importer(){editReceipt('','')}
function editReceipt(title,quote,{autoTitle=false,adopted=false}={}){
 modal(tr('带回你的那句话','Keep your words'),'<label>'+tr('粘贴 OL1 回执（可选）','Paste an OL1 receipt (optional)')+
  '<textarea id="token" rows="2" autocomplete="off" spellcheck="false" placeholder="'+tr('只需挂断时的 OL1 那一行，也可以直接填写下方内容。','Use just the OL1 line from the end of your call, or type below.')+'"></textarea></label>'+
  '<label>'+tr('短标题（可选）','Short title (optional)')+'<input id="receiptTitle" autocomplete="off" placeholder="'+tr('明年今天','A Year from Today')+'"></label>'+
  '<div id="receiptOffer" class="prompt-card" hidden><small>'+tr('如果是对方说的，就在下方写下你的原话。','If the caller said this, write your own words below.')+'</small>'+
   '<p id="previewQuote" dir="auto"></p>'+btn('useQuote',tr('这是我说的，填入','I said this · Use this line'))+'</div>'+
  '<label>'+tr('你亲口说的那句话','Your exact words')+'<textarea id="receiptQuote" autocomplete="off" rows="3" placeholder="'+tr('下个星期三，我还来排练。','Save my seat for next Wednesday.')+'"></textarea></label>'+
  '<p id="problem" class="fine" role="status"></p>'+btn('make',tr('预览我的海报','Preview poster'),'primary'));
 const token=$('token'),name=$('receiptTitle'),line=$('receiptQuote'),note=$('problem');
 const hint=tr('文字只在本页处理。分享前可以删掉姓名和地点。','Processed on this page. Remove private details before sharing.');
 name.value=title;line.value=quote;note.textContent=hint;
 const offer=$('receiptOffer'),preview=$('previewQuote'),use=$('useQuote');
 use.setAttribute('aria-describedby','previewQuote');
 let imported=null;
 // OL1 cannot identify the speaker. Only the editable field feeds the poster.
 function suggest(){
  const pending=!line.value&&imported?.[1]?imported:null;
  offer.hidden=!pending;
  preview.textContent=pending?pending[1]:'';
  use.onclick=pending?()=>{
   if(imported!==pending||line.value)return;
   line.value=pending[1];adopted=true;
   suggest();note.textContent=hint;line.focus()
  }:null
 }
 token.oninput=()=>{
  if(adopted)line.value='';
  adopted=false;
  imported=window.bridge.receiptDraft(token.value);
  if(autoTitle||!name.value){
   name.value=imported?.[0]||'';
   autoTitle=!!imported
  }
  suggest();note.textContent=hint;
  if(!imported&&token.value.trim())note.textContent=tr('没找到可用回执。直接在上面写下你想留下的那句话。','No receipt found. Type the line you want to remember above.');
  if(imported&&!imported[1]&&!line.value)note.textContent=tr('已找到标题。请补上你在通话里说的那句话。','Title found. Add the words you said on the call.')
 };
 name.oninput=()=>{autoTitle=false;note.textContent=hint};
 line.oninput=()=>{adopted=false;suggest();note.textContent=hint};
 bind('make',()=>{
  const t=name.value.trim()||name.placeholder,q=line.value.trim();
  if(t.length>52){note.textContent=tr('标题请写在 52 字以内。','Use up to 52 characters for the title.');name.focus();return}
  if(!q||q.length>150){
   note.textContent=q?tr('请选一段 150 字以内的原话。','Choose up to 150 characters from your reply.'):tr('先写下一句你自己的话。','Add your own words first.');
   line.focus();return
  }
  poster(t,q,tr('我的时间线','My timeline'),{autoTitle:autoTitle||!name.value.trim(),adopted})
 })
}
function poster(title,quote,source,editable=false){
 modal(tr('通话回执','Call receipt'),'<img id="poster" alt=""><p class="fine">'+tr('长按图片也可以保存。分享前，请确认画面中没有私密信息。','You can also press and hold the image. Check it for private information first.')+'</p><div class="split">'+(editable?btn('editReceipt',tr('修改','Edit')):'')+btn('download',tr('保存','Save'))+btn('send',icon('share')+tr('分享','Share'),'primary')+'</div>'+btn('calendar',icon('log')+tr('预约一年后回拨 · 保存到日历','Call back in a year · Save to calendar'),'link')+'<p class="fine">'+tr('日历文件含标题与寄语。导入后由你的日历提醒，实际提醒以日历设置为准。','This event includes the title and quote. Import it to your own calendar. Alerts depend on your calendar settings.')+'</p>');
 if(editable)bind('editReceipt',()=>editReceipt(title,quote,editable));
 $('send').hidden=true;
 bind('calendar',()=>{
  const url=URL.createObjectURL(new Blob([window.bridge.calendar(new Date(),title,quote,lang)],{type:'text/calendar;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='OTHERLINE.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
 });
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1620;
 const c=canvas.getContext('2d');c.fillStyle='#050910';c.fillRect(0,0,1080,1620);
 c.save();c.translate(-60,115);window.signalArt.paint(c,2.13,{detail:true});c.restore();
 const grad=c.createLinearGradient(0,720,0,888);grad.addColorStop(0,'#05091000');grad.addColorStop(1,'#050910ff');c.fillStyle=grad;c.fillRect(0,720,1080,180);
 c.textAlign='center';c.textBaseline='middle';
 // Wrap extended Latin words as well as CJK. Keep emoji clusters together.
 const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
 const glyphs=s=>segmenter?Array.from(segmenter.segment(s),g=>g.segment):Array.from(s);
 function words(txt,y,sz,ink,bold,max){
  const units=txt.replace(/[\r\n]+/g,' ').match(/[^\s\u3000-\u9fff]+|[\u3000-\u9fff]|\s+/gu)||[];
  let rows;
  for(;sz>=16;sz--){
   c.font=(bold?'bold ':'')+sz+'px system-ui,sans-serif';
   rows=[''];
   function push(u){
    const n=rows.length-1;
    if(rows[n]&&c.measureText(rows[n]+u).width>904)rows.push(u.trimStart());
    else rows[n]+=u
   }
   for(const u of units){
    if(c.measureText(u).width>904)glyphs(u).forEach(push);
    else push(u)
   }
   if(rows.length<=max)break
  }
  c.fillStyle=ink;rows.forEach((s,i)=>c.fillText(s.trim(),540,y+(i-(rows.length-1)/2)*sz*1.36,905))
 }
 words('O T H E R L I N E',92,40,'#e9f9fd',1,1);words(source+'  /  '+dateStr(),885,32,'#89fdee',0,1);
 words(title,1030,77,'#fff',1,2);words(quote,1260,48,'#d4dfeb',0,4);
 c.fillStyle='#39444c';c.fillRect(91,1454,898,2);words(tr('异 时 来 电    /    这一次，你是未来。','OTHERLINE    /    This time, you’re the future.'),1526,32,'#f7c38e',0,1);
 const url=canvas.toDataURL('image/png'),img=$('poster');img.src=url;img.alt=title+' · '+quote;
 function download(){let a=document.createElement('a');a.href=url;a.download='OTHERLINE.png';a.click()}
 bind('download',download);
 canvas.toBlob(blob=>{
  let send=$('send');if(!send||!img.isConnected)return;
  if(!blob||!navigator.share||!navigator.canShare)return;
  const file=new File([blob],'OTHERLINE.png',{type:blob.type});
  try{if(!navigator.canShare({files:[file]}))return}catch{return}
  send.hidden=false;
  send.onclick=async()=>{try{await navigator.share({files:[file],title:'OTHERLINE'})}catch(e){if(e.name!=='AbortError')download()}}
 })
}
bind('audio',()=>{sound=!sound;remember();header();if(!sound)silence();else if(state==='home')play('ring');else ping()});
bind('lang',()=>{lang=1-lang;remember();display()});
bind('archive',shelf);bind('home',()=>{offline=false;hang()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelBlind?.();silence()}});
window.addEventListener('blur',()=>cancelBlind?.());
window.addEventListener('pagehide',()=>cancelBlind?.());
document.addEventListener('keydown',e=>{
 if(sheet.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(state==='call'&&/^[123]$/.test(e.key))$('ch'+(e.key-1))?.click();
 if(state==='home'&&!offline&&/^[1-4]$/.test(e.key))$('pick-'+directory.ids[Number(e.key)-1]).click();
 if(state==='home'&&offline&&['ArrowLeft','ArrowRight'].includes(e.key))$('next').click();
 if(state!=='home'&&e.key==='Escape')hang()
});
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
let last=-200,interval=54,aim=0,tilt=0;
function draw(now,force=false){
 if(!force&&(document.hidden||sheet.open||lowMotion.matches||now-last<interval))return;
 if(hero){
  last=now;const begin=performance.now();
  window.portraits.paint(hero,active,lowMotion.matches?2:now*.001);
  interval=Math.max(48,Math.min(220,(performance.now()-begin)*3));return
 }
 const t=lowMotion.matches?1.7:now*.00072;
 const line=document.body.dataset.line, fade=state==='home'||state==='end'?1:.2;
 tilt+=(aim-tilt)*.09;
 const opts={a:line==='b'?fade:1,b:line==='a'?fade:1,past:line==='past',proximity:lowMotion.matches?0:tilt+5*Math.sin(t*2)-Math.max(0,1-(now-phaseChange)/600)*18};
 last=now;let startAt=performance.now();
 face.clearRect(0,0,1200,780);window.signalArt.paint(face,t,opts);
 interval=Math.max(50,Math.min(210,(performance.now()-startAt)*2.6))
}
function tick(t){draw(t);requestAnimationFrame(tick)}
window.addEventListener('pointermove',e=>{aim=20*(1-2*Math.abs(e.clientX/window.innerWidth-.5))},{passive:true});
display();requestAnimationFrame(tick);
