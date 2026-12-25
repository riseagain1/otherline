'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,'..')
const text=file=>fs.readFileSync(path.join(root,file),'utf8')
const info=JSON.parse(text('release.json'))
const home=text('index.html')
const src=text('landing.js')
const version=text('update/version.txt').trim().split(' ')[1]

test('the new opening routes to the current edition and a separate Classic archive',()=>{
  assert.equal(info.version,version)
  assert(!/chatgpt\.com\/\?q=|OL2|双程票/.test(home))
  for(const file of ['otherline-hero.webp','ring.mp3','landing.js','landing.css','release.json','mark.svg','classic/index.html','game.mjs']){
    assert(fs.statSync(path.join(root,file)).size>0,file)
  }
  for(const target of ['classic/','classic/#english','update/','update/en/','update/#share','update/en/#share','update/#receive','update/en/#receive']){
    assert(home.includes('"'+target+'"'),target)
  }
  for(const anchor of ['#play','#play-en','#english'])assert(src.includes(anchor))
  const ids=Array.from(home.matchAll(/ id="([^"]+)"/g),m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const m of src.matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(m[1]),m[1])
  for(const m of home.matchAll(/(?:href|data-en|src)="([^"]+)"/g)){
    if(m[1].startsWith('https://'))continue
    const [url,hash]=m[1].split('#')
    const file=url.split('?')[0]
    if(!file&&hash==='english')continue
    const target=file?text(file.endsWith('/')?file+'index.html':file):home
    if(hash)assert(target.includes('id="'+hash+'"'),m[1])
  }
})
test('release data is local, typed and versioned',async()=>{
  const {parseRelease}=await import('../game.mjs')
  assert.deepEqual(parseRelease(text('release.json')),info)
  for(const version of ['hi','../../foo','19.1/','1.5.4','10']){
    assert.throws(()=>parseRelease(JSON.stringify({...info,version})))
  }
  assert.throws(()=>parseRelease(JSON.stringify({...info,en:'unknown'})))
})
for(const lang of ['zh','en']){
  const dir=lang==='en'?'update/en/':'update/'
  const url=dir+'v'+version+'.txt',full=text(url)
  test(lang+' original PNG backup uses the same complete edition',async()=>{
    const {getGame}=await import('../game.mjs')
    const requests=[]
    const game=await getGame(info,lang,path=>{requests.push(path);return text(path)})
    assert.equal(game.text,full)
    assert.equal(game.text,text(dir+'latest.txt'))
    assert.deepEqual(requests,[url])
    assert.equal(game.version,version)
    assert.equal(game.src,url)
  })
  test(lang+' mismatched, partial and damaged editions cannot be copied or rendered as current',async()=>{
    const {getGame}=await import('../game.mjs')
    const corrupt=full.slice(0,55)+'!'+full.slice(56)
    const other=text(lang==='zh'?'update/en/latest.txt':'update/latest.txt')
    for(const candidate of [corrupt,other,full.slice(0,-1),full+'\n',text('classic/play.en.txt')]){
      await assert.rejects(getGame(info,lang,()=>candidate))
    }
    const game=await getGame(info,lang,path=>path===url?corrupt:full)
    assert.equal(game.src,dir+'latest.txt')
    assert.equal(game.text,full)
    await assert.rejects(getGame(info,lang,()=>{throw Error('offline')}))
  })
}

test('only original images launch games, including no-JavaScript mode',async()=>{
  assert(!/\.txt|clipboard|copyGame|textarea|复制完整|Copy full/i.test(home+src))
  for(const lang of ['zh','en'])assert(home.includes('tickets/'+lang+'.png'))
  await require('./tickets.cjs')()
})
