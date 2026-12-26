'use strict'
// From gh-pages run node --test tools/test-migration.cjs (Node 22+).
const {test, before} = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const path = require('node:path')
const read = file => readFileSync(path.join(__dirname, '../update', file), 'utf8')
const current = '21.0'
const supported = ['19.0','19.1','19.2','19.3','19.4','19.5','19.6','19.7','19.8','19.9','19.10','19.11','19.12','19.13','19.14','19.15','20.0',current]
const since = version => supported.slice(supported.indexOf(version))
const rules = {zh:read('latest.txt'), en:read('en/latest.txt')}
const stories = {
  zh:`“别再给我寄那把钥匙了。”明年今天的我发来一张照片，钥匙上还系着我昨天才打的红绳。今晚九点前，我得决定要不要把外婆留下的修表铺交给房东。可在照片里，店门半掩着，玻璃上贴着一张手写的招工启事。

明年今天·守店的我
她接下了店，每月先交房租，再看自己能剩多少。她说钥匙已经有了三把，每次我妈路过都要配一把给她，怕她又把自己锁在外面。我问她为什么招人。她把手机转过去，柜台后面坐着我妈，正低头穿一条细得几乎看不见的表带。

另一个明年·离开的我
他把铺子退了，进了城里的钟表厂。第一次发工资那天，他给我妈买了块新表。她戴了两天，就把旧表换回来了。“她说新表太准，抬手看一眼就走，想不起去找谁说两句话。”

今天·我
我给守店的自己传了这句话，又问我妈，要是店还开着，她最想干什么。她没谈修表。她从抽屉里翻出一副扑克牌，抽出夹在里面的半张旧收据，背面还记着上回的分数。她说，后屋那张桌子够六个人打牌，别急着扔。

三天后重拨·守店的我
招工启事还在，下面多了一张牌局报名表。第一行是我妈的名字。守店的我说，周三终于能早点关门了。

房东又发来消息，问我九点来不来交钥匙。要是留住那张桌子就够了，我还要不要把整间铺子租下来？`,
  en:`“Stop mailing me that key.” The photo came from me a year from today. I could see the red thread I’d tied around the key last night. I had until nine to give the landlord the keys to Grandma’s watch shop. In the photo the door was open, with a handwritten HELP WANTED sign in the window.

Next year · Me at the shop
She’d kept it. Each month she paid the rent first and lived on whatever was left. There were three spare keys now. Mum kept cutting her new ones in case she locked herself out again. I asked why she needed help. She turned the phone around. Mum was behind the counter threading a tiny pin through a watch strap.

Another next year · Me in the city
He’d given up the lease and taken a job at a watch factory. With his first paycheck he’d bought Mum a new watch. Two days later she was wearing the old one again. “She says the new one keeps perfect time. She checks it and walks right past the place where she used to stop for a chat.”

Today · Me
I passed that along to the shop. Then I asked Mum what she’d do if we kept the place. “Six people can play cards at that table out back,” she said. “Hang on to it.”

Three days later · Back at the shop
The sign was still there. Under it was a signup sheet for a card game. Mum was first on the list. The other me could finally close early on Wednesdays.

The landlord wants to know if I’m coming by at nine. If all Mum wants is that table, do I still sign a lease for the whole shop?`
}
const world = {}
let drawCard, encodePacket, decodePacket, saveImage
before(async () => {
  assert.equal(read('version.txt').trim(),'OTHERLINE '+current)
  for (const lang of ['zh','en']) {
    assert.equal(read((lang==='en'?'en/':'')+'v'+current+'.txt'),rules[lang])
    globalThis.document = {documentElement:{lang}}
    try { world[lang] = await import('../update/world.js?lang='+lang) }
    finally { delete globalThis.document }
    assert.equal(world[lang].VERSION,current)
  }
  ;({saveImage} = await import('../update/saves.js'))
  ;({drawCard} = await import('../update/art.js'))
  ;({encodePacket,decodePacket} = await import('../update/codec.js'))
})

