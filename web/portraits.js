// The same silhouette, recorded at four different points in time.
// The orbital plane is drawn in two passes, behind and in front of the head.
(function(root){
'use strict';
const {sin,cos,PI}=Math,TAU=2*PI;
const palettes={
 past:['#cab5ff','#8b65ff','#fcf2ff','#739dff'],
 next:['#8ff9ed','#1eb7d9','#d8fff8','#4b83ff'],
 decade:['#ffbb76','#fc7439','#fff5c7','#ff9761'],
 other:['#ff8fa8','#e4578e','#ffe8ee','#9d6bff']
};
function random(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function curve(points){
 const path=[];
 for(let i=0;i<points.length-1;i++){
  const a=points[i-1]||points[i],b=points[i],c=points[i+1],d=points[i+2]||c;
  const count=Math.max(3,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/2.6));
  for(let j=0;j<count;j++){
   const t=j/count;
   path.push([0,1].map(k=>b[k]+t*.5*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*b[k]-a[k]-3*c[k]+d[k])))))
  }
 }
 return path
}
const outline=curve([[-88,50],[-58,26],[-50,-20],[-42,-50],[-27,-65],[-7,-70],[14,-68],[29,-61],[38,-48],[40,-32],[42,-24],[40,-18],[43,-12],[49,-4],[50,-1],[48,.5],[43,2],[42,5],[44,8],[43,10],[41,11],[43,13],[42,15],[39,18],[40,23],[39,27],[36,30],[30,31],[16,30],[11,33],[9,42],[10,53],[16,64],[27,73],[54,86],[72,94]]);
function paint(c,id,t=0,compact=false){
 const w=c.canvas.width,h=c.canvas.height;
 if(!w||!h)return;
 const past=id==='past',other=id==='other',decade=id==='decade',next=!other&&!decade&&!past;
 const [ink,mid,light,accent]=palettes[id]||palettes.past;
 const unit=Math.min(h/200,w/(compact?193:288)), rng=random(1117);
 c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
 c.translate(w/2,h/2);c.scale(unit,unit);c.lineCap='round';c.lineJoin='round';
 const bright=compact?1.65:1;
 const stroke=(color,opacity,width)=>{
  c.strokeStyle=color;c.globalAlpha=Math.min(1,opacity*bright);c.lineWidth=width*(compact?2.2:1);c.stroke()
 };
 function circle(x,y,r,color,a){
  c.fillStyle=color;c.globalAlpha=Math.min(1,a*bright);c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
 }
 function glow(x,y,rx,ry,color,a){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const grad=c.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,color);grad.addColorStop(.38,color+'6c');grad.addColorStop(1,color+'00');
  c.globalAlpha=a;c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore()
 }
 function star(x,y,r,color){
  glow(x,y,9*r,9*r,color,.4);circle(x,y,r,light,1);
  if(compact)return;
  c.beginPath();c.moveTo(x-5*r,y);c.lineTo(x+5*r,y);c.moveTo(x,y-2*r);c.lineTo(x,y+2*r);stroke(light,.75,.45)
 }
 function face(x,dir,zoom,palette,tilt){
  const [tone,deep,white,alt]=palette;
  c.save();c.translate(x,2*sin(t*.7+x));c.scale(dir*zoom,zoom);c.rotate(tilt);
  // Leave the foreground edge still. Only the receding lines are displaced.
  c.beginPath();for(const p of outline)c.lineTo(p[0],p[1]);
  c.lineTo(-74,93);c.closePath();
  const mask=c.createRadialGradient(1,-7,24,1,-7,85);
  mask.addColorStop(0,'#060a14');mask.addColorStop(.57,'#060a14df');mask.addColorStop(1,'#060a1400');
  c.fillStyle=mask;c.globalAlpha=.88;c.fill();
  c.globalCompositeOperation='lighter';
  glow(28,-20,41,52,deep,.26);glow(-5,-59,56,24,alt,.19);
  glow(34,22,29,25,tone,.17);glow(17,58,23,31,deep,.19);
  glow(48,-2,13,11,tone,.25);
  const n=compact?10:44;
  for(let j=n;j>=0;j--){
   const v=j/n,z=v*v,phase=v*8+t*.63;
   const main=j===0;
   const color=main?white:(j%6===0?alt:j%3===0?deep:tone);
   const fade=c.createLinearGradient(-20,-83,-54,81);
   fade.addColorStop(0,color+'00');fade.addColorStop(.20,color+'ff');fade.addColorStop(.62,color+'dc');fade.addColorStop(1,color+'00');
   c.beginPath();
   for(let k=0;k<outline.length;k++){
    const [u,s]=outline[k],a=(s+24)*.057;
    const X=u-68*z+(14*sin(phase+a)+9*sin(4*a-phase*1.1)+4*cos(a*.8+v*22))*z;
    const Y=s+z*(17*sin(u*.063+phase)+6*cos(2.2*a+t*.32-v*11));
    c.lineTo(X,Y);
    if(!compact&&j%3===1&&k%7===2){
     const f=rng(),offset=(1+v*8);
     circleDust(X+offset*(rng()-.5),Y+offset*(rng()-.5),.26+.76*f*f,white,.24+.6*f)
    }
   }
   stroke(fade,main?.98:(.13+rng()*.34)*(1-z*.8),main?1.04:.28+rng()*.35)
  }
  // Ribbons of light from the temple trail off behind the profile.
  const bands=compact?5:26;
  for(let j=0;j<bands;j++){
   const v=j/bands,phase=t*.59+v*3.1;
   c.beginPath();
   for(let k=0;k<=51;k++){
    const u=k/51,X=36-u*133,Y=-18+(v-.5)*(6+59*u)+Math.pow(u,.7)*(29*sin(6*u+phase)+14*cos(10*u-3*v+phase)+6*sin(19*u+4*v-phase));
    c.lineTo(X,Y)
   }
   const fade=c.createLinearGradient(-97,0,36,0);
   const col=j%3===0?alt:tone;
   fade.addColorStop(0,col+'00');fade.addColorStop(.6,col+'ff');fade.addColorStop(1,col+'25');
   stroke(fade,.14+rng()*.21,j%7===0?.68:.39)
  }
  for(let j=0;j<(compact?28:620);j++){
   const [u,s]=outline[Math.floor(outline.length*rng())],f=rng(),p=rng(),a=rng()*TAU;
   circleDust(u-f*89+6*f*sin(a+t*.8),s+(rng()-.5)*32*f+3*sin(a+t),.2+p**3*.93,p>.8?white:tone,.16+.73*p)
  }
  c.restore()
 }
 function circleDust(x,y,r,col,a){c.fillStyle=col;c.globalAlpha=a;c.fillRect(x,y,r,r)}
 function orbit(rx,ry,angle,direction,front,offset=0,tint=ink){
  const start=front?0:PI,phase=t*direction+offset;
  c.save();c.rotate(angle+.034*sin(t*.36));
  const count=compact?1:3;
  for(let i=0;i<count;i++){
   c.beginPath();c.ellipse(0,0,rx+i*2.1,ry+i*1.15,0,start,start+PI);
   stroke(tint,(front?.43:.27)/(i+1.4),i?.46:.76)
  }
  for(let i=0;i<2;i++){
   const a=(phase+PI*i+TAU*100)%TAU;
   if((a<PI)!==front)continue;
   let x=rx*cos(a),y=ry*sin(a);
   if(!compact){
    for(let j=1;j<=24;j++){
     const q=a-Math.sign(direction)*j*.016;
     circleDust(rx*cos(q),ry*sin(q),1.1,ink,.85*(1-j/25))
    }
   }
   star(x,y,compact?3:i?1.1:1.65,tint)
  }
  c.restore()
 }
 glow(0,0,compact?101:146,98,mid,.16);
 if(!compact){
  for(let j=0;j<165;j++){
   const a=TAU*rng(),r=Math.sqrt(rng()),b=rng();
   circleDust(cos(a)*r*139,sin(a)*r*91,.35+b*b*.75,ink,.22+b*.34+.12*sin(t+a*4))
  }
 }
 if(decade){
  glow(4,-12,88,87,mid,.34);
  circle(4,-12,61,'#0b0e15',.93);
  c.beginPath();c.arc(4,-12,61,0,TAU);stroke(ink,.66,.87);
  for(let i=0;i<8;i++){
   c.beginPath();c.arc(4,-12,62+i*1.5,-2.3,-.05);stroke(ink,.23/(1+i*.54),1.4)
  }
  star(4+61*cos(-.8),-12+61*sin(-.8),2.1,ink)
 }else if(past){
  for(let i=0;i<4;i++){
   c.beginPath();c.arc(10,-3,62+7*i,-2.45+.4*i,1.47-.17*i);
   stroke(i===0?ink:accent,.49-.09*i,i===0?.96:.57)
  }
 }
 function paths(front){
  if(other){
   orbit(compact?91:128,26,.35,.45,front,2.9);
   orbit(compact?91:128,26,-.35,-.45,front,.35,accent)
  }else if(past)orbit(compact?91:125,35,.37,-.44,front,.5);
  else if(next){
   orbit(compact?93:132,28,-.34,.53,front,2.73);
   orbit(85,30,-.94,.36,front,1.2,accent)
  }else orbit(compact?94:132,20,.08,.3,front,2.9)
 }
 paths(false);
 if(other){
  const scale=compact?.72:.91,offset=scale*56;
  face(-offset,1,scale,palettes.past,0);face(offset,-1,scale,palettes.other,0);
  star(0,0,1.35+.21*cos(2*t),ink)
 }else face(0,past?-1:1,1,palettes[id]||palettes.past,decade?-.2:next?-.045:.045);
 paths(true);
 // Fade loose filament ends into the dark, even on a narrow display.
 c.globalCompositeOperation='destination-in';c.globalAlpha=1;
 c.scale(Math.min(w/(2*unit),compact?100:157),100);
 const edge=c.createRadialGradient(0,0,.76,0,0,1);
 edge.addColorStop(0,'#fff');edge.addColorStop(.6,'#ffffffce');edge.addColorStop(1,'#ffffff00');
 c.fillStyle=edge;c.fillRect(-2,-2,4,4);
 c.restore()
}
root.portraits={paint}
})(typeof module!=='undefined'?module.exports:window);
