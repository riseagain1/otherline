// The film and the editor share one renderer. Paint a harbour in depth, then
// travel through it with separate camera moves for the two ends of the call.
import {director} from './director.js?v=26.0'
import {endFrame} from './launcher.js?v=26.0'
const W=720,H=1280
import {FPS} from './movie.js?v=26.0'
import {words} from './formats.js?v=26.0'
import {wrap} from './keepsake.js?v=26.0'

const cream='#ffefd3',coral='#ff9160',ice='#93e4d7'
const mono='Menlo,Consolas,"Liberation Mono",monospace'
function pencil(c){
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const path=(color,coords)=>{
    c.fillStyle=color;c.beginPath();c.moveTo(...coords[0])
    for(const xy of coords.slice(1))c.lineTo(...xy)
    c.fill()
  }
  const line=(color,w,x,y,x2,y2)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()
  }
  const orb=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
  }
  const glow=(x,y,r,color)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    rect(x-r,y-r,2*r,2*r,g)
  }
  const wash=(y,end,...colors)=>{
    const g=c.createLinearGradient(0,y,0,end)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    rect(-10,y,c.canvas.width+20,end-y,g)
  }
  return {rect,path,line,orb,glow,wash}
}
function layer(width,height,paint){
  const board=document.createElement('canvas')
  board.width=width;board.height=height
  const c=board.getContext('2d')
  paint(c,pencil(c))
  return board
}
function harbour(warm){
  return layer(1120,1320,(c,{rect,wash,orb,line,glow,path})=>{
    let seed=432
    function rand(n){seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
    const gold=warm?'#ff8752':'#70eee3',light=warm?'#ffa46c':'#b0fcf6'
    wash(0,650,'#051128',warm?'#463152':'#104365',warm?'#cc6050':'#328687',warm?'#ffbb68':'#d9b7a4')
    glow(396,322,350,gold+'95')
    glow(404,317,184,light+'97')
    for(let i=0;i<260;i++)rect(rand(1120),rand(383),rand(3)+1,rand(2)+1,'#a1ecfc65')
    orb(402,314,92,'#ffeed0')
    glow(399,318,142,'#fff5d694')
    for(let i=0;i<44;i++){
      const x=321+rand(147),y=265+rand(95)
      if(Math.hypot(x-402,y-314)<73)rect(x,y,rand(31),1+rand(6),'#fac7904a')
    }
    for(let i=0;i<96;i++){
      const x=rand(1100)-90,y=164+rand(291)
      rect(x,y,rand(150)+7,1+rand(4),i%2?'#ffb57825':'#8ccbea25')
    }
    for(let i=0;i<18;i++){
      const x=rand(900),y=350+rand(100)
      rect(x,y,rand(150),1+rand(5),light+'4f')
    }
    // The silhouette of the hills beyond the last row of flats.
    path('#182b445a',[[0,470],[55,405],[122,449],[208,415],[375,483],[498,434],[604,453],[833,351],[911,403],[1120,375],[1120,620],[0,620]])
    for(let j=0;j<3;j++){
      const face=['#2540648a','#19364f','#09263c'][j]
      for(let x=-25;x<1120;){
        const w=16+rand(47),h=37+rand(178-j*38)+Math.max(0,170-Math.abs(x-875))*.34
        const y=583-h+j*17
        rect(x,y,w,660-y,face);rect(x+w*.75,y,w*.25,660-y,'#040e2452')
        rect(x+4,y-8,w*.6,9,face)
        if(rand(7)===1){
          line(face,3,x+13,y,x+13,y-52)
          orb(x+13,y-52,2,'#ff9165');glow(x+13,y-52,11,'#ff6336cb')
        }
        for(let a=4;a<w-7;a+=7)for(let v=y+9;v<608;v+=10){
          if(rand(4)===1)rect(x+a,v,3+rand(2),4,[gold+'b3','#ffd696df','#9cc7cd84','#ff7851a8'][rand(4)])
        }
        x+=w+rand(8)
      }
      if(j!==2)wash(360+j*55,620,gold+'00',gold+'47')
    }
    for(let i=0;i<130;i++){
      const x=rand(1120),y=612-rand(10)
      const col=rand(3)?'#ff9863':'#71efee'
      glow(x,y,13,col+'61');rect(x,y,3,3,'#ffe3a5')
    }
    // A second image of the waterfront, broken up by the wakes on the water.
    c.save();c.translate(0,620);c.scale(1,-1.45);c.globalAlpha=.63
    c.drawImage(c.canvas,0,0,1120,620,0,-620,1120,620)
    c.restore()
    wash(620,1320,'#05203732','#09243dde','#041428','#060f1b')
    for(let i=0;i<1350;i++){
      const x=rand(1120),y=620+rand(390)
      rect(x,y,3+rand(36),1+rand(3),i%4?'#05162c75':'#5da4a33d')
    }
    for(let i=0;i<145;i++){
      const y=rand(213)
      rect(386+rand(74+y)-y*.5,620+y,rand(63),1+rand(4),rand(3)?'#ffe2ad58':light+'5a')
    }
    path('#041622',[[0,816],[1120,610],[1120,1320],[0,1320]])
    line('#659393',3,0,815,1120,609)
    for(let i=0;i<175;i++){
      const x=rand(1120)
      rect(x,830-.18*x+rand(295),rand(93),rand(4)+1,i%3?'#13405160':'#ec765032')
    }
    for(const x of [78,130,239,835,873,1100]){
      const y=814-.18*x
      line('#06121d',9,x,y,x,y-110)
      line('#93adb4',2,x-5,y-37,x-5,y-110)
    }
    for(const y of [704,746])line('#07131d',6,0,y,1120,y-206)
    line('#a2d4d98e',1,0,700,1120,494)
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(395+i*30,-24);c.quadraticCurveTo(709,215+i*36,1120,256+i*22)
      c.strokeStyle='#020e1dc9';c.lineWidth=2+i;c.stroke()
    }
    glow(792,680,162,'#ff6e337f')
    for(let i=0;i<170;i++)rect(647+rand(200),710+rand(235),rand(65),rand(4)+1,'#ff74413a')
  })
}
function booth(){
  return layer(440,620,(c,{rect,glow,line,orb,path})=>{
    // Red enamel, right-hand return, glass panels and the lit telephone.
    const bars='#e75129',shadow='#3a1224',edge='#ff9454',brass='#ffc576'
    glow(215,107,170,'#ff80305b')
    path('#4d1420',[[79,65],[148,48],[359,60],[359,529],[73,553]])
    path('#8a281e',[[79,65],[292,77],[292,541],[79,555]])
    path('#882923',[[291,77],[362,58],[362,522],[291,541]])
    path('#ff7c35',[[69,65],[138,42],[370,55],[294,82]])
    path('#9b2b21',[[68,65],[295,79],[294,96],[67,83]])
    path('#451325',[[296,79],[370,55],[370,70],[294,96]])
    line(edge,4,70,65,293,79)
    rect(89,98,182,425,shadow)
    rect(100,109,161,57,brass);rect(103,114,155,47,'#ffe8a4')
    for(let i=0;i<3;i++){
      c.beginPath();c.arc(181,151,11+i*8,3.6,5.82);c.strokeStyle='#ea632d';c.lineWidth=4;c.stroke()
    }
    orb(181,151,4,'#e24e29')
    path('#113e4e',[[308,175],[348,163],[348,476],[308,489]])
    path('#dc7944',[[308,119],[348,105],[348,146],[308,158]])
    rect(96,180,166,303,'#184553')
    const glass=c.createLinearGradient(0,180,0,480)
    glass.addColorStop(0,'#ffcc86');glass.addColorStop(.47,'#bd6847');glass.addColorStop(1,'#193042')
    rect(105,184,149,286,glass)
    rect(110,187,139,9,'#fff5bf')
    rect(130,224,100,150,'#59312d');rect(126,219,100,149,'#092334')
    rect(148,226,68,130,'#245364');rect(155,238,53,23,'#9be2cb')
    rect(162,244,38,5,'#345b5d')
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)
      rect(158+j*17,275+i*17,12,10,i===3&&j===2?'#ff784a':'#efc574')
    rect(118,229,25,112,'#161327')
    rect(113,224,31,32,'#071423');rect(113,318,31,32,'#071423')
    c.beginPath();c.moveTo(129,348);c.bezierCurveTo(136,432,180,429,186,369)
    c.strokeStyle='#061220';c.lineWidth=7;c.stroke()
    path('#fffccc38',[[105,402],[255,216],[255,252],[105,438]])
    line('#fff8bb74',3,108,445,252,267)
    line('#571220',18,95,441,259,441);line(edge,4,95,436,260,436)
    line(shadow,12,308,424,351,412)
    rect(78,96,15,450,bars);rect(265,94,21,443,bars)
    line(edge,3,79,94,79,538);line('#ffae60',4,265,96,265,530)
    line('#f06a33',3,292,95,292,528)
    rect(78,489,210,36,'#c74327')
    rect(94,496,168,21,'#8e241c')
    path('#230f1d',[[61,546],[297,536],[370,514],[370,536],[296,566],[61,570]])
    line('#f96f39',4,61,544,297,535)
    glow(183,152,119,'#ffd37f7c')
    glow(77,182,66,'#ff793c58')
  })
}
function paintText(c,shot,i,plan,fonts,rows,size,phase){
  const {line,rect,orb}=pencil(c)
  const {sans,serif}=fonts
  const accent=shot.mine?coral:ice
  const font=(face,k,b=500)=>b+' '+k+'px '+face
  function print(s,x,y,f,col,max,align='left'){
    c.font=f;c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,max)
  }
  // No synthetic timestamps or dialogue. Speaker labels carry the original clock.
  const centered=shot.coda
  const left=68,mid=360
  const lead=Math.round(size*1.44)
  const top=884-Math.min(106,(rows.length-1)*lead/2)
  c.save()
  c.translate(0,11*(1-phase))
  c.globalAlpha=phase
  if(shot.mine){
    // The player's reply stays on the right, just as in the game.
    const f=font(sans,size)
    c.font=f
    const max=Math.max(...rows.map(s=>c.measureText(s).width))
    const width=Math.min(max+66,612)
    const y=top-size*.72-17
    const x=656-width
    const color=c.createLinearGradient(x,y,656,y+rows.length*lead+34)
    color.addColorStop(0,'#2b4445');color.addColorStop(1,'#1f393d')
    c.beginPath();c.roundRect(x,y,width,rows.length*lead+34,33)
    c.fillStyle=color;c.fill()
    c.lineWidth=1.5;c.strokeStyle='#8bd1ce39';c.stroke()
    print(shot.speaker,629,y-38,font(sans,29,600),accent,530,'right')
    orb(650,y-38,5,accent)
    rows.forEach((s,n)=>print(s,x+33,top+n*lead,f,cream,546))
  }else{
    if(!centered){
      const y=top-82
      orb(left+6,y,5,accent)
      print(shot.speaker,left+29,y,font(sans,29,600),accent,543)
    }else{
      line('#f3ab7955',2,mid-59,top-78,mid+59,top-78)
      orb(mid,top-78,5,coral)
    }
    c.shadowColor='#040915';c.shadowBlur=6
    rows.forEach((line,n)=>print(line,centered?mid:left,top+n*lead,
      font(centered?serif:sans,size,centered?700:500),cream,582,centered?'center':'left'))
  }
  c.restore()
  const t=words(plan.lang)
  print('O T H E R L I N E',95,101,font(mono,19,700),cream,358)
  rect(63,89,4,23,coral);rect(71,94,4,13,coral);rect(55,94,4,13,coral)
  if(plan.title)print(plan.title,654,101,font(sans,22,700),cream,297,'right')
  else print(String(i+1).padStart(2,'0')+' / '+String(plan.shots.length).padStart(2,'0'),654,101,font(mono,21),cream,150,'right')
  line('#83bfc743',1,66,1101,654,1101)
  if(plan.credit)print(plan.credit,66,1143,font(sans,23,600),cream,300)
  print(t('虚构故事节选','虛構故事節錄','Fictional excerpt'),654,1143,font(sans,21),'#9dbabd',268,'right')
}
function harbourScene(plan){
  const t=words(plan.lang)
  const fonts={
    sans:t('"PingFang SC","Noto Sans CJK SC"','"PingFang HK","Noto Sans CJK HK"','"Helvetica Neue",Arial')+',sans-serif',
    serif:t('"Songti SC","Noto Serif CJK SC"','"Songti TC","Noto Serif CJK HK"','Georgia,"Liberation Serif"')+',serif'
  }
  const metrics=document.createElement('canvas').getContext('2d')
  let start=0
  const shots=plan.shots.map((s,i)=>{
    let size=plan.lang==='en'?60:62,rows
    for(;size>=34;size-=2){
      metrics.font=(s.coda?'700 ':'500 ')+size+'px '+(s.coda?fonts.serif:fonts.sans)
      rows=wrap(metrics,s.text,s.mine?546:580)
      if(rows.length<=4&&rows.length*size*1.44<=277)break
    }
    if(size<34)throw Error(t('请把较长的句子分行。','請將較長的句子分行。','Split longer lines to fit the screen.'))
    if(plan.lang!=='en'&&rows.length>1&&rows.at(-1).length<4){
      // Balance the last two lines, keeping punctuation with the preceding word.
      const raw=rows.slice(-2).join('')
      const balanced=wrap(metrics,raw,Math.min(546,metrics.measureText(raw).width*.6))
      if(s.text.includes(raw)&&balanced.length===2&&balanced[1].length>rows.at(-1).length)rows.splice(-2,2,...balanced)
    }
    const previous=plan.shots[i-1]
    if(!previous||s.cut||s.mine!==previous.mine||s.coda!==previous.coda)start=s.first
    return {...s,rows,size,start}
  })
  const blue=harbour(false)
  const sunset=shots.some(s=>s.part>0||s.coda)?harbour(true):blue
  const phone=booth()
  const total=plan.frames
  const matte=layer(W,H,(c,{wash})=>{
    wash(0,212,'#0211269c','#071b3300')
    wash(496,H,'#07172a00','#041423c9','#061729','#051421','#030f1f')
  })
  function draw(canvas,frame){
    const f=Math.min(total-1,Math.max(0,Math.floor(frame))),time=f/FPS
    const i=shots.findIndex(s=>s.end>f)
    const s=shots[i]
    const c=canvas.getContext('2d',{alpha:false})
    const {rect,glow,line}=pencil(c)
    const age=f-s.first
    {
      const wide=s.mine||s.coda,back=(s.part%2||s.coda)?sunset:blue
      const push=(wide ? .035 : .078)*Math.min(1,(f-s.start)/(FPS*6))
      const drift=Math.sin(time*.52)*7
      c.save()
      c.translate(360,420);c.scale(1+push,1+push);c.translate(-360,-420)
      const x=(wide?-175:-316)+drift
      c.drawImage(back,x,0)
      // Scattered moving peaks, kept on the water plane, behind the box.
      for(let j=0;j<61;j++){
        const y=(j*47)%157,u=1+y/132
        rect(x+391+Math.sin(j*26+time*.7)*73*u,621+y,5+26*u,1+y/104,
          'rgba(255,221,167,'+(.12+.11*Math.sin(time*1.7+j))+')')
      }
      const size=wide?344:554,anchor=wide?544:425
      c.drawImage(phone,anchor-size/2+drift*1.7,wide?243:46,size,size*620/440)
      glow(anchor-27+drift*1.7,wide?358:223,wide?92:137,'#ffc27529')
      c.restore()
      // Fine rain, two velocities and different focus distances.
      for(let n=0;n<94;n++){
        const y=(n*139+time*(n%3?364:618))%889-60
        const x=(n*237+W-y*.17)%W
        line(n%3?'#b6d8e034':'#ffeed755',n%3?1:1.6,x,y,x-1.7,y+11)
      }
    }
    c.drawImage(matte,0,0)
    if(i&&age<7)rect(0,0,W,H,'rgba(10,22,39,'+(1-age/7)*(s.cut ? .68 : .29)+')')
    if(s.cut&&i&&age<9)glow(473,298,447,'#ff8a5144')
    paintText(c,s,i,plan,fonts,s.rows,s.size,i?Math.min(1,.82+age/18):1)
    line(s.mine?coral:ice,3,66,1101,66+588*(f+1)/total,1101)
    return i
  }
  return {draw,frames:total,dispose(){
    for(const c of new Set([blue,sunset,phone,matte]))if(c)c.width=c.height=0
  }}
}

export function makeScene(plan,mode='harbour'){
  const classic=mode==='harbour'?harbourScene({...plan,shots:plan.shots.filter(s=>!s.launcher),frames:plan.storyFrames}):null
  const unit=classic?null:director(plan,mode)
  const pass=endFrame(plan.lang)
  return {
    frames:plan.frames,
    draw(canvas,frame){
      const f=Math.max(0,Math.min(plan.frames-1,Math.floor(frame)))
      const i=plan.shots.findIndex(s=>s.end>f)
      const c=canvas.getContext('2d',{alpha:false})
      if(plan.shots[i].launcher)pass.draw(c)
      else if(classic){
        c.save()
        try{c.scale(1.5,1.5);classic.draw(canvas,f)}finally{c.restore()}
      }else unit.draw(c,f,i)
      return i
    },
    dispose(){pass.dispose();unit?.dispose();classic?.dispose()}
  }
}