function save(game) {
  const lastAt = '2026-11-02T22:30:00+08:00'
  const line = (id,extra) => ({
    id, name:'旧称 '+id, last:'Later?', facts:['留了票'], unknown:['去哪儿'],
    pending:['回电'], unread:[], clock:{year:1,skip:3,lastAt}, ...extra
  })
  const lines = [
    line('a',{pinned:true,branchId:'home',nick:'青岚 ✨',aliases:['a1','a2']}),
    line('b',{parentId:'a',branchId:'trip',forkLabel:'出发',note:'Lee',archived:true,unread:['One','二']})
  ]
  if (game==='19.0') for (const l of lines) {
    Object.assign(l,l.clock)
    delete l.clock
  }
  return {
    format:'OTHERLINE', schema:game==='19.0'?1:2, game, id:'session-A', revision:7,
    savedAt:'2026-11-07T03:28:00Z', active:'a', previous:'b', lines,
    settings:{memory:'session',mode:'story',hidden:true}, premise:'车站', player:'undecided',
    open:['Ticket?'], invite:{from:'b',label:'回家'},
    events:[{id:'e1',from:'player',to:'b',text:'等我',effect:null}],
    extension:{saved:['原样',0,false]}
  }
}

for (const game of supported) {
  test(game+' saves retain all data when upgraded and rewrapped in either language', () => {
    const original = save(game)
    const data = JSON.stringify(original)
    // No historical 19.0 snapshot exists here. Exercise its wrapper with the full current body.
    const zh = game==='19.0'?rules.zh.replace('【异时来电'+current+'】','【异时来电19.0】'):read('v'+game+'.txt')
    const samples = [data,'\uFEFF'+(zh+'\n【私档】\n'+data).replaceAll('\n','\r\n')]
    if (since('19.4').includes(game)) samples.push(read('en/v'+game+'.txt')+'\n【SAVE】\n'+data)
    for (const sample of samples) for (const [lang,api] of Object.entries(world)) {
      const source = api.readSave(sample)
      const result = api.upgrade(source)
      assert.deepEqual(source,original)
      assert.deepEqual(result,save(current))
      assert.deepEqual(api.upgrade(result),result)
      const packet = api.pack(rules[lang],result)
      assert.equal(packet,rules[lang]+(lang==='en'?'\n【SAVE】\n':'\n【私档】\n')+JSON.stringify(result))
      for (const reader of Object.values(world)) assert.deepEqual(reader.readSave(packet),result)
    }
  })
}

test('TXT files accept one complete private JSON, including a Markdown block, and refuse mixed or partial data', () => {
  const original=save('19.14')
  const raw=JSON.stringify(original,null,2)
  const block='```json\n'+raw+'\n```'
  for (const api of Object.values(world)) {
    for(const text of [raw,block,'【私档】\n'+raw,'【SAVE】\n'+block,block.replaceAll('\n','\r\n')])
      assert.deepEqual(api.readSave(text),original)
    for(const text of [raw.slice(0,-1),block+'\n'+block,'【来信】\n'+block,block+'\nprose','【SAVE】\n'+raw+'\n'+raw,'```json\n'+raw])
      assert.throws(()=>api.readSave(text))
  }
})

test('missing timestamps use the old save time only after an actual exchange', () => {
  for (const game of supported) {
    const source = save(game)
    const b = source.lines[1]
    for (const line of source.lines) {
      const clock = source.schema===1?line:line.clock
      if (since('19.5').includes(game)) clock.lastAt=null
      else delete clock.lastAt
    }
    b.last = b.unread.at(-1)
    const expected = save(current)
    expected.lines[1].last = b.last
    expected.lines[0].clock = {year:1,skip:3,lastAt:source.savedAt,estimated:true}
    expected.lines[1].clock.lastAt = null
    assert.deepEqual(world.zh.upgrade(source),expected)
    source.savedAt = null
    assert.equal(world.en.upgrade(source).lines[0].clock.lastAt,null)
  }
})

test('inconsistent versions, unsupported schemas and missing contacts fail closed', () => {
  const s = save(current)
  for (const api of Object.values(world)) {
    assert.throws(()=>api.readSave(rules.en+'\n【SAVE】\n'+JSON.stringify(save('19.4'))))
    // A decimal comparison would confuse 19.1 with 19.10. Require exact release strings.
    assert.throws(()=>api.readSave(read('v19.1.txt')+'\n【私档】\n'+JSON.stringify(save('19.10'))))
    for (const oldVersion of since('19.1').slice(0,-1)) {
      assert.throws(()=>api.readSave(read('v'+oldVersion+'.txt')+'\n【私档】\n'+JSON.stringify(s)))
      assert.throws(()=>api.readSave(rules.zh+'\n【私档】\n'+JSON.stringify(save(oldVersion))))
    }
    const [major,minor]=current.split('.').map(Number)
    for (const change of [{game:major+'.'+(minor+1)},{game:'19.0'},{schema:1},{schema:3},{active:'missing'}])
      assert.throws(()=>api.upgrade({...s,...change}))
    for (const game of since('19.5')) {
      const source = save(game)
      delete source.lines[0].clock.lastAt
      assert.throws(()=>api.upgrade(source))
      assert.throws(()=>api.readSave(JSON.stringify(source)))
      for (const changed of [{from:'missing'},{to:'missing'}]) {
        const broken=save(game)
        Object.assign(broken.events[0],changed)
        assert.throws(()=>api.upgrade(broken))
      }
    }
  }
})

