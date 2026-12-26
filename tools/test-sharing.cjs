'use strict'
// Node 22+ · node --test tools/test-sharing.cjs
const {test,before} = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const path = require('node:path')
const read = name => readFileSync(path.join(__dirname,'../update',name),'utf8')
const version = read('version.txt').trim().split(' ')[1]
let publicDraft,letter,initShare,encodePacket
before(async () => {
  ;({publicDraft,letter,initShare} = await import('../update/share.js'))
  ;({encodePacket} = await import('../update/codec.js'))
})

// Use the page's real element IDs. Record outputs instead of making download URLs.
function editor(t,lang,rules,png) {
  const html = read(lang==='en'?'en/index.html':'index.html')
  const el = Object.fromEntries(Array.from(html.matchAll(/id="([^"]+)"/g),m=>[m[1],{value:'',focus(){}}]))
  const events = {}, links = [], calls = []
  globalThis.document = {getElementById:id=>el[id]}
  globalThis.location = {hash:'#share'}
  globalThis.window = {addEventListener:(name,fn)=>{events[name]=fn}}
  t.after(()=>{delete globalThis.document;delete globalThis.location;delete globalThis.window})
  initShare({
    lang,version,readRules:()=>rules,
    png(packet,options){calls.push({packet,options});return png?png(packet):new Blob(['PNG'])},
    show(id,value='',error=false){Object.assign(el[id],{textContent:value,error})},
    release(id){assert.equal(id,'shareLinks');links.length=0},
    link(id,blob,label,name,primary){assert.equal(id,'shareLinks');links.push({blob,name,primary})}
  })
  assert.equal(el.share.open,true)
  const input = (id,value)=>{el[id].value=value;el[id].oninput()}
  return {el,links,calls,input,preview:el.previewStory.onclick,create:el.makeCard.onclick,hide:events.pagehide}
}

for (const lang of ['zh','en']) {
  const en = lang==='en'
  const rules = read(en?'en/latest.txt':'latest.txt')
  const prefix = rules+(en?'\n【LETTER】\n':'\n【来信】\n')
  const anonymous = en?'Anonymous':'匿名'
  const handle = en?'@AnonymousByTheRiver 🌙':'@匿名小满 👩🏽‍🚀'
  const story = en?'“Keep the key.”\nI stayed.':'“别扔钥匙。”\n我留了下来。'

  test(lang+' public draft keeps the approved name and story exactly once', () => {
    for (const raw of ['', '匿名','/匿名','Anonymous','/ANONYMOUS', handle,'Anonymous123 ✨']) {
      const alias = [handle,'Anonymous123 ✨'].includes(raw)?raw:''
      const draft = publicDraft(' '+raw+' ',story.replace('\n','\r\n'),lang)
      assert(Object.isFrozen(draft))
      assert.equal(draft.alias,alias)
      assert.equal(draft.credit,alias||anonymous)
      assert.equal(draft.body,story)
      assert.equal(letter(rules,{...draft,credit:'discarded'},lang),prefix+(alias||anonymous)+'\n'+story)
    }
  })

  test(lang+' private data, code fragments and embedded contact details stay out of public packets', () => {
    const save = '{"format":"OTHERLINE","schema":2,"lines":[]}'
    for (const body of [' ',save,'{"origin":["shared"]}','{"evo":{"m":["private"]}}',
      'Private: {"c":["a→b"]}','"legacyEvo_":{}','"legacyOrigin":[]',
      '【私档】','【SAVE】','【旧摘要】','【LEGACY】','【来信】','【LETTER】',
      'OL1｜ticket','OL2|summary','OL19A:ABCD','mail@example.org','138 1234 5678',rules+'\n【SAVE】\n'+save]) {
      assert.throws(()=>publicDraft(handle,body,lang))
      assert.throws(()=>letter(rules,{alias:handle,body},lang))
    }
    for (const code of ['OL1｜ticket','OL2 | summary','OL19A:AAAA','OL19B:BBBB','OL19C:CCCC','OL19D:DDDD']) {
      for (const mixed of [code+story,story+code+'…',story+' — '+code])
        assert.throws(()=>publicDraft(handle,mixed,lang))
    }
    for (const alias of ['@A\n@B','a\u202eb','/save','【私档】',save,'a@example.org'])
      assert.throws(()=>publicDraft(alias,story,lang))
  })

  test(lang+' preview is required, rechecked and invalidated on every edit', async t => {
    const {el,input,preview,create,links,calls,hide} = editor(t,lang,rules)
    input('handle',handle)
    input('story',story+'\n【SAVE】\n{"format":"OTHERLINE"}')
    preview()
    await create()
    assert(el.shareReview.hidden && el.shareStatus.error)
    assert.equal(calls.length+links.length,0)
    input('story',story)
    await create()
    preview()
    assert.equal(el.publicName.textContent,handle)
    assert.equal(el.publicText.textContent,story)
    assert.equal(calls.length+links.length,0)
    el.story.value+='!'
    await create()
    assert(el.shareReview.hidden && el.shareStatus.error)
    assert.equal(calls.length+links.length,0)
    preview()
    await create()
    assert.equal(calls[0].packet,prefix+handle+'\n'+story+'!')
    const {kind,version:cardVersion,alias,lang:locale} = calls[0].options
    assert.deepEqual([kind,cardVersion,alias,locale],['story',version,handle,lang])
    assert.deepEqual(links.map(x=>x.name),['Story.png'])
    assert.equal(await links[0].blob.text(),'PNG')
    for (const [id,value] of [['handle','/'+anonymous],['story',story],['coverQuote',story.split('\n')[0]]]) {
      input(id,value)
      const before = calls.length
      await create()
      assert(el.shareReview.hidden)
      assert.equal(links.length,0)
      assert.equal(calls.length,before)
      preview()
      await create()
      assert.equal(calls.at(-1).options.alias,'')
      assert.deepEqual(links.map(x=>x.name),['Story.png'])
      assert.equal(calls.at(-1).packet,prefix+anonymous+'\n'+el.story.value)
    }
    hide()
    assert.equal(links.length,0)
    assert(el.shareReview.hidden)
    for (const id of ['handle','story','coverQuote']) assert.equal(el[id].value,'')
    for (const id of ['publicText','publicName','publicQuote','shareStatus']) assert.equal(el[id].textContent,'')
  })

  test(lang+' late image results cannot publish an old draft or revive a cleared page', async t => {
    const pending = []
    const {el,input,preview,create,links,hide} = editor(t,lang,rules,()=>{
      const job = Promise.withResolvers()
      pending.push(job)
      return job.promise
    })
    input('story',story)
    preview()
    const old = create()
    input('handle',handle)
    preview()
    const fresh = create()
    pending[0].resolve(new Blob(['old']))
    await old
    assert(el.makeCard.disabled)
    assert.equal(links.length,0)
    pending[1].resolve(new Blob(['new']))
    await fresh
    assert.equal(await links[0].blob.text(),'new')
    const last = create()
    hide()
    pending[2].reject(Error('late failure'))
    await last
    assert.equal(links.length,0)
    assert.equal(el.shareStatus.textContent,'')
  })

  test(lang+' QR overflow leaves the complete public draft in the editor without exporting rules', async t => {
    const body = story+'\n'+Array.from({length:15000},(_,i)=>String.fromCodePoint(0x4e00+i)).join('')+'\nFin.'
    const {el,input,preview,create,links,calls} = editor(t,lang,rules,encodePacket)
    input('story',body)
    input('handle',handle)
    preview()
    await create()
    assert.equal(calls.length,1)
    assert.equal(links.length,0)
    assert(el.shareStatus.error)
    assert.equal(el.story.value,body)
    assert.equal(el.publicText.textContent,body)
    assert.equal(el.handle.value,handle)
    assert.equal(calls[0].packet,prefix+handle+'\n'+body)
  })
}

for (const lang of ['zh','en']) {
  test(lang+' only an explicitly previewed excerpt of this story can appear on the cover', async t=>{
    const rules = read(lang==='en'?'en/latest.txt':'latest.txt')
    const quote = lang==='en'?'Thirty-seven Sundays':'三十七个星期天'
    const body = quote+'。\n——'
    for (const excerpt of [body, 'Other', 'K'.repeat(lang==='en'?49:23)])
      assert.throws(()=>publicDraft('',body+'K'.repeat(50),lang,excerpt))
    const {el,input,preview,create,links,calls} = editor(t,lang,rules)
    input('story',body)
    preview()
    await create()
    assert.equal(calls[0].options.quote,'')
    input('coverQuote',quote)
    assert(el.shareReview.hidden && !links.length)
    preview()
    assert(el.publicQuote.textContent.includes(quote))
    await create()
    assert.equal(calls[1].options.quote,quote)
    assert.equal(calls[0].packet,calls[1].packet)
    input('story','another story')
    preview()
    await create()
    assert(el.shareReview.hidden && !links.length && calls.length===2)
  })
}
