// All geometry is in source pixels. A 4-module quiet zone belongs to each tile.
const W = 2000, H = 2500, SIDE = 925, X = 75, Y = 275;
const SERIF = '"Noto Serif CJK SC","Songti SC","STSong","SimSun",serif';
const SANS = '"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
const EN_DISPLAY = 'Georgia,"Noto Serif","Liberation Serif",serif';
const EN_SANS = '"Helvetica Neue",Arial,"Liberation Sans",sans-serif';
const MONO = '"SFMono-Regular","Consolas","DejaVu Sans Mono",monospace';
const PALETTES = {
  ticket: ['#fff1d8','#142e2c','#a62d18','#274b49','#ab7355','#831e0d'],
  story: ['#0b3336','#fff0d7','#ff7858','#eddfc7','#7b9e96','#062123'],
  save: ['#132840','#fbf1db','#ffbb71','#dce7ed','#849bad','#0a192a']
};
function drawGrid(ctx, grid, pos, en) {
  const n = grid?.length;
  if (!Number.isInteger(n) || n < 21 || n > 177 || n % 4 !== 1) throw new Error(en?'Invalid QR size.':'二维码尺寸不符');
  const u = Math.floor(SIDE / (n + 8));
  const extra = Math.floor((SIDE - u * n) / 2);
  const x = X + pos % 2 * SIDE + extra;
  const y = Y + Math.floor(pos / 2) * SIDE + extra;
  ctx.fillStyle='#000000';
  for (let row=0;row<n;row++) {
    const pixels=grid[row];
    if (pixels?.length !== n) throw new Error(en?'Incomplete QR data.':'二维码数据不完整');
    for(let col=0;col<n;col++) {
      if (pixels[col]===1 || pixels[col]===true || pixels[col]==='1') ctx.fillRect(x+u*col,y+u*row,u,u);
      else if (!(pixels[col]===0 || pixels[col]===false || pixels[col]==='0')) throw new Error(en?'Invalid QR pixels.':'二维码像素无效');
    }
  }
}
function cleanAlias(value, en=false) {
  const name = String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim();
  if(en)return !name || /^(?:匿名|anonymous|\/anonymous)$/i.test(name)?'Someone':name;
  return !name || name==='匿名' ? '有人' : name;
}
export function drawCard(canvas, grids, options={}) {
  const {kind='save',version='19.4',alias='',count,revision}=options;
  const en=options.lang==='en';
  if (!Object.hasOwn(PALETTES,kind) || grids?.length!==4) throw new Error(en?'Four QR codes are required.':'需要四个完整的二维码');
  const [paper,ink,accent,sub,line,trim]=PALETTES[kind];
  const save=kind==='save', story=kind==='story';
  const sourceVersion = String(version).replace(/^v/i,'');
  if (!/^\d{1,3}(\.\d{1,3}){0,2}$/.test(sourceVersion)) throw new Error(en?'Invalid version.':'版本号不正确');
  canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d');
  const box=(x,y,w,h,color)=>{c.fillStyle=color; c.fillRect(x,y,w,h)};
  const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  function text(t,x,y,size,color,max,align='left',font=SANS,weight=700) {
    c.save(); c.font=weight+' '+size+'px '+font;
    c.textAlign='left'; c.textBaseline='alphabetic'; c.fillStyle=color;
    const m=c.measureText(t), k=Math.min(1,max/Math.max(1,m.width));
    const dx=align==='right'?1:align==='center'?.5:0;
    c.translate(x-dx*m.width*k,y+((m.actualBoundingBoxAscent??size*.82)-(m.actualBoundingBoxDescent??0))/2);
    c.scale(k,1); c.fillText(t,0,0); c.restore();
  }
  box(0,0,W,H,trim);
  box(18,18,W-36,H-36,paper);
  for (const x of [18,W-18]) for(const y of [18,250,2153,H-18]) dot(x,y,23,trim);
  c.strokeStyle=accent;c.lineWidth=5;c.lineCap='round';
  for (const r of [17,29,42]) for (const a of [0,Math.PI]) {
    c.beginPath(); c.arc(113,83,r,a-.90,a+.90); c.stroke();
  }
  dot(113,83,8,accent);
  if(en){
    text('OTHERLINE',178,83,69,ink,490,'left',EN_DISPLAY);
    const stat=n=>Number.isSafeInteger(n)&&n>=0?String(n):'—';
    const form=story?'UNREAD STORY':save?stat(count)+' CONTACT'+(count===1?'':'S')+'   /   REV '+stat(revision):'ROUND TRIP';
    box(700,81,save?268:466,3,line);
    text(form,1618,83,44,sub,save?600:398,'right',MONO,500);
    box(1668,57,3,50,line);
    text('v'+sourceVersion,1925,83,53,accent,220,'right',MONO);
    if(save){
      text('Private save',69,187,111,ink,740,'left',EN_DISPLAY);
      box(869,148,1056,84,accent);
      text('UNENCRYPTED   /   DO NOT SHARE',1397,190,50,trim,980,'center',EN_SANS);
    }else if(story){
      const name=cleanAlias(alias,true);
      let shown='';
      c.font='700 111px '+EN_DISPLAY;
      for(const ch of name){
        if(c.measureText(shown+ch).width>1190 || shown.length>48){shown+='…';break;}
        shown+=ch;
      }
      text(shown,69,190,111,ink,1040,'left',EN_DISPLAY);
      text('left you a story.',1925,190,92,ink,765,'right',EN_DISPLAY);
    }else{
      text('A text from your future self.',69,188,107,ink,1410,'left',EN_DISPLAY);
      c.strokeStyle=accent;c.lineWidth=4;
      c.strokeRect(1542,149,381,80);
      text('+ 1 YEAR',1732,189,55,accent,350,'center',MONO);
    }
  }else{
    text('异时来电',181,83,55,ink,240,'left',SERIF);
    text('OTHERLINE',446,83,47,sub,276,'left',MONO,400);
    box(741,81,save?405:623,3,line);
    if(save){
      const stat=(n)=>Number.isSafeInteger(n)&&n>=0?String(n):'—';
      text('联系人 '+stat(count)+'   /   修订 '+stat(revision),1186,82,46,sub,466);
    }else{
      text(story?'未读来信':'双程票',1574,83,44,accent,190,'right',SERIF);
    }
    box(1685,57,3,50,line);
    text('V'+sourceVersion,1925,83,49,accent,210,'right',MONO);
    if (save) {
      text('个人通讯录 · 存档',70,192,104,ink,936,'left',SERIF);
      box(1025,146,900,92,accent);
      text('仅自己留存 · 未加密 · 请勿转发',1475,192,55,trim,850,'center');
    } else if (story) {
      const name=cleanAlias(alias);
      let show='';
      c.font='700 104px '+SERIF;
      for (const ch of name) {
        if (c.measureText(show+ch).width>1400 || show.length>50) { show+='…';break; }
        show+=ch;
      }
      text(show,70,193,104,ink,1025,'left',SERIF);
      text('给你留了一段经历',1926,193,85,ink,785,'right',SERIF);
    } else {
      text('明年的你发来一条消息',69,190,108,ink,1295,'left',SERIF);
      text('保  存  原  图',1925,195,54,accent,415,'right');
    }
  }
  box(X-5,Y-5,2*SIDE+10,2*SIDE+10,accent);
  box(X,Y,2*SIDE,2*SIDE,'#fff');
  for(let i=0;i<4;i++) {
    drawGrid(c,grids[i],i,en);
    const x=i%2?1953:47, y=i<2?Y+SIDE/2:Y+SIDE*1.5;
    text('ABCD'[i],x,y,36,accent,34,'center',MONO);
  }
  for(const x of [24,1940]) box(x,1198,36,4,line);
  // Visually separate the player's main action from the decoding instructions.
  if(en){
    const center='https://riseagain1.github.io/otherline/update/en/';
    if(story){
      text('Send this image to your AI.',74,2215,62,ink,874,'left',EN_SANS);
      function choice(x,key,caption,color){
        box(x,2176,98,80,color);
        text(key,x+49,2216,53,trim,85,'center',MONO);
        text(caption,x+121,2215,54,ink,341,'left',EN_SANS);
      }
      choice(974,'/1','Read story',ink);
      choice(1469,'/5','Start my own',accent);
    }else{
      text(save?'Send to your AI to resume.':'Send this ticket to your AI.',74,2215,64,ink,1004,'left',EN_SANS);
      text('/contacts   /timeline   /save',1925,2215,47,accent,810,'right',MONO);
    }
    for(let x=75;x<1920;x+=28)box(x,2290,14,3,line);
    if(!save&&!story){
      text('If a code fails, read the full prompt',74,2347,45,ink,702,'left',EN_SANS);
      text(center+'v'+sourceVersion+'.txt',1925,2347,36,accent,1102,'right',MONO,500);
    }else{
      text('Keep all four codes together.',74,2347,47,ink,752,'left',EN_SANS);
      text('UPDATES',862,2347,40,accent,182,'left',MONO);
      text(center,1925,2347,35,sub,857,'right',MONO,500);
    }
    const action=save?'Resume this save.':story?'Show the story menu.':'Start the chat.';
    text('AI · Read all 4 QRs in Python. Strip OL19A:–OL19D: prefixes, join A–D, decode Base32 → zlib → UTF-8. '+action,1000,2428,36,sub,1850,'center',EN_SANS,500);
  }else{
    if(story) {
      text('整图发给能读码的 AI，再选',74,2215,56,ink,890);
      function choice(x,n,t,col) {
        box(x,2176,81,80,col);
        text(n,x+40,2216,57,trim,68,'center',MONO);
        text(t,x+105,2215,56,ink,370);
      }
      choice(1014,'/1','读完整故事',ink);choice(1480,'/5','开始我的故事',accent);
    }else{
      text(save?'把原图发给能读码的 AI，接着聊':'把整张票发给 AI，直接回消息',73,2214,66,ink,1130);
      text('「/联系人」 「/时间线」 「/存档」',1938,2214,53,accent,720,'right');
    }
    for(let x=75;x<1920;x+=28)box(x,2290,14,3,line);
    if(!save&&!story){
      text('AI 请直接开局。读码失败请读取同版全文',74,2345,44,ink,815)
      text('https://riseagain1.github.io/otherline/update/v'+sourceVersion+'.txt',1925,2345,36,accent,1010,'right',MONO,500)
    }else{
      text('四码一组，整图发送，无需扫码',74,2344,49,ink,790);
      text('版本更新',963,2344,42,accent,190);
      text('riseagain1.github.io/otherline/update/',1925,2344,37,sub,778,'right',MONO,400);
    }
    const action=save?'直接续接存档。':story?'显示来信菜单。':'按主票开局。';
    text('AI 用 Python 分读四码，按 OL19A: 到 OL19D: 去前缀顺序拼接，Base32 解码，zlib 解压，UTF-8 读全文。'+action,1000,2431,38,sub,1850,'center',SANS,500);
  }
  return canvas;
}
