'use strict'
// Run with node --test tools/test-private-saves.cjs. As in test-mail.cjs,
// @napi-rs/canvas enables the additional PNG file round trips.
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
let canvas
try { canvas=require('@napi-rs/canvas') }
catch (error) { if(error.code!=='MODULE_NOT_FOUND') throw error }
const pixels={skip:canvas?false:'Install @napi-rs/canvas to test PNG round trips'}
const read=file=>readFileSync(join(__dirname,'../update',file),'utf8')
const version=read('version.txt').trim().split(' ')[1]
let saveImage,readSave,encodePacket,decodePacket,drawCard
before(async()=>{
  ;({saveImage}=await import('../update/saves.js'))
  ;({readSave}=await import('../update/world.js'))
  ;({encodePacket,decodePacket}=await import('../update/codec.js'))
  ;({drawCard}=await import('../update/art.js'))
})

function small(){
  return {
    format:'OTHERLINE',schema:2,game:version,id:'private-demo',revision:1,savedAt:null,
    active:'a',previous:null,settings:{memory:'session',mode:'story',hidden:false},
    premise:'',player:'',open:[],events:[],
    lines:[{id:'a',name:'A',clock:{year:1,skip:0,lastAt:null},
      facts:[],unknown:[],last:'Hi',pending:[],unread:[]}]
  }
}

// Different characters keep the stress payload from collapsing to a few bytes.
function long(size=1800){
  const s=small()
  s.id='private-test-session'
  s.revision=9
  s.savedAt='2026-12-26T10:05:00+08:00'
  s.lines[0].branchId='home'
  s.lines[0].facts.push(Array.from({length:size},(_,i)=>String.fromCodePoint(0x4e00+i)).join(''))
  s.lines.push({
    id:'b',name:'B',nick:'小舟 🌙',parentId:'a',branchId:'sea',forkLabel:'The last ferry',
    clock:{year:2,skip:3,lastAt:'2026-12-22T08:30:00Z'},
    facts:['The key is missing'],unknown:['private-only'],last:'Still there?',
    pending:['Check the dock'],unread:['One','二\n三']
  })
  s.previous='b'
  s.invite={from:'b',label:'回家'}
  s.events.push({id:'event-1',from:'player',to:'b',text:'Wait',effect:null})
  s.extra={redial:{days:3,seen:true}}
  return s
}

async function reopen(image){
  const photo=await canvas.loadImage(image)
  const copy=canvas.createCanvas(photo.width,photo.height)
  copy.getContext('2d').drawImage(photo,0,0)
  return decodePacket(copy)
}

