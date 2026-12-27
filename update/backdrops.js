// Visual themes for public excerpts. Nothing in an illustration is imported
// from the player's device. Derive all movement from the frame clock.
export function backdrop(mode){
  if(!['pixel','comic','rail'].includes(mode))throw Error('Unknown scene')
  let seed=761, c
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const ambience=Array.from({length:132},()=>[rand(),rand(),rand()])
  const {cos,sin,PI}=Math
  function rect(x,y,w,h,col,r=0){
    c.fillStyle=col
    if(r){c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
    else c.fillRect(x,y,w,h)
  }
  function path(col,...v){
    c.fillStyle=col;c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1])
    c.closePath();c.fill()
  }
  function orb(x,y,r,col){c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()}
  function glow(x,y,r,col){
    const light=c.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,col);light.addColorStop(1,col.slice(0,7)+'00')
    rect(x-r,y-r,r*2,r*2,light)
  }
  function sky(a,b,...values){
    const g=c.createLinearGradient(0,a,0,b)
    values.forEach((v,i)=>g.addColorStop(i/(values.length-1),v))
    return g
  }
  function star(x,y,r){
    path('#ffefac',x-r,y,x-2,y-2,x,y-r*1.35,x+2,y-2,x+r,y,x+2,y+2,x,y+r*1.35,x-2,y+2)
  }
  const boards=[]
  function layer(w,h,paint){
    const node=document.createElement('canvas')
    node.width=w;node.height=h;boards.push(node)
    c=node.getContext('2d')
    paint()
    return node
  }
  const arcade=mode==='comic',rail=mode==='rail'
  const back=layer(880,850,()=>{
    if(arcade){
      rect(0,0,880,850,sky(0,870,'#101935','#702f3d','#eb4a26'))
      for(let j=0;j<32;j++){
        const a=j*PI/16,b=a+.092
        path('#ff7b412e',440,440,440+800*cos(a),440+800*sin(a),440+800*cos(b),440+800*sin(b))
      }
      for(let j=0;j<72;j++)for(let i=0;i<76;i++)orb(i*12+j%2*6,j*12,1+j/28,'#0b0b203c')
      return
    }
    rect(0,0,880,850,rail?sky(0,640,'#061426','#1e5563','#ffbc71'):sky(0,560,'#081033','#093a6e','#656dba','#ffb880'))
    for(let i=0;i<800;i++)orb(rand()*880,rand()*510,.5+rand(),'#f2faff87')
    if(!rail){
      glow(306,237,213,'#98fcffac');orb(306,237,77,'#f8ffde')
      for(let j=0;j<120;j++){
        const a=rand()*PI*2,r=rand()**.5*71
        orb(306+r*sin(a),237+r*cos(a),2+rand()*5,'#a0aada27')
      }
      for(const [x,y] of [[61,247],[752,148],[640,389],[116,396]]){
        for(let i=0;i<38;i++){
          const u=x+(rand()-.5)*226,v=y+rand()*79+(u-x)**2*.004,r=19+42*rand()
          orb(u,v,r,sky(v-r,v+r,'#ffceb8','#796db2','#17295b'))
        }
      }
    }
    for(let x=0;x<880;){
      const h=rand()**3*129+30,w=15+rand()*32
      rect(x,585-h,w,h+1,'#162341');rect(x+6,577-h,7,10,'#182640')
      for(let i=x+3;i<x+w-1;i+=6)for(let j=592-h;j<585;j+=7)
        if(rand()>.45)rect(i,j,3,4,rand()>.5?'#b3eff8a3':'#ffd481cc')
      x+=w-1
    }
    rect(0,585,880,270,sky(585,830,'#ab5970','#162031','#030d1b'))
    for(let i=0;i<3600;i++)rect(rand()*880,586+rand()*252,1+rand()*18,2,rand()>.5?'#fdb67744':'#040b2487')
    if(rail){
      for(let i=0;i<8;i++)rect(0,585+i*5,880,3,'#16253a')
      for(let x=0;x<880;x+=97){
        rect(x,246,6,354,'#0c1a2f')
        rect(x-8,271,21,4,'#0c1a2f')
      }
      rect(0,272,880,3,'#111c2b');rect(0,297,880,2,'#111c2b')
      rect(0,620,880,8,'#ffc874')
    }
  })
  const carriage=rail?layer(620,255,()=>{
    rect(0,0,620,255,sky(0,255,'#0b1d33','#748884','#203449','#617b80','#111a31'),9)
    rect(0,161,620,23,'#ad3529');rect(0,25,620,7,'#dc4737')
    for(let x=10;x<620;x+=124){
      rect(x,44,104,102,'#0c1a30',12);rect(x+5,49,94,92,sky(48,141,'#fffad7','#ff9747'),8)
      rect(x+12,62,79,5,'#fffde5');rect(x+15,82,67,39,'#855540')
      for(let i=0;i<2;i++){
        const u=x+26+i*54,y=107+rand()*12
        orb(u,y,12,'#372838');rect(u-18,y+10,36,131-y,'#372838',4)
      }
      if(x<120||x>500){
        rect(x-2,34,2,190,'#0b1831');rect(x+50,34,6,190,'#102232');rect(x+105,34,2,190,'#091a2d')
      }
    }
  }):null
  const base='#100f23',colors=['#6ff1d1','#ffc34e','#ff836b']
  function cabinet(x,y,scale,i,active,t){
    c.save();c.translate(x,y);c.scale(scale,scale)
    c.rotate(.071*sin(i*3+t*2))
    const col=colors[i]
    rect(-119,-92,238,186,base,25)
    rect(-112,-85,224,172,sky(-85,87,col,'#ffeacf',col,'#6a3d52'),22)
    rect(-101,-74,202,132,base,20)
    rect(-95,-68,190,120,sky(-65,50,'#333551','#101627'),20)
    path('#ffffff20',-86,-61,12,-61,-62,44,-86,44)
    for(let y=-58;y<40;y+=6)rect(-82,y,164,2,'#0000004b')
    const blink=(t*1.7+i)%5<.14
    for(const a of [-40,40]){
      if(i===2)rect(a-33,-43,66,60,'#020612',12)
      const h=blink?5:active?36:17
      rect(a-9,-h/2-15,18,h,col,3)
      glow(a,-14,33,col+'2e')
    }
    rect(-14,21,28,active&&sin(26*t)>.2?18:4,col,3)
    orb(81,73,8,base);orb(81,73,5,col)
    for(let n=0;n<7;n++)rect(-90+n*10,65,5,11,base)
    if(!i){path(col,-11,-89,-32,-137,-4,-89);orb(-31,-140,14,col)}
    if(i===1){rect(-99,-121,151,51,'#df462b',19);rect(-99,-91,198,19,'#ffb336',7)}
    c.restore()
  }
  function paint(context,time,shot,index,shots){
    c=context
    const age=time-shot.first/24, pan=22*sin(time*.35)+(shot.mine?19:-16)
    c.fillStyle='#061323';c.fillRect(0,0,720,1280)
    c.save()
    c.drawImage(back,-80+(arcade?0:pan),0)
    if(arcade){
      const cast=Array.from(new Set(shots.filter(s=>!s.mine&&s.name).map(s=>s.name)))
      const active=shot.mine?0:1+Math.max(0,cast.indexOf(shot.name))%2
      for(let j=0;j<18;j++)star(360+290*sin(j*5),388+217*cos(j*5),8+sin(time*5+j)*5)
      const actors=cast.length>1?[1,0,2]:[1,0]
      actors.forEach((i,j)=>{
        const x=actors.length===3?147+j*213:198+j*324
        const pulse=1+.16*Math.sin(age*17)*Math.exp(-age*6)
        cabinet(x,i===active?386-19*Math.abs(sin(time*5)):477,
          (i===active?1.04*pulse:.66)*(actors.length===2?1.23:1),i,i===active,time)
      })
    }else if(rail){
      const reverse=shot.part%2
      const x=-((time*(reverse?186:-211)+65000)%629)
      for(let j=0;j<3;j++){
        const u=x+j*629
        c.drawImage(carriage,u,335)
        for(let k=0;k<5;k++)glow(u+65+124*k,424,93,'#ffad5637')
      }
      path('#061426',0,0,720,0,720,149,0,267)
      path('#eb9846',0,262,720,144,720,147,0,265)
      path('#ffedb0',62,206,370,158,370,172,62,220)
      glow(220,186,194,'#fff3ab50')
      const x0=reverse?66:649
      rect(x0,119,42,540,'#0d1729');rect(x0+42,168,4,473,'#d98a59')
      rect(x0+7,285,28,113,'#ffd594');rect(x0+7,285,28,31,'#d24024')
      for(const [a,b,r] of ambience){
        const y=(b*905+(402+r*739)*time)%905
        const x=a*810-y*.13
        path('#ccfdff65',x,y,x+1,y,x-4,y+24*r+7)
      }
    }else{
      for(const [a,b,r] of ambience){
        if(r>.75)star(a*720,148+b*290,2+3*sin(time*3+b*24))
        rect(a*720+sin(33*b+time)*7,588+b*91,r*21,1.6,'#fcc58492')
      }
      const u=790-(time*173)%1080,v=113+(790-u)*.43
      path('#cff6ff92',u,v-3,u+257,v-111,u,v+2);star(u,v,9);glow(u,v,37,'#d4eeff87')
      rect(0,636,720,69,'#17203d');rect(0,635,720,4,'#f28e7c')
      const x=481+pan
      glow(x,430,190,'#ff8f628a');rect(x-69,378,138,261,'#951932')
      rect(x-63,383,126,247,'#f15039');rect(x-55,389,110,29,'#ffeca2')
      rect(x-54,428,107,192,sky(428,622,'#ffe98f','#f4662f','#712439'))
      rect(x-75,370,150,13,'#ac2330');rect(x-63,362,126,11,'#ff7849')
      rect(x-38,468,37,63,'#171b33');rect(x-33,473,27,15,'#ffbe79')
      for(let n=0;n<3;n++)rect(x-54,470+49*n,108,5,'#951f2e')
      for(let n=0;n<2;n++)rect(x-21+37*n,429,7,194,'#941d31')
      const p=97+time*245/(shots.at(-1).end/24)
      const step=Math.floor(time*7)%2*7
      rect(p,554,41,12,'#ff6341');rect(p+5,566,41,7,'#ef4131')
      rect(p,573,39,19,'#fbc185');rect(p+28,574,5,7,'#0b1832')
      rect(p-3,592,42,30,'#d44128');rect(p-6,597,19,20,'#a4222a')
      rect(p-step,622,13,13,base);rect(p+22+step,622,13,13,base)
      glow(x,402,91,'#ffde7f61')
    }
    c.restore()
  }
  return {paint,dispose(){for(const b of boards)b.width=b.height=0}}
}
