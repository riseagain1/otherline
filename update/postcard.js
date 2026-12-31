import {types,words} from './formats.js?v=27.1'
// OTHERLINE · rain on the quay. Draw entirely on-device, never requesting fonts or art.
// The reader samples this same rectangle so a scaled, intact card is recoverable.
export const POSTCARD = Object.freeze({width:1600,height:2000,x:290,y:700,side:1020})
const sans='"Noto Sans CJK SC","PingFang SC","Microsoft YaHei","Arial",sans-serif'
const serif='"Noto Serif CJK SC","Songti SC","STSong","SimSun",serif'
const mono='"DejaVu Sans Mono","Menlo","Consolas",monospace'
const ivory='#fff3d8', aqua='#91eee4', coral='#ff7040', dark='#07172d'

// The two pixel marks of the Muyan Arcade pass, packed in 5-pixel runs.
const logo='or3cce660sfov1ov3v tr3ccv761uftvjsvjv vr3cdrnm3ncdhnepr0 vr3ethnm33cdg66oru qr37phnu33ftg66oru or33hvmu3vfpg7uor0 or33hvmu3vethnupr0 orv3hhme33cdvm6vjv opu3hhm633ccv66v3v'.split(' ')
const mark=[0xf00f,0xf81f,0xfc3f,0xfe7f,0xffff,0xffff,0xe7e7,0xe7e7,0xffff,0xfbdf,0xf18f,0xf00f]

