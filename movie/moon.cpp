// OTHERLINE  |  airlock
#include <bits/stdc++.h>
using namespace std;
constexpr int W=1080,H=1920;
using F=double;
struct V{F x,y,z; V operator+(const V&b)const{return{x+b.x,y+b.y,z+b.z};}V operator-(const V&b)const{return{x-b.x,y-b.y,z-b.z};}V operator*(F a)const{return {x*a,y*a,z*a};}V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};} F dot(V b)const{return x*b.x+y*b.y+z*b.z;}};
float table[1024*1024];
inline F mix(F a,F b,F t){return a+t*(b-a);}
inline F sat(F v){return min(1.,max(0.,v));}
inline F ss(F x){return x*x*(3-2*x);}
inline F smooth(F a,F b,F t){return ss(sat((t-a)/(b-a)));}
inline unsigned hash32(unsigned x){x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;x^=x>>16;return x;}
inline F rand2(unsigned x,unsigned y){return (hash32(x*913171u+y*12178531u)%1000000)*.000001;}
inline F nv(F x,F y){int i=floor(x),j=floor(y),u=i&1023,v=(i+1)&1023,k=(j&1023)<<10,l=((j+1)&1023)<<10;F a=ss(x-i),b=ss(y-j);return mix(mix(table[k+u],table[k+v],a),mix(table[l+u],table[l+v],a),b);}
inline F fb(F x,F y,int oct=7){F s=0,f=.51;for(int i=0;i<oct;i++){s+=nv(x,y)*f;f*=.525;F a=x;x=x*1.8+y*1.06;y=y*1.8-a*1.06;}return s;}
const V gold={1,.56,.22},blue={.36,.68,1},white={1,1,1};
const F hor=1020;
V cosmos[W*H],img[W*H],tmp[W*H];
unsigned char pixels[H*W*3];
void sky(){
 for(int y=0;y<1140;y++)for(int x=0;x<W;x++){
  F ux=x-321,uy=y-600,r=452,d=hypot(ux,uy)/r;
  F f=fb(x*.002,y*.002)-.47;
  V c=V{.8,2,5} + V{11,23,40}*(max(0.,f)*(.38+fb(y*.007,x*.007)))+blue*(6*pow(y*.001,4));
  if(d<1){
   V n={ux/r,uy/r,sqrt(1-d*d)};
   F lam=n.dot({.837,.21,-.504});
   F h=pow(max(lam,0.),.75);
   F k=atan2(n.x,n.z),l=asin(n.y);
   F land=fb(4*k-3.48,l*4+4,8);
   F u=fb(k*7+land*.94,13*l-6,8);
   F cloud=smooth(.55,.84,fb(k*16+3.4*u,l*37+u*6,7)+.13*(u-.5));
   V day=V{24,71,122}+V{41,23,-24}*smooth(.52,.60,land);
   F city=(land>.52&&u>.52 && rand2(x,y)>.972)?rand2(y,x)*18:0;
   c=V{2.8,5,9}+V{6,8,10}*land+day*h+white*(cloud*h*319)+gold*city;
   c=c+V{51,126,200}*(pow(d,20)*min(1.,max(0.,.2+lam*2.32)))+V{90,136,159}*pow(d,200)*sat(.22+lam*1.6);
  }else{
    F val=rand2(x,y); if(val>.9987)c=c+V{120,134,168}*pow(rand2(y,x),4);
    c=c+V{42,139,246}*((.77+ux/r*.7)*exp(-290*(d-1))+.18*exp(-34*(d-1)));
  }
  c=c+blue*(34*exp(-abs(y-hor)*.010));
  cosmos[y*W+x]=c;
 }
}
inline F ground(F x,F z){
 F m=smooth(4.,22.,z);
 F f=(.85*nv(x*.21,z*.22)+.38*nv(x*.82,z*.85)+.15*nv(x*2.6,z*2.83)+.061*nv(x*7.24,z*8.26)+.023*nv(x*25,z*25)+.013*nv(x*59,z*63))-.75;
 F m2=smooth(15,46,z);
 return (f*(.42+.9*m)+m2*m2*(nv(x*.06,z*.06)*3.13+nv(x*.3,z*.3)*.7)+.019*nv(x*100,z*110)*smooth(5,2,z))*(1-.92*smooth(1.6,.25,hypot(x,z)));
}
void frame(int id){
 F t=id/24.,ease=smooth(0,13,t),dist=8.2-5*ease,camX=-1.15+1.74*ease,eye=.94+.19*ease,fl=1480+ease*190;
 F op=smooth(.45,5,t),ang=op*1.17+.09;
 F angx=camX/dist;
 F front=cos(ang)-angx*sin(ang);
 F aedge=-.59+cos(ang)*1.18;
 auto at=[&](F x,F z)->F{return eye-(0);};
 auto cover=[&](F x,F z)->F{
   F u=x+.59-.06*z;
   F len=1.18*(1-cos(ang));
   return smooth(1.17-len-.014+z*.06,1.17-len+.014-z*.06,u)*smooth(1.20-z*.02,1.16+z*.02,u)*smooth(-7.9,-5,z);
 };
 for(int ix=0;ix<W;ix++){
  F X=(ix-W/2.)/fl,ray=X-angx;
  for(int y=0;y<1140;y++){
    int sx=clamp((int)(ix+18*ease),0,W-1);
    img[y*W+ix]=cosmos[y*W+sx];
  }
  F ridgex=ix*.0023+ease*.2;
  F peak=hor-97*(.42+fb(ridgex,7.1)*.94)-131*pow(abs(ridgex-.92),2)*fb(ridgex*3,2)-81*fb(ridgex*5,4.28);
  for(int y=int(peak);y<1130;y++){
    F k=(y-peak)*.007,rock=fb(ridgex*36+k*6,17+k*10,5);
    F light=max(0.,fb(ridgex*7+k,6)-.46)*rock*128;
    img[y*W+ix]=V{9,16,28}+V{.68,.8,1}*(15*rock+light+7*k+12*exp(-k*5));
  }
  int low=H;
  for(F dis=fl*.66/(H-hor);dis<97&&low>hor-150;dis*=1.0013){
   F z=dis-dist,x=camX+ray*dis;
   F h=ground(x,z);int sy=(int)(hor+fl*(eye-h)/dis);
   if(sy>=low)continue;
   F e=.008+.0014*dis;
   F dx=(ground(x+e,z)-h)/e,dz=(ground(x,z+e)-h)/e;
   F len=sqrt(1+dx*dx+dz*dz);
   F dif=sat((.22-.853*dx-.47*dz)/len);
   F tex=(.44+nv(x*46,z*42)*.5+nv(x*7,z*8)*.43)*(.71+.33*nv(x*255,z*228));
   F v=(13+dif*104)*tex;
   F d=sqrt(z*z+x*x+1.);
   F beam=z<=0?cover(x,z):0;
   F oc=sat((.91+dz*.63)/len+.09);
   V sand=V{.69,.827,1}*v+gold*((137*beam+3.5*op)*tex*oc*(2.04/(1.15+.10*d*d)))+gold*(min(1.,op+.15)*151*tex*oc/(1+4*(d-1)));
   sand=sand*(1.-smooth(6,79,z)*.93)+V{20,30,47}*(smooth(6,79,z)*.93);
   for(int y=low-1;y>=sy;y--)img[y*W+ix]=sand*(.82+.38*rand2(ix,id+y));
   low=sy;
  }
  F x=X*dist;
  for(int y=0;y<H;y++){
   F rayY=(hor-y)/fl;
   F v=eye+rayY*dist;
   V& C=img[y*W+ix];
   F hgt=2.38;
   if(v>-.03&&v<hgt+.07&&fabs(x)<.666){
     if(v<.045||v>hgt||fabs(x)>.59){
       F o=min(abs(abs(x)-.595),abs(v-hgt));
       C=V{8,13,19}+V{90,113,137}*(.75*(x<-.64||v>hgt+.054)+.1*nv(52*x,8*v))+gold*(o<.01?145:14);
     }else{
       C=V{400,250,104}+gold*(200*op+100*smooth(1.,0.,abs(v-1.)))+white*(100*op);
     }
   }
   F u=(x+.59)/(cos(ang)+ray*sin(ang)),Y=eye+rayY*(dist-u*sin(ang));
   if(u>=0&&u<=1.18&&Y>0&&Y<hgt){
    F edge=min({u,abs(1.18-u),Y,hgt-Y});
    bool border=edge<.056||abs(Y-.96)<.052||Y<.28;
    if(border){
     C=V{12,15,21}+gold*((edge<.011?125:23)+12*nv(17*u,17*Y));
     if(Y<.28)C=C*max(.43,nv(112*u,8*Y));
    }else{
      F screen=(.6+.4*pow(sin(u*206),2))*(.6+.4*pow(sin(Y*201),2));
      C=C*(.14*screen+.014)+V{26,15,7};
    }
    if(hypot((u-1.11)*1.15,Y-1.122)<.054)C=V{7,10,15};
   }
  }
 }
 // Filmic multi-scale optical bloom.
 for(int i=0;i<W*H;i++){
  auto a=img[i];tmp[i]=a*sat((max(a.x,a.z)-86)/180.);
 }
 for(int r:{4,13,38,95,198}){
  V buf[H];F s=1./(2*r+1);
  for(int y=0;y<H;y++){
   V* row=tmp+W*y,sum{};
   for(int i=-r;i<=r;i++)sum=sum+row[max(i,0)];
   for(int x=0;x<W;x++){buf[x]=sum*s;sum=sum-row[max(0,x-r)]+row[min(W-1,x+r+1)];}
   copy(buf,buf+W,row);
  }
  for(int x=0;x<W;x++){
   V sum{};for(int i=-r;i<=r;i++)sum=sum+tmp[max(i,0)*W+x];
   for(int y=0;y<H;y++){buf[y]=sum*s;sum=sum-tmp[max(y-r,0)*W+x]+tmp[min(H-1,y+r+1)*W+x];}
   for(int y=0;y<H;y++){tmp[y*W+x]=buf[y];img[y*W+x]=img[y*W+x]+buf[y]*(r<15?.126:.29);}
  }
 }
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
   int i=y*W+x;F v=1.-.29*pow((x-540)/600.,2)-.21*pow((y-960)/970.,2);
   V c=img[i]*v;F n=3.5*(rand2(x+id*37,y)-.5);
   auto map=[n](F a){return min(255.,max(0.,n+(a<178?a:178+77*(1-exp(-(a-178)/77)))));};
   pixels[3*i]=map(c.x);pixels[3*i+1]=map(c.y);pixels[3*i+2]=map(c.z);
 }
 fwrite(pixels,1,W*H*3,stdout);
}
int main(int ac,char**av){
 for(int i=0;i<1024*1024;i++)table[i]=rand2(i,71827);
 sky();
 for(int i=atoi(av[1]);i<atoi(av[2]);i++)frame(i);
}
