// node scripts/return-ticket.cjs <original train illustration> <output directory>
// Render dependencies: @napi-rs/canvas, qrcode-terminal, Noto Sans/Serif CJK SC,
// Noto Color Emoji. The input is artwork without any lettering.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {OTHERLINE} = require('../web/protocol.js');
const destination = 'https://github.com/riseagain1/otherline/blob/main/PLAY.zh.md';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const W = 2160, H = 3840, L = 92, R = W-L;
const red = '#a3221a', ink = '#251914', paper = '#fff5de';
const symbols = /([📞🟢🟣🟠⏺])/u;
const serif = 'Noto Serif CJK SC', sans = 'Noto Sans CJK SC';
const font = (px, bold=false, face=sans) => (bold?'700 ':'400 ')+px+'px "'+face+'"';
function runs(text, size, bold) {
  return text.split(symbols).filter(Boolean).map(s=>({
    s, face:symbols.test(s)?font(size*.83,false,'Noto Color Emoji'):font(size,bold)
  }));
}
function width(ctx,text,size,bold) {
  return runs(text,size,bold).reduce((w,{s,face})=>{
    ctx.font=face;
    return w+ctx.measureText(s).width;
  },0);
}
function wrap(text, fits) {
  let chars=Array.from(text), result=[];
  while(chars.length) {
    let n=1, hi=chars.length;
    while(n<hi){
      const m=Math.ceil((n+hi)/2);
      if(fits(chars.slice(0,m).join(''))) n=m;
      else hi=m-1;
    }
    if(n<chars.length) {
      while(n>1 && (/[，。！？、：」）》·”]/u.test(chars[n]) ||
        /[「（《“]/u.test(chars[n-1]) || /^[a-zA-Z]{2}$/.test(chars[n-1]+chars[n])
        )) n--;
    }
    result.push(chars.splice(0,n).join(''));
  }
  assert.equal(result.join(''),text);
  return result;
}
function layout(ctx, text, size) {
  const rows=[], paragraphs=text.split('\n');
  let y=0;
  for(const [index,p] of paragraphs.entries()) {
    if(!p) { y+=size*.21; continue }
    const title=p.startsWith('**') && p.endsWith('**'), opening=index===0;
    const last=index===paragraphs.length-1, call=/^[📞🟢]/u.test(p);
    const bold=title||opening||call||last;
    const px=(opening?1.14:title||last?1.12:1)*size;
    const x=L+(title?26:0);
    if(title) y+=size*.12;
    const lines=wrap(p,s=>width(ctx,s,px,bold)<=R-x-3);
    for (const s of lines) {
      rows.push({s,x,y,index,px,bold,title,last,opening,call});
      y+=px*1.26;
    }
  }
  return {rows,height:y};
}
async function render(artPath, folder) {
  const {createCanvas,loadImage}=require('@napi-rs/canvas');
  const QR=require('qrcode-terminal/vendor/QRCode');
  const q=new QR(0,0);
  q.addData(destination); q.make();
  const page=createCanvas(W,H), c=page.getContext('2d');
  function box(x,y,w,h,color){ c.fillStyle=color; c.fillRect(x,y,w,h) }
  function circle(x,y,r,color){ c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill() }
  function label(s,x,y,size,bold=true,face=sans,color=ink,align='left') {
    c.font=font(size,bold,face); c.fillStyle=color; c.textAlign=align; c.fillText(s,x,y); c.textAlign='left';
  }
  // Keep the image flat, right-side up and high contrast for screenshot readers.
  box(0,0,W,H,'#7c1d18');
  box(36,36,W-72,H-72,paper);
  for(const x of [36,W-36]) for(const y of [36,490,H-36]) circle(x,y,35,'#7c1d18');
  const art=await loadImage(artPath);
  c.save(); c.globalCompositeOperation='multiply'; c.imageSmoothingQuality='high';
  c.drawImage(art,1066,67,596,596*art.height/art.width); c.restore();
  label('异时来电',L,154,85,true,serif,red);
  label('O T H E R L I N E',502,149,43,true,sans,red);
  label('双程票',1035,151,48,true,serif,red,'right');
  box(L,184,945,5,red); box(L,195,945,2,red);
  label('今天',L,330,141,true,serif);
  label('一年后',1038,330,141,true,serif,ink,'right');
  box(410,276,128,7,ink);
  c.beginPath(); c.moveTo(564,279); c.lineTo(517,257); c.lineTo(517,301); c.closePath(); c.fillStyle=ink; c.fill();
  box(L,366,945,95,red);
  label('截图发给最懂你的 AI',564,438,66,true,sans,paper,'center');
  const n=q.modules.length, unit=Math.floor(336/n), side=n*unit, left=R-side, top=75;
  box(left-4*unit,top-4*unit,side+8*unit,side+8*unit,paper);
  q.modules.forEach((row,y)=>row.forEach((on,x)=>{if(on)box(left+unit*x,top+unit*y,unit,unit,'#150e0c')}));
  label('扫码接听',left+side/2,465,38,true,sans,red,'center');
  for(let x=L;x<R-18;x+=32) box(x,490,19,4,red);
  const text=OTHERLINE.prompt(0), first=523, bottom=H-78;
  let fit, size;
  for(size=45;size>=34;size-=.25) {
    fit=layout(c,text,size);
    if(fit.height<=bottom-first) break;
  }
  assert(size>=34,'Full prompt no longer fits this stock at readable size');
  const printed=text.split('\n').map(()=>''), scale=(bottom-first)/fit.height;
  let previous=first-10;
  for(const {s,x,y,index,px,bold,title,last,call} of fit.rows) {
    const start=first+y*scale;
    const baseline=Math.round(start+px*.98);
    let pen=x;
    if(title) {
      box(L,start+5,11,px,red);
      const edge=Math.ceil(x+width(c,s,px,bold)+28);
      box(edge,start+px*.62,R-edge,2,'#ca8e71');
    }
    c.fillStyle=title||last||call?red:ink;
    let ascent=0, descent=0;
    for(const {s:token,face} of runs(s,px,bold)) {
      c.font=face;
      const m=c.measureText(token);
      ascent=Math.max(ascent,m.actualBoundingBoxAscent);
      descent=Math.max(descent,m.actualBoundingBoxDescent);
      c.fillText(token,pen,baseline);
      printed[index]+=token;
      pen+=m.width;
    }
    assert(pen<=R && baseline+descent<H-36 && baseline-ascent>=previous,'Clipped or overlapping row '+s);
    previous=baseline+descent;
  }
  assert.equal(printed.join('\n'),text);
  const jpg=page.toBuffer('image/jpeg',97);
  fs.writeFileSync(path.join(folder,'return-ticket.jpg'),jpg);
  const manifest={destination,width:W,height:H,lines:fit.rows.length,promptSha256:digest(printed.join('\n')),imageSha256:digest(jpg)};
  fs.writeFileSync(path.join(folder,'return-ticket.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log({size,...manifest});
}
if(require.main===module)render(process.argv[2],process.argv[3]);
module.exports={digest,destination,wrap};
