// A portrait re-layout of the official MUYAN Arcade 08 pass. No player data,
// external URL lookup, storage, dynamic QR payload or analytics in this module.
import {matrices} from './codes.js?v=26.2'
import {words} from './formats.js?v=26.2'
export const holdSeconds=4
export function passURL(lang){
  if(!Object.hasOwn(matrices,lang))throw Error('Unknown pass')
  return new URL('./launcher/arcade-08-'+lang+'.png',import.meta.url).href
}
export function invitation(lang){
  return words(lang)('截图发给 AI，进入大厅后发 /001','截圖傳給 AI，入大廳後傳送 /001','Send this screenshot to your AI. In the lobby, type /001.')
}
// 41 modules with 4 quiet modules on every edge. 12 source pixels per
// module stay integer-aligned at 1080p, 720p, 540p and 360p.
export function endFrame(lang){
  const t=words(lang),rows=matrices[lang],src=new Image()
  src.src=passURL(lang)
  const card=document.createElement('canvas')
  card.width=1080;card.height=1920
  const c=card.getContext('2d',{alpha:false})
  let baked=false
  const paper='#fff5d9',night='#071c2b',ember='#ff783c'
  const font=t('"PingFang SC","Noto Sans CJK SC"','"PingFang HK","Noto Sans CJK HK"','Arial')
  function text(s,x,y,bold,sz,col,w=890,family=font){
    c.fillStyle=col;c.font=bold+' '+sz+'px '+family+',sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillText(s,x,y,w)
  }
  function rect(x,y,w,h,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function drawPass(){
    const bg=c.createRadialGradient(526,864,74,526,844,1095)
    bg.addColorStop(0,'#1a6468');bg.addColorStop(.64,'#0a2735');bg.addColorStop(1,'#040d1b')
    rect(0,0,1080,1920,0,bg)
    for(let j=1;j<160;j++){
      const x=(Math.sin(j*17.301)+1)*540,y=(Math.sin(j*43.11)+1)*940
      rect(x,y,2+j%3,2+j%3,1,j%3?'#c1fafa54':'#ffc7747d')
    }
    text('0 0 1    /    O T H E R L I N E',516,192,700,34,'#baeede')
    text(t('换你接起这通电话。','到你接呢個電話喇。','Your turn to pick up.'),516,292,700,72,paper,817)
    rect(121,382,792,982,66,'#030d19')
    rect(127,369,780,969,50,paper)
    if(src.complete&&src.naturalWidth===1664&&src.naturalHeight===2400){
      // Use the original mould, type and harbour artwork, with one much
      // larger code in place of the small printed one.
      c.save();c.beginPath();c.roundRect(127,369,780,969,52);c.clip()
      c.drawImage(src,50,340,1572,2044,127,369,780,969)
      c.restore()
    }else{
      text('M U Y A N',520,437,800,39,'#bf3f15')
      text('ARCADE',520,516,900,97,night)
      rect(157,595,718,703,23,night)
    }
    // Cover the complete printed code even if the texture has rounded edges.
    rect(142,605,750,700,22,night)
    text(t('请读取下方网址，打开游戏大厅','請讀取以下網址，開啟遊戲大廳','Read this URL to open MUYAN Arcade'),516,647,700,32,paper,660)
    const step=12,side=step*(rows.length+8),left=516-side/2,top=684
    rect(left,top,side,side,13,'#fff')
    c.fillStyle='#040c17'
    rows.forEach((row,y)=>[...row].forEach((bit,x)=>{
      if(bit==='1')c.fillRect(left+(x+4)*step,top+(y+4)*step,step,step)
    }))
    text(t('截图发给 AI','截圖傳給 AI','Send a screenshot to your AI'),516,1443,700,60,paper,816)
    const label=t('进入大厅后发','入大廳後傳送','In the lobby, type')
    text(label,379,1555,600,45,'#dde8da',402)
    rect(605,1507,226,97,20,ember)
    text('/001',718,1558,800,58,'#081720',193,'monospace')
    text('muyanlabs.com',517,1696,600,35,'#a2cbc9')
    baked=src.complete
  }
  return {
    draw(ctx){
      if(!baked)drawPass()
      ctx.drawImage(card,0,0)
    },
    dispose(){card.width=card.height=0}
  }
}
