// After an edition change, run node tools/tickets.cjs --write, then
// node tools/check-release.cjs --write-readers and node tools/tickets.cjs.
// Uses the same @napi-rs/canvas dependency as the migration suite.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {createHash}=require('node:crypto')
const digest=b=>createHash('sha256').update(b).digest('hex')
process.chdir(path.join(__dirname,'..'))
async function check(write=false){
  const {drawCard}=await import('../update/art.js')
  const {encodePacket,decodePacket}=await import('../update/codec.js')
  const info=JSON.parse(fs.readFileSync('release.json'))
  if(write){
    info.version=fs.readFileSync('update/version.txt','utf8').trim().split(' ')[1]
    fs.mkdirSync('tickets',{recursive:true})
  }
  for(const lang of ['zh','en']){
    const body=fs.readFileSync('update/'+(lang==='en'?'en/':'')+'v'+info.version+'.txt','utf8')
    if(!write)assert.equal(digest(body),info[lang])
    const file='tickets/'+lang+'.png'
    const c=createCanvas(1,1)
    if(write)drawCard(c,encodePacket(body),{kind:'ticket',lang,version:info.version})
    const png=write?c.toBuffer('image/png'):fs.readFileSync(file)
    const image=await loadImage(png)
    assert.deepEqual([image.width,image.height],[2000,2500])
    const copy=createCanvas(2000,2500)
    copy.getContext('2d').drawImage(image,0,0)
    assert.equal(decodePacket(copy),body)
    // Long saves keep a permanent, same-version fallback, even after upgrades.
    const fixed='tickets/'+info.version+'/'+lang+'.png'
    if(write&&!fs.existsSync(fixed)){
      fs.mkdirSync(path.dirname(fixed),{recursive:true})
      fs.writeFileSync(fixed,png,{flag:'wx'})
    }
    assert.equal(digest(fs.readFileSync(fixed)),digest(png),'Mismatched archived ticket '+fixed)
    if(write)fs.writeFileSync(file,png)
    else assert.equal(digest(png),info.tickets[lang])
    console.log('Verified',file,info.version,png.length)
  }
}
if(require.main===module)check(process.argv.includes('--write')).catch(e=>{console.error(e);process.exitCode=1})
module.exports=check
