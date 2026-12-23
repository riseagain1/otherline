const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),{signalArt}=require('../web/signal.js'),fs=require('fs');
const W=1080,H=1920,pi=Math.PI,cos=Math.cos,sin=Math.sin,exp=Math.exp,night='#04070e',ice='#84ffeb',amber='#ffb471',lilac='#cebcff',paper='#f5f7ff';
const cn='"Noto Sans CJK SC"',mono='"DejaVu Sans Mono"',latin='"Space Grotesk"';
const cvs=createCanvas(W,H),c=cvs.getContext('2d'),cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),e=x=>1-Math.pow(1-cl(x),4),rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
let T,F;
function box(x,y,w,h,col,r=0){c.fillStyle=col;if(r){c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}else c.fillRect(x,y,w,h)}
function line(x,y,X,Y,col,l){c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function text(s,x,y,size,co=paper,bold=0,font=cn,spacing=0,align='center'){
 c.save();c.font=(bold?'bold ':'')+size+'px '+font;c.fillStyle=co;c.textAlign=align;c.textBaseline='middle';
 if(spacing)c.letterSpacing=spacing+'px';c.fillText(s,x,y);c.restore()
}
function phase(d,duration,y,fn){if(d<0)return;c.save();let k=e(d/duration);c.translate(0,(1-k)*y);c.globalAlpha*=k;fn();c.restore()}
function pulse(x,y,t,col,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale);
 for(let i=-4;i<=4;i++){let h=5+18*(1-Math.abs(i/5))*(.7+.33*sin(i*4+t*15));box(i*11-3,-h,6,2*h,col,3)}c.restore()
}
function logo(x,y,s,withText=true){
 c.save();c.translate(x,y);c.scale(s,s);
 if(withText)c.translate(-163,0);
 for(let i of [0,1]){c.strokeStyle=i?amber:ice;c.lineWidth=6;c.beginPath();c.ellipse(-12+i*24,0,18,33,.54,0,pi*2);c.stroke()}
 if(withText)text('OTHERLINE',52,1,48,paper,1,latin,6,'left');c.restore();
}
function phone(x,y,r,co,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r/24,r/24);c.translate(-12,-12);c.fillStyle=co;
 c.beginPath();c.moveTo(6,2);c.bezierCurveTo(-5,2,8,25,20,22);c.quadraticCurveTo(23,21,22,17);c.lineTo(16,14.7);c.lineTo(13.9,16.6);c.quadraticCurveTo(9,14,7.1,10);c.lineTo(9.3,7.9);c.lineTo(7.5,2.8);c.closePath();c.fill();c.restore();
}
function grid(t,op=1){
 let ran=rng(789);
 c.save();c.globalAlpha*=op;
 for(let n=0;n<680;n++){
  let x=ran()*W,h=ran(),y=(ran()*H+2100-t*(3+h*8))%H,r=.3+h*2;
  c.fillStyle='rgba(165,208,254,'+(.36+.33*sin(t*2+x))*(.22+.45*h)+')';c.fillRect(x,y,r,r)
 }c.restore();
}
function portraits(t,y,scale,opts={}){
 c.save();c.translate(540,y);c.scale(scale,scale);c.translate(-600,-380);
 signalArt.paint(c,t,opts);c.restore();
}
function shade(y=700,k=1){
 const g=c.createLinearGradient(0,y,0,1900);g.addColorStop(0,'rgba(2,7,15,0)');g.addColorStop(.48,'rgba(2,7,15,'+k*.7+')');g.addColorStop(1,'rgba(2,7,15,'+k*.96+')');box(0,y,W,1920-y,g)
}
function wave(y,t,s=1,amp=1,co=null){
 c.save();c.translate(540,y);c.scale(s,s);
 const ran=rng(98);
 for(let j=-57;j<=57;j++){
  let h=(4+amp*Math.pow((1-Math.abs(j/58)),.8)*(19+68*Math.abs(sin(j*.106-t*4.5)))*(.46+.45*cos(t*7+j*4)+ran()*.5));
  box(j*9.7-2,-h,4,2*h,co||(j<0?ice:amber),2);
 }c.restore()
}
function clock(t,y,col){
 c.save();c.translate(540,y);
 for(let i=0;i<128;i++){
  let p=i*pi/64+t*.028;
  let k=i%8==0?34:i%2?6:12;
  line(388*sin(p),388*cos(p),(388+k)*sin(p),(388+k)*cos(p),col+(k==34?'80':'47'),k==34?3:1.3);
 }c.restore()
}
function ring(t,co,label){
 let s=.916+e(t/.38)*.084+.014*sin(t*6.28);
 c.save();c.translate(540,1430);c.scale(s,s);
 for(let i=0;i<3;i++){
  let k=((t+i*.34)%1);c.lineWidth=3;c.strokeStyle=co+Math.round((1-k)*115).toString(16).padStart(2,'0');c.beginPath();c.roundRect(-245-k*82,-77-k*82,490+164*k,154+164*k,88+k*82);c.stroke()
 }
 box(-245,-77,490,154,co,90);phone(-95,0,63,night,.13*sin(t*45));text(label,43,-2,52,night,1,cn,5);c.restore();
}
async function bg(name,frame,z=1,x=0,y=0){
 const im=await loadImage(__dirname+'/'+name+'/'+String(Math.round(frame)).padStart(4,'0')+'.jpg');
 c.save();c.translate(540+x,960+y);c.scale(z,z);c.drawImage(im,-540,-960);c.restore();
}
function caption(label,words,dt,co,align='center',y=1260){
 let x=align=='left'?94:align=='right'?978:540;
 phase(dt,.31,32,()=>{
  let X=align=='left'?x+38:align=='right'?x-350:x-156;
  pulse(X,y,dt,co,.69);text(label,align=='left'?x+100:align=='right'?x:x+36,y-1,34,co,1,cn,3,align)
 });
 for(let i=0;i<words.length;i++)phase(dt-.09-i*.28,.39,45,()=>{text(words[i],x,y+115+i*105,words[i].length>11?64:73,paper,1,cn,1,align)})
}
function flash(t,a,col='#b5f9ff'){c.save();c.globalAlpha=cl(a*exp(-Math.abs(t)*13));box(0,0,W,H,col);c.restore()}
function nowplaying(dt,label,col,pos=180){phase(dt,.38,-16,()=>{box(72,pos-36,327,72,'#000710a7',46);pulse(124,pos,dt,col,.54);text(label,172,pos,30,col,1,cn,1,'left')})}
function tunnel(t){
 let random=rng(92);
 c.save();c.translate(540,950);
 c.globalCompositeOperation='lighter';
 const k=t*1.23;
 for(let n=0;n<2400;n++){
  const angle=random()*pi*2+.37*k,yaw=sin(2*angle+t*3)*.05;
  let z=(random()+24-k*.45)%1,r=34/(z+.001),l=r*(1+(.06+random()*.2)*(1+t)),p=angle+yaw;
  const colour=random()>.5?'101,221,255':'255,157,83';
  line(sin(p)*r,cos(p)*r,sin(p)*l,cos(p)*l,'rgba('+colour+','+cl(.008+r*.00087)+')',Math.min(6,.35+r*.004));
 }
 signalArt.glow(c,0,0,640,640,'164,171,244',.22);
 c.restore();
}
function glitch(n){
 let random=rng(F*212);
 for(let i=0;i<11;i++){
   let y=70+Math.floor(random()*1560),h=1+Math.floor(random()*90);
   c.drawImage(cvs,0,y,W,h,(random()-.5)*200*n,y,W,h);
 }
}
function axis(t){for(let i=-20;i<=20;i++){
 let k=(((i+20)*30+t*79)%1230)-615,h=i%5==0?26:10;
 line(540+k,1694,540+k,1694+h,'#ffffff40',2)
 }line(540,1680,540,1735,ice,4)
}
async function render(f){
 F=f;let t=T=f/24;box(0,0,W,H,night);
 if(t<3){
  grid(t);signalArt.glow(c,136,943,660,700,'20,182,243',.17);signalArt.glow(c,960,986,550,650,'255,109,24',.11);
  portraits(t,907,1.11+exp(-6*t)*.6+t*.027,{detail:true,proximity:11*sin(t*3)});
  shade(1170);logo(540,142,.7);
  pulse(382,314,t,ice,.72);text('异 时 来 电',592,315,39,ice,1,cn,4);
  phase(t+.02,.3,40,()=>text('一年后的我',540,466,112,paper,1,cn,4));
  ring(t,ice,'接听');text('明年今天    23:18',540,1620,37,'#aebdce',0,cn,5);
  flash(t-3,.44);if(t>2.85)glitch((t-2.85)*4);
 }else if(t<12){
  let d=t-3;await bg('rail',f-72);shade(680);
  if(t<5.5)caption('一年后的我',['你还在站台上吧？'],d,ice,'left');
  else if(t<8.5)caption('现在的我',['快说，那趟末班车，','我上了吗？'],t-5.5,paper,'right',1220);
  else caption('一年后的我',['上了。','我在给科幻片做声音。'],t-8.5,ice,'left',1220);
  nowplaying(d,'通话中   0:0'+Math.floor(d),ice);flash(d,.46);if(t>=11.78)glitch((t-11.78)*5);
 }else if(t<15){
  let d=t-12;grid(t);
  portraits(t*.83,906,1.28+1.24*exp(-3*d),{a:.28,b:1,detail:true,proximity:13*cos(t*1.7)});
  shade(1120);clock(t,901,amber);
  phase(d,.3,35,()=>text('呼 叫 等 待',540,225,40,amber,1,cn,8));
  phase(d-.11,.48,55,()=>text('另一个我',540,378,113,paper,1,cn,5));
  phase(d-.52,.45,30,()=>text('同一天  ·  另一条时间线',540,506,42,'#ffe3c6',0,cn,2));
  ring(d,amber,'接入');if(d<.19)glitch(1-4*d);flash(d,.7,'#ffd19a')
 }else if(t<18){
  let d=t-15;let split=H*(.42+.1*sm(d/3));
  c.save();c.beginPath();c.rect(0,0,W,split);c.clip();await bg('rail',142+d*24,1.13,0,-518);c.restore();
  c.save();c.beginPath();c.rect(0,split,W,H);c.clip();await bg('rail',71-d*23,1.18,0,356);
  box(0,split,W,H-split,'#ff690b24');c.restore();line(0,split,W,split,amber,5);shade(925);
  nowplaying(d,'已合并通话',amber);caption('另一个我',['等等。','我没上那趟车。'],d,amber,'left',1230);flash(d,.26,'#ffddb0')
 }else if(t<26.5){
  let d=t-18;await bg('lunar',Math.min(287,d*24));shade(1050-390*sm((d-4.5)/2.15),.985);grid(t,.36);
  if(t<21)caption('另一个我',['可我也在电影院，','听见了……'],d,amber,'left',1230);
  else if(t<24)caption('另一个我',['咱家那扇破纱门。'],d-3,amber,'left',1330);
  else{phase(t-24,.36,70,()=>{text('两条时间线',540,1316,66,paper,1,cn,4);text('同一段录音',540,1420,77,ice,1,cn,4);wave(1603,d,.74)})}
  flash(d,.16);flash(t-26.5,.83,'#fff5d8')
 }else if(t<28.4){
  let d=t-26.5;grid(t);signalArt.glow(c,540,800,700,890,'37,159,186',.24);
  wave(740,d*1.2,1.28,2.32);text('原始录音     − 1 年',540,469,38,ice,1,cn,4);
  phase(d,.33,65,()=>{text('“爸，先别修。”',540,1075,103,paper,1,cn,2)});axis(t*4);flash(d,.48);if(t>28.25)glitch(.75);
 }else if(t<30){
  let d=t-28.4;tunnel(d);let k=1-sm(d/1.44);
  text((k>0?'− '+String(Math.round(365*(1-k))).padStart(3,'0'):'− 365')+' D',540,960,134,paper,1,mono,1);
  axis(t*15);if(d<.18)glitch(.6);
 }else if(t<32){
  let d=t-30;
  grid(t,.29);signalArt.glow(c,540,920,665,766,'141,95,245',.13);
  phase(d-.1,.46,20,()=>{pulse(540,691,t,lilac,1.5);text('一年前的我',540,920,109,paper,1,cn,5);text('正 在 呼 叫 你',540,1065,39,lilac,1,cn,9)});
 }else if(t<39){
  let d=t-32;grid(t);portraits(t*.6,553,1.02+d*.028,{past:true,detail:true,proximity:-8});shade(566);
  if(t<36.55){
   phase(d,.36,23,()=>{pulse(359,917,t,lilac,.77);text('一年前的我',576,917,38,lilac,1,cn,4);text('喂？爸拿着油壶在等。',540,1050,66,paper,1)});
   phase(d-1.28,.46,31,()=>{text('你说，这破门响一声，',540,1165,66,paper,1);text('有什么好录的？',540,1265,66,paper,1)});
   phase(d-2.15,.4,40,()=>{
    for(let j=0;j<2;j++){
     let y=1420+j*137,sel=!j&&d>4.02;
     box(101,y-56,878,113,sel?lilac:'#171c29',32);text(String(j+1).padStart(2,'0'),173,y,32,sel?night:lilac,1,mono);
     text(j?'让他修。录修好以后。':'录吧，把爸也录进去。',236,y,45,sel?night:paper,0,cn,0,'left')
    }
   });
  }else{
   phase(t-36.55,.28,30,()=>{text('一年前的我',540,998,40,lilac,1,cn,3);text('爸说等他换件白衬衫。',540,1150,70,paper,1)});
   phase(t-37.75,.4,32,()=>text('录个音啊。',540,1290,70,paper,1))
  }
  if(t>38.66)box(0,0,W,H,'rgba(4,7,14,'+sm((t-38.66)/.34)+')')
 }else{
  let d=t-39;grid(t);portraits(t*.44,903,1.14+.24*exp(-2*d)+.03*d,{detail:true,proximity:-16});shade(1030);
  phase(d,.55,15,()=>{logo(540,232,.85);text('异时来电',540,445,143,paper,1,cn,18)});
  phase(d-.68,.56,38,()=>text('这一次，你是未来。',540,1350,68,paper,1,cn,3));
  phase(d-1.52,.54,20,()=>{text('把游戏链接发给 ChatGPT',540,1538,40,ice,1,cn,1);text('说「接听」，换成你的人生。',540,1616,40,ice,1,cn,1)});
  flash(d,.19);if(d>5.42)box(0,0,W,H,'rgba(4,7,14,'+sm((d-5.42)/.58)+')')
 }
 fs.writeFileSync(__dirname+'/final/'+String(f).padStart(4,'0')+'.jpg',cvs.toBuffer('image/jpeg',95));
}
(async()=>{let a=process.argv.slice(2);if(a.length>2){for(let i of a)await render(Math.round(+i*24))}else for(let i=+a[0];i<+a[1];i++){await render(i);if(i%72===0)console.log(i)}})().catch(e=>{console.error(e);process.exit(1)})