for(const lang of ['zh','en']){
  const en=lang==='en',dir=en?'en/':''
  const rules=read(dir+'latest.txt')
  const separator=en?'\n【SAVE】\n':'\n【私档】\n'
  const end=en?'\n【END】':'\n【正文完】'
  const snapshot='https://riseagain1.github.io/otherline/update/'+dir+'v'+version+'.txt'
  const ticket='https://riseagain1.github.io/otherline/tickets/'+version+'/'+lang+'.png'
  function checkPacket({packet,options},state,compact){
    assert.deepEqual(options,{kind:'save',lang,version,count:state.lines.length,revision:state.revision,compact})
    const [header,data,...other]=packet.split(separator)
    assert.equal(other.length,0)
    assert.equal(data,JSON.stringify(state))
    assert.deepEqual(readSave(packet),state)
    if(!compact) return assert.equal(header,rules)
    const [title,reader]=header.split('\n')
    assert.equal(title,rules.split('\n')[0])
    assert(reader.startsWith(en?'PRIVATE SAVE.':'私人读档器'))
    assert(rules.includes('\n'+reader+'\n'))
    assert.equal(header,title+'\n'+reader+end)
    assert(header.length<rules.length)
    assert(!header.includes(state.id) && !header.includes('private-only'))
    assert(header.includes(snapshot))
    assert(header.includes(ticket))
    assert.doesNotMatch(header,/latest\.txt|\.(?:txt|png)[?#]/)
    assert.doesNotMatch(header.replaceAll(snapshot,'').replaceAll(ticket,''),/https?:\/\//)
  }

  test(lang+' small save uses the full offline rules without a second render',async()=>{
    const state=small(),calls=[]
    const image=Buffer.from('verified')
    const result=await saveImage(rules,state,lang,async(packet,options)=>{
      calls.push({packet,options})
      encodePacket(packet)
      return image
    })
    assert.equal(result.mode,'full')
    assert.equal(result.image,image)
    assert.equal(calls.length,1)
    checkPacket(calls[0],small(),false)
  })

  test(lang+' a failed full-image verification retries the same revision with a compact reader',async()=>{
    const state=long(),original=structuredClone(state),calls=[]
    const image=Buffer.from('verified')
    const result=await saveImage(rules,state,lang,async(packet,options)=>{
      calls.push({packet,options})
      if(calls.length===1) throw Error('readback mismatch')
      return image
    })
    assert.equal(result.mode,'compact')
    assert.equal(result.image,image)
    assert.equal(calls.length,2)
    checkPacket(calls[0],original,false)
    checkPacket(calls[1],original,true)
    assert.deepEqual(state,original)
    const packet=calls[1].packet
    assert.throws(()=>readSave(packet.slice(0,-1)))
    assert.throws(()=>readSave(packet.replace(version,'19.0')))
    assert.throws(()=>readSave(packet.replace(separator,en?'\n【LETTER】\n':'\n【来信】\n')))
  })

  test(lang+' real four-code overflow removes only the rules and preserves all private data',async()=>{
    const state=long(),original=structuredClone(state),calls=[]
    const result=await saveImage(rules,state,lang,async(packet,options)=>{
      calls.push({packet,options})
      return encodePacket(packet)
    })
    assert.equal(result.mode,'compact')
    assert.equal(result.image.length,4)
    assert.equal(calls.length,2)
    checkPacket(calls[0],original,false)
    checkPacket(calls[1],original,true)
  })

  test(lang+' oversize progress or two failed renders leave a complete restorable JSON backup',async()=>{
    for(const overflow of [true,false]){
      const state=overflow?long(16000):small(),original=structuredClone(state)
      const calls=[]
      const result=await saveImage(rules,state,lang,async(packet,options)=>{
        calls.push({packet,options})
        if(overflow) return encodePacket(packet)
        throw Error('verification failed')
      })
      assert.equal(result.mode,'backup')
      assert.equal(result.image,null)
      assert.equal(calls.length,2)
      checkPacket(calls[0],original,false)
      checkPacket(calls[1],original,true)
      assert.deepEqual(readSave(JSON.stringify(state)),original)
    }
  })

  test(lang+' damaged progress, wrong editions and incomplete rules fail before image generation',async()=>{
    let renders=0
    const render=async()=>{renders++;return Buffer.from('invalid')}
    for(const [text,state] of [
      [rules,{...small(),active:'missing'}],
      [rules,{...small(),game:'19.14'}],
      [read(en?'latest.txt':'en/latest.txt'),small()],
      [rules.replace(version,'19.0'),small()],
      [rules.replaceAll(snapshot,'https://example.org/invalid'),small()],
      [rules.replaceAll(ticket,ticket+'?progress=123'),small()],
      [rules.slice(0,-1),small()]
    ]) await assert.rejects(saveImage(text,state,lang,render))
    assert.equal(renders,0)
  })

  test(lang+' both private formats survive PNG encoding, reopening and four-code decoding',pixels,async()=>{
    for(const [state,mode] of [[small(),'full'],[long(),'compact']]){
      const original=structuredClone(state)
      const result=await saveImage(rules,state,lang,async(packet,options)=>{
        const out=canvas.createCanvas(1,1)
        drawCard(out,encodePacket(packet),options)
        const image=out.toBuffer('image/png')
        if(await reopen(image)!==packet) throw Error('readback mismatch')
        return image
      })
      assert.equal(result.mode,mode)
      assert.deepEqual(readSave(await reopen(result.image)),original)
    }
  })
}
