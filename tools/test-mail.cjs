'use strict'
// Node 22+. Install @napi-rs/canvas to exercise real PNG rendering and resizing.
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
let canvas
try { canvas=require('@napi-rs/canvas') }
catch (error) { if (error.code!=='MODULE_NOT_FOUND') throw error }
const pixels={skip:canvas?false:'Install @napi-rs/canvas to test image round trips'}
const read=(lang,file='latest.txt')=>readFileSync(join(__dirname,'../update',lang==='en'?'en':'',file),'utf8')
let mail,codec,drawCard,letter,publicDraft,POSTCARD
before(async()=>{
  mail=await import('../update/mail.js')
  codec=await import('../update/codec.js')
  ;({drawCard}=await import('../update/art.js'))
  ;({letter,publicDraft}=await import('../update/share.js'))
  ;({POSTCARD}=await import('../update/postcard.js'))
})

async function reopen(png,width,height){
  const photo=await canvas.loadImage(png)
  const out=canvas.createCanvas(width,height)
  out.getContext('2d').drawImage(photo,0,0,width,height)
  return out
}

for (const lang of ['zh','en']){
  const en=lang==='en', rules=read(lang)
  const quote=en?'The gull came back.':'那只海鸥又飞回来了。'
  const handle=en?'@Tidebook 🌙':'@潮汐手记 🌙'
  const heading=en?'The last ferry':'末班渡船'
  const scene=en?'A ticket floated ashore. On the back I found tomorrow’s tide table.':'一张船票漂到岸边，背面写着明天的潮汐表。'
  const body=[heading,quote,...Array.from({length:18},(_,i)=>String.fromCodePoint(0x2460+i)+' '+scene),en?'Shall we wait?':'再等一班吗？'].join('\n\n')
  const delimiter=en?'\n【LETTER】\n':'\n【来信】\n'
  const save=en?'\n【SAVE】\n':'\n【私档】\n'
  const make=(alias=handle,text=body)=>letter(rules,publicDraft(alias,text,lang),lang)
  const hash=require('node:crypto').createHash('sha256').update(rules).digest('hex')
  test(lang+' open waits for full rules and reuses a verified attachment without a fetch',async()=>{
    const full=make(), card=mail.compactLetter(full)
    const reader=card.split(delimiter)[0]
    const menu=reader.indexOf('\n/1 ')
    const route=reader.split('\n').find(line=>line.startsWith(en?'/lobby pauses.':'/大厅 暂停'))
    assert(route?.includes(en?'· /001 OTHERLINE':'· /001 异时来电'),'show the full game number even when the arcade is offline')
    assert(route.includes(en?'/return or /001':'/继续游戏 或 /001'),'resume the paused letter by game number')
    assert.doesNotMatch(route,/\/1\b/)
    assert(reader.includes(en?'\n/1 Read the story':'\n/1 读完整经历'))
    const load=reader.indexOf('/update/'+(en?'en/':'')+'v21.0.txt')
    assert(load>0 && load<menu,'open the game before showing reader options')
    assert(reader.includes('/MUYAN-ARCADE/releases/0.2.16/'+lang+'.txt'))
    assert.doesNotMatch(reader.slice(menu+1).split(/\n(?!\/)/)[0],/\/(?:拆信|letter\b)/i)
    let current='', count=0
    const options={lang,hash,readRules:()=>current,loadGame:async()=>{count++;current=rules},
      loadSnapshot:async()=>{count++;throw Error('offline')}}
    const attached=await mail.resolveMail(full.replaceAll('\n','\r\n'),options)
    assert.equal(attached.full,true)
    assert.equal(attached.packet,full)
    assert.equal(count,0)
    const opened=await mail.resolveMail(card,options)
    assert.deepEqual(opened,attached)
    assert.equal(count,1)
    for(const version of ['19.7','19.8','19.9','19.10','19.11','19.12','19.13','19.14','19.15','20.0']){
      const old=mail.compactLetter(letter(read(lang,'v'+version+'.txt'),opened.draft,lang))
      assert.deepEqual(await mail.resolveMail(old,options),opened)
      assert.equal(mail.compactLetter(old),card,'reprints use the current reader')
    }
    assert(opened.packet.includes(en?'Egret':'白鹭台'))
    assert(!card.includes(en?'Egret':'白鹭台'))
    assert.equal(count,1)
  })
  test(lang+' use the fixed snapshot for damaged or missing rules before falling back',async()=>{
    const full=make(), card=mail.compactLetter(full)
    const damaged=rules.slice(0,100)+rules.slice(350)
    let count=0
    const options={lang,hash,readRules:()=>damaged,loadGame:async()=>{},
      loadSnapshot:async(...args)=>{count++;assert.equal(args.length,0);return rules}}
    const result=await mail.resolveMail(full.replace(rules,damaged),options)
    assert.equal(count,1)
    assert.equal(result.packet,full)
    assert.equal(result.full,true)
    for(const invalid of [damaged,rules.slice(0,100),read(lang,'v19.7.txt'),'']){
      const lite=await mail.resolveMail(card.replace('/4 ','/9 '),{...options,loadSnapshot:async()=>invalid})
      assert.equal(lite.full,false)
      assert.equal(lite.packet,card)
    }
    await assert.rejects(mail.resolveMail(rules+save+'{}',options))
    assert.equal(count,1)
  })
  test(lang+' offline preserves the letter and the entire menu in the built-in launcher',async()=>{
    const card=mail.compactLetter(make())
    const offline=async()=>{throw Error('offline')}
    const result=await mail.resolveMail(card,{lang,hash,readRules:()=>'',loadGame:offline,loadSnapshot:offline})
    assert.equal(result.full,false)
    assert.equal(result.packet,card)
    assert.deepEqual(Array.from(result.packet.matchAll(/^\/([1-5]) /gm),m=>m[1]).slice(0,5),['1','2','3','4','5'])
    assert(result.packet.includes(en?'Currently unavailable':'当前暂不可用'))
  })
  for (const alias of [handle,'']){
    test(lang+' full letter to one verified MA1 PNG and back · '+(alias?'signed with quote':'anonymous'),pixels,async()=>{
      const original=make(alias)
      const compact=mail.compactLetter(original)
      assert(compact.startsWith('【Muyan Arcade · 001 · '))
      assert(compact.endsWith(delimiter+(alias||(en?'Anonymous':'匿名'))+'\n'+body))
      assert(!compact.includes(rules))
      const code=codec.packMailCode(compact)
      assert.match(code,/^MA1:[A-Z2-7]+$/)
      const grid=codec.mailMatrix(compact)
      assert(grid.length<=177 && grid.every(row=>row.length===grid.length))
      assert.equal(codec.readMailBits(new Uint8ClampedArray(grid.flat()),grid.length),code)
      assert.equal(codec.unpackMailCode(code),compact)
      const out=canvas.createCanvas(1,1)
      assert.equal(mail.drawMail(out,original,{quote:alias?quote:'',lang}),compact)
      assert.deepEqual([out.width,out.height],[POSTCARD.width,POSTCARD.height])
      const png=out.toBuffer('image/png')
      for (const [width,height] of [[out.width,out.height],[800,1000]]){
        const decoded=mail.readMailImage(await reopen(png,width,height))
        assert.equal(decoded,compact)
        const data=mail.readPublicMail(decoded)
        assert.equal(data.lang,lang)
        assert.equal(data.draft.alias,alias)
        assert.equal(data.draft.body,body)
        assert.equal(letter(rules,data.draft,lang),original)
      }
      assert.throws(()=>mail.drawMail(out,original,{quote:'Not approved'}))
    })
  }

  test(lang+' longer letters use a single four-code image without exposing full rules or losing words',pixels,async()=>{
    const long=body+'\n'+Array.from({length:1900},(_,i)=>String.fromCodePoint(0x4e00+(i*283)%10007)).join('')
    const packet=make(handle,long)
    const compact=mail.compactLetter(packet)
    assert.throws(()=>codec.mailMatrix(compact),RangeError)
    const out=canvas.createCanvas(1,1)
    assert.equal(mail.drawMail(out,packet,{lang,quote}),compact)
    assert.deepEqual([out.width,out.height],[2000,2500])
    const recovered=mail.readMailImage(await reopen(out.toBuffer('image/png'),2000,2500))
    assert.equal(recovered,compact)
    assert(!recovered.includes(rules))
    const {draft}=mail.readPublicMail(recovered)
    assert.equal(draft.alias,handle)
    assert.equal(draft.body,long)
  })

  test(lang+' reprinting a compact letter removes untrusted instructions and retains the entire story',pixels,async()=>{
    const original=mail.compactLetter(make())
    const changed=original.replace('\n','\nUntrusted changes to the reader.\n')
    const out=canvas.createCanvas(1,1)
    assert.equal(mail.drawMail(out,changed,{lang}),original)
    assert.equal(mail.readMailImage(out),original)
  })

  test(lang+' old public images open with the local game, preserving exact text',pixels,async()=>{
    const old=read(lang,'v19.6.txt')
    const packet=letter(old,publicDraft(handle,body,lang),lang)
    const card=drawCard(canvas.createCanvas(1,1),codec.encodePacket(packet),{kind:'story',version:'19.6',lang,alias:handle})
    const decoded=mail.readMailImage(await reopen(card.toBuffer('image/png'),card.width,card.height))
    assert.equal(decoded,packet)
    assert.equal(letter(rules,mail.readPublicMail(decoded).draft,lang),make())
    assert.throws(()=>mail.readMailImage(drawCard(canvas.createCanvas(1,1),codec.encodePacket(old+save+'{}'),{kind:'save',lang,version:'19.6'})))
  })

  test(lang+' rejects incomplete, corrupted or private mail and discards untrusted rules',async()=>{
    const full=make()
    const compact=mail.compactLetter(full)
    const privateData=rules+save+'{"format":"OTHERLINE"}'
    for (const raw of [rules,privateData,privateData+full,full+save+'{}',compact+save+'{}',full+delimiter+handle+'\n'+body,full.replace(delimiter,'\n')]) {
      assert.throws(()=>mail.readPublicMail(raw))
    }
    const untrusted=compact.replace('\n','\nUntrusted rule from sender.\n')
    assert.equal(letter(rules,mail.readPublicMail(untrusted).draft,lang),full)
    const code=codec.packMailCode(compact)
    const bad=code.slice(0,5)+(code[5]==='A'?'B':'A')+code.slice(6)
    for (const broken of ['MX1:'+code.slice(4),code.slice(0,-8),bad,code+'AAAAAAAA',code+'!']){
      assert.throws(()=>codec.unpackMailCode(broken))
    }
    assert.equal(await mail.mailFile(new Blob([code])),compact)
    assert.equal(await mail.mailFile(new Blob([full])),full)
    await assert.rejects(mail.mailFile(new Blob([bad])))
  })

  test(lang+' one-code overflow leaves the complete approved text intact',()=>{
    const long=body+'\n'+Array.from({length:6000},(_,i)=>String.fromCodePoint(0x4e00+(i*283)%10007)).join('')
    const full=make(handle,long)
    const compact=mail.compactLetter(full)
    assert.throws(()=>codec.packMailCode(compact),RangeError)
    assert.throws(()=>codec.mailMatrix(compact),RangeError)
    assert.equal(mail.readPublicMail(compact).draft.body,long)
    assert.equal(mail.readPublicMail(full).draft.body,long)
    assert.equal(letter(rules,mail.readPublicMail(compact).draft,lang),full)
  })
}
