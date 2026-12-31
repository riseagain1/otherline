// A keepsake is legible on its own. No hidden fields, private state, QR or network requests.
// All quote/body lines are measured before painting. Overlong text never gets silently cropped.
import {night} from './postcard.js?v=27.1'
import {types,words} from './formats.js?v=27.1'
const ink='#132f34',cream='#faf3e0',red='#b73c27',teal='#167669',mint='#8edac3'
const W=1440,H=1800,L=96,R=W-L,M=720
const mono='"SFMono-Regular",Menlo,Consolas,"Liberation Mono",monospace'
const glyphs=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null
const units=s=>glyphs?Array.from(glyphs.segment(s),x=>x.segment):Array.from(s)
const western=/^[\p{L}\p{N}'’-]$/u
const close=/^[，。？！：；、）】”’」』—….,?!:;%)]$/
export function wrap(c,text,width) {
  const rows=[]
  for(const raw of text.split('\n')){
    if(!raw){rows.push('');continue}
    const parts=units(raw)
    while(parts.length){
      let l=1,r=parts.length
      while(l<r){
        const n=Math.ceil((l+r)/2)
        if(c.measureText(parts.slice(0,n).join('')).width>width)r=n-1
        else l=n
      }
      let cut=l
      if(cut<parts.length){
        const westernWord=x=>x&&x.codePointAt(0)<512&&western.test(x)
        if(westernWord(parts[cut-1])&&westernWord(parts[cut])){
          let back=cut
          while(back>0&&westernWord(parts[back-1]))back--
          if(back>0)cut=back
        }
        while(cut>1&&(close.test(parts[cut])||/^[（【“「『(]$/.test(parts[cut-1])))cut--
        if(parts.length-cut<6&&westernWord(parts[cut])){
          let back=cut
          while(back>0&&parts[back-1]===' ')back--
          while(back>0&&westernWord(parts[back-1]))back--
          if(back>0)cut=back
        }
      }
      rows.push(parts.splice(0,cut).join('').trimEnd())
      while(parts[0]===' ')parts.shift()
      if(rows.length>160)throw RangeError('Reading length')
    }
  }
  return rows
}
function palette(c,lang){
  const t=words(lang),en=lang==='en'
  const sans=t('"PingFang SC","Noto Sans CJK SC","Microsoft YaHei"','"PingFang HK","Noto Sans CJK HK","Microsoft JhengHei"','"Helvetica Neue",Arial,"Liberation Sans"')+',sans-serif'
  const serif=t('"Songti SC","Noto Serif CJK SC","STSong"','"Songti TC","Noto Serif CJK HK","PMingLiU"','Georgia,"Liberation Serif"')+',serif'
  function font(size,weight=400,face=sans){c.font=weight+' '+size+'px '+face}
  function text(s,x,y,size,color,width,weight=400,face=sans,align='left'){
    font(size,weight,face)
    c.fillStyle=color;c.textBaseline='middle';c.textAlign=align
    c.fillText(s,x,y,width)
  }
  function rect(x,y,w,h,color,r=0){
    c.fillStyle=color
    if(!r)return c.fillRect(x,y,w,h)
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function dot(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  function line(x,y,x2,y2,col,w=2){
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  function masthead(label,dark=false){
    const foreground=dark?cream:ink,accent=dark?'#ff8463':red
    c.save();c.lineCap='round';c.lineWidth=5
    dot(L+43,98,8,accent)
    for(const r of [23,40])for(const side of [0,Math.PI]){
      c.beginPath();c.arc(L+43,98,r,side-.88,side+.88);c.strokeStyle=accent;c.stroke()
    }
    c.restore()
    text('O T H E R L I N E',L+116,99,41,foreground,495,700,mono)
    text(label,R,97,40,foreground,550,500,sans,'right')
    line(L,181,R,181,dark?'#9fd8c758':'#314b4257')
  }
  return {c,t,en,sans,serif,font,text,rect,dot,line,masthead}
}
function localCredit(d){return d.alias||words(d.lang)('匿名','匿名','Anonymous')}
function paper(p,h){
  const {c,rect}=p
  const g=c.createLinearGradient(0,0,W,h)
  g.addColorStop(0,'#fdf9ea');g.addColorStop(.7,'#f8f0df');g.addColorStop(1,'#eee2cd')
  rect(0,0,W,h,g)
  let s=4135
  for(let i=0;i<60000;i++){
    s=s*16807%2147483647;const x=s%W
    s=s*16807%2147483647;const y=s%h
    rect(x,y,2,2,i%2?'#6452330b':'#fff8da48')
  }
}
function vista(p,y,base){
  const {c,rect}=p
  c.save();c.beginPath();c.rect(0,y,W,2200);c.clip();c.translate(0,y);c.scale(.9,.9);night(c);c.restore()
  const g=c.createLinearGradient(0,y,0,y+155)
  g.addColorStop(0,base);g.addColorStop(1,base+'00')
  rect(0,y,W,155,g)
}
function splitDialog(body){
  const blocks=[]
  for(const line of body.split('\n')){
    if(!line.trim())continue
    const row=/^(.{1,45}?)(?:：|:(?!\d))\s*(.*)$/.exec(line)
    if(row){
      const name=row[1].trim(),mine=/^(我|me|i|you)(?:\s*[·•]\s*\d\d?:\d\d)?$/i.test(name)
      if(blocks.at(-1)?.name===name&&!mine){blocks.at(-1).lines.push(row[2]);continue}
      blocks.push({name,mine,lines:[row[2]]})
    }else if(blocks.length)blocks.at(-1).lines.push(line)
    else blocks.push({name:'',mine:false,lines:[line]})
  }
  return blocks
}
function moment(p,d){
  const {c,text,font,sans,rect,masthead,t,en}=p
  const base='#0a222a'
  const entries=splitDialog(d.body)
  if(entries.length>12)throw RangeError('Reading length')
  let size=en?67:64,blocks,total
  for(;size>=51;size-=2){
    font(size)
    blocks=entries.map(item=>{
      const lines=wrap(c,item.lines.join('\n'),item.mine?1032:R-L)
      const width=Math.max(...lines.map(l=>c.measureText(l).width))
      return {...item,lines,width,height:lines.length*size*1.48+(item.mine?64:item.name?74:0)}
    })
    total=blocks.reduce((n,b)=>n+b.height,0)+Math.max(0,blocks.length-1)*52
    if(total<=995)break
  }
  const h=Math.max(H,Math.ceil(805+total))
  if(h>3100)throw RangeError('Reading length')
  c.canvas.height=h
  rect(0,0,W,h,base)
  vista(p,h-603,base)
  const g=c.createLinearGradient(0,h-644,0,h-388)
  g.addColorStop(0,base);g.addColorStop(1,base+'00')
  rect(0,h-644,W,256,g)
  masthead(types(d.lang).moment,true)
  let y=236+Math.max(0,Math.min(76,(h-825-total)*.27))
  const gap=52+Math.max(0,Math.min(35,(h-832-total)/Math.max(1,blocks.length-1)*.65))
  for(const b of blocks){
    const x=b.mine?R-b.width-52:L
    if(b.mine){
      rect(x-52,y,b.width+104,b.height,'#24454b',57)
      y+=32
    }else if(b.name){
      text(b.name,L,y+26,44,mint,1180,600,sans)
      y+=74
    }
    for(const s of b.lines){text(s,x,y+size*.74,size,'#fffaf1',R-x,400);y+=size*1.48}
    y+=gap+(b.mine?32:0)
  }
  // The signature lies in the harbour, never over a line of dialogue.
  rect(0,h-104,W,104,'#08182dea')
  text(localCredit(d),L,h-54,39,cream,605,600)
  text(t('异时来电    /    虚构故事节选','異時來電    /    虛構故事節錄','An excerpt from a fictional chat'),R,h-54,37,'#b0cdc8',630,400,sans,'right')
}
function challenge(p,d){
  const {c,text,font,sans,serif,rect,dot,line,masthead,t,en}=p
  paper(p,H);masthead(types(d.lang).challenge)
  text(localCredit(d),L,278,44,red,590,600)
  text(d.answer==='?'?t('换你来选','換你來選','Your choice'):t('默契题','默契題','Guess my choice'),R,278,40,teal,560,500,sans,'right')
  let size=en?99:116,rows
  for(;size>=63;size-=3){
    font(size,700,serif)
    rows=wrap(c,d.question,1202)
    if(rows.length<=3)break
  }
  if(rows.length>3)throw RangeError('Question too long')
  if(!en && rows.length===2 && d.question.includes('，')){
    const cut=d.question.indexOf('，')+1
    const pair=[d.question.slice(0,cut),d.question.slice(cut)]
    if(pair.every(s=>s.length>=2&&c.measureText(s).width<=1202))rows=pair
  }
  if(rows.length===1&&d.question.length>11){
    // Balance short headings by taking a narrower measure, not by stretching glyphs.
    const pieces=wrap(c,d.question,990)
    if(pieces.length===2&&pieces.at(-1).length>2)rows=pieces
  }
  rows.forEach((s,i)=>text(s,L-3,531+(i-(rows.length-1)/2)*size*1.35,size,ink,1230,700,serif))
  line(L,748,R,748,'#aeb9ab')
  // One path arriving, two possible replies. The routes are drawn around a common stop.
  const w=526
  line(M,784,M,826,ink,6);dot(M,785,10,ink)
  for(const sign of [-1,1]){
    const color=sign===-1?red:teal,x=M+sign*320
    c.beginPath();c.moveTo(M,826);c.bezierCurveTo(M,940,x,855,x,992)
    c.lineWidth=6;c.strokeStyle=color;c.stroke()
    dot(x,992,12,color)
    text(sign===-1?'A':'B',x,1110,112,color,w,700,serif,'center')
    const opt=sign===-1?d.a:d.b
    let k=en?61:63,lines
    for(;k>=45;k-=2){font(k,600);lines=wrap(c,opt,w);if(lines.length===1||lines.length<=3&&k<=53)break}
    if(lines.length>3)throw RangeError('Option too long')
    lines.forEach((s,i)=>text(s,x,1258+i*k*1.42,k,ink,w,600,sans,'center'))
  }
  line(L,1518,R,1518,'#aeb9ab')
  text(t('回我 A 或 B。','回覆我 A 或 B。','Text me A or B.'),L,1626,58,ink,924,700,serif)
  text(t('异时来电  /  虚构故事','異時來電  /  虛構故事','Fiction · OTHERLINE'),R,1710,37,'#486762',620,400,sans,'right')
}
function letterPage(p,d){
  const {c,rect,font,text,serif,sans,line,masthead,t,en}=p
  let k=en?59:62,lh,paragraphs,bodyHeight
  for(;k>=46;k-=2){
    lh=Math.round(k*1.62);font(k,400,serif)
    paragraphs=d.body.split(/\n+/).map(para=>{
      const rows=wrap(c,para,R-L-6)
      if(!en&&rows.length>=2&&rows.at(-1).length<5){
        const tail=rows.slice(-2).join('')
        const pos=tail.lastIndexOf('，')+1
        if(pos>=5&&pos<=tail.length-5&&[tail.slice(0,pos),tail.slice(pos)].every(part=>c.measureText(part).width<=R-L-6)){
          rows.splice(-2,2,tail.slice(0,pos),tail.slice(pos))
        }
      }
      return rows
    })
    bodyHeight=paragraphs.reduce((n,ls)=>n+ls.length*lh,0)+Math.max(0,paragraphs.length-1)*38
    if(bodyHeight<1110||k<=47)break
  }
  const h=Math.max(H,Math.ceil(763+bodyHeight))
  if(h>5000)throw RangeError('Reading length')
  c.canvas.height=h
  paper(p,h);masthead(types(d.lang).letter)
  // Window cut from the game's own pixel-art quay; a small, tangible postage stamp.
  c.save();c.translate(R-130,354);c.rotate(.058)
  rect(-143,-124,286,248,'#fffdf1')
  c.beginPath();c.rect(-126,-107,252,214);c.clip()
  c.scale(.342,.342);c.translate(-1180,-377);night(c);c.restore()
  c.save();c.translate(R-358,336);c.rotate(-.17);c.globalAlpha=.72
  for(const r of [87,101]){
    c.beginPath();c.lineWidth=3;c.strokeStyle=red;c.arc(0,0,r,0,Math.PI*2);c.stroke()
  }
  for(let j=-2;j<=2;j++){
    c.beginPath();c.moveTo(100,22*j);c.bezierCurveTo(169,22*j-41,206,22*j+39,313,22*j-6)
    c.lineWidth=3;c.stroke()
  }
  text('001',0,3,57,red,126,700,mono,'center')
  c.restore()
  text(t('寄自','寄自','FROM'),L,287,38,red,370,600,sans)
  text(localCredit(d),L,385,66,ink,695,700,serif)
  let y=537+Math.min(51,Math.max(0,(1083-bodyHeight)/4))
  const space=38+Math.min(34,Math.max(0,(1035-bodyHeight)/Math.max(1,paragraphs.length-1)))
  for(const lines of paragraphs){
    const quote=/^[“「『]/.test(lines[0]||'')
    for(const s of lines){text(s,L,y+lh*.5,k,quote?red:ink,R-L-2,400,serif);y+=lh}
    y+=space
  }
  line(L,h-148,R,h-148,'#879b8e')
  text(t('异时通讯局','異時通訊局','TIME EXCHANGE'),L,h-78,37,red,540,600,sans)
  text(t('异时来电    /    虚构故事','異時來電    /    虛構故事','A fictional letter'),R,h-78,37,'#46605b',650,400,sans,'right')
}
export function drawReading(canvas,draft) {
  if(draft.body.length>4096)throw RangeError('Reading length')
  canvas.width=W;canvas.height=H
  const p=palette(canvas.getContext('2d'),draft.lang)
  if(draft.kind==='moment')moment(p,draft)
  else if(draft.kind==='challenge')challenge(p,draft)
  else if(draft.kind==='letter')letterPage(p,draft)
  else throw Error('No reading for this format')
  return canvas
}
