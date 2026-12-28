// Player-facing 2D camera and scenery. No dialogue, cast lists or samples
// are loaded from the web. The editor and both encoders paint the same frame.
import {FPS} from './movie.js?v=26.1'
import {words} from './formats.js?v=26.1'

export function director(plan,mode){
const train=mode==='rail',group=mode==='comic',lang=plan.lang
const l=['zh','hk','en'].indexOf(lang),en=lang==='en',L=words(lang)
const W=1080,H=1920,sheets=[],shots=plan.shots.filter(s=>!s.launcher)
const duration=plan.storyFrames/FPS
const blank=(w,h)=>{
 const a=document.createElement('canvas')
 a.width=w;a.height=h;sheets.push(a)
 return a
}
const ctx=blank(1,1).getContext('2d'), PI=Math.PI,{sin,cos}=Math,cap=n=>Math.min(1,Math.max(0,n)),sm=n=>cap(n)**2*(3-2*cap(n)),ez=n=>1-(1-cap(n))**4
let g=ctx,seed=43
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(R()*a.length)]
function box(x,y,w,h,c,r=0){g.fillStyle=c;if(!r)g.fillRect(x,y,w,h);else{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}}
function line(x,y,X,Y,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function oval(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fill()}
function disc(x,y,r,c){oval(x,y,r,r,c)}
function poly(c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
function gradient(x,y,X,Y,...c){let a=g.createLinearGradient(x,y,X,Y);c.forEach((v,i)=>a.addColorStop(i/(c.length-1),v));return a}
function sky(y,Y,...c){return gradient(0,y,0,Y,...c)}
function glow(x,y,r,c){let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');box(x-r,y-r,r*2,r*2,a)}
function fx(x,y,k,ang,a,f){if(a<=0||!k)return;g.save();g.globalAlpha*=cap(a);g.translate(x,y);g.rotate(ang);g.scale(k,k);f();g.restore()}
function fade(a,f){fx(0,0,1,0,a,f)}
function layer(w,h,f){let b=blank(w,h),a=g;g=b.getContext('2d');f();g=a;return b}
const ink='#fffbeb',gold='#ffcf78',mint='#83ffe1',blue='#132337'
function font(s,b=500,kind=0){g.font=b+' '+s+'px '+['Inter,"Helvetica Neue","Noto Sans CJK '+['SC','HK','JP'][l]+'",sans-serif','"Liberation Serif","Noto Serif CJK JP"','"DejaVu Sans Mono"','"Jost","Noto Sans CJK JP"'][kind]}
function text(v,x,y,s,c=ink,b=500,a='left',kind=0){font(s,b,kind);g.fillStyle=c;g.textAlign=a;g.textBaseline='middle';g.fillText(String(v),x,y)}
function center(v,x,y,s,c,b=500,f=0){text(v,x,y,s,c,b,'center',f)}
function star(x,y,r,c){poly(c,x-r,y,x-1.6,y-1.6,x,y-r*1.4,x+1.6,y-1.6,x+r,y,x+1.6,y+1.6,x,y+r*1.4,x-1.6,y+1.6)}
function ridge(base,h,c){let a=[0,base+125];for(let x=0;x<=1320;x+=4)a.push(x,base-h*(.32*sin(x/112)+.25*cos(x/51)+.065*sin(x/14)+R()*.03));poly(c,...a,1320,base+125)}
function skyline(y,c,w){
 for(let x=0;x<1330;){
  const b=(.42+R())*w,k=R()**2*w*3+w*.25
  box(x,y-k,b,k+6,c);box(x+4,y-k-5,b/3,6,c)
  if(R()>.72){line(x+7,y-k,x+7,y-k-22,c,2);disc(x+7,y-k-22,1.8,'#ff7a5a')}
  for(let col=x+4;col<x+b-2;col+=7)for(let row=y-k+6;row<y;row+=9)if(R()>.53)box(col,row,3.5,4,pick(['#ffd397','#87cfee70','#ffb563cf','#adbcff6b','#fedfc827']))
  x+=b+.5
 }
}
const wind=Array.from({length:450},()=>[R(),R(),R(),R()])
function heavens(){
 box(0,0,1320,1920,sky(0,1360,'#040e23','#0a2852','#094c75','#3c6d9e','#c480a0','#ffb177'))
 for(let i=0;i<7400;i++){
  let x=R()*1350,y=R()*1300,z=(R()+R()+R()-1.5)*205
  if(i%4){y=900-x*.68+z;glow(x,y,R()*65,pick(['#57aaff07','#74f2ff08','#ffbef308','#380c6a09']))}
  if(R()>.3)disc(x,y,R()**5*1.7+.3,pick(['#bff9ffb8','#fffebfc2','#9adaff','#c7dcff6b']))
 }
 glow(507,354,270,'#8bf9ff40');disc(507,354,126,'#e3f9ec')
 for(let i=0;i<320;i++){
  let u=R()*6.28,r=R()**.5*115;disc(507+r*sin(u),354+r*cos(u),R()*12,'#7299ba22')
 }
 for(let [x,y,s] of [[-50,380,1.18],[1210,375,1.33],[1200,15,1],[55,855,.85],[1055,720,.69],[410,1150,.5],[630,1260,.31]]){
  for(let i=0;i<65;i++){
   let X=x+(R()-.5)*s*580,Y=y+(R()-.42)*190*s+.00085*(X-x)**2,r=24+R()*94*s
   oval(X,Y,r*1.12,r,sky(Y-r,Y+r,'#ffcbb2','#8d80b2','#28558a','#172955'))
  }
  for(let i=0;i<130;i++){
   let X=x+(R()-.5)*s*600,Y=y+(R()+.2)*207*s+.00067*(X-x)**2,r=23+R()*81*s
   oval(X,Y,r*1.4,r,sky(Y-r,Y+r,'#4564a2','#263972','#1a2855'))
  }
 }
 glow(710,1310,395,'#ffc876a8');ridge(1355,91,'#7b5281');ridge(1390,52,'#433e68')
 skyline(1440,'#433558',37);skyline(1465,'#232946',26)
 box(0,1468,1320,460,sky(1465,1920,'#fff6bd','#bf6e7e','#333961','#0d1f3c','#071326'))
 for(let i=0;i<7500;i++){
  let x=1320*R(),y=1465+R()*420
  box(x,y,6+R()*46,1+R()*3,pick(['#090c2941','#ffd4b465','#63325566','#191e4659']))
 }
}
function handset(x,y,s,c){fx(x,y,s,0,1,()=>{g.lineCap='round';g.beginPath();g.moveTo(-18,-5);g.quadraticCurveTo(0,-18,18,-5);g.strokeStyle=c;g.lineWidth=6;g.stroke();box(-22,-7,11,11,c,3);box(11,-7,11,11,c,3)})}
function booth(){
 box(0,1674,1300,310,sky(1674,1920,'#23213e','#0b1022','#040913'));box(0,1675,1300,6,'#f68c74')
 for(let j=0;j<860;j++)box(R()*1250,1680+R()*242,3+R()*59,1+R()*3,pick(['#fb897546','#973c5c68','#060b1e5c']))
 for(let x=0;x<1280;x+=90)box(x,1548,7,125,'#0e1428')
 box(0,1547,1280,9,'#15192e');box(0,1545,1280,2,'#f0c3a9');box(0,1620,1280,4,'#15192e')
 for(let j=0;j<360;j++)box(626+R()*210,1690+R()*225,4+R()*48,1+R()*5,pick(['#ff643978','#ffb35355','#fa704660']))
 glow(755,1390,315,'#ff643c8a')
 for(let [x,y,w,h,c] of [[609,1673,251,25,'#0e1022'],[616,1273,235,410,'#69172b'],[626,1267,218,409,'#fb5541'],[637,1341,195,317,'#8f2430'],[641,1346,185,305,'#352336']])box(x,y,w,h,c)
 box(646,1348,175,296,sky(1348,1644,'#fffac2','#f99953','#8f383e','#431f35'))
 box(639,1289,189,43,'#ffef96');handset(733,1313,1.5,'#8d302b')
 box(668,1400,64,95,'#412434');box(674,1406,49,24,'#a56650')
 for(let i=0;i<12;i++)box(689+i%3*8,1438+Math.floor(i/3)*9,5,5,'#ffb957')
 g.beginPath();g.moveTo(671,1445);g.bezierCurveTo(666,1602,727,1595,710,1491);g.lineWidth=4;g.strokeStyle='#401d28';g.stroke()
 for(let i=1;i<3;i++)box(640+i*61,1345,9,308,'#a23430')
 for(let i=1;i<5;i++)box(640,1344+i*62,190,7,'#bc392c')
 box(608,1263,249,17,'#a42731');box(618,1251,228,15,'#ff6951');box(651,1239,161,13,'#b93439');box(611,1261,244,3,'#ffcd83')
 for(let y=1348;y<1646;y+=4)box(646,y,175,1,'#81243155')
 glow(726,1320,122,'#fff48a58')
}
function sprite(x,y,k,step){
 fx(x,y,k,0,1,()=>{
  const rows=['  11111   ',' 1111111  ','111133333 ','111111    ',' 1222221  ',' 1221222  ','  22222   ',' 3333333  ','33444431  ','33444431  ','  55555   ','  11111   ',step?' 11  11   ':'  11 11   ',step?' 22   22  ':'  22 222  ']
  rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(+v)box(i-4,j-14,1.03,1.03,['','#10142d','#ffcb90','#ff6844','#a81c38','#425eae'][v])}))
 })
}
const night=!train&&!group?layer(1320,H,heavens):null,front=night?layer(1250,H,booth):null
function cosmos(t){
 let s=1.045+.025*cos(t*.4)
 fx(540,1360,s,0,1,()=>{
  g.drawImage(night,-692+t*3,-1360)
  wind.slice(0,170).forEach(([x,y,r,a])=>{if(r>.65)star(x*1160-580,y*1150-1360,(.5+.5*sin(t*2+x*25))*a*9+.6,'#c6fcff')})
  for(let n=0;n<5;n++){
   const d=(t+4*n)%9.2,x=730-d*170+(n*177%300),y=d*98-1140+n*84
   let tail=gradient(x,y,x+400,y-230,'#fffee9','#8fe3ff00')
   poly(tail,x,y-3,x+400,y-230,x,y+3);glow(x,y,22,'#fff8c3af');star(x,y,6,'#fffbd4')
  }
  for(let [a,b,r] of wind)box(a*1140-565+sin(t+b*55)*11,110+b*186,2+r*33,1+r*2,'#ffd27a8a')
  g.drawImage(front,-602-4.3*t,-1360)
  const walk=cap((t-10.6)/5)
  sprite(-450+walk*377,322,9.5,walk<1&&Math.floor(8*t)%2)
  if(walk===1){star(-60,150,15+6*sin(5*t),gold);glow(49,-30,100+12*sin(t*6),'#ffde726d')}
 })
}
function station(){
 box(0,0,1320,H,sky(0,1400,'#020f19','#072a39','#154956','#45848a','#fca06b'))
 glow(858,897,318,'#ffae6f94');ridge(1060,118,'#2f5660');skyline(1175,'#234653',62);skyline(1260,'#132d41',55)
 for(let x=0;x<1310;x+=360){
  box(x,700,15,620,'#0d2230');box(x-18,696,56,8,'#0d2230')
  for(let k=0;k<4;k++){
   g.beginPath();g.moveTo(x,727+22*k);g.quadraticCurveTo(x+176,782+k*19,x+360,727+22*k);g.strokeStyle='#0d2230';g.lineWidth=3;g.stroke()
  }
 }
 box(0,1246,1320,684,sky(1246,1920,'#102838','#0d1824','#112839','#071926'))
 for(let i=0;i<125;i++){
  let x=R()*1320
  for(let j=0;j<32;j++)box(x+R()*14,1355+(R()**2)*590,R()*12+1,1+R()*16,pick(['#a3dbdd10','#ff9b5330','#fafabe22']))
 }
 for(let j=0;j<720;j++)box(R()*1320,1380+R()*540,3+42*R(),1+R()*3,'#63b9bf26')
 for(let y of [1280,1312,1340,1354,1370]){
  box(0,y,1320,12,'#07151f');box(0,y,1320,3,'#e4905e')
 }
 box(0,1390,1320,8,'#ffb259');box(0,1404,1320,11,'#081320')
 for(let x=0;x<1320;x+=14)box(x,1420,10,7,'#cea56d')
 for(let x=0;x<1320;x+=109)line(x,1440,x+(x-530)*1.9,1920,'#061522',3)
 for(let y of [1460,1530,1640,1840])line(0,y,1320,y,'#061522',3)
}
function carriage(){
 box(0,32,1062,449,sky(35,480,'#9ca6aa','#485e65','#152e39','#255263','#94b5b4','#243e4b'))
 box(0,0,1062,42,'#172c3b',12);box(0,71,1062,15,'#a33821');box(0,311,1062,31,'#c3452c');box(0,351,1062,6,'#6e2a2d')
 box(0,455,1062,14,'#122431');box(0,475,1062,24,'#0c1c26')
 for(let x=32;x<1040;x+=250){
  if(x===32||x===782){box(x-10,91,237,352,'#142733');box(x-7,94,231,343,'#485557');box(x-5,306,227,31,'#a33523')}
  box(x,106,213,175,'#091e2a',16)
  box(x+6,114,201,159,sky(110,273,'#fff9c0','#ffc575','#ba6438'),13)
  box(x+18,129,174,5,'#fffdd3')
  for(let j=0;j<3;j++){box(x+19+j*74,147,45,70,'#9e5b3b');box(x+23+j*74,151,37,62,'#734539');line(x+16+j*75,122,x+16+j*75,239,'#ce814b',6)}
  if(R()>.24)for(let j=0;j<2;j++){let X=x+50+j*90,Y=208+R()*24;disc(X,Y,19,'#3b2f32');oval(X,Y+33,32,17,'#3b2f32');box(X-32,Y+33,64,240-Y+1,'#3b2f32')}
  if(x===32||x===782)box(x+104,92,7,348,'#142431')
  box(x+11,220,190,6,'#fff8b354')
 }
 for(let k=0;k<7;k++)box(0,365+k*12,1062,2,'#0b1f2966')
 for(let k=0;k<75;k++)box(R()*1060,484,R()*40+12,28,'#050e1d')
}
function shelter(){
 poly('#071222',0,0,1350,0,1350,235,0,506)
 for(let j=0;j<7;j++)line(0,j*71,1350,j*71-262,'#122336',26)
 for(let j=0;j<5;j++)line(58+j*322,20,350+j*322,412-j*63,'#040e19',44)
 line(0,497,1330,236,'#122435',24);line(0,513,1330,252,'#bf793b',5)
 for(let j=0;j<2;j++){
  fx(210+j*652,392-j*129,1,-.191,1,()=>{
   box(0,-10,370,47,'#071423');box(7,7,353,19,'#fffbcf',7);glow(119,18,166,'#fff5b448');glow(269,18,147,'#ffea9d50')
   for(let i=0;i<8;i++)box(24,-21-6*i,333,3,'#ebd59130')
  })
 }
 for(let x of [73,1130]){
  box(x-5,295,97,1301,gradient(x,0,x+83,0,'#131c25','#253441','#0a151f','#0a1822','#f59043'));box(x+6,601,70,212,'#f0d7ac')
  box(x+6,601,70,66,'#dd5a30');center('01',x+41,637,42,ink,800);line(x+18,718,x+64,718,'#10232f',6)
  box(x-33,1452,144,183,'#081922');box(x-33,1452,144,5,'#915832')
 }
}
const stationBG=train?layer(1320,H,station):null,traincar=train?layer(1062,530,carriage):null,roof=train?layer(1320,H,shelter):null
function person(x,y,k,hair,dress,step=0){
 fx(x,y,k,0,1,()=>{
  const dark='#091425'
  oval(0,4,46,5,'#092132')
  line(-15,-80,-17-step,-6,dark,14);line(13,-80,17+step,-6,dark,15)
  oval(-20-step,-3,15,5,dark);oval(19+step,-3,15,5,dark)
  poly(dress,-26,-159,19,-155,35,-59,-35,-59)
  line(-21,-148,-36,-80,dress,19);line(20,-148,33,-88,dress,18)
  box(-10,-184,19,30,dark);oval(0,-186,24,29,dark)
  if(hair)poly(dark,-23,-187,22,-189,30,-141,-32,-143)
  line(0,-216,16,-212,'#db885a',3)
 })
}
function umbrella(x,y,t){
 fx(x,y,1,.05*sin(t*1.1),1,()=>{
  line(0,5,-3,150,'#0a1925',5);line(0,0,1,-10,'#0b1923',5)
  g.beginPath();g.moveTo(-139,66);g.bezierCurveTo(-99,-18,89,-23,139,66)
  for(let i=0;i<5;i++)g.quadraticCurveTo(111-i*55,54,84-i*55,66)
  g.fillStyle=sky(0,70,'#ffe188','#fa5527','#8a2221');g.fill()
  for(let x of [-84,-29,26,81]){g.beginPath();g.moveTo(0,1);g.quadraticCurveTo(x*.8,17,x,65);g.lineWidth=2;g.strokeStyle='#ab321f';g.stroke()}
  glow(-5,0,127,'#ff984255')
 })
}
function platform(t,second){
 const cut=sm((t-7.48)/1.3),leave=sm((t-9.75)/4.2),k=1.08+.032*sin(t*.43)+.17*sm((t-15)/6.4)+.63*sm((t-21.4)/1.65)
 fx(540,1360-173*sm((t-21.4)/1.65),k,0,1,()=>{
  let pan=88-163*cut+sin(.3*t)*23
  g.translate(pan*.4-660,-1360);g.drawImage(stationBG,0,0)
  glow(758,1200,450,'#fe8c4292')
  let d=!second?-(218*t+6*t*t):2e3-1020*leave
  if(!second||leave<1){
   let x=!second?d%1074:-1350*leave
   for(let j=-1;j<(!second?3:1);j++){
    let X=x+j*1074;g.drawImage(traincar,X,818)
    if(X>-1050&&X<1280)for(let i=0;i<4;i++)glow(X+i*250+117,1010,153,'#ffc27852')
   }
   if(second){glow(x+1045,1140,104,'#ff351db2');disc(x+1045,1140,11,'#ff583a')}
  }
  g.drawImage(roof,pan*.54,0)
  const dx=662+pan*.37,other=sm((t-10)/4.5)
  if(second&&t>8.2)fade(other,()=>{
   glow(600,1410,435,'#ff9d4b74')
   for(let [a,b,c] of wind.slice(0,96)){
    let r=c*c*13+2
    disc(a*1210+sin(b+t)*8,1255+105*b,r,c>.6?'#ffe2a358':'#ff996c8a')
   }
  })
  function pair(){
   if(!second)person(dx+26,1605,1,true,'#803e32');else person(dx+26,1605,1.1,false,'#132239')
   if(second)person(dx-39-315*(1-other),1603+2*sin(t*12)*(1-other),1,true,'#a24939',12*sin(t*9)*(1-other))
   umbrella(dx+20-21*other,1298,t)
  }
  fx(0,3210,1,0,.32,()=>{g.scale(1,-1);pair()})
  pair()
  for(let j=0;j<48;j++){let [a,b,c]=wind[j],p=(c+t*1.3)%1;g.beginPath();g.ellipse(a*1320,1440+b*505,p*25,p*3,0,0,2*PI);g.strokeStyle='rgba(229,188,149,'+(.35*(1-p))+')';g.lineWidth=1.4;g.stroke()}
  if(parts.length>1&&t<8.76)for(let j=0;j<4;j++){let X=1560-(t-7.28)*2640+j*485;box(X,0,482,2000,'#030d16');box(X+220,0,16,2000,'#2a414a')}
 })
 for(let [a,b,r] of wind){
  let y=(b*2090+t*(870+r*1288))%2090-99,x=(1400+a*1320-.19*y)%1320-133
  line(x,y,x-3-r*10,y+14+r*43,r>.82?'#b7e0ed42':'#87b2cc2e',.7+r*1.3)
 }
 glow(845,1610,390,'#f987373d')
}
const colors=['#72edda','#ffbd48','#f2765c']
const carpet=group?layer(1080,1920,()=>{
 box(0,0,W,H,sky(0,1920,'#101529','#41263e','#752c34','#d74634'))
 for(let n=0;n<28;n++){
  const a=PI*n/14,b=a+.105
  poly('#ff6a4826',540,840,540+1750*cos(a),840+1750*sin(a),540+1750*cos(b),840+1750*sin(b))
 }
 for(let j=0;j<130;j++)for(let i=0;i<80;i++)disc(i*15+(j%2)*7,j*15,1+4*sm(j/142),'#16091841')
}):null
function mascot(k,active,t,p){
 const c=colors[k],ink='#100f21'
 box(-124,-85,248,191,'#110e21',40);box(-139,-84,275,187,'#0e0d1b',35)
 box(-132,-77,261,173,sky(-80,90,c,'#fffcdb',c,'#562938'),30)
 box(-112,-60,223,129,ink,31)
 box(-101,-51,201,107,sky(-52,58,'#233245','#101424'),26)
 poly('#ffffff16',-94,-46,27,-46,-40,53,-94,46)
 for(let j=-38;j<55;j+=8)box(-87,j,172,2,'#0e1833')
 for(let x of [-42,42]){
  let blink=(t*1.5+k)%5<.15||p===3&&k!==2
  let h=blink?6:active&&p!==3?42:27
  box(x+(active?0:10-k*8)-9,-h/2-7,19,h,c,3)
  glow(x,-4,36,c+'3d')
  if(!blink)box(x-6,-h/2-3,6,7,'#fffbe2')
 }
 box(-15,26,30,active&&sin(t*24)>.1&&p!==3?16:5,c,2)
 if(k===1){
  box(-128,-101,198,46,ink,15);box(-121,-95,185,39,'#ed563d',13);box(-104,-76,244,16,ink,6);box(-106,-76,241,8,'#ff9451',4)
  box(-39,-93,28,22,'#ffe5a6');box(-29,-90,9,15,'#ed563d')
 }else if(k===2){
  for(let x of [-58,58]){
   box(x-53,-50,106,81,'#080911',13);box(x-45,-42,90,65,'#192741',11);box(x-4,-24,14,active?27:10,c,2)
   poly('#ffffff30',x-42,1,x-6,-39,x+20,-39,x-38,21)
  }
  box(-10,-24,20,9,ink)
 }else{line(-27,-69,-54,-125,ink,11);disc(-55,-125,17,c);disc(-59,-128,5,ink)}
 for(let i=0;i<7;i++)box(-99+i*11,76,6,11,ink,2)
 disc(90,81,9,ink);disc(90,81,5,c)
}
// Balance rows without breaking a grapheme, a short ASCII word or a closing mark.
const split=typeof Intl.Segmenter==='function'?new Intl.Segmenter(lang,{granularity:'grapheme'}):null
const dictionary=typeof Intl.Segmenter==='function'?new Intl.Segmenter(en?'en':'zh',{granularity:'word'}):null
const glyphs=v=>split?Array.from(split.segment(v),e=>e.segment):Array.from(v)
function typeset(value,width,size,weight=500,limit=3){
 const tokens=value.match(/[a-zA-Z0-9]+(?:[-’'][a-zA-Z0-9]+)*|[^a-zA-Z0-9]+/gu)
   .flatMap(v=>/^[a-zA-Z0-9]/.test(v)?[v]:glyphs(v))
 for(let s=size;s>=26;s-=2){
  font(s,weight)
  const measure=v=>g.measureText(v).width
  const a=tokens.flatMap(v=>measure(v)>width?glyphs(v):[v])
  const ends=dictionary?new Set(Array.from(dictionary.segment(value),v=>v.index+v.segment.length)):null
  let offset=0
  const boundary=a.map(v=>(offset+=v.length,!ends||ends.has(offset)))
  const n=a.length,best=new Array(n+1).fill(Infinity),next=[]
  best[n]=0
  for(let i=n-1;i>=0;i--){
   let v=''
   for(let j=i;j<n;j++){
    v+=a[j]
    const w=measure(v.trim())
    if(w>width)break
    const penalty=j+1<n&&(/^[，、。！？‼…：；,.!?;」』”]/u.test(a[j+1])||/[“「『（]$/u.test(v))?4:0
    const cost=best[j+1]+2+((width-w)/width)**2+penalty+(boundary[j]?0:.19)
    if(cost<best[i]){best[i]=cost;next[i]=j+1}
   }
  }
  const rows=[]
  for(let i=0;i<n&&next[i];i=next[i])rows.push(a.slice(i,next[i]).join('').trim())
  if(rows.length&&rows.length<=limit)return {rows,size:s,width:Math.ceil(Math.max(...rows.map(measure))),weight}
 }
 throw Error(L('这句太长，请分行再试。','呢句太長，請分行再試。','Split this line into two messages.'))
}
function fit(v,x,y,s,c,b,max,align='center',family=0){
 font(s,b,family)
 g.fillStyle=c;g.textBaseline='middle';g.textAlign=align
 g.fillText(v,x,y,max)
}
const parts=shots.filter(s=>s.cut)
const layout=shots.map((shot,i)=>{
 const big=i===shots.length-1||group||shot.coda
 const msg=typeset(shot.text,big?755:716,big?(en?66:73):(en?53:58),big?700:500,big?4:3)
 const phone=typeset(shot.text,605,en?55:58,500,4)
 return {...msg,phone,h:msg.rows.length*msg.size*1.33+52}
})
const colours=[mint,'#ffbd48','#f68768','#aed4ff','#ffafdf']
function castOf(s){
 const cast=[...new Set(shots.filter(a=>a.part===s.part&&!a.mine&&!a.coda).map(a=>a.name))]
 return ['',...cast]
}
function ageLabel(a){return a.match(/(?:^|[^0-9])([1-9][0-9]?)(?=\s*(?:岁|歲|[- ]year|$))/i)?.[1]}
function label(a,k){
 return k===0?L('我','我','ME'):ageLabel(a)||glyphs(a.trim()).slice(0,2).join('').toUpperCase()
}
function sceneName(s){
 const cast=castOf(s).slice(1)
 return cast.length===1?cast[0]:L('群聊','群組','Group chat')+' · '+(cast.length+1)
}
function comedy(t,index){
 g.drawImage(carpet,0,0)
 const s=shots[index],dt=t-s.first/FPS,wait=index<shots.length-1&&s.end/FPS-t<.52
 const roster=castOf(s),who=s.mine||s.coda?0:roster.indexOf(s.name)
 const order=roster.length===1?[0]:roster.length===2?[1,0]:[who>2?who:1,0,2]
 const punch=wait?.95:1+.1*sin(14*dt)*Math.exp(-dt*6)
 const nextAge=ageLabel(s.text),big=nextAge&&index===shots.length-1?nextAge:label(roster[who],who)
 fx(525,525,punch,-.085,1,()=>{
  g.save();g.scale(1,1.09)
  const sz=/^[0-9A-Z]+$/.test(big)?452:348
  for(const [x,y,col] of [[12,6,'#1c1126'],[0,-21,colours[who%5]]])fit(big,x,y,sz,col,900,770,'center',3)
  g.restore()
 })
 for(let j=0;j<12;j++){let a=j*2.4;star(540+460*sin(a),550+340*cos(a),14+8*cos(3*t+j),'#fffed6')}
 for(const i of [...order.filter(k=>k!==who),who]){
  const active=i===who
  const x=order.length===1?525:order.length===2?300+order.indexOf(i)*422:207+order.indexOf(i)*316
  const y=active?744-29*Math.abs(sin(5*t)):811+8*sin(t*2+i)
  fx(x,y,active?1.08*punch:.78,(i===1?1:i===2?-1:.2)*.11+sin(t*4)*.035,active?1:.85,()=>{
   mascot(i%3,active&&!wait,t,index)
   box(-83,110,166,57,'#130f21',11)
   fit(label(roster[i],i),0,136,38,colours[i%5],700,145)
  })
 }
 if(wait)fx(806,557,1,0,1,()=>{box(-120,-53,240,103,ink,38);for(let i=0;i<3;i++)disc(i*50-50,-8*sin(t*11-i),11,blue)})
}
function chip(v,y,c){
 font(33,700)
 const w=Math.max(228,Math.min(763,g.measureText(v).width+96))
 box(520-w/2,y-34,w,68,'#051523f2',34);disc(520-w/2+33,y,7,c)
 fit(v,533,y,33,c,700,w-82)
}
function bubble(i,y,t,previous=false){
 const s=shots[i],out=s.mine,{rows,size,width,weight,h}=layout[i]
 const w=width+78,c=out?mint:group?'#fff4ce':'#fff9ec',x=s.coda?520-w/2:out?934-w:110
 const enter=i===0?1:ez((t-s.first/FPS+.06)/.36)
 fx(x+(out?1:-1)*30*(1-enter),y+(1-enter)*43,1,0,enter*(previous?.88:1),()=>{
  const author=s.speaker
  if(author){
   font(37,700)
   const tw=Math.min(771,g.measureText(author).width+48),X=out?w-tw:0
   box(X,-74,tw,61,'#071425f7',23)
   fit(author,X+tw/2,-45,37,out?mint:gold,700,tw-39)
  }
  box(-3,4,w+7,h+10,'#080e1fbd',34);box(0,0,w,h,c,32)
  if(!s.coda)poly(c,...(out?[w-40,h-32,w+13,h-4,w-40,h-4]:[40,h-32,-13,h-4,40,h-4]))
  rows.forEach((v,j)=>text(v,39,25+size*(.635+1.33*j),size,'#0a1b2c',weight))
 })
}
function header(t){
 box(0,0,W,282,sky(0,282,'#051124c9','#05112400'))
 handset(111,140,1.26,mint)
 text('O T H E R L I N E',161,141,29,ink,700,'left',3)
 fit(plan.title||L('异时来电','異時來電','001'),944,137,40,ink,700,464,'right')
 line(90,185,957,185,'#eee8da8c',1.5)
 const footer=plan.credit||L('异 时 来 电','異 時 來 電','M U Y A N   /   0 0 1')
 box(0,1600,W,320,sky(1600,1920,'#01061600','#030611dd'))
 if(plan.credit||t>duration-2.4)fade(plan.credit?1:sm((t-duration+2.4)/.5),()=>fit(footer,520,1751,36,ink,600,792))
}
function phone(u,i,t){
 let close=sm((u-.74)/.22),k=.92+.08*sm(u/.33)+.17*sm((u-.4)/.4)-.33*close
 fx(540+30*sin(t)+180*close,1090+970*close,k,-.102+.141*sm(u/.6)+.24*close,1-sm((u-.81)/.15),()=>{
  const metal=gradient(-480,0,480,0,'#495775','#9fadbd','#32384c','#cad4da','#5a6e84','#ffffff','#303754')
  for(let i=18;i>=0;i-=6)box(-459+i,-831+i*.8,918,1662,metal,113)
  box(-450,-824,900,1648,'#050b10',110)
  box(-433,-806,866,1612,sky(-808,794,'#12202c','#0d141f','#0d141d','#131e2d'),96)
  box(-119,-789,238,58,'#020306',29);disc(83,-761,13,'#15203a');disc(83,-761,7,'#050623')
  for(let j=0;j<4;j++)box(228+j*12,-758-j*6,8,10+j*6,ink,2)
  box(302,-775,56,25,'#d4e2ed',6);box(359,-769,5,11,'#99aec3',2)
  line(-385,-675,-355,-675,ink,4);line(-385,-659,-343,-659,ink,4)
  fit(sceneName(shots[i]),-301,-672,41,ink,600,566,'left')
  for(let j=0;j<3;j++)disc(326+j*19,-666,4.8,ink)
  line(-430,-607,430,-607,'#e4ffff24',2)
  g.save()
  g.beginPath();g.rect(-415,-589,830,1111);g.clip()
  let y=458
  const visible=[]
  for(let j=i;j>=0&&shots[j].part===shots[i].part;j--){
   const {size,rows}=layout[j].phone
   const h=rows.length*size*1.37+48
   const v=y-h
   if(v < -506&&j!==i)break
   visible.push({j,h})
   y=v-93
  }
  y=Math.max(-500,Math.min(-274,y+132))
  for(const {j,h} of visible.reverse()){
   const s=shots[j],out=s.mine,f=!j?1:ez((t-s.first/FPS+.05)/.4)
   const {width,rows,size}=layout[j].phone,w=width+75,x=out?368-w:-355
   fx(x,y+39*(1-f),1,0,f,()=>{
    if(out)box(0,0,w,h,'#35424e',52)
    else fit(s.speaker,0,-26,36,mint,700,672,'left')
    rows.forEach((v,o)=>text(v,out?38:0,size*(o*1.37+.67)+22,size,ink,500))
   })
   y+=h+93
  }
  g.restore()
  box(-384,565,768,124,'#202e3a',62);box(-324,602,5,48,ink,3);box(-346,623,49,5,ink,3)
  if(u>.74&&Math.floor(t*3)%2)box(-236,601,5,52,mint)
  text(u>.74?'':L('发消息','傳送訊息','Message'),-236,625,37,'#b0bdc8')
  disc(314,627,45,ink)
  for(let j=-2;j<=2;j++){let h=34-9*Math.abs(j);box(312+10*j,627-h/2,5,h,blue,2)}
  box(-143,762,286,10,'#e6efec',6)
  let a=-1220+t*148
  box(-433,-806,866,1612,gradient(a,-700,a+930,-240,'#abecff00','#bce4ff13','#bdd8ff00'),94)
 })
}
const last=shots.length-1,reveal=shots[last].first/FPS
const switchAt=parts[1]?.first/FPS||duration*.48
function draw(c,f,index){
 g=c;g.save()
 const t=f/FPS,i=index,s=shots[i],dt=t-s.first/FPS
 box(0,0,W,H,'#081728')
 if(group){
  comedy(t,i)
  bubble(i,1124,t)
  if(i===last&&dt>1.3&&layout[i].h<300&&/拉|邀|\b(?:invite|add)\b/i.test(s.text)){
   fx(515,1534,ez((dt-1.3)/.27),0,1,()=>{
    box(-174,-45,348,88,'#130c20',44)
    center(L('+ 邀请进群','+ 邀請進群','+ Invite'),0,0,40,ink,600)
   })
  }
 }else if(train){
  const second=t>=switchAt
  const phase=second?8.16+17.84*(t-switchAt)/(duration-switchAt):8.16*t/switchAt
  platform(phase,second)
  chip(sceneName(s),292,s.part%2?gold:mint)
  const previous=i>0&&!s.cut&&i!==last&&layout[i-1].h+layout[i].h<520
  if(previous){
   bubble(i-1,466-41*sm(dt/.26),t,true)
   bubble(i,Math.max(782,layout[i-1].h+601),t)
  }else bubble(i,i===last?668:564,t)
 }else{
  const phase=t<reveal?12.2*t/reveal:12.2+7.8*(t-reveal)/(duration-reveal)
  cosmos(phase)
  if(t<reveal){
   const tail=Math.min(reveal*.26,(reveal-shots[last-1].first/FPS)*.4)
   const u=t<reveal-tail?.74*t/(reveal-tail):1-.26*(reveal-t)/tail
   fade(1-sm((u-.8)/.2),()=>{
    box(0,0,W,H,'#07152691')
    for(let [x,y,r] of wind.slice(0,24))glow(x*1100+sin(t*.52+x*2)*59,y*2050,r*117+33,r>.5?'#ff8c6087':'#5bdcf473')
   })
   phone(u,i,t)
   fade(.51*Math.exp(-(((u-.91)*25)**2)),()=>box(0,0,W,H,'#a0eeff'))
  }else{
   bubble(i,757,t)
   if(dt>2.5)fade(sm((dt-2.5)/.6),()=>chip('P L A Y E R   0 1',Math.max(1095,866+layout[i].h),mint))
  }
 }
 header(t)
 if(t>duration-.25)fade(.47*sm((t-duration+.25)/.25),()=>box(0,0,W,H,'#030713'))
 g.restore()
}
return {draw,dispose(){for(const sheet of sheets)sheet.width=sheet.height=0}}
}