export function night(c){
  c.save()
  c.scale(5,5)
  let seed=3261
  const rand=n=>{ seed=(seed*16807)%2147483647;return Math.floor(seed*n/2147483647) }
  function b(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function fade(start,end,stops){
    const grad=c.createLinearGradient(0,start,0,end)
    for(const [p,color] of stops)grad.addColorStop(p,color)
    b(0,start,320,end-start,grad)
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    b(x-r,y-r,r*2,r*2,g)
  }
  function spark(x,y,color){b(x-1,y,3,1,color);b(x,y-2,1,5,color)}
  function dots(x,y,w,h,n,color){
    for(let i=0;i<n;i++) b(x+rand(w),y+rand(h),1,1,color)
  }

  fade(0,127,[[0,'#080e27'],[.39,'#153968'],[.71,'#277c98'],[.87,'#86dbc8'],[1,'#feba92']])
  glow(213,43,90,'#5bffedb0')
  glow(216,39,44,'#beffdaa3')
  dots(0,0,320,89,170,'#c8fffaab')
  dots(0,0,320,55,100,'#d9f6ff69')
  for(const [x,y] of [[189,23],[277,28],[150,16],[248,10],[311,34],[172,59],[235,32]])spark(x,y,ivory)
  const moonX=215,moonY=42
  for(let i=-20;i<=20;i++){
    const hw=Math.floor(Math.sqrt(412-i*i))
    b(moonX-hw,moonY+i,hw*2+1,1,i>11?'#ffe7b2':'#fff4cf')
  }
  for(let i=0;i<14;i++) b(205+rand(18),30+rand(25),rand(5)+1,1,'#ffddab')
  for(let i=0;i<34;i++){
    const x=135+rand(162),y=52+rand(48)
    b(x,y,4+rand(29),1,i%5?'#9be3e682':'#feffcfad')
    if(i%3===0)b(x+5,y-1,10,1,'#87cee39c')
  }
  // A short falling star.
  for(let i=0;i<35;i++) b(158+i,41-Math.floor(i/2),1,1,i<18?'#ade7ff70':'#d2fff7')
  b(191,24,3,1,ivory)

  // Three depth layers of apartments, lit offices, and rooftop beacons.
  for(let layer=0;layer<3;layer++){
    const face=['#377b95','#175176','#0b294b'][layer]
    const shade=['#266686','#133d60','#091d39'][layer]
    for(let x=-8;x<320;){
      const w=7+rand(13),h=8+rand(34-layer*7)+((x>286||x<12)?rand(26):0)
      const y=129-h
      b(x,y,w,h,face); b(x+w-5,y,5,h,shade)
      b(x+2,y-2,Math.floor(w/2),2,shade)
      if(!rand(3)){
        b(x+3,y-9,1,8,shade)
        b(x+3,y-9,1,1,'#ff8157')
        glow(x+3,y-9,5,'#ff764d8a')
      }
      for(let i=x+2;i<x+w-3;i+=3)for(let j=y+2;j<127;j+=4){
        if(!rand(4)) b(i,j,1+rand(2),1+rand(2),['#ffd681','#72dad8','#f98954','#4da6bb','#4289ac'][rand(5)])
      }
      x+=w+rand(3)
    }
  }
  for(let i=0;i<18;i++) b(182+Math.floor(i/5),98-i,12-Math.floor(i/5)*2,1,'#16536d')
  b(187,68,2,17,'#26556c');b(188,62,1,10,'#164566')
  for(const y of [78,83,89,96])b(184-(y-78>>2),y,8+((y-78>>2)*2),1,'#ffe4a1')
  glow(188,62,6,'#ff5a30d8'); b(188,62,1,1,ivory)
  // Water with narrow bands of light under the shoreline.
  fade(125,400,[[0,'#1e4962'],[.19,'#103658'],[.56,'#0b2340'],[.91,dark],[1,'#051126']])
  for(let i=0;i<80;i++){
    const x=rand(320),y=125+rand(3)
    b(x,y,1+rand(4),1,['#86e4d2','#c4eeee','#ffb175','#1b6582'][rand(4)])
  }
  for(const [x,size,r,height,colors] of [
    [13,8,12,89,['#f09168','#ffc77b']],[42,9,11,166,['#72dad8','#5f95bc']],
    [292,13,22,129,['#fec68e','#ff6441']],[312,7,10,97,['#70e1d1','#42b3bf']],
    [265,18,27,195,['#fc7742','#ed4335','#ffcb63']],[87,10,16,80,['#f7c86b','#e96658']]
  ]){
    for(let j=0;j<height;j++){
      const y=j+127
      c.globalAlpha=.85*(1-j/height)
      b(x+rand(r)-r/2|0,y,1+rand(size),1,colors[rand(colors.length)])
    }
  }
  c.globalAlpha=1
  for(let i=0;i<1700;i++){
    const y=128+rand(236)
    c.globalAlpha=.8*(1-(y-128)/236)
    b(rand(320),y,1+rand(25),1,rand(5)?'#0c2440':'#207296')
  }
  c.globalAlpha=1
  // Low evening headlands and a telephone pole.
  b(218,125,102,8,'#09182b');b(206,132,114,5,dark); b(212,131,108,1,'#995056')
  b(0,127,63,3,dark)
  for(const [x,w] of [[0,57],[216,104]]){
    b(x,116,w,2,dark); b(x,121,w,1,dark)
    for(let k=x+2;k<x+w;k+=11)b(k,116,1,12,dark)
  }
  b(307,21,4,110,dark)
  b(297,33,23,2,dark);b(299,43,21,2,dark)
  for(const x of [299,304,314,318]){b(x,29,1,5,dark);b(x,30,2,2,dark)}
  for(let x=0;x<320;x++){
    b(x,Math.round(35-.0037*(x-295)**2),1,1,'#08172e')
    b(x,Math.round(33-.002*(x-306)**2),1,1,'#0a1c36')
    b(x,Math.round(43-.0066*(x-302)**2),1,1,'#0c2643')
  }
  // Glass booth. Backlight in the side pane goes from blue to scarlet at the sill.
  glow(260,81,65,'#ff603b64')
  glow(255,93,38,'#ffa8459c')
  b(227,127,59,5,'#4d1e32')
  b(228,52,56,78,'#200f25')
  b(228,51,56,1,'#ffb87a')
  b(227,53,55,13,'#ac2434');b(229,54,50,11,'#e54929')
  b(229,68,52,59,'#d73524')
  b(230,68,50,1,'#ff8452')
  b(228,68,13,59,'#761f33')
  b(230,55,10,9,'#7d1e38')
  for(let x=231;x<240;x+=3)b(x,56,1,7,'#ff7851')
  b(231,70,8,53,'#143959');b(231,70,8,22,'#3189a3')
  b(231,95,8,9,'#236d86')
  b(243,53,1,12,'#ff8654')
  b(245,54,33,10,'#a82334')
  b(246,55,31,8,'#ffdf89');b(247,56,29,6,'#fffad1')
  b(258,57,7,1,'#f05129');b(256,58,11,1,'#ec4425')
  b(255,59,4,2,'#d72c23');b(264,59,4,2,'#d72c23')
  b(227,65,57,2,'#701735');b(242,65,40,1,'#ff8850')
  b(244,69,34,53,'#822337')
  b(245,70,32,50,'#ff9a39')
  b(245,70,32,19,'#ffc45c');b(245,70,32,9,'#ffe288')
  b(248,70,26,2,'#fffbb2')
  b(245,118,32,2,'#fb5a20')
  // Receiver, cord and keypad silhouette.
  b(255,79,15,18,'#31112b');b(256,80,12,15,'#15334a')
  b(258,82,8,2,'#8fdfca')
  b(258,86,7,7,'#143c50')
  for(let y=86;y<=92;y+=3)for(let x=259;x<=265;x+=3)b(x,y,2,2,'#eeac75')
  b(253,79,4,4,'#120f24');b(250,81,4,12,'#121226');b(252,90,5,4,'#120f24')
  for(let i=0;i<13;i++)b(i+252,95+Math.round(10*Math.sin(i/12*Math.PI)),1,4,'#361a2c')
  b(243,96,36,3,'#8c2333');b(245,96,32,1,'#ff7850')
  b(230,105,10,1,'#e44828');b(230,122,10,1,'#e54929')
  b(241,67,1,61,'#ff9451');b(279,69,1,57,'#ff8040')
  b(244,123,34,3,'#bc2e29')
  b(227,128,57,1,'#ff5032')
  for(let k=0;k<19;k++)b(257+k,118-k,2,1,'#ffe191')
  for(let k=0;k<11;k++)b(265+k,115-k,1,1,'#fff3aa')
  for(let k=0;k<8;k++)b(231+k,85-k,1,1,'#8de2dc')
  glow(263,59,24,'#ff974b44')
  for(let i=0;i<124;i++){
    const x=rand(320),y=rand(159)
    b(x,y,1,2+rand(4),'#a1f7fb48')
  }
  // Keep the upper left readable without separating the title from the scene.
  const shadow=c.createLinearGradient(0,0,202,0)
  shadow.addColorStop(0,'#071329e8');shadow.addColorStop(.67,'#07132ab8');shadow.addColorStop(1,'#07132900')
  b(0,0,206,127,shadow)
  c.restore()
}

function code(c,grid,en){
  const {x,y,side}=POSTCARD
  const n=grid?.length
  const error=()=>{throw new Error(en?'Invalid QR code':'二维码数据不完整')}
  if(!Number.isInteger(n)||n<21||n>177||n%4!==1)error()
  const step=Math.floor(side/(n+8)), inset=Math.floor((side-step*n)/2)
  c.fillStyle=ivory
  c.fillRect(x-12,y-12,side+24,side+24)
  c.fillStyle='#fff9eb'
  c.fillRect(x,y,side,side)
  c.fillStyle='#09192b'
  for(let i=0;i<n;i++){
    if(grid[i]?.length!==n)error()
    for(let j=0;j<n;j++){
      const v=grid[i][j]
      if(v===1||v===true||v==='1')c.fillRect(x+inset+step*j,y+inset+step*i,step,step)
      else if(v!==0&&v!==false&&v!=='0')error()
    }
  }
}

export function drawPostcard(canvas,grid,{alias='',quote='',lang='zh',edition=null}={}){
  const en=lang==='en'
  canvas.width=POSTCARD.width;canvas.height=POSTCARD.height
  const c=canvas.getContext('2d')
  night(c)
  // Keep the in-game branding visible without using webfonts.
  function bits(rows,width,x,y,k,color){
    c.fillStyle=color
    for(let i=0;i<rows.length;i++)for(let j=0;j<width;j++){
      const on=width===16?rows[i]>>(15-j):parseInt(rows[i][Math.floor(j/5)],32)>>(4-j%5)
      if(on&1)c.fillRect(x+j*k,y+i*k,k,k)
    }
  }
  bits(mark,16,82,62,5,coral)
  bits(logo,90,184,69,5,ivory)
  function type(text,x,y,size,color,width,face=sans,weight=700,center=false){
    c.save()
    c.font=weight+' '+size+'px '+face
    c.fillStyle=color
    c.textBaseline='alphabetic'
    const m=c.measureText(text), k=Math.min(1,width/Math.max(1,m.width))
    c.translate(center?x-k*m.width/2:x, y+((m.actualBoundingBoxAscent??size*.8)-(m.actualBoundingBoxDescent??0))/2)
    c.scale(k,1)
    c.fillText(text,0,0)
    c.restore()
  }
  type('001',691,91,43,aqua,116,mono)
  const t=words(lang)
  if(edition){
    const q=edition.kind==='challenge',by=alias||t('匿名','匿名','Anonymous')
    const face=lang==='hk'?'"PingFang HK","Noto Sans CJK HK",sans-serif':sans
    const wash=c.createLinearGradient(0,0,1160,0)
    wash.addColorStop(0,'#041524e8');wash.addColorStop(.79,'#07192dd0');wash.addColorStop(.92,'#08162799');wash.addColorStop(1,'#08162700')
    c.fillStyle=wash;c.fillRect(0,157,1160,519)
    type(types(lang)[edition.kind],79,225,57,aqua,487,face)
    type(by,628,225,46,ivory,380,face,500)
    const title=q?edition.question:quote||(
      edition.kind==='moment'?t('想留住这几句。','想留住這幾句。','A moment to keep.'):
      edition.kind==='film'?t('故事还没有结束。','故事還沒有結束。','The story goes on.'):
      t('给你留了一封信。','給你留了一封信。','I left you a letter.'))
    const chars=Array.from(title)
    const threshold=en?27:12
    const rows=[]
    let remaining=chars.slice()
    while(remaining.length>threshold&&rows.length<2){
      let i=Math.ceil(remaining.length/Math.min(3-rows.length,Math.ceil(remaining.length/threshold)))
      if(!en && !rows.length && remaining.indexOf('，')>=3 && Math.abs(remaining.indexOf('，')-i)<=3)i=remaining.indexOf('，')+1
      if(en){const cut=remaining.slice(0,i+1).lastIndexOf(' ');if(cut>=i*.5)i=cut}
      if('，。？！、.!?,’”'.includes(remaining[i]))i++
      rows.push(remaining.splice(0,i).join('').trim())
    }
    rows.push(remaining.join('').trim())
    const lineH=rows.length===3?72:92
    rows.forEach((row,i)=>type(row,79,(q?379:430)+lineH*(i-(rows.length-1)/2),rows.length===3?60:78,ivory,951,en?'Georgia,"Liberation Serif",serif':lang==='hk'?'"Noto Serif CJK HK","Songti TC",serif':serif))
    if(q){
      type('A    '+edition.a,80,545,52,'#ffa578',974,face,600)
      type('B    '+edition.b,80,627,52,aqua,974,face,600)
    }else if(quote)type(t('虚构故事','虛構故事','Fiction'),80,601,36,'#a2d3d7',780,face,500)
  }else if(en){
    type('OTHERLINE',77,245,135,ivory,852,'Georgia,"Liberation Serif",serif')
    type('A LETTER FROM ANOTHER YEAR',85,357,42,aqua,807,mono)
  }else{
    type('异时来电',73,249,157,ivory,738,serif)
    type('O T H E R L I N E',84,380,46,aqua,686,mono)
  }
  if(!edition){
  const by=String(alias).replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/g,'').trim()||(en?'Someone':'有人')
  const from=en?by+' left you a story.':by+(alias?' ':'')+'给你留了一封信。'
  c.save()
  c.shadowColor='#051126'
  c.shadowBlur=10
  c.shadowOffsetY=3
  type(from,84,quote?470:498,quote?54:59,ivory,825,sans)
  if(quote)type(quote,84,549,47,'#ffe1b0',842,en?'Georgia,"Liberation Serif",serif':serif,500)
  c.restore()
  }
  code(c,grid,en)
  const face=lang==='hk'?'"PingFang HK","Noto Sans CJK HK",sans-serif':sans
  type(t('把原图发给 AI，说「拆信」','把原圖傳給 AI，說「拆信」','Send the original to AI with “Open letter”'),800,1802,62,ivory,1450,face,700,true)
  const menu=edition?.kind==='challenge'?
    t('/2 换我来选     /3 找角色聊     /5 开新局','/2 換我來選     /3 找角色聊     /5 開新局','/2  Choose     /3  Talk     /5  Play'):
    t('/1 读信    /2 换我来选    /3 找角色聊    /5 开新局','/1 讀信    /2 換我來選    /3 找角色聊    /5 開新局','/1  Read     /2  Choose     /3  Talk     /5  Play')
  type(menu,800,1886,45,aqua,1450,face,700,true)
  type('OTHERLINE    /    MA1: Base32 → zlib → UTF-8',800,1955,33,'#9cb4c3',1410,mono,400,true)
  return canvas
}