test('story launcher inputs never enter the save or legacy paths', () => {
  for (const [lang, api] of Object.entries(world)) {
    const lobbyHeaders = ['0.2.4','0.2.5','0.2.6','0.2.7','0.2.8','0.2.9','0.2.10','0.2.11','0.2.12','0.2.13','0.2.14','0.2.15','0.2.16'].flatMap(version=>
      ['zh','en'].map(locale=>'【Muyan Arcade '+version+' · '+locale+'】'))
    for (const data of ['MA1:ABCD2345', ...lobbyHeaders]) {
      assert.throws(()=>api.readSave(data), /公开分享卡|shared story/)
      assert.throws(()=>api.legacy(rules[lang],data))
    }
  }
})

// Keep real QR pixels and capture every text draw without a browser or native canvas.
function render(packet, options, drawMail) {
  const text = []
  const pixels = new Uint32Array(2000*2500)
  const ctx = {
    save(){},restore(){},translate(){},scale(){},beginPath(){},arc(){},fill(){},stroke(){},strokeRect(){},
    createLinearGradient(){return {addColorStop(){}}},
    createRadialGradient(){return {addColorStop(){}}},
    fillText(t){text.push(t)},
    measureText(t){return {width:104*Array.from(t).length}},
    fillRect(x,y,w,h){
      if (!['#fff','#000000','#fff9eb','#09192b'].includes(this.fillStyle)) return
      const color = this.fillStyle.startsWith('#fff')?0xffffffff:0xff000000
      for (let i=y;i<y+h;i++) pixels.fill(color,2000*i+x,2000*i+x+w)
    },
    getImageData(x,y,width,height){
      const copy = new Uint32Array(width*height)
      for (let i=0;i<height;i++) {
        const start = 2000*(y+i)+x
        copy.set(pixels.subarray(start,start+width),i*width)
      }
      return {width,height,data:new Uint8ClampedArray(copy.buffer)}
    }
  }
  const canvas = {getContext:()=>ctx}
  if (drawMail) drawMail(canvas,packet,options)
  else drawCard(canvas,encodePacket(packet),options)
  return {canvas,text}
}

