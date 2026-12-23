'use strict';
const $=id=>document.getElementById(id);
const app=$('app'), sheet=$('sheet'), screenArt=$('signal'), face=screenArt.getContext('2d');
const storeKey='otherline.v1';
const save=o=>{try{localStorage.setItem(storeKey,JSON.stringify(o));return true}catch{return false}};
function load(){try{return JSON.parse(localStorage.getItem(storeKey))||{}}catch{return {}}}
let prefs=load(),lang=prefs.lang===1?1:0, sound=prefs.sound!==false, index=prefs.index===1?1:0;
let found=Array.isArray(prefs.found)?prefs.found:[], historySteps=[], key=null, state='home', draft=['','',false,false,true,false];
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
function play(id,rate=1){
 silence();if(!sound)return;
 fx=new Audio(tracks[id]);fx.volume=.58;fx.playbackRate=rate;
 fx.play().catch(()=>ping(430))
}
function header(){
 document.documentElement.lang=tr('zh-CN','en');$('lang').textContent=tr('EN','中');
 label($('lang'),tr('English','简体中文'));$('audio').innerHTML=icon(sound?'volume':'mute');$('audio').setAttribute('aria-pressed',sound);
 label($('audio'),sound?tr('静音','Mute'):tr('开启音效','Enable sound'));label($('home'),tr('回到来电','Incoming calls'));
 $('archive').innerHTML=icon('stack');label($('archive'),tr('结局收藏与玩法','Collection and how to play'))
}
function modal(title,content){
 $('inner').innerHTML='<div class="modalhead"><h2 id="sheetTitle">'+title+'</h2>'+btn('close',icon('close'),'x')+'</div><div class="panel">'+content+'</div>';
 label($('close'),tr('关闭','Close'));bind('close',()=>sheet.close());
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
function display(){
 header();document.body.dataset.state=state;
 document.body.dataset.line=state==='home'?'':entry().line;
 if(state==='home')home();else if(state==='end')ending();else call();
 window.scrollTo(0,0);phaseChange=performance.now();draw(phaseChange,true)
}
const external=' target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"';
let offline=false;
function home(){
 const channel='<div class="channel">'+iconButton('prev','left',tr('上一个故事','Previous story'))+'<div aria-live="polite"><div class="overline">'+tr('离线故事','OFFLINE STORY')+' 0'+(index+1)+' / 02</div><p class="title arrive">'+esc(loc(story().title))+'</p></div>'+iconButton('next','right',tr('下一个故事','Next story'))+'</div>';
 const controls=offline
  ? channel+btn('pickup',icon('phone')+tr('接听','Answer'),'primary')+btn('online',icon('left')+tr('回到我的时间线','Back to my timeline'),'link')
  : '<p class="teaser">'+tr('听得出电话那头的你，最后选了哪条路吗？','Can you tell which choice you made?')+'</p>'+
   '<a id="pickup" class="primary"'+external+' href="'+window.bridge.launch(lang)+'">'+icon('phone')+tr('在 ChatGPT 接听','Answer in ChatGPT')+'</a>'+
   '<div class="launch-options">'+btn('personal',icon('prism')+tr('自选玩法','Customize'),'link')+btn('stories',icon('stack')+tr('离线故事','Stories'),'link')+btn('receipt',icon('share')+tr('做回执','Receipt'),'link')+'</div>';
 app.innerHTML='<section class="incoming"><div class="top arrive"><div class="eyebrow">'+pulse+tr('异时来电','INCOMING CALL')+'</div><h1>'+caller('a')+'</h1><p class="time">'+dateStr()+'</p></div><div class="spacer"></div><div class="dock">'+controls+'</div></section>';
 function cycle(){index=1-index;remember();ping(index?415:554);display()}
 bind('prev',cycle);bind('next',cycle);
 if(offline)bind('pickup',start);
 else bind('pickup',()=>{
  modal(tr('接通之后','Once connected'),'<p>'+tr('在 ChatGPT 里发送开局词。看见来电后，说出手边的一件东西。','Send the starter in ChatGPT, then name something within reach.')+'</p>'+
  '<p class="fine">'+tr('如果打开的是空白对话，复制这份开局词再粘贴。','If the chat opened blank, copy this prompt and paste it there.')+'</p>'+copyPanel()+btn('import',tr('带回通话回执','Bring back a receipt'),'link'));
  $('raw').value=window.OTHERLINE.prompt(lang);wireCopy();bind('import',importer)
 });
 bind('personal',personal);bind('receipt',importer);
 bind('stories',()=>{offline=true;display()});bind('online',()=>{offline=false;display()})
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
 app.innerHTML='<section class="end"><div class="eyebrow">'+pulse+tr('通话已结束','CALL ENDED')+'</div><div class="spacer"></div><div class="overline">'+esc(loc(story().title))+' · '+(n.line==='a'?'A':'B')+'</div><h2 class="arrive">'+esc(loc(n.end))+'</h2><p class="quote">'+esc(loc(n.keepsake))+'</p><div class="answers">'+btn('print',icon('share')+tr('生成结局海报','Make my poster'),'primary')+btn('personal',icon('prism')+tr('换成我的人生 · ChatGPT','Play my life in ChatGPT'))+'</div>'+footer()+'</section>';
 bind('print',()=>poster(loc(n.end),loc(n.keepsake),loc(story().title)));bind('personal',personal);wire()
}
function shelf(){
 let list=window.EPISODES.map(st=>{
  let endings=Object.entries(st.nodes).filter(([,v])=>v.end);
  let buttons=endings.map(([id,node])=>{let uid=st.id+'.'+id;
   return '<button data-uid="'+uid+'" '+(found.includes(uid)?'':'disabled')+'>'+(found.includes(uid)?esc(loc(node.end)):icon('lock')+' '+tr('未接通','Unheard'))+'</button>'}).join('');
  return '<h3 class="stat"><span>'+loc(st.title)+'</span><span>'+endings.filter(([k])=>found.includes(st.id+'.'+k)).length+' / 6</span></h3><div class="shelf">'+buttons+'</div>'
 }).join('');
 modal(tr('我的通话簿','My calls'),'<p>'+tr('接起电话，替现在的自己选一句回复。你可以随时回到上一句，听听另一种结果。','Answer as yourself. Undo any reply to hear another outcome.')+'</p>'+btn('personal2',icon('prism')+tr('用我的人生玩 · ChatGPT','Play my life in ChatGPT'),'primary')+btn('import',tr('导入 ChatGPT 回执','Import a ChatGPT receipt'))+list+'<p class="fine">'+tr('虚构互动故事。浏览器只在本机记住解锁编号和偏好。','Interactive fiction. Only preferences and ending IDs are kept in this browser.')+'</p>'+(found.length?btn('erase',tr('清除已收集的结局','Clear saved endings'),'mini danger'):''));
 bind('personal2',personal);bind('import',importer);
 if(showFilm){
  $('import').insertAdjacentHTML('afterend',btn('preview',tr('观看《前六个字》· 55 秒','Watch trailer · 55 sec')));
  bind('preview',()=>{
   silence();
   modal(tr('异时来电 · 前六个字','OTHERLINE · The First Six Characters'),'<video id="movie" playsinline autoplay controls preload="metadata" src="film.mp4"><track kind="subtitles" srclang="en" label="English" src="film.en.vtt" '+(lang?'default':'')+'><track kind="captions" srclang="zh" label="简体中文" src="film.zh.vtt"></video>');
   const film=$('movie');film.muted=!sound;
   sheet.addEventListener('close',()=>{film.pause();film.removeAttribute('src');film.load()},{once:true})
  })
 }
 $('inner').querySelectorAll('[data-uid]:enabled').forEach(b=>b.onclick=()=>{
  const [id,k]=b.dataset.uid.split('.'),s=window.EPISODES.find(st=>st.id===id),n=s.nodes[k];
  poster(loc(n.end),loc(n.keepsake),loc(s.title))
 });
 bind('erase',()=>{modal(tr('清除所有结局？','Clear all endings?'),'<p>'+tr('清除后需要重玩才能解锁。','Replay to find them again.')+'</p><div class="split">'+btn('no',tr('取消','Cancel'))+btn('yes',tr('清除','Clear'))+'</div>');bind('no',shelf);bind('yes',()=>{found=[];remember();shelf()})})
}
function copyPanel(){
 return btn('copy',icon('copy')+tr('复制完整开局词','Copy full prompt'),'primary')+'<div id="feedback" role="status"></div><details id="manual"><summary>'+tr('查看完整开局词','Read the full prompt')+'</summary><textarea id="raw" aria-label="'+tr('开局词','Prompt')+'" readonly></textarea></details>'
}
function wireCopy(){
 bind('copy',async()=>{
  const raw=$('raw'),out=$('feedback'),manual=$('manual'),v=raw.value;
  try{
   if(!navigator.clipboard?.writeText)throw Error();
   await navigator.clipboard.writeText(v);
   if(raw.value!==v)return;
   out.innerHTML='<a class="primary"'+external+' href="https://chatgpt.com/">'+tr('已复制 · 去 ChatGPT 粘贴并发送','Copied · Open ChatGPT to paste')+'</a>';
   $('copy').hidden=true;out.firstChild.focus()
  }catch{
   manual.open=true;raw.focus();raw.select();
   out.textContent=tr('复制下方选中的文字，粘贴到 ChatGPT。','Copy the selected text below and paste it in ChatGPT.')
  }
 })
}
function personal(){
 const modes=lang?['Fiction','This game','Familiar']:['全虚构','只用本局','熟人模式'];
 const hints=lang?['A ticket expires tonight. Will you get on that train? No personal details needed.','Only use the details I share this round. Fill them in here or tell the caller.','I allow one ordinary detail already visible to ChatGPT. Paste into a chat that has the context.']:['今晚，最后一班车。你手里有张单程票。全程不用讲自己的事。','只用你这局主动说的事。想在接通后再讲，也可以。','我同意取用 ChatGPT 已能看到的一处日常细节。复制到有相关背景的对话里开始。'];
 modal(tr('给另一个我拨号','Call another me'),
  '<fieldset class="modes"><legend class="unseen">'+tr('素材来源','Story source')+'</legend>'+modes.map((name,i)=>'<label><input type="radio" name="source" id="mode'+i+'" value="'+i+'"><span>'+name+'</span></label>').join('')+'</fieldset>'+
  '<p id="how" class="fine" aria-live="polite"></p>'+
  '<details id="clues"><summary>'+tr('预先写下线索（可选）','Add clues before calling (optional)')+'</summary>'+
  '<label>'+tr('我在犹豫……','My decision')+'<textarea id="seed" autocomplete="off" rows="2" maxlength="300" placeholder="'+tr('辞掉琴行的工作，跟他们巡演三个月？','Quit my job at the music shop to go on tour?')+'"></textarea></label><label>'+tr('手边的一件东西','Something within reach')+'<input id="prop" autocomplete="off" maxlength="56" placeholder="'+tr('一根缠着蓝胶带的鼓棒','A drumstick wrapped in blue tape')+'"></label></details>'+
  '<div class="switches">'+[['free',tr('自由通话','Free call'),tr('留在这条线，直到你说「继续剧情」。','Stay on this line until you say “Resume story”.')],['hiddenChoice',tr('隐藏选择','Hide choices'),tr('从细节里猜。也可以直接问他。','Listen for clues, or ask the caller directly.')]].map(([id,name,hint])=>'<label class="switch"><span><b>'+name+'</b><small>'+hint+'</small></span><input id="'+id+'" type="checkbox" role="switch"></label>').join('')+'</div>'+
  '<a class="primary" id="instant"'+external+'>'+icon('phone')+tr('在 ChatGPT 接听','Answer in ChatGPT')+'</a><p id="handoff" class="fine"></p>'+copyPanel());
 $('seed').value=draft[0];$('prop').value=draft[1];$('mode'+(draft[5]?0:draft[2]?2:1)).checked=true;
 $('free').checked=draft[3];$('hiddenChoice').checked=draft[4];
 $('clues').open=!!(draft[0]||draft[1]);
 const sync=()=>{
  const mode=$('mode0').checked?0:$('mode1').checked?1:2;
  const free=$('free').checked,hidden=$('hiddenChoice').checked,fiction=mode===0;
  draft=[$('seed').value,$('prop').value,mode===2,free,hidden,fiction];
  $('how').textContent=hints[mode];$('clues').hidden=fiction;
  $('raw').value=window.OTHERLINE.prompt(lang,...draft);
  const custom=mode===2||(!fiction&&!!(draft[0].trim()||draft[1].trim()));
  $('instant').hidden=custom;
  if(custom)$('instant').removeAttribute('href');
  else $('instant').href=window.bridge.launch(lang,free,hidden,fiction);
  $('handoff').textContent=custom
    ?tr('私人线索不写进网址。复制后，到 ChatGPT 粘贴发送。','Personal choices stay out of URLs. Copy, then paste in ChatGPT.')
    :tr('发送预填的开局词。如果输入框是空的，复制下方完整版。','Send the prefilled starter. If the chat opens blank, copy the full prompt below.');
  $('copy').className=custom?'primary':'secondary';$('copy').hidden=false;$('feedback').replaceChildren()
 };
 $('inner').querySelectorAll('input, #seed').forEach(el=>el.oninput=sync);sync();wireCopy()
}
function importer(){editReceipt('','')}
function editReceipt(title,quote){
 modal(tr('带回你的那句话','Keep your words'),'<label>'+tr('粘贴 ChatGPT 结局（可选）','Paste your ChatGPT ending (optional)')+
  '<textarea id="token" rows="2" autocomplete="off" spellcheck="false" placeholder="'+tr('粘贴 OL1 回执或整段结局，也可直接填下方两栏。','Paste an OL1 line or the whole ending, or just type below.')+'"></textarea></label>'+
  '<label>'+tr('短标题（可选）','Short title (optional)')+'<input id="receiptTitle" autocomplete="off" placeholder="'+tr('明年今天','A Year from Today')+'"></label>'+
  '<label>'+tr('你亲口说的那句话','Your exact words')+'<textarea id="receiptQuote" autocomplete="off" rows="3" placeholder="'+tr('下个星期三，我还来排练。','Save my seat for next Wednesday.')+'"></textarea></label>'+
  '<p id="problem" class="fine" role="status"></p>'+btn('make',tr('预览我的海报','Preview poster'),'primary'));
 const token=$('token'),name=$('receiptTitle'),line=$('receiptQuote'),note=$('problem');
 const hint=tr('文字只在本页处理。分享前可以删掉姓名和地点。','Processed on this page. Remove private details before sharing.');
 name.value=title;line.value=quote;note.textContent=hint;
 let imported=null;
 token.oninput=()=>{
  if(imported){
   if(name.value===imported[0])name.value='';
   if(line.value===imported[1])line.value='';
  }
  imported=window.bridge.receiptDraft(token.value);
  if(!imported){
   note.textContent=token.value.trim()?tr('没找到可用回执。直接在上面写下你想留下的那句话。','No receipt found. Type the line you want to remember above.'):hint;
   return
  }
  name.value=imported[0];
  if(imported[1])line.value=imported[1];
  note.textContent=imported[1]?tr('已读入回执。确认是你的原话，再预览海报。','Receipt found. Check your exact words before previewing.'):tr('已找到标题。请补上你在通话里说的那句话。','Title found. Add the words you said on the call.')
 };
 name.oninput=line.oninput=()=>{note.textContent=hint};
 bind('make',()=>{
  const t=name.value.trim()||name.placeholder,q=line.value.trim();
  if(t.length>52){note.textContent=tr('标题请写在 52 字以内。','Use up to 52 characters for the title.');name.focus();return}
  if(!q||q.length>150){
   note.textContent=q?tr('请选一段 150 字以内的原话。','Choose up to 150 characters from your reply.'):tr('先写下一句你自己的话。','Add your own words first.');
   line.focus();return
  }
  poster(t,q,tr('我的时间线','My timeline'),true)
 })
}
function poster(title,quote,source,editable=false){
 modal(tr('通话回执','Call receipt'),'<img id="poster" alt=""><p class="fine">'+tr('长按图片也可以保存。分享前，请确认画面中没有私密信息。','You can also press and hold the image. Check it for private information first.')+'</p><div class="split">'+(editable?btn('editReceipt',tr('修改','Edit')):'')+btn('download',tr('保存','Save'))+btn('send',icon('share')+tr('分享','Share'),'primary')+'</div>'+btn('calendar',icon('log')+tr('预约一年后回拨 · 保存到日历','Call back in a year · Save to calendar'),'link')+'<p class="fine">'+tr('日历文件含标题与寄语。导入后由你的日历提醒，实际提醒以日历设置为准。','This event includes the title and quote. Import it to your own calendar. Alerts depend on your calendar settings.')+'</p>');
 if(editable)bind('editReceipt',()=>editReceipt(title,quote));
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
document.addEventListener('keydown',e=>{
 if(sheet.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(state==='call'&&/^[123]$/.test(e.key))$('ch'+(e.key-1))?.click();
 if(state==='home'&&offline&&['ArrowLeft','ArrowRight'].includes(e.key))$('next').click();
 if(state!=='home'&&e.key==='Escape')hang()
});
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
let last=-200,interval=54,aim=0,tilt=0;
function draw(now,force=false){
 if(!force&&(document.hidden||sheet.open||lowMotion.matches||now-last<interval))return;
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
