import {invitation,holdSeconds} from './launcher.js?v=27.2'
import {FPS} from './movie.js?v=27.2'
import {words} from './formats.js?v=27.2'

// Only the submitted excerpt is examined. Source offsets let a person inspect
// or undo a choice without transmitting the unselected lines.
const speakerLine=/^([^：:\n]{1,48}?(?:\s*[·•]\s*\d\d?:\d\d)?)\s*(?:：|:(?!\d))\s*(.+)$/
const question=/[？?][」』”"']?$/
const turn=/(?:却|卻|没想到|沒想到|居然|原来|原來|反而|还是|還是|偏偏|不过|不過|从没|從沒|从未|從未|但是|然后呢|然後呢|又|竟然|可我|可是|没回|沒有|没有|再也|\b(?:but|instead|still|except|actually|back|never|didn['’]t|turned out|until|yet|again)\b)/i
const content=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const empty=/^(?:哈哈|呵呵|嘿嘿|好|嗯|哦|啊|耶|行|没错|沒錯|在吗|在嗎|在不在|在|嗨|你好|早安|晚安|早|谢谢|多謝|謝謝|棒|厉害|厲害|hi|hello|great|good|ok|okay|wow|haha|yeah|yes|no|thanks|lol|stillthere)*$/i
const substantive=s=>Array.from(content(s)).length>=3&&!empty.test(content(s))
const linked=(a,b)=>{
  const paired=/(?:给我|給我|给你|給你|我把|他说|他說|她说|她說|她又|他又|寄回|塞回|還給|还给|原来是|原來是|这次|這次|当年|當年|你说|你說|你那|你把|你的|你写|你寫|你送|你让|你讓|\b(?:your|you said|she|he|they|it back|that time|this time|turned out)\b)/i
  if(paired.test(b))return true
  const words=a.toLowerCase().match(/[a-z]{4,}|[㐀-鿿]+/g)||[]
  const rest=b.toLowerCase()
  return words.some(word=>/^[a-z]/.test(word)?
    !/^(that|this|have|then|what|when|here|there|they|with|will|just|your|still|only|from)$/.test(word)&&rest.includes(word):
    Array.from(word).some((_,i)=>i>0&&rest.includes(word.slice(i-1,i+1))))
}
const nameOnly=s=>s.replace(/\s*[·•]\s*\d\d?:\d\d$/,'').trim()
export function dialog(body){
  const rows=body.trim().split('\n')
  const lines=[]
  let part=0,nextPart=false
  for(let i=0;i<rows.length;i++){
    const raw=rows[i],line=raw.trim()
    if(!line){nextPart=true;continue}
    const pair=speakerLine.exec(line)
    const coda=!pair&&i===rows.length-1&&question.test(line)
    if(nextPart&&lines.length&&!coda)part++
    nextPart=false
    const before=lines.at(-1)
    const speaker=pair?pair[1].trim():!coda&&before?.part===part?before.speaker:''
    const name=nameOnly(speaker)
    const text=(pair?pair[2]:line).trim()
    lines.push({index:i,raw,text,part,speaker,name,named:!!pair,coda,mine:/^(我|me|i)$/i.test(name)})
  }
  return {rows,lines}
}
const weight=text=>Array.from(text).reduce((s,ch)=>s+(ch.codePointAt(0)>255?1:.44),0)
function length(line,last){
  const reading=Math.max(1.86,1.28+weight(line.text)/6.15)
  return Math.round((reading+(last ? .62 : 0)+(line.coda ? .56 : 0))*FPS)
}
function usable(rows){
  return new Set(rows.filter(r=>r.named).map(r=>r.name)).size>=2
}
function structure(slice){
  const first=slice[0],last=slice.at(-1),before=slice.at(-2)
  const inquiry=s=>/[?？]|請|请|畀我|给我|給我|还有|仲有|send |show me|tell me/i.test(s)
  // A question, a short confirmation, a follow-up, and an answer that
  // places the listener inside something they were asking to see.
  if(slice.length===4&&!first.mine&&slice[1].mine&&before.name===first.name&&last.mine&&
     inquiry(first.text)&&inquiry(before.text)&&substantive(first.text)&&
     content(slice[1].text).length>=2&&substantive(last.text)&&
     /(?:你|您|妳|我哋|咱|你們|\byou)/i.test(last.text)&&
     /(?:已[经經]|早就|一直|就是|就係|其实|其實|原[来來]|正[在喺]|一直|里面|裏面|入面|成了|變成|\b(?:already|actually|inside|all along|right now|this whole time)\b)/i.test(last.text))
    return {kind:'reveal',player:last,reply:before}
  if(last.mine)return null
  const people=new Set(slice.map(s=>s.name))
  // A concrete hand-off in a group and a second hand-off by the recipient.
  if(people.size>=3&&before.name===last.name&&slice.length>=4){
    const me=slice.at(-3)
    const ask=slice.at(-4)
    const pass=/(?:交[给給]|問|问|回答|解释|解釋|让|讓|等.+答|轉交|轉畀|來答|来答|\b(?:let|ask|tell|explain|answer|over to|pass)\b)/i
    const again=/(?:[拉叫喊找問请請邀畀问]|轉交|交[给給]|\b(?:add|ask|call|bring|invite|get|tell|pass)\b)/i
    if(me.mine&&!ask.mine&&ask.name!==last.name&&inquiry(ask.text)&&substantive(ask.text)&&
      pass.test(me.text)&&again.test(last.text)&&substantive(before.text)&&substantive(last.text))
      return {kind:'handoff',player:me,reply:last}
  }
  // A number or unit returns in a new light after the player's correction.
  if(slice.length>=4&&!before.mine&&last.name===before.name){
    const me=slice.at(-3)
    const measurement=/(?:\d+|[零〇一二三四五六七八九十百千两兩半幾几]+|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|half)\b)\s*(?:分[钟鐘]?|小时|小時|個鐘|[年月日天米歲岁秒站里步块塊次頁页]|(?:days?|hours?|minutes?|years?|weeks?|seconds?|miles?|steps?|pages?|times?))?/gi
    const amounts=s=>s.toLowerCase().match(measurement)||[]
    const old=amounts(slice.slice(0,-3).map(s=>s.text).join(' '))
    const now=amounts(last.text)
    const correction=amounts(me.text)
    if(me.mine&&substantive(me.text)&&now.some(v=>old.includes(v)&&!correction.includes(v))&&correction.length&&
      /(?:才|只|得|竟|竟然|原来|原來|居然|\b(?:just|only|actually|all along)\b)/i.test(last.text))
      return {kind:'echo',player:me,reply:last}
  }
  return null
}
// The caller must attest to one already-read room in this pasted draft.
// Insist on a concrete echo between different speakers, not just a pronoun.
function witnessedTurn(slice){
  const last=slice.at(-1)
  if(!slice.every(r=>r.named&&!r.mine&&!/^(system|assistant|user|系统|系統|未读|未讀|unread)$/i.test(r.name))||
     !substantive(last.text))return false
  const anchor=slice[0]
  if(!substantive(anchor.text))return false
  // Question → confirmation → a question about the intervening years.
  if(slice.length===3&&anchor.name===last.name&&slice[1].name!==anchor.name&&
     question.test(anchor.text)&&question.test(last.text)&&/^(?:嗯|是|對|对|係|没错|冇错|係呀|yes|yeah|yep|right)$/i.test(content(slice[1].text))&&
     /(?:那我|咁我|所以我|\b(?:so|then|what|where)\b)/i.test(last.text)&&
     /(?:[0-9零一二两兩三四五六七八九十幾几]+年|\byears?\b)/i.test(last.text))return true
  if(!/(?:原來|原来|居然|没想到|沒想到|結果|结果|反而|竟然|點知|却|卻|偏偏|可是|但係|兑现|兌現|寄回|退回|送到了|\b(?:but|instead|actually|turned out|returned|delivered|finally|after all)\b)/i.test(last.text))return false
  const meaning=s=>content(s.replace(/^(?:其实|其實|原来|原來|結果|结果|點知|可是|但係|竟然|居然|没想到|沒想到|actually\b|but\b|instead\b|it turned out\b)\s*/i,''))
  if(anchor.name===last.name||meaning(anchor.text)===meaning(last.text))return false
  const keys=text=>new Set((text.toLowerCase().match(/[a-z]{3,}|[㐀-鿿]{2,}/g)||[]).flatMap(word=>
    /^[a-z]/.test(word)?[word]:Array.from(word.slice(1),(_,i)=>word.slice(i,i+2))))
  const outcome=keys(last.text)
  return [...keys(anchor.text)].some(k=>outcome.has(k)&&
    !/^(?:这个|這個|他们|他們|我们|我們|你们|你們|原来|原來|还是|還是|结果|結果|其实|其實|没有|沒有|今天|刚才|剛才|the|and|that|this|have|then|what|when|here|there|they|with|will|just|your|still|only|from|you|was|were|for|but|actually|instead|finally|she|his|her|our)$/.test(k))
}
export function suggestions(body,lang,{witnessed=false}={}){
  const {rows,lines}=dialog(body),t=words(lang)
  const items=[]
  for(let from=0;from<lines.length;from++){
    const head=lines[from]
    if(!head.named)continue
    const seen=new Set()
    for(let to=from;to<Math.min(from+10,lines.length);to++){
      const last=lines[to]
      // Stay inside one scene. No replies attributed across a blank line.
      if(head.part!==last.part||last.coda||weight(last.text)>46)break
      seen.add(last.name)
      if(seen.size<2)continue
      const slice=lines.slice(from,to+1)
      if(witnessed===true&&witnessedTurn(slice)){
        items.push({start:head.index,end:last.index,score:8,quote:last.text,role:last.name,
          label:t('群友接话','群友接話','Group exchange'),player:null,witnessed:true})
        continue
      }
      const pattern=structure(slice)
      if(pattern){
        const label=pattern.kind==='handoff'?t('群聊接话','群組接話','Group exchange'):
          pattern.kind==='echo'?t('原话回响','原話呼應','An echo'):t('意外揭晓','意外揭曉','An unexpected reveal')
        const opening=from===0||lines[from-1].part!==head.part
        const setup=opening&&head.mine&&substantive(head.text)&&pattern.kind!=='reveal'
        items.push({start:head.index,end:last.index,score:setup?9:8,label,quote:last.text,
          player:pattern.player.text,role:pattern.reply.name})
        continue
      }
      // Demand an actual player's line followed by a concrete reply. A
      // greeting, punctuation mark or isolated contrast word is insufficient.
      if(last.mine||!substantive(last.text))continue
      const player=slice.filter(r=>r.mine&&substantive(r.text)).at(-1)
      if(!player)continue
      const reply=slice.slice(slice.indexOf(player)+1).filter(r=>!r.mine)
      if(!reply.length||!substantive(reply.map(r=>r.text).join('')))continue
      const exchange=reply.map(r=>r.text).join(' ')
      const context=slice.slice(0,-1).map(r=>r.text).join(' ')
      const callback=linked(context,last.text)
      const contrast=turn.test(exchange)&&callback
      const result=/(?:做到了|做成了|收到了|拿到了|录取了|錄取了|签收|簽收|还给|還給|塞回|交给|交給|寄回|发给|發給|赢了|贏了|考上|坚持|堅持|兑现|兌現|完成|成功|寄到|交了|发布|發佈|\b(?:made it[.!]|passed|delivered|got in|returned|won|finished|worked|did it|kept my promise)\b)/i.test(exchange)&&callback
      const exchangeTurn=seen.size>=3&&reply.some(r=>r.name!==last.name)&&callback
      if(!contrast&&!result&&!exchangeTurn)continue
      const score=3+2+Number(contrast||exchangeTurn)*2+Number(callback)+Number(question.test(player.text))
      const label=exchangeTurn?t('群聊接话','群組接話','Group exchange'):contrast?
        t('话锋一转','話鋒一轉','A change of direction'):t('行动有了回应','行動有了回應','Action and reaction')
      items.push({start:head.index,end:last.index,score,label,quote:last.text,player:player.text,role:last.name})
    }
  }
  const picked=[]
  for(const item of items.sort((a,b)=>b.score-a.score||(a.end-a.start)-(b.end-b.start)||b.start-a.start)){
    if(picked.some(p=>p.quote===item.quote||(item.player&&p.player===item.player)||
      (Math.min(p.end,item.end)-Math.max(p.start,item.start)+1)*2>Math.min(p.end-p.start,item.end-item.start)+1))continue
    picked.push({...item,body:rows.slice(item.start,item.end+1).join('\n')})
    if(picked.length===3)break
  }
  return picked
}
// Optional companion cut, kept separate from the ranked single-scene list.
// Pair only adjacent blocks that explicitly name the same contact on opposite
// paths, concern the same event and contain the player's words on both sides.
export function acrossTimelines(body,selection,lang){
  if(selection.witnessed)return null
  const {rows,lines}=dialog(body)
  const target=lines.find(s=>s.index===selection.start)
  if(!target||!target.part)return null
  const sides=[target.part-1,target.part].map(n=>lines.filter(s=>s.part===n&&!s.coda))
  if(sides.some(side=>!side.some(s=>s.mine&&substantive(s.text))||!usable(side)||!side[0].named)||
    sides[0].length+sides[1].length>10)return null
  const contacts=sides.map(side=>[...new Set(side.filter(r=>!r.mine).map(r=>r.name))])
  if(contacts.some(list=>list.length!==1))return null
  const [left,right]=contacts.map(([name])=>name.split(/\s*[·•]\s*/))
  if(left.length!==2||right.length!==2||!left[0]||left[0]!==right[0]||left[1]===right[1])return null
  const [a,b]=sides.map(side=>side.map(s=>s.text).join(' '))
  const pairs=[
    [/上[车車]|登[车車]|搭[车車]|on board|boarded/i,/留站|留低|留下|[没冇未]上[车車]|stayed|platform/i,
      /[车車站]|train|bus|platform/i,/[车車站]|stayed behind|got off|station/i],
    [/寄|速[递遞]|快[递遞]|mail/i,/送|[亲親]自|door|person/i,
      /[钥鑰锁鎖]匙|信封|信件|\b(?:key|envelope|letter)\b/i,/[钥鑰锁鎖]匙|信封|信件|\b(?:key|envelope|letter)\b/i]
  ]
  const other=pairs.find(([first,second,one,two])=>
    first.test(left[1])&&second.test(right[1])&&one.test(a)&&two.test(b)||
    first.test(right[1])&&second.test(left[1])&&one.test(b)&&two.test(a))
  if(!other)return null
  const start=sides[0][0].index,end=sides[1].at(-1).index
  const cut=rows.slice(start,end+1).join('\n')
  try{storyboard({body:cut,lang})}catch{return null}
  return {body:cut,start,end,roles:contacts.flat()}
}
export function storyboard(draft){
  const {lines}=dialog(draft.body),t=words(draft.lang)
  if(!usable(lines)||lines.some(r=>!r.text||!r.coda&&!r.name))
    throw Error(t('请写明至少两位说话者，每行一条原话，例如「我：在吗？」和「明年的我：在。」。','請註明至少兩位說話者，每行一句原話，例如「我：在嗎？」及「明年的我：在。」。','Use at least two speakers, one message per line. Start each message with a name, such as “Me: Still there?” and “Me next year: Yes.”'))
  if(lines.some(r=>weight(r.text)>46))
    throw Error(t('有一句较长。请按原来的停顿换行，再预览字幕。','有一句較長。請按原來的停頓換行，再預覽字幕。','One line is too long. Split it at a natural pause, then preview again.'))
  let frames=0
  const shots=lines.map((line,i)=>{
    const first=frames
    frames+=length(line,i===lines.length-1)
    return {...line,first,end:frames,cut:i===0||line.part!==lines[i-1].part}
  })
  if(frames>FPS*45)throw Error(t('片段超过 45 秒，请选一段，或只留下想说的几句。','片段超過 45 秒，請選一段，或只保留想說的幾句。','This cut is over 45 seconds. Pick a shorter exchange or trim the lines.'))
  return {shots,frames,lang:draft.lang,credit:draft.alias||''}
}
// The transcript stays separate from the public launch card. Timing relies
// on reading effort and speaker changes, never on matching a sample script.
export function filmPlan(draft){
  const base=storyboard(draft)
  let frames=0
  const shots=base.shots.map((s,i,rows)=>{
    const last=i===rows.length-1,first=frames,partEnd=rows[i+1]?.cut
    const reading=(s.end-s.first)/FPS
    const rhythms={
      comic:(last?4.25:2.82)+(!last && rows[i+1]?.name!==s.name && i>0 ? .28 : 0),
      rail:last?3.85:partEnd?3.34:2.05,
      pixel:last?6.7:i===rows.length-2?4.8:3.2,
      harbour:last?4:2.46
    }
    const pace=Math.max(reading,rhythms[draft.mode]||0)
    frames+=Math.ceil(pace*FPS)
    return {...s,first,end:frames}
  })
  if(frames>45*FPS){
    // Compress only the extra dramatic pauses. Never cut the original text
    // or its minimum reading time to fit.
    const share=(45*FPS-base.frames)/(frames-base.frames)
    frames=0
    shots.forEach((s,i)=>{
      const floor=base.shots[i].end-base.shots[i].first
      const duration=floor+Math.floor((s.end-s.first-floor)*share)
      s.first=frames;frames+=duration;s.end=frames
    })
  }
  const storyFrames=frames
  frames+=FPS*holdSeconds
  shots.push({first:storyFrames,end:frames,cut:true,launcher:true,speaker:'MUYAN Arcade',text:invitation(draft.lang)})
  return {...base,shots,storyFrames,frames,compact:!!draft.compact,sound:!!draft.sound,title:draft.title||'',mode:draft.mode}
}
const pad=n=>String(n).padStart(2,'0')
export function clock(frame){
  const ms=Math.round(frame*1000/FPS)
  return '00:'+pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60)+','+String(ms%1000).padStart(3,'0')
}
export function smaller(frame){return clock(frame).slice(3,10).replace(',','.')}
export function subtitles(plan){
  return plan.shots.map((s,i)=>(i+1)+'\n'+clock(s.first)+' --> '+clock(s.end)+'\n'+
    (s.speaker?s.speaker+(plan.lang==='en'?': ':'：'):'')+s.text+'\n').join('\n')
}
export function shotList(plan){
  const t=words(plan.lang)
  const sound=plan.sound?t('原创配乐与音效','原創配樂及音效','Original score and effects'):t('静音','無聲','Silent')
  return 'OTHERLINE'+(plan.title?' · '+plan.title:'')+(plan.credit?'   /   '+plan.credit:'')+'\n'+t('虚构故事节选','虛構故事節錄','Fictional excerpt')+' · '+sound+
    '   /   '+(plan.compact?'720 × 1280':'1080 × 1920')+'\n\n'+plan.shots.map((s,i)=>(s.cut?'\n':'')+pad(i+1)+'   '+smaller(s.first)+' – '+smaller(s.end)+'   /   '+
      (s.launcher?'MUYAN Arcade':s.coda?t('片尾','片尾','End card'):s.mine?t('右侧对白','右側對白','Right-aligned reply'):t('左侧对白','左側對白','Left-aligned reply'))+'\n'+
      (s.speaker?s.speaker+'\n':'')+s.text).join('\n\n')
}
