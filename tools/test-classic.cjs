'use strict'
// node --test tools/test-classic.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {readFileSync,existsSync} = require('node:fs')
const {join} = require('node:path')
const vm = require('node:vm')
const root = join(__dirname,'..')
const read = name => readFileSync(join(root,name),'utf8')
const index = read('classic/index.html')
const css = read('classic/ticket.css')
const script = read('classic/ticket.js')

// These are the original prompts on the red ticket and the English Classic page.
const editions = [
  ['chinese','zh-Hans','play.txt','27dff26de12d535ef86d1054107c35b4fc4eea029af98baac2bb341df10d993a'],
  ['english','en','classic/play.en.txt','26af84ffe866cb4cdbbd0de4f1bd3db5cab3afee0d00f1fae289249277c81ef4']
]
for (const [id,lang,filename,expected] of editions) {
  const section = index.split('<section id="'+id+'"')[1].split('</section>')[0]
  const href = section.match(/<a class="answer" href="([^"]+)"/)[1]
  const prompt = new URL(href).searchParams.get('q')
  test('Classic '+lang+' retains its printed prompt and its archive links',()=>{
    assert(href.startsWith('https://chatgpt.com/?q='))
    assert.equal(createHash('sha256').update(prompt).digest('hex'),expected)
    // play.txt is retained at its old address, even in a sparse Pages checkout.
    if (id==='english'||existsSync(join(root,filename))) assert.equal(read(filename),prompt)
    assert(section.includes(id==='english'?'href="play.en.txt"':'href="../play.txt"'))
    assert(section.includes(id==='english'?'href="../#english"':'href="../"'))
    assert(section.includes(id==='english'?'href="#chinese"':'href="#english"'))
    const suffix=id==='english'?'en':'zh'
    for(const path of ['README.md','PLAY.'+suffix+'.md','LIVE.'+suffix+'.md','BLIND.md','CONTACTS.'+suffix+'.md','OTHERLINE.html']){
      assert(section.includes('https://github.com/riseagain1/otherline/blob/main/classic/'+path),path)
    }
    assert(css.includes('#english:not(:target)')&&css.includes('#english:target~#chinese'))
  })
  test('Classic '+lang+' copies the exact text and supports manual copying offline',async()=>{
    let copy, value, selected=false
    const button = {hidden:true,addEventListener(event,handler){assert.equal(event,'click'); copy=handler}}
    const field = {hidden:true,focus(){},select(){selected=true}}
    const nodes = {'.status':{},'[data-copy]':button,textarea:field,'.answer':{href}}
    const document = {documentElement:{},querySelectorAll(){return [{querySelector:key=>nodes[key],closest:()=>({lang})}]}}
    const navigator = {clipboard:{writeText(s){value=s}}}
    vm.runInNewContext(script,{URL,navigator,document,location:{hash:'#'+id},window:{addEventListener(){}}})
    assert.equal(document.documentElement.lang,lang)
    assert.equal(button.hidden,false)
    await copy()
    assert.equal(value,prompt)
    assert.equal(field.hidden,true)
    delete navigator.clipboard
    await copy()
    assert.equal(field.hidden,false)
    assert.equal(field.value,prompt)
    assert.equal(selected,true)
  })
}
