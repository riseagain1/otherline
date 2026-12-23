// Optical instrument. A contour is sampled in profile and traced by layers
// of moving filaments. Positive and negative time counter-rotate.
(function(root) {
"use strict";
const pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos, pow=Math.pow;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const head=[
[-38,243],[22,196],[70,149],[130,111],[190,80],[270,61],[342,60],[395,75],[439,98],[469,126],[491,155],[502,184],[505,213],[507,244],[515,267],[517,278],[515,286],[510,296],[511,305],[520,322],[533,340],[548,359],[552,366],[551,372],[547,376],[533,380],[523,383],[520,389],[520,399],[528,410],[529,414],[527,418],[521,421],[516,423],[522,427],[525,431],[521,439],[513,445],[507,451],[506,461],[510,478],[508,490],[499,503],[485,510],[471,513],[446,513],[424,511],[400,514],[386,523],[378,540],[372,564],[370,591],[376,623],[394,654],[426,687],[488,729],[577,778]];
function coords(pts,n) {
 const result=[];
 for(let a=0;a<pts.length-1;a++){
  const p=pts[Math.max(0,a-1)],q=pts[a],r=pts[a+1],s=pts[Math.min(pts.length-1,a+2)];
  const len=Math.max(2,Math.round(Math.hypot(r[0]-q[0],r[1]-q[1])/n));
  for(let i=0;i<len;i++){
   const k=i/len, row=[];
   for(let j=0;j<2;j++)row.push(q[j]+.5*k*(r[j]-p[j]+k*(2*p[j]-5*q[j]+4*r[j]-s[j]+k*(-p[j]+3*q[j]-3*r[j]+s[j]))));
   result.push(row)
  }
 }
 return result
}
const path=coords(head,5);
const dyes=[['31,145,255','40,239,240','183,255,247'],['255,78,36','255,156,73','255,235,178'],['142,112,255','196,157,255','230,225,255']];
function glow(c,x,y,w,h,col,op){
 c.save(); c.translate(x,y);c.scale(w,h);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba('+col+','+op+')');g.addColorStop(.46,'rgba('+col+','+op*.32+')');g.addColorStop(1,'rgba('+col+',0)');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function portrait(c,t,right,amp,breathe,detail,past) {
 const rng=seed(82416+right*33);
 c.save();
 if(right){c.translate(1200,0);c.scale(-1,1)}
 const dye=dyes[past?2:right];
 c.globalAlpha=amp;
 c.translate(breathe-30+4*sin(t*1.22),right?5*sin(t*.8-.4):0);
 const halo=(x,y,w,h,i,a)=>glow(c,x,y,w,h,dye[i],a);
 halo(345,321,323,308,0,.11);halo(466,346,140,229,1,.12);
 halo(469,195,103,154,0,.12);halo(411,500,145,62,1,.09);
 halo(336,107,205,83,1,.09);
 halo(536,366,54,32,1,.165);halo(493,266,65,59,1,.13);
 const N=detail?151:87, L=path.length;

 for(let m=N;m>=0;m--){
  let v=m/N, z=v**1.8, k=rng(), s=rng(), opacity=(.081+.118*pow(1-z,3))*(.24+rng()*1.3);
  let line=rng()<.16?2:rng()<.5?1:0;
  let space=clamp(1-z,.12,1);
  c.lineWidth=.49+1.02*pow(rng(),3);
  c.strokeStyle='rgba('+dye[line]+','+clamp(opacity*(detail?.96:1.48)*space+(m===0?.45:0))+')';
  c.beginPath();
  let ph=t*.8+v*6.8,side=z*251,freq=t*.5-v*6,vel=t*.6+4*k;
  for(let j=0;j<L;j++){
   let x=path[j][0],y=path[j][1],f=j/L, u=(y-300)*.015,
       g=clamp((y-497)/121),h=clamp((309-y)/218);
   const dev=z*(.52+1.45*g+.88*h)+.013*v;
   const wave=sin(u*1.27+ph+3*g)+.46*cos(2.12*u-freq+7*g)+.24*sin(4.3*u+vel*.5);
   let X=x-side+dev*(69*wave+44*sin(8*v+u*1.2+freq*.6)+44*(s-.5))+1.12*v*sin(j*1.8+ph);
   let Y=y+(22*sin(10*f+ph)+34*cos(u*.58+freq)+65*sin(3*ph*.4+x*.017+t*.32)+21*(s-.5))*dev;
   if(j===0)c.moveTo(X,Y);
   else c.lineTo(X,Y);
   if((j+3*m)%11===0 && m%3!==1){
    let a=rng(), b=rng(), d=rng(), p=rng();
    const size=(.38+1.45*d*d)*(1+.3*cos(ph+u));
    c.fillStyle='rgba('+dye[p>.28?1:2]+','+(.1+.68*s)*space+')';
    c.fillRect(X+((a-.5)*40+9*sin(t+b*5))*(v+.06),Y+((b-.5)*40+10*cos(t+a*7))*(v+.07),size,size);
   }

  }
  c.stroke();
 }
 // Strata of light pass through the temporal lobes.
 const R=seed(right?277:884);
 for(let n=0;n<(detail?146:68);n++){
   let v=n/(detail?146:68),p=t*.6+right*2,m=R()-.5,q=R()*6.283;
   c.lineWidth=.42+R()*.78;
   let bright=R();
   c.strokeStyle='rgba('+dye[bright>.96?2:bright>.56?1:0]+','+((.026+bright**6*.17)*(detail?1:1.55))+')';
   c.beginPath();
   for(let j=0;j<=49;j++){
    let u=j/49, x= -30+u*514, w=1-u;
    let y=296+ (v-.51)*(64+w*220)+ pow(w,.58)*(72*cos(u*6.4+p+v*2.8)+50*sin(9*u-3*v+p)+31*sin(v*11+u*3+t*.65)+44*m+8*sin(q+u*11));
    y+=(-58+18*cos(t*.53+v*3))*sin(u*pi);
    if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
    if(j%9===0 && bright>.6){
      c.fillStyle='rgba('+dye[2]+','+R()*.64+')';c.fillRect(x+R()*62-31,y+R()*15-6,1.4,1.4)
    }
   }
   c.stroke();
 }
 // Distant cloud breaks away from the outline.
 for(let n=0;n<(detail?4400:1600);n++){
  let f=rng(), a=rng(), b=rng(), s=rng(), h=rng(), speed=.8+rng()*.6, cp=path[Math.floor(f*L)];
  let x=cp[0]+(a-.899)*b*576+sin(t*speed+33*f)*26*b,
      y=cp[1]+(s-.5)*230*b+19*b*cos(t*.6+7*f);
  let w=.35+1.6*pow(h,5);
  c.fillStyle='rgba('+dye[h>.79?2:1]+','+(clamp(.12+h*h*.66)*(.75+.25*sin(t*speed*2+43*f)))+')';
  c.fillRect(x,y,w,w)
 }
 c.restore();
}
function paint(c,t,opts={}){
 const {a=1,b=1,proximity=0,detail=false,past=false,signal=1}=opts;
 c.save();c.globalCompositeOperation='lighter';
 portrait(c,t,0,a,proximity,detail,past);portrait(c,t+.51,1,b,proximity,detail,past);
 const rng=seed(771);
 for(let n=0;n<420;n++){
  const x=rng()*1200,y=rng()*780,f=rng(),s=.35+1.6*pow(f,5);
  c.fillStyle='rgba(211,234,255,'+(.11+.65*f)*(.63+.37*sin(t*1.06+x))+')';
  c.fillRect(x+5*sin(3*f+t),y-7*cos(x+t*.7),s,s)
 }
 c.globalAlpha=signal;
 for(let i=-32;i<=32;i++){
  let x=600+i*6.5,m=1-Math.abs(i)/36;
  let h=.44+Math.abs(14*cos(.43*i-t*3.9)+7*sin(1.7*i+t*4.22)+4*cos(2*i+t))*Math.pow(m,3.9);
  if(!i)h=23+12*cos(t*5);
  c.strokeStyle='rgba('+dyes[i<0?0:1][Math.abs(i)<6?2:1]+','+clamp(m*m*1.4)+')';
  c.lineWidth=Math.abs(i)<8?2.6:1.28;c.beginPath();c.moveTo(x,423-h);c.lineTo(x,423+h);c.stroke();
 }
 glow(c,600,423,55,56,'255,238,209',.12);
 c.restore()
}
root.signalArt={paint,glow};
})(typeof module!=='undefined'?module.exports:window);