for (const lang of ['zh','en']) {
  const en = lang==='en'
  const letter = rules[lang]+(en?'\n【LETTER】\n':'\n【来信】\n')
  const anonymous = en?'Anonymous':'匿名'
  for (const oldVersion of since('19.5').slice(0,-1)) test(lang+' '+oldVersion+' QR saves keep contacts, relays and redial results across languages', async () => {
    const other = en?'zh':'en'
    const previous = save(oldVersion)
    previous.events[0].effect='挂上红绳，留下钥匙'
    previous.lines[0].facts.push('三天后重拨 · 钥匙还在')
    previous.lines[1].unread.push('读完这条再回来。')
    previous.extra={keepsake:'“Keep the key.”',redial:{from:'a',days:3,seen:true}}
    if(oldVersion==='20.0'){
      previous.lines[0].self={goal:'Keep the shop',bond:'The old watch'}
      previous.extra.calls={mode:'paused',blocked:['b'],asked:true,review:true,queue:[
        {id:'q1',line:'b',kind:'promise',state:'unread',why:'The spare key',at:null,slot:2}
      ]}
    }
    const oldRules=read((en?'en/':'')+'v'+oldVersion+'.txt')
    // The 19.15 release was the first to emit compact readers when full
    // rules plus this two-contact fixture no longer fit the four codes.
    let header=oldRules
    if(since('19.15').includes(oldVersion)){
      const lines=oldRules.split('\n')
      const reader=lines.find(l=>l.startsWith(en?'PRIVATE SAVE.':'私人读档器。'))
      assert(reader?.includes('/v'+oldVersion+'.txt'))
      header=[lines[0],reader,lines.at(-1)].join('\n')
    }
    const packet=header+(en?'\n【SAVE】\n':'\n【私档】\n')+JSON.stringify(previous)
    const opts={kind:'save',count:2,revision:7}
    const oldCard=render(packet,{...opts,lang,version:oldVersion})
    assert(oldCard.text.includes((en?'v':'V')+oldVersion))
    const api=world[other]
    const source=api.readSave(decodePacket(oldCard.canvas))
    const updated=api.upgrade(source)
    assert.deepEqual(source,previous)
    const expected={...previous,game:current}
    assert.deepEqual(updated,expected)
    const {image:newCard}=await saveImage(rules[other],updated,other,render)
    assert(newCard, 'the complete upgraded progress must fit in one verified PNG')
    assert(newCard.text.includes((en?'V':'v')+current))
    assert.deepEqual(world[lang].readSave(decodePacket(newCard.canvas)),expected)
  })

  for (const oldVersion of since('19.7').slice(0,-1)) test(lang+' '+oldVersion+' single-code letter can reopen with current full rules without rewriting the old card', async () => {
    const {readPublicMail}=await import('../update/mail.js')
    const {packMailCode,unpackMailCode}=await import('../update/codec.js')
    const {letter:reissue}=await import('../update/share.js')
    const old=read((en?'en/':'')+'v'+oldVersion+'.txt')
    const marker=en?'【Muyan Arcade · 001 · LETTER】':'【Muyan Arcade · 001 · 来信】'
    const begin=old.indexOf('\n'+marker+'\n')
    const end='\n【/MA1】'
    const finish=old.indexOf(end+'\n',begin)
    assert(begin>0&&finish>begin)
    const body=en?'Which key would you take?':'你会拿哪把钥匙？'
    const data=(en?'\n【LETTER】\n':'\n【来信】\n')+'@Maple\n'+body
    const original=old.slice(begin+1,finish+end.length)+data
    const code=packMailCode(original)
    const packet=readPublicMail(unpackMailCode(code))
    assert.equal(packet.lang,lang)
    assert.equal(reissue(rules[lang],packet.draft,lang),rules[lang]+data)
    assert.equal(unpackMailCode(code),original)
    assert.throws(()=>world[lang].readSave(original))
    assert.throws(()=>world[lang].legacy(rules[lang],original))
  })

  test(lang+' current tickets and 19.6 public cards still round-trip as four codes', () => {
    const ticket = render(rules[lang],{kind:'ticket',lang})
    assert.equal(encodePacket(rules[lang]).length,4)
    assert.equal(decodePacket(ticket.canvas),rules[lang])
    const oldRules = read((en?'en/':'')+'v19.6.txt')
    const packet = oldRules+(en?'\n【LETTER】\n':'\n【来信】\n')+'@Artist 🌙\n'+stories[lang]
    assert.equal(encodePacket(packet).length,4)
    const oldCard = render(packet,{kind:'story',lang,alias:'@Artist 🌙',version:'19.6'})
    assert.equal(decodePacket(oldCard.canvas),packet)
    for (const [locale,api] of Object.entries(world)) {
      assert.throws(()=>api.readSave(packet),/公开分享卡|shared story/)
      assert.throws(()=>api.legacy(rules[locale],packet))
    }
  })

  test(lang+' private reader preserves independent contacts, disconnects and pending review across languages', async () => {
    const api=world[lang],other=world[en?'zh':'en']
    const data=save(current)
    data.lines[0].self={goal:'Show the game',limit:'No hints',bond:'The old gate',reason:'Watch a visitor return'}
    data.lines[1].self={goal:'Fix the gate',bond:'How do you get across?'}
    data.extra={calls:{mode:'local',blocked:['b'],asked:true,review:true,queue:[
      {id:'gate-1',line:'a',kind:'promise',state:'pending',why:'Check the exhibition',at:'2026-12-27T20:30+08:00'},
      {id:'gate-2',line:'b',kind:'spark',state:'unread',why:'The new ending',at:null}
    ]}}
    const original=structuredClone(data)
    for(const s of [data,api.disconnect(data)]){
      const {image}=await saveImage(rules[lang],s,lang,render)
      assert(image)
      const packet=decodePacket(image.canvas)
      assert.deepEqual(other.readSave(packet),s)
      assert.deepEqual(other.connectionSummary(other.readSave(packet)),{
        mode:s.extra.calls.mode,paused:false,blocked:[2],waiting:s===data?[1]:[],review:true
      })
      assert.doesNotMatch(image.text.join(' '),/Check the exhibition|gate-1|Show the game|The old gate/)
      const {readPublicMail}=await import('../update/mail.js')
      assert.throws(()=>readPublicMail(packet))
    }
    assert.deepEqual(data,original)
  })

  test(lang+' public QR stories cannot restore a private game, even with a nested save marker', async () => {
    const packet = letter+anonymous+'\n'+(en?'Question?':'问题？')
    const result = render(packet,{kind:'story',lang,alias:'/'+anonymous})
    assert.equal(decodePacket(result.canvas),packet)
    const nested = packet+(en?'\n【SAVE】\n':'\n【私档】\n')+JSON.stringify(save(current))
    for (const [locale,api] of Object.entries(world)) for (const sample of [packet,nested]) {
      assert.throws(()=>api.readSave(sample),/公开分享卡|shared story/)
      assert.throws(()=>api.legacy(rules[locale],sample))
    }
    const {image}=await saveImage(rules[lang],save(current),lang,render)
    assert(image)
    assert.deepEqual(world[lang].readSave(decodePacket(image.canvas)),save(current))
    assert(!image.text.includes('青岚 ✨'))
  })

  test(lang+' legacy and current story labels honor anonymity and keep complete display names', async () => {
    const {drawMail,readMailImage,readPublicMail} = await import('../update/mail.js')
    const {letter:reissue} = await import('../update/share.js')
    const oldRules = read((en?'en/':'')+'v19.6.txt')
    const story = stories[lang]
    const bytes = Buffer.byteLength(story)
    assert(bytes>=1300 && bytes<=1700,lang+' story '+bytes+' bytes')
    for (const alias of ['/匿名','匿名','/anonymous','Anonymous','', '匿名小熊', '@Anonymous_7 👩🏽‍🚀','AnonymousByTheRiver 🌙','@小满 ✨','河边一起等第三班夜车的咖啡店老板 👩🏽‍🚀']) {
      const name = !alias || ['匿名','/匿名','Anonymous','/anonymous'].includes(alias)?null:alias
      const data = (en?'\n【LETTER】\n':'\n【来信】\n')+(name??anonymous)+'\n'+story
      const packet = oldRules+data
      const {text,canvas} = render(packet,{kind:'story',lang,alias,version:'19.6'})
      const recovered = decodePacket(canvas)
      assert.equal(recovered,packet)
      assert.throws(()=>world[lang].readSave(recovered),/公开分享卡|shared story/)
      assert(text.includes(name??(en?'Someone':'有人')))
      if (!name) assert(!text.includes(alias))
      assert(text.includes((en?'v':'V')+'19.6'))

      const full = reissue(rules[lang],readPublicMail(recovered).draft,lang)
      assert.equal(full,rules[lang]+data)
      const card = render(full,{lang},drawMail)
      const compact = readMailImage(card.canvas)
      assert.equal(readPublicMail(compact).draft.credit,name??anonymous)
      assert(compact.endsWith(data))
      assert.doesNotMatch(card.text.join('\n'),/\/(?:拆信|letter\b)/i)
      const by = name??(en?'Someone':'有人')
      assert(card.text.includes(en?by+' left you a story.':by+(name?' ':'')+'给你留了一封信。'))
    }
  })

  test(lang+' the public tools offer only images and private JSON backups', () => {
    const dir=en?'en/':''
    const html=read(dir+'index.html')
    for(const id of ['mailFile','reissueMail','makeCard','ticket','legacy','downloads'])assert(html.includes('id="'+id+'"'))
    for(const file of ['index.html','models.html','history.html']){
      const page=read(dir+file)
      assert.doesNotMatch(page,/id="(?:copyCard|copyMail|mailFallback|cardText|selectCard|full|startChat)"|href="(?:en\/|\.\.\/)?(?:latest|v[0-9.]+)\.txt"|chatgpt\.com\/\?q=/)
    }
    for (const file of [dir+'app.js','share.js','mail.js'])
      assert.doesNotMatch(read(file),/navigator\.clipboard|asText\(|\.txt['"],(?:true|false|!image)/)
    assert.match(read(dir+'app.js'),/JSON\.stringify\(after\)/)
    const ticket=render(rules[lang],{kind:'ticket',lang})
    assert.doesNotMatch(ticket.text.join('\n'),/\/(?:拆信|letter\b)/i)
    assert(!ticket.text.some(line=>/\.txt|full prompt|完整提示词/i.test(line)))
  })

  test(lang+' a long game survives raw JSON export and can be loaded with a matching ticket', () => {
    const data=save('19.14')
    data.lines[0].facts.push(Array.from({length:16000},(_,i)=>String.fromCodePoint(0x4e00+i)).join(''))
    const api=world[lang]
    const currentState=api.upgrade(api.readSave(JSON.stringify(data)))
    assert.equal(currentState.game,current)
    assert.throws(()=>encodePacket(api.pack(rules[lang],currentState)))
    const backup=JSON.stringify(currentState)
    assert(!backup.includes(rules[lang]))
    assert.deepEqual(api.readSave(backup),currentState)
    assert.deepEqual(data.lines,currentState.lines)
    assert.equal(data.game,'19.14')
  })
}
