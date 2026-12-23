#include <bits/stdc++.h>
using namespace std;
constexpr int W=1080,H=1920;
constexpr float pi=3.14159265;
struct V{
 float x=0,y=0,z=0;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float b)const{return {x*b,y*b,z*b};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 V& operator+=(V b){*this=*this+b;return *this;}
};
V mix(V a,V b,float f){return a+(b-a)*f;}
float sat(float t){return fminf(1,fmaxf(0,t));}
float fract(float a){return a-floorf(a);}
float sq(float a){return a*a;}
float smooth(float a){a=sat(a);return a*a*(3-2*a);}
unsigned hash1(unsigned x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
float ran(unsigned h){return (hash1(h)>>8)*(1.f/16777216.f);}
float noi(float x,float y){
 int a=floorf(x),b=floorf(y); float h=smooth(x-a),v=smooth(y-b); unsigned u=a+b*7393u;
 return (1-v)*((1-h)*ran(u)+h*ran(u+1))+v*((1-h)*ran(u+7393)+h*ran(u+7394));
}
V pix[H][W], mirrorbuf[H][W], spare[H][W], accum[H][W];
float zbuf[H][W];
float ox,oy,cx,cy,cz,F,t; bool refl;
V mint={.26f,.92f,.97f},warm={1,.31f,.062f},cold={.115f,.26f,.43f},iron={.009f,.024f,.039f},ink={.002f,.005f,.013f},white={1,1,1};
V fog(V c,float d){
 float a=expf(-.012f*d);
 V haze={.044f,.132f,.216f};
 return mix(haze*(.45f+.55f*expf(-.003f*d)),c,a)+mint*(.023f*expf(-sq((d-32)/17)));
}
V project(V p){float w=1.f/(p.z-cz); return {ox+(p.x-cx)*w*F,oy+(cy-p.y)*(refl?-F:F)*w,w};}
inline void pt(int x,int y,float w,V c,float a){
 if(x>=0&&x<W&&y>=0&&y<H&&w>=zbuf[y][x]-.000012f){
 pix[y][x]=mix(pix[y][x],c,a); if(a>.46f)zbuf[y][x]=w;
 }
}
inline void add(int x,int y,float w,V c,float a){if(x>=0&&x<W&&y>=0&&y<H&&w>zbuf[y][x]-.000008f)pix[y][x]+=c*a;}
void line(V a,V b,V c,float width=0.012f,bool glow=false){
 if(a.z<cz+.2f&&b.z<cz+.2f)return;
 if(a.z<cz+.2f) a=mix(a,b,(cz+.2f-a.z)/(b.z-a.z));
 if(b.z<cz+.2f) b=mix(b,a,(cz+.2f-b.z)/(a.z-b.z));
 V v=project(a),u=project(b);if(max(u.x,v.x)<-50||min(u.x,v.x)>W+50||max(u.y,v.y)<-50||min(u.y,v.y)>H+50)return;
 V f=fog(c,a.z-cz),g=fog(c,b.z-cz);
 bool flip=fabsf(v.x-u.x)<fabsf(v.y-u.y);
 if(flip){swap(v.x,v.y);swap(u.x,u.y);}
 if(v.x>u.x){swap(v,u);swap(f,g);}
 V d=u-v; float inv=1/fmaxf(d.x,.001f),k=.5f*width*F*sqrtf(1+sq(d.y*inv));
 for(int i=max(-12,int(v.x+.5f));i<min(flip?H+12:W+12,int(u.x+1));i++){
 float r=sat((i-v.x)*inv),Y=v.y+r*d.y,w=v.z+r*d.z,q=w*k;
 V col=mix(f,g,r);
 for(int j=int(Y-q);j<=int(Y+q+1);j++){
 float h=sat(fminf(q+0.5f-fabsf(Y-j),q*2));
 int x=flip?j:i,y=flip?i:j;
 if(glow)add(x,y,w,col,h);else pt(x,y,w,col,h);
 }
 }
}
// Plane on a constant depth slice, in m.
void face(float z,float x,float y,float b,float e,V c){
 if(z<cz+.2f)return;
 V l=project({x,y,z}),r=project({b,e,z});if(l.x>r.x)swap(l.x,r.x);if(l.y>r.y)swap(l.y,r.y);
 int left=max(0,int(l.x+.5f)),right=min(W,int(r.x+.5f)),top=max(0,int(l.y+.5f)),bottom=min(H,int(r.y+.5f));
 if(left>=right||top>=bottom)return;
 V col=fog(c,z-cz);
 for(int j=top;j<bottom;j++)for(int i=left;i<right;i++)
 if(l.z>=zbuf[j][i]){pix[j][i]=col;zbuf[j][i]=l.z;}
}
// Vertical extrusion, horizontal extrusion
template<bool flip>void plane(float x,float y,float z,float Y,float Z,V c){
 if(Y<y)swap(y,Y); if(z>Z)swap(z,Z); if(Z<cz+.21f)return; z=fmaxf(z,cz+.21f);
 float dp=flip?(cy-x)*(refl?-F:F):(x-cx)*F;
 if(fabsf(dp)<.01f)return;
 float org=flip?oy:ox,lo=org+dp/(z-cz),hi=org+dp/(Z-cz);
 if(lo>hi)swap(lo,hi);
 int end=min(flip?H:W,int(hi+.5f));
 for(int i=max(0,int(lo+.5f));i<end;i++){
 float w=(i-org)/dp, h=w*F;
 float a=flip?ox+(y-cx)*h:oy+(cy-y)*(refl?-h:h);
 float b=flip?ox+(Y-cx)*h:oy+(cy-Y)*(refl?-h:h);
 if(a>b)swap(a,b); int j=max(0,int(a+.5f)),k=min(flip?W:H,int(b+.5f));if(j>=k)continue;
 V col=fog(c,1.f/w);
 for(;j<k;j++){int X=flip?j:i,J=flip?i:j;
 if(w>=zbuf[J][X]-.0000008f){pix[J][X]=col;zbuf[J][X]=w;}}
 }
}
void side(float x,float y,float z,float Y,float Z,V c){plane<false>(x,y,z,Y,Z,c);}
void flat(float y,float x,float z,float X,float Z,V c){plane<true>(y,x,z,X,Z,c);}
void box(float x,float y,float z,float w,float h,float d,V c){
 face(z,x,y,x+w,y+h,c);
 side(x+(cx>x?w:0),y,z,y+h,z+d,c*.64f);
 flat(y+(cy>y?h:0),x,z,x+w,z+d,c*1.4f);
}
void disk(V p,float R,V c,float hole=0){
 if(p.z<cz+.2f)return;
 V m=project(p); float r=R*F*m.z,h=hole*F*m.z;
 V col=fog(c,p.z-cz);
 for(int j=max(0,int(m.y-r-1));j<min(H,int(m.y+r+2));j++)
 for(int i=max(0,int(m.x-r-1));i<min(W,int(m.x+r+2));i++){
 float u=sqrtf(sq(i-m.x)+sq(j-m.y));float a=sat(r+.5f-u)*(hole?sat(u+.5f-h):1); if(a>0)pt(i,j,m.z,col,a);
 }
}
void city(){
 for(int k=0;k<86;k++){
 float z=59+ran(234+k)*157;
 float span=(.038f+.44f*ran(23423+k));
 float w=5+ran(k+621)*14;
 float x=k%2==0?(-span*z-w):span*z;
 float h=(.09f+ran(k+4431)*.94f)*z*(span<.123f?.33f:1);
 if(k==0){x=-34;w=12;h=53;z=109;}
 if(k==2){x=-17;w=8;h=22;z=95;}
 if(k==4){x=-19;w=6;h=37;z=70;}
 if(k==80){x=-11;w=19;z=182;h=29;}
 V b=iron*(.04f+.57f*ran(738+k));
 face(z,x,-4,x+w,h,b);
 face(z-.01f,x,-4,x+.3f*w,h,b*.16f);
 face(z,x+w*.2f,h,x+w*.69f,h+.07f*w,b*.65f);
 line({x+w*.25f,h,z},{x+w*.25f,h+3.2f,z},iron,.08f);
 if(k%2==0)disk({x+w*.25f,h+3.2f,z},.124f,V{32,.2f,.041f}*(.57f+.41f*sinf(t*2+k)));
 float fw=.674f+ran(k+7614)*.79f,fh=1.46f+ran(k+9123)*1.22f;
 float temperature=ran(432+k);
 for(int row=0;row<90&&h-(row+1)*fh>-.64f;row++){
 float y=h-(row+1)*fh;
 float mode=ran(row+k*3901);
 if(mode<.29f)continue;
 float brightness=ran(row+k*4741);
 V floorLight=(ran(k*81+row)>.28f?V{.08f,.65f,.89f}:V{1,.38f,.09f})*(.20f+.58f*brightness);
 if(k%3==0)face(z-.016f,x+.11f,y,x+w-.1f,y+.093f,mode>.79f?floorLight*.7f:ink);
 for(int col=0;col*fw<w-.76f;col++){
 int u=k*4463+row*539+col*234;
 float a=x+.15f+col*fw;
 float prob=ran(u);
 if(prob>.47f || mode>.925f){
 float e=fw*(.53f+.34f*ran(u+4));
 V c=floorLight*(.04f+.67f*ran(u+1)*ran(u+2));
 if(prob>.91f)c=c*5;
 if(mode>.925f)c=floorLight*(.38f+.7f*ran(u+2));
 if(col%5==1||col%5==2)c=c*.43f;
 face(z-.022f,a,y+.035f,a+e,y+fh*.41f,c);
 face(z-.024f,a,y+.37f*fh,a+e,y+.44f*fh,c*1.42f);
 if((col+k+row)%2==1)face(z-.026f,a+e*.412f,y,a+.55f*e,y+.44f*fh,b);
 }
 }
 }
 if(k%6==0){line({x+.12f,0,z-.04f},{x+.12f,h,z-.04f},mint*.44f,.072f);line({x+.19f,h,z-.04f},{x+w*.96f,h,z-.04f},mint*.41f,.064f);}
 }
 for(int i=0;i<3;i++)disk({-1.18f+i*.83f,1.061f,83.f},.068f, i==2?warm*12:mint*9);
}
void catenary(){
 for(int j=0;j<7;j++){
 float z=j*12+5;
 box(-6.3,-2,z,.19,9.1,.19,ink);
 for(int i=0;i<28;i++){float y=-1+i*.295f;
 line({-6.4f,y,z},{-6.04f,y+.29f,z},ink,.044);
 line({-6.04f,y,z},{-6.4f,y+.29f,z},ink,.033);}
 line({-6.2f,6.83f,z},{-.99f,6.83f,z},iron,.11);
 line({-6.2f,6.4f,z},{-1,6.4f,z},iron,.08);
 for(int i=0;i<9;i++){
 float x=-6.3f+i*.6f;line({x,6.4f,z},{x+.3f,6.83f,z},ink,.045);line({x+.3f,6.83f,z},{x+.6f,6.4f,z},ink,.045);}
 line({-6.2f,4.65f,z},{-4.3f,6.43f,z},ink,.075);
 line({-3.46f,6.43f,z},{-3.46f,4.1f,z},ink,.034);
 for(int i=0;i<3;i++)line({-3.57f,6.36f-i*.1f,z},{-3.35f,6.36f-i*.1f,z},ink,.074);
 for(int k=0;k<7;k++){
 float x=-5.8f+k*.74f, y=k<3?7.1f+.2f*k:(k==3?4.1f:5.f+.11f*k);
 for(int i=-12;i<0;i++){float h=(i+12)/12.f;
 line({x,y-.4f*sinf(pi*h),z+i},{x,y-.4f*sinf(pi*(h+1/12.f)),z+i+1},ink,k==3?.023f:.014f);}
 }
 if(j%2==1){
 box(-5.92,-.4,z-.3,.11,3.2,.13,iron);
 box(-6.11,2.18,z-.32,.49,1.02,.16,ink);
 for(int i=0;i<3;i++)disk({-5.865f,2.37f+i*.32f,z-.34f},.116,i==2?V{21,.31f,.069f}:iron);
 }
 }
 // distant platform
 flat(-.1f,-20,-1,-5.5f,85,iron);side(-5.5f,-1.1f,-1,-.1f,85,ink);
 for(int i=0;i<26;i++){
 float z=i*3.5f;
 box(-7.7,0,z,.12,3.3,.12,ink);
 line({-7.65f,3.21f,z},{-6.7f,3.54f,z},iron,.077f);
 line({-6.7f,3.54f,z},{-6.7f,3.54f,z+1.24f},V{1,.53f,.3f}*8,.077f);
 for(int j=0;j<5;j++)box(-8.1f,0,z+j*.7f,.06f,1.1f,.06f,ink);
 }
 for(int j=0;j<4;j++)line({-8.1f,j*.3f+.2f,-1},{-8.1f,j*.3f+.2f,85},ink,.026f);
}
void clockface(float x,float y,float z){
 box(x-.07f,y+.63f,z,.14f,1.2f,.17f,iron);
 box(x-.125f,y+1.01f,z-.018f,.25f,.1f,.2f,ink);
 for(int i=4;i>=0;i--)disk({x,y,z+i*.043f},.658f,i==4?mint*.33f:iron);
 V p={x,y,z-.001f};
 disk(p,.65f,ink); disk(p,.607f,mint*.29f,.596f);
 disk(p,.565f,V{.79f,1,.89f}*1.21f);
 for(int i=0;i<60;i++){
 float a=2*pi*i/60;
 V v={sinf(a),cosf(a),0};
 line(p+v*.537f,p+v*(i%5==0?.436f:.502f),ink,i%5==0?.034f:.011f);
 }
 auto arm=[=](float u,float s,float w,V c){
 V v={sinf(2*pi*u),cosf(2*pi*u),0};line(p-v*.07f,p+v*s,c,w);};
 arm((11+18/60.f)/12,.309f,.066f,ink); arm(18/60.f,.446f,.038f,ink);
 arm((41+floorf(t))/60,.48f,.0145f,V{.71f,.018f,.003f});disk(p,.035f,ink);
}
void canopy(){
 // corrugated roof, staggered I-beams, lamps and poles
 flat(5.08f,.35f,-2,7,82,iron*.64f);
 side(.35f,5.03f,-2,5.26f,82,iron);
 side(.345f,5.17f,-2,5.19f,82,mint*.52f);
 for(int i=0;i<40;i++){
 float x=.42f+i*.146f;
 side(x,5.031f,-2,5.08f,82,ink);
 flat(5.028f,x,-2,x+.038f,82,iron*(1.8f+ran(i)*1.7f));
 }
 for(int i=0;i<5;i++){
 float x=.425f+i*1.49f;
 box(x,4.92f,-1,.115f,.15f,82,iron*.36f);
 flat(4.915f,x-.02f,-1,x+.145f,82,iron*1.9f);
 }
 for(int i=0;i<12;i++){
 float z=1.3f+i*7.1f;
 for(int k=0;k<6;k++){
 float Z=z+k*1.19f;
 box(.437f,4.968f,Z,5.75f,.077f,.064f,iron*1.05f);
 }
 // pillar
 box(2.74f,0,z,.42f,4.75f,.42f,iron*.62f);
 face(z-.01f,2.79f,0,3.12f,4.7f,ink);
 box(2.66f,0,z-.08f,.58f,.46f,.58f,ink);
 box(2.70f,.46f,z-.04f,.5f,.085f,.5f,iron*2);
 box(2.72f,.57f,z-.02f,.46f,.03f,.46f,iron);
 side(2.729f,1.25f,z,1.96f,z+.42f,white*.36f);
 for(int n=0;n<12;n++)disk({2.765f,.65f+n*.31f,z-.022f},.017f,iron*2.3f);
 for(int n=0;n<2;n++){
 float u=n==0?2.74f:3.13f;
 line({u,.6f,z-.03f},{u,4.48f,z-.03f},mint*.19f,.022f);
 line({u,3.2f,z-.017f},{u-1.26f,4.69f,z-.017f},iron*.65f,.151f);
 line({u,3.1f,z-.02f},{u-1.36f,4.71f,z-.02f},mint*.15f,.021f);
 }
 box(.311f,4.67f,z-.035f,5.7f,.25f,.46f,ink);
 box(.3f,4.617f,z-.062f,5.82f,.06f,.535f,iron*1.8f);
 box(.3f,4.885f,z-.062f,5.82f,.045f,.535f,iron);
 for(int j=0;j<14;j++)disk({.55f+j*.38f,4.78f,z-.043f},.017f,iron*3);
 for(int k=0;k<2;k++){
 float s=.62f+3.9f*k;
 for(int n=0;n<2;n++){
 float Z=z+.86f+n*3.18f;
 for(int j=0;j<2;j++)box(s+.14f,4.57f,Z+j*2.f,.035f,.42f,.035f,iron);
 box(s,4.53f,Z-.24f,.35f,.14f,2.48f,iron);
 flat(4.526f,s+.015f,Z-.21f,s+.335f,Z+2.2f,white*.35f);
 for(int j=0;j<2;j++){
 float x=s+.075f+j*.2f; line({x,4.50f,Z-.18f},{x,4.50f,Z+2.18f},V{.49f,.95f,1}*10,.055f);
 }
 }
 }
 // railing
 box(4.4f,0,z,.084f,1.18f,.084f,ink);
 for(int k=0;k<4;k++)line({4.4f,.25f+k*.3f,z},{4.4f,.25f+k*.3f,z+7.1f},iron,.062f);
 if(i%2==0){
 box(3.33f,.436f,z+.74f,.58f,.064f,3.2f,iron);
 box(3.94f,.44f,z+.74f,.05f,.62f,3.2f,iron);
 for(int k=0;k<2;k++)box(3.37f,0,z+.92f+2.7f*k,.51f,.44f,.045f,ink);
 }
 }
 clockface(1.63f,3.38f,8.27f);
}
float rear;
void train(){
 const float x=-1.73f;
 for(int k=0;k<5;k++){
 float base=rear+k*16.24f;
 if(base+16<cz || base>80)continue;
 V livery=V{.062f,.118f,.165f};
 box(x-2.96f,-.31f,base,2.96f,3.19f,16,livery);
 box(x-2.89f,2.88f,base+.04f,2.8f,.164f,15.92f,iron*1.2f);
 box(x-2.57f,3.05f,base+3,2.2f,.176f,10,iron*1.3f);
 box(x-2.76f,.02f,base+15.84f,2.46f,2.77f,.54f,ink);
 side(x+.003f,.86f,base,2.32f,base+16,ink);
 side(x+.004f,.83f,base,.86f,base+16,iron*2.8f);
 side(x+.003f,.51f,base,.695f,base+16,V{.014f,.166f,.188f});
 side(x+.003f,.42f,base,.483f,base+16,V{.15f,.52f,.56f});
 side(x+.003f,2.48f,base,2.52f,base+16,mint*.4f);
 side(x+.003f,-.18f,base,.05f,base+16,iron);
 side(x+.003f,2.79f,base,2.871f,base+16,iron*2.6f);
 for(int j=0;j<6;j++)
 line({x+.005f,.082f+j*.046f,base},{x+.005f,.082f+j*.046f,base+16},iron*.71f,.013f);
 // windows with layered luminous interiors
 for(int j=0;j<8;j++){
 float z=base+.27f+j*1.932f;
 bool door=j==1||j==6;
 float z1=door?z+.307f:z+.116f, z2=door?z+1.499f:z+1.741f;
 if(door){
 side(x+.008f,.04f,z,2.56f,z+1.84f,ink);
 side(x+.009f,.069f,z+.031f,2.52f,z+1.809f,iron*3);
 side(x+.01f,.093f,z+.053f,2.497f,z+1.784f,iron*2);
 side(x+.011f,.14f,z+.071f,2.467f,z+1.772f,livery*.91f);
 side(x+.014f,.51f,z+.09f,.695f,z+1.75f,V{.014f,.166f,.188f});
 side(x+.014f,.42f,z+.09f,.483f,z+1.75f,V{.15f,.52f,.56f});
 }
 side(x+.015f,.929f,z1-.041f,2.244f,z2+.036f,iron*2.3f);
 side(x+.017f,.962f,z1-.017f,2.217f,z2+.015f,ink);
 float scale=.69f+.6f*ran(j+k*87); if((j+k*8)%13==3)scale*=.16f;
 V light={1.f,.209f+.155f*ran(j+k*84),.038f};
 side(x+.019f,.99f,z1,2.191f,z2,light*scale*1.9f);
 side(x+.02f,1.19f,z1,1.69f,z2,light*scale*.41f);
 for(int p=0;p<3;p++){
 float u=z1+.03f+p*(z2-z1)/3;
 side(x+.0205f,1.204f,u,1.61f,u+(z2-z1)*.296f,light*scale*.22f);
 side(x+.0207f,1.247f,u+.042f,1.572f,u+(z2-z1)*.27f,light*scale*.08f);
 side(x+.0209f,1.37f,u+.042f,1.387f,u+(z2-z1)*.27f,light*scale*.38f);
 }
 side(x+.0201f,1.66f,z1,1.734f,z2,light*scale*.97f);
 side(x+.0202f,1.714f,z1,1.746f,z2,light*scale*.23f);
 side(x+.021f,1.97f,z1,2.19f,z2,light*scale*4.2f);
 side(x+.022f,1.85f,z1,1.892f,z2,light*scale*.52f);
 side(x+.023f,1.83f,z1,1.843f,z2,light*scale*6.6f);
 side(x+.024f,2.07f,z1,2.125f,z2,V{1,.64f,.26f}*scale*10);
 for(int n=0;n<4;n++){
 float u=z1+.116f+n*(z2-z1-.19f)/4;
 if(!door){
 if(n%2==0){
 float head=1.194f+.076f*ran(j*3+n);
 side(x+.025f,.99f,u-.112f,head-.072f,u+.343f,iron*.74f);
 side(x+.026f,1.f,u-.092f,head-.034f,u+.313f,iron*.82f);
 side(x+.0265f,1.061f,u-.072f,head-.02f,u+.291f,iron*.62f);
 side(x+.0268f,1.099f,u-.022f,head+.006f,u+.248f,light*.21f);
 side(x+.0269f,1.081f,u+.014f,head,u+.229f,light*.14f);
 side(x+.027f,.99f,u-.064f,1.076f,u+.27f,ink);
 }
 side(x+.028f,1.927f,u,2.178f,u+.032f,light*.72f*scale);
 }else{
 side(x+.026f,1.604f,u,2.04f,u+.019f,light*.51f*scale);
 side(x+.027f,1.57f,u-.043f,1.64f,u+.061f,light*.45f*scale);
 }
 }
 for(int y=0;y<11;y++){
 float dy=y*.009f,dz=.093f-sqrtf(.09f*.09f-sq(.09f-dy));
 for(int top=0;top<2;top++){
 float a=top?2.191f-dy:.99f+dy;
 side(x+.0295f,a,z1,a+(top?-.01f:.01f),z1+dz,ink);
 side(x+.0295f,a,z2-dz,a+(top?-.01f:.01f),z2,ink);
 }
 }
 if(j%3==0)side(x+.029f,1.f,z1+.37f,2.184f,z1+.402f,light*.29f);
 if(door){
 side(x+.032f,.07f,z+.767f,2.48f,z+1.041f,livery);
 side(x+.033f,.068f,z+.881f,2.49f,z+.928f,ink);
 side(x+.036f,.855f,z+.125f,.92f,z+.205f,warm*5.4f);
 }
 }
 // Springs, wheels, buffer housings, paired dampers and hanging coupler.
 box(x-2.61f,-.58f,base+.27f,2.27f,.36f,15.45f,ink*.7f);
 for(int m=0;m<2;m++){
 float u=x-.716f-m*1.523f;
 box(u-.12f,-.75f,base+.32f,.24f,.42f,1.5f,iron*.39f);
 box(u-.224f,-.667f,base+.25f,.448f,.271f,1.72f,ink);
 for(int n=0;n<4;n++)box(u-.161f,-.618f+n*.056f,base+.19f,.322f,.026f,.1f,iron*.87f);
 }
 // lighting and details of rear
 float e=base-.018f;
 face(e,x-2.945f,-.22f,x-.016f,2.819f,iron*1.69f);
 face(e,x-2.86f,-.326f,x-.094f,-.13f,iron*1.26f);
 face(e,x-2.79f,-.383f,x-.168f,-.299f,ink);
 face(e,x-2.94f,2.762f,x-.026f,2.847f,iron*2.51f);
 face(e,x-2.89f,2.849f,x-.092f,2.914f,iron*.82f);
 for(int n=0;n<2;n++){
 float u=x-.087f-n*2.796f;
 face(e,u-.014f,-.219f,u+.019f,2.745f,iron*.84f);
 for(int j=0;j<6;j++)disk({u,.149f+j*.463f,e-.004f},.011f,mint*.11f);
 }
 face(e,x-2.96f,.5f,x,.694f,V{.03f,.15f,.185f});
 face(e,x-2.96f,.43f,x,.484f,mint*.32f);
 face(e,x-2.96f,.816f,x,2.57f,ink);
 face(e,x-2.848f,.864f,x-.114f,2.491f,iron*.69f);
 face(e,x-2.74f,.92f,x-.21f,2.36f,ink);
 face(e,x-2.674f,1.12f,x-.276f,2.17f,iron*1.15f);
 face(e,x-2.67f,1.78f,x-.29f,2.161f,iron*2.42f);
 for(int i=0;i<20;i++)face(e,x-2.61f+i*.12f,1.12f,x-2.587f+i*.12f,2.17f,iron*1.18f);
 face(e,x-1.503f,1.12f,x-1.457f,2.18f,ink);
 face(e,x-2.69f,1.14f,x-.278f,1.239f,ink);
 face(e,x-2.89f,.741f,x-.09f,.796f,iron*.9f);
 face(e,x-2.118f,.075f,x-.838f,.413f,iron*1.43f);
 face(e,x-2.12f,.072f,x-.841f,.109f,iron*1.13f);
 for(int n=0;n<4;n++)face(e,x-2.08f,.148f+n*.058f,x-1.44f,.174f+n*.058f,ink);
 for(int n=0;n<2;n++){
 float u=x-.419f-n*2.117f;
 face(e,u-.221f,.014f,u+.217f,.147f,iron*.68f);
 face(e,u-.198f,.062f,u+.182f,.094f,V{.672f,.13f,.041f});
 line({u,.959f,e-.013f},{u+.075f,1.12f,e-.013f},iron*1.72f,.022f);
 }
 face(e,x-1.98f,2.29f,x-.98f,2.48f,ink);
 face(e,x-1.89f,2.32f,x-1.06f,2.45f,warm*1.23f);
 for(int i=0;i<7;i++)face(e,x-1.87f+i*.114f,2.33f,x-1.833f+i*.114f,2.44f,warm*2);
 for(int j=0;j<2;j++){
 float u=x-.32f-j*2.31f;
 disk({u,.636f,e-.01f},.19f,ink);
 disk({u,.636f,e-.012f},.15f,V{15,.04f,.003f});
 disk({u,.636f,e-.013f},.094f,V{70,.78f,.12f});
 line({u,.987f,e-.014f},{u-.461f,1.46f,e-.014f},ink,.023f);
 box(u-.127f,-.31f,e-.22f,.25f,.34f,.29f,ink);
 }
 box(x-1.875f,-.34f,e-.26f,.81f,.42f,.29f,ink);
 box(x-1.66f,-.261f,e-.4f,.388f,.22f,.27f,iron);
 box(x-1.74f,-.298f,e-.44f,.522f,.23f,.09f,ink*.6f);
 box(x-1.65f,-.253f,e-.45f,.354f,.14f,.065f,iron*1.58f);
 box(x-1.58f,-.215f,e-.46f,.204f,.064f,.081f,ink);
 for(int a=0;a<2;a++){
 float u=x-.47f-a*2.f;
 line({u,-.17f,e-.083f},{u-.31f,-.421f,e-.15f},ink,.033f);
 line({u-.31f,-.421f,e-.15f},{u-.43f,-.227f,e-.19f},ink,.033f);
 }
 }
}
void ground(){
 flat(-1.005f,-5.56f,-1,-1.46f,83,ink*.6f);
 side(-1.49f,-1.f,-1,0,86,iron*.71f);
 for(int k=0;k<144;k++){
 float z=k*.602f;flat(-.927f,-4.64f,z,-1.917f,z+.181f,iron*.86f);}
 for(int i=0;i<2;i++){
 float x=-4.051f+i*1.525f;
 side(x+.059f,-.94f,0,-.75f,86,ink);
 flat(-.743f,x-.042f,-1,x+.046f,86,mint*.41f);
 flat(-.742f,x+.003f,-1,x+.038f,86,mint*.8f);
 }
}
void sky(){
 for(int j=0;j<H;j++){
 float h=fabsf(j-oy)/H;
 V c=mix(V{.007f,.015f,.058f},V{.184f,.521f,.668f},expf(-h*5.7f));
 for(int i=0;i<W;i++){
 V v=c; if(!refl)v=v*(.69f+.4f*noi(i*.004f+cx,j*.013f+.01f*t)+.12f*noi(i*.016f,j*.036f));
 pix[j][i]=v;
 }
 }
}
void scene(bool flipped){
 refl=flipped;cy=flipped?-1.405f:1.405f;
 memset(zbuf,0,sizeof(zbuf));sky();
 city();catenary();canopy();if(!refl)ground();train();
 // Motion blur in train coordinates, with angular fall-off from window reflections.
 memcpy(spare,pix,sizeof(pix));
 float v=(.58f+1.822f*t)/85.f;
 for(int i=0;i<ox-6;i++){
 float z=cz+F*(cx+1.71f)/(ox-i);
 if(z<rear-.34f||z>rear+82.f)continue;
 float step=v/(z-cz);
 float l=F/(z-cz);
 int j0=max(0,int(oy-l*(refl?.5f:1.89f))),j1=min(H,int(oy+l*(refl?3.45f:1.92f)));
 for(int j=j0;j<j1;j++){
 if(zbuf[j][i]<.984f/(z-cz)||zbuf[j][i]>1.034f/(z-cz))continue;
 float y=cy+(j-oy)*(refl?1:-1)/l;
 V col=spare[j][i];
 if(step*(ox-i)>1){
 V acc={};float weight=0;
 int taps=clamp(int(step*(ox-i)*.34f),3,9);
 for(int n=-taps;n<=taps;n++){
 float r=n*.5f/taps*step, w=1.f-sq(float(n)/(taps+1.25f));
 int x=clamp(int(i+.5f+(i-ox)*r),0,W-1),b=clamp(int(j+.5f+(j-oy)*r),0,H-1);
 acc+=spare[b][x]*w;weight+=w;
 }
 col=acc*(1/weight);
 }
 float pulse=sq(sinf(1.1f*z))*.94f+.06f;
 float g=.23f*expf(-sq((y-2.718f)*9))+.52f*expf(-sq((y-2.824f)*75));
 float stripe=sq(sinf(z*.63f))*.11f;
 float shine=g*(.4f+pulse*2.6f)+(stripe+.042f*expf(-sq((y-.51f)*7)))*pulse*.51f;
 pix[j][i]=col*(.48f+.31f*pulse)+mint*(shine*expf(-(z-cz)*.09f));
 }
 }
}
void flooring(){
 for(int j=int(oy+1);j<H;j++){
 float z=cy*F/(j-oy)+cz;
 float dp=1.f/(z-cz);
 if(z>82)continue;
 int l=max(0,int(ox+(-1.487f-cx)*F*dp+.5f));
 for(int i=l;i<W;i++){
 if(zbuf[j][i]>dp+.000002f)continue;
 zbuf[j][i]=dp;
 float x=cx+(i-ox)*(z-cz)/F;
 float xc=x+1.487f;
 float shortnoise=noi(x*78,z*145),micro=noi(x*240,z*290);
 float n=noi(x*2.75f,z*7.5f)*.61f+.28f*noi(x*6.7f,z*23)+.11f*noi(x*14,z*39);
 float wet=smooth((.59f-n)*12),mottled=noi(x*15.f,z*12.f);
 float base=.39f+.61f*noi(x*16,z*16)+.36f*micro;
 float dx=fract((xc-.257f)/.66f),dz=fract(z/.66f);
 float grout=smooth(min(min(dx,1-dx),min(dz,1-dz))*109-.39f);
 float v=fabsf(fract((z-1.3f)/7.1f)-.5f);
 float light=.13f+.87f*expf(-sq((x-.7f)/1.51f))*(1-.8f*expf(-sq((v-.5f)*9.f)));
 V c=V{.031f,.084f,.106f}*(light*base*(.72f+.42f*ran(int(xc/.66f)+int(z/.66f)*2152)));
 float stripe=1,rough=1;
 if(xc<.244f){
 grout=smooth(min(dz,1-dz)*99-.48f);
 c=V{.163f,.181f,.167f}*(.44f+.44f*base);
 if(fract(xc*33)<.38f)c=c*.3f;
 if(fract(z*1.5f)<.114f&&xc>.068f&&xc<.178f)c=warm*3.8f;
 }
 if(xc>.364f&&xc<.433f)c=V{.81f,.38f,.061f}*(.49f+.6f*micro);
 if(xc>.538f&&xc<.94f){
 float u=fract((xc-.538f)/.067f)-.5f,b=fract(z/.066f)-.5f;
 float r=sqrtf(u*u+b*b);
 stripe=(r<.289f?.61f+1.45f*sat(.66f-b*3):.57f);
 c=V{.54f,.235f,.048f}*((.66f+.68f*base)*stripe);
 rough=1.55f;
 grout=smooth(min(dz,1-dz)*99-.48f);
 }
 if(xc>.23f&&xc<.271f) c=ink;
 float surface=(1-wet*.92f)*rough;
 int cellX=int(floorf(x*3.68f)),cellY=int(floorf(z*3.68f));
 int q=cellY*7289+cellX;
 float phase=fract(t*1.64f+ran(q));
 float pulse=0;
 if(x<.53f && ran(q+19)<.41f){
 float radius=sqrtf(sq(fract(x*3.68f)-.5f)+sq(fract(z*3.68f)-.5f));
 pulse=(1-phase)*expf(-sq((radius-.48f*phase)*17))*sinf(radius*62-phase*25);
 }
 float wav=noi(x*5.5f,z*47+.005f*t)-.5f;
 float local=1.f/(.8f+(z-cz)*.09f);
 int mx=clamp(int(i+local*(mottled-.5f)*(3+surface*12)),0,W-1);
 int my=clamp(int(j+local*(100*pulse+18*wav+((shortnoise-.5f)*.65f+(micro-.5f)*.35f)*(18+surface*232))),int(oy),H-1);
 V spec=mirrorbuf[my][mx];
 if(surface>.22f){
 int a=clamp(int(my+local*surface*67),int(oy),H-1),b=clamp(int(my-local*surface*78),int(oy),H-1);
 spec=spec*.55f+(mirrorbuf[a][mx]+mirrorbuf[b][mx])*.225f;
 }
 float r=(.093f+.36f*wet+.085f*base+.19f*dp)*(.41f+.59f*micro);
 c=fog(c*(.77f-.4f*wet),z-cz)+spec*(r*stripe);
 float dzpost=fract((z-1.32f)/7.1f+.5f)-.5f;
 float ao=expf(-sq((x-2.86f)*2.5f)-sq(dzpost*12));
 pix[j][i]=(c+mint*(.081f*fabsf(pulse)))*(.24f+.76f*grout+.076f*wet)*(1-.89f*ao);
 }
 }
}
void rain(int frame){
 for(int j=0;j<23100;j++){
 float z=ran(87022+j)*20+1.1f,x=(ran(180229+j)-.5f)*16-.8f;
 float w=1.f/(z-cz);
 if(w<=0 || w>2.85f)continue;
 float h=1.8f-j*.001f;
 float speed=6.1f+ran(j+71829)*4.9f;
 float y=fract(ran(j+7893)-t*speed*.067f)*14.925f;
 x+=y*.197f;
 if(x>.42f&&y<5.2f&&x<5.6f)continue;
 if(x<-1.72f&&z>rear&&y<3.2f)continue;
 V p=project({x,y,z});if(p.x<0||p.x>=W||p.y<0||p.y>=H)continue;
 float len=fminf(120,w*F*(.0054f+.0059f*ran(324+j))*speed);
 float end=min(float(H),y>1?float(H):oy+cy*w*F);
 V c=mix(cold,mint,.42f+ran(639874+j)*.41f)*((.041f+.24f*ran(373+j))*(.5f+.51f*w));
 if(y<3.6f&&z>rear&&x<-.56f)c=mix(c,warm*.204f,.65f);
 for(int a=0;a<len&&p.y+a<end;a++){
 float s=p.x-a*.197f;
 float q=1-fabsf(a/len*2-1);
 add(int(s),p.y+a,w,c,(1-fract(s))*q); add(int(s)+1,p.y+a,w,c,fract(s)*q);
 }
 }
}
struct Buf{
 int w,h; vector<V>data;
 Buf(int W,int H):w(W),h(H),data(W*H){}
 V&get(int i,int j){return data[clamp(j,0,h-1)*w+clamp(i,0,w-1)];}
 V sample(float x,float y){int i=floorf(x),j=floorf(y); return mix(mix(get(i,j),get(i+1,j),x-i),mix(get(i,j+1),get(i+1,j+1),x-i),y-j);}
 void blur(){
 Buf t(w,h);
 for(int j=0;j<h;j++)for(int i=0;i<w;i++)t.get(i,j)=(get(i-2,j)+get(i+2,j)+(get(i-1,j)+get(i+1,j))*4+get(i,j)*6)*.0625f;
 for(int j=0;j<h;j++)for(int i=0;i<w;i++)get(i,j)=(t.get(i,j-2)+t.get(i,j+2)+(t.get(i,j-1)+t.get(i,j+1))*4+t.get(i,j)*6)*.0625f;
 }
};
inline float film(float a){ return sat((a*(2.51f*a+.03f))/(a*(2.43f*a+.59f)+.14f)); }
unsigned char raw[H][W][3];
void grade(int frame){
 vector<Buf> bloom;
 bloom.reserve(8);
 bloom.emplace_back(W/2,H/2);
 for(int j=0;j<H/2;j++)for(int i=0;i<W/2;i++){
 V c={};for(int a=0;a<2;a++)for(int b=0;b<2;b++){V v=pix[j*2+a][i*2+b];
 float k=max(max(v.x,v.y),v.z);
 c+=v*(.25f*smooth((k-.068f)*1.1f)); }
 bloom[0].get(i,j)=c;
 }
 for(int k=0;k<7;k++){
 Buf&b=bloom[k];b.blur();
 if(k>=6)break;
 bloom.emplace_back(b.w/2,b.h/2);Buf&t=bloom.back();
 for(int j=0;j<t.h;j++)for(int i=0;i<t.w;i++)
 t.get(i,j)=(b.get(i*2,j*2)+b.get(i*2+1,j*2)+b.get(i*2,j*2+1)+b.get(i*2+1,j*2+1))*.25f;
 }
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 V c=pix[j][i];V glow={};
 const float strength[]={.072f,.084f,.082f,.079f,.069f,.064f,.058f};
 for(int k=0;k<7;k++)glow+=bloom[k].sample((i+.5f)/(2<<k)-.5f,(j+.5f)/(2<<k)-.5f)*strength[k];
 float v=1-.41f*(sq((i-W*.5f)/(W*.65f))+sq((j-H*.5f)/(H*.63f)));
 float shaft=expf(-sq((i-ox)*.0045f)-sq((j-oy)*.0034f));
 float beam=expf(-sq((i-W*.09f)*.00165f)-sq((j-oy)*.0046f))*sat((104.f-rear)*.011f);
 float halo=expf(-sq((j-oy)*.0086f));
 c=(c+glow)*v+mint*(.127f*shaft+.041f*halo*shaft)+warm*(.082f*beam*sat((8-rear)*.28f));
 c=c*V{.93f,.82f,.94f};

 float noise=(ran(i+j*W+frame*12392471)-.5f)*.031f;
 for(int k=0;k<3;k++){
 float f=k==0?c.x:k==1?c.y:c.z;
 float g=sqrtf(film(max(0.f,f*.74f-.0031f)));raw[j][i][k]=int(sat(g+noise)*255+.5f);
 }
 }
}
void flare(){
 if(rear<=cz+.5f)return;
 for(int n=0;n<2;n++){
 V o=project({-1.73f-.32f-n*2.31f,.636f,rear-.03f});
 float fade=sat(1.5f-o.z*4)*sat((o.x+120)/177);
 if(fade<=0)continue;
 float w=111+o.z*858;
 for(int j=max(int(o.y-w),0);j<min(int(o.y+w),H);j++)for(int i=max(int(o.x-w*2),0);i<min(int(o.x+w*2),W);i++){
 float h=(i-o.x)/w,b=(j-o.y)/w;
 float g=.104f*expf(-sq(h)-sq(b*45))+.21f*expf(-sq(h*2.01f)-sq(b*2.01f));
 pix[j][i]+=V{1,.027f,.004f}*(g*fade);
 }
 }
}
void render(int frame){
 int ns=3;
 for(int n=0;n<ns;n++){
 float rnd=(n+.5f)/ns-.5f;
 t=(frame+.39f*rnd)/24.f; F=1410.f+48.f*t/9;
 ox=463.f+50.f*sinf(t*.2f);oy=897+57*t/9;
 ox+=rnd*.97f;oy+=(.5f-fract(.667f*n+.162f))*.97f;cx=.41f-.35f*t/9; cz=.382f*t;
 rear=-13.91f+.58f*t+.911f*t*t;
 scene(true);memcpy(mirrorbuf,pix,sizeof(pix));scene(false);flooring();rain(frame);flare();
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 V a=pix[j][i]*(1.f/ns);if(n==0)accum[j][i]=a;else accum[j][i]+=a;
 }
 }
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 V a=accum[j][i];
 float w=zbuf[j][i];
 // Focus on the first canopy, roll off distant lights and foreground ground texture.
 float dof=sat(fabsf(w-.151f)*4.6f);
 V b=(accum[max(0,j-1)][i]+accum[min(H-1,j+1)][i]+accum[j][max(0,i-1)]+accum[j][min(W-1,i+1)])*.25f;
 pix[j][i]=mix(a,b,dof*.54f);
 }
 grade(frame);
}
int main(int argc,char**argv){
 for(int f=atoi(argv[1]);f<=atoi(argv[2]);f+=atoi(argv[3])){
 double s=clock();
 render(f);char name[96];sprintf(name,"frames/%04d.rgb",f);FILE*out=fopen(name,"wb");fwrite(raw,1,sizeof(raw),out);fclose(out);
 fprintf(stderr,"%d %.2f\n",f,(clock()-s)/CLOCKS_PER_SEC);
 }
}
