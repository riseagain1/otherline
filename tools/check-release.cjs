'use strict'
// Run from gh-pages. Optionally supply the main checkout to verify both branches.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {deflateSync} = require('node:zlib')
const root = path.resolve(__dirname, '..')
const read = name => fs.readFileSync(path.join(root, name), 'utf8')
const version = /^OTHERLINE (\d+\.\d+)\n?$/.exec(read('update/version.txt'))?.[1]
assert(version, 'Bad version.txt')
const snapshot = 'v' + version + '.txt'
const world = read('update/world.js')
assert(world.includes("const VERSION='" + version + "'"), 'Update the shared save reader')
const commands = [
 ['联系人','contacts'], ['切换','switch'], ['备注','name'], ['归档','archive'],
 ['置顶','pin'], ['唤醒','wake'], ['时间线','timeline'], ['回顾','recap'],
 ['接入','accept'], ['跳过','skip'], ['分岔','fork'], ['传话','relay'],
 ['重拨','redial'], ['三天后重拨','three'], ['分享','share'], ['匿名','anonymous'],
 ['确认制作','confirm'], ['存档','save'], ['导出','export'], ['检查更新','check'],
 ['确认升级','upgrade'], ['帮助','help'], ['配置','models'], ['分享全部','shareall'],
 ['挂断','hangup'],['退出','exit'],['来电','calls'],['保持连接','connect'],['允许一次','once'],
 ['仅局内','local'],['切断连接','disconnect'],['重新连接','reconnect'],['接听','answer'],['约好','book']
]
const arcade='0.2.16'
const readers={}
function check(lang, dir, title, end, index) {
 const get = name => read('update/' + dir + name)
 const rules = get('latest.txt')
 assert(rules === get(snapshot), lang + ' latest and snapshot differ')
 assert(rules.startsWith('【' + title + version + '】\n'), lang + ' wrong header')
 assert(rules.endsWith('\n' + end) && rules.split('\n' + end).length === 2, lang + ' wrong ending')
 assert(get('index.html').includes('href="models.html"'), lang + ' missing model guide')
 const lobby=index?'【Muyan Arcade · 001 · LETTER】':'【Muyan Arcade · 001 · 来信】'
 const launcher=rules.split('\n'+lobby+'\n')[1]?.split('\n【/MA1】\n')[0]
 assert(launcher?.includes(index?'/lobby':'/大厅')&&launcher.includes(index?'/return':'/继续游戏'),lang+' missing arcade route')
 assert(launcher.includes('/update/'+dir+snapshot)&&launcher.includes('/MUYAN-ARCADE/releases/'+arcade+'/'+lang.toLowerCase()+'.txt')&&launcher.includes('#receive'),lang+' incomplete launcher addresses')
 assert(launcher.includes('【Muyan Arcade '+arcade+' · '+lang.toLowerCase()+'】'),lang+' incorrect arcade header')
 const personality=index?'IDENTITY':'人格演化'
 const [start,stop]=index?['CHOICES','CONNECTIONS']:['分岔','连接']
 const section=name=>rules.indexOf('\n'+name+'\n')
 assert(section(start)>0 && section(start)<section(personality) && section(personality)<section(stop) && launcher.includes(personality),lang+' missing independent identity section')
 const load=rules.split('\n').filter(line=>line.startsWith(index?'PRIVATE SAVE.':'私人读档器。'))
 assert.equal(load.length,1,lang+' unique private save loader')
 assert.deepEqual(load[0].match(/https?:\/\/\S+/g),[
   'https://riseagain1.github.io/otherline/update/'+dir+snapshot,
   'https://riseagain1.github.io/otherline/tickets/'+version+'/'+lang.toLowerCase()+'.png'
 ],lang+' save loader must only reference matching, immutable public files')
 readers[lang.toLowerCase()]=lobby+'\n'+launcher+'\n【/MA1】'
 const station=index?'Egret':'白鹭台'
 const id=index?'【READER ID】':'【来信台标】'
 assert(launcher.includes(id)&&rules.includes('\n'+id+'\n'+(index?'Full':'完整版')+' v'+version+' · '+station+'\n'),lang+' missing full-only station')
 assert(!launcher.includes(station),lang+' do not embed the station name in the QR')
 assert(!launcher.includes(index?'Time Exchange · Lite':'异时通讯局 · 轻量版'),lang+' avoid a competing literal Lite opening')
 assert(launcher.includes(index?'every subsequent turn':'及此后每轮'),lang+' keep the loaded edition after /5')
 const menu=Array.from(launcher.matchAll(/^\/([1-5]) /gm),m=>m[1])
 assert.deepEqual(menu.slice(0,5),['1','2','3','4','5'],lang+' letter menu must be continuous')
 assert(launcher.includes(index?'Currently unavailable':'当前暂不可用'))
 assert(launcher.indexOf('/update/'+dir+snapshot)<launcher.indexOf('\n/1 '),lang+' fetch full rules before menu')
 const recovery=launcher.slice(launcher.indexOf('\n/5 '))
 const url='https://riseagain1.github.io/otherline/update/'+dir+snapshot
 assert(launcher.slice(0,launcher.indexOf('\n/1 ')).includes(url),lang+' first fetch must precede reading')
 assert(recovery.includes(index?'drop out of context':'遇指令找不到规则')&&recovery.includes(url),lang+' restore forgotten rules from the same edition')
 assert(!rules.includes(index?'Offer /4 Watch a short film before':'/4 看短片 仅确认'))
 for(const key of ['identitySummary','calls','callReview','callSummary','disconnectAll','receive','mailFile','mailLinks','mailImageStatus','reissueMail','mailReview','mailStory','mailStatus'])
  assert(get('index.html').includes('id="'+key+'"'),lang+' missing reader element '+key)
 const guide=get('models.html')
 for(const key of ['GPT-6 Luna','GPT-6.2 Sol','Claude Sonnet 5.5','Gemini Helium','Kimi K3.2 Flash','DeepSeek V4.1 Flash','id="tests"','Playable','Untested','v'+version,index?'../../#play-en':'../#play'])
   assert(guide.includes(key), lang+' incomplete model guide: '+key)
 const opening=index
   ? ['*Time Exchange · OTHERLINE v'+version+'*','**Me next year**','','Hey, you there?','','I just sent myself a text. Why does it say it got delivered a year ago?',end]
   : ['*异时通讯局 · OTHERLINE v'+version+'*','**明年的我**','','在吗？','','我刚给自己发了条消息，怎么显示一年前就送达了？',end]
 assert(rules.endsWith(opening.join('\n')),lang+' unexpected text in opening')
 const hash = createHash('sha256').update(rules).digest('hex')
 assert(get('app.js').includes("const hash='" + hash + "'"), lang + ' integrity check failed')
 assert(get('index.html').includes('id="ticket"'), lang+' missing ticket download')
 for(const file of ['index.html','models.html','history.html']) {
  assert(!/href="(?:[^"]*\/)?(?:latest|v[0-9.]+)\.txt"|chatgpt\.com\/\?q=|id="(?:full|copyMail|copyCard|cardText|mailFallback)"/.test(get(file).replace(/href="https:\/\/github\.com\/[^"]+\/commits\/[^"]+"/g,'')), lang+' direct prompt link in '+file)
 }
 assert(get('index.html').includes(index ? 'href="../" lang="zh-Hans"' : 'href="en/"'), lang + ' language link')
 assert(get('history.html').includes('id="v'+version.replace('.','-')+'"'), lang + ' missing release note')
 assert(rules.includes(index ? 'schema 2, game "' + version + '"' : 'schema整数2，game字符串' + version), lang + ' schema')
 const slashes = new Set(rules.match(/\/[a-z一-龥]+/g))
 for(const pair of commands) assert(slashes.has('/' + pair[index]), lang + ' missing /' + pair[index])
 for(const key of [index?'IDENTITY':'人格演化','line.evo','origin','320','160','64','thread_mode=existing_chat','review=true','line.self','extra.calls','slot','lastAt','revision','branchId','parentId','savedAt','OL2','/5','/update/version.txt'])
  assert(rules.includes(key), lang + ' missing ' + key)
 const bytes = deflateSync(Buffer.from(rules), {level:9}).length
 assert(bytes <= 10680, lang + ' exceeds the four-code limit')
 console.log(lang, version, bytes + ' compressed bytes', hash)
 return rules
}
const zh = check('ZH','','异时来电','【正文完】',0)
const en = check('EN','en/','OTHERLINE ','【END】',1)
assert(read('index.html').includes('href="tickets/en.png"'))
assert(read('CHANGELOG.md').includes('## v'+version+' · '), 'Missing release record')
// Bundle the same miniature readers on the site for offline recovery.
// Refresh them with node tools/check-release.cjs --write-readers.
const bundle='// Generated by tools/check-release.cjs --write-readers. Do not edit.\n'+
  'export const readers=Object.freeze('+JSON.stringify(readers,null,2)+')\n'
if(process.argv.includes('--write-readers'))fs.writeFileSync(path.join(root,'update/readers.js'),bundle)
assert(read('update/readers.js')===bundle,'Regenerate the bundled letter readers')
// The homepage uses the exact same edition as the update center. Regenerate
// both the tiny manifest and the reader bundle with --write-readers.
const digest=body=>createHash('sha256').update(body).digest('hex')
const tickets=Object.fromEntries(['zh','en'].map(lang=>[lang,digest(fs.readFileSync(path.join(root,'tickets',lang+'.png')))]))
const entry=JSON.stringify({version,zh:digest(zh),en:digest(en),tickets},null,2)+'\n'
if(process.argv.includes('--write-readers'))fs.writeFileSync(path.join(root,'release.json'),entry)
assert(read('release.json')===entry,'Regenerate release.json using --write-readers')
if (process.argv[2] && process.argv[2]!=='--write-readers') {
 const main = name => fs.readFileSync(path.resolve(process.argv[2], name), 'utf8')
 assert(main('editions/zh/'+snapshot)===zh, 'Divergent Chinese backup')
 for (const file of ['editions/en/' + snapshot,'call/live.en.txt','CALL.en.md','CONTACTS.en.md'])
  assert(main(file) === en, 'Divergent English copy in ' + file)
 for (const file of ['PLAY.en.md','LIVE.en.md']) {
  const page = main(file)
  assert(page.includes('https://riseagain1.github.io/otherline/#play-en') && page.includes('v'+version) && page.includes('PNG'),file+' needs the image-only entry')
  assert(!/chatgpt\.com\/\?q=|\.txt\b|【OTHERLINE /.test(page),file+' exposed a text start')

 }
 assert(main('README.md').includes('Play OTHERLINE in English · v' + version))
 console.log('English repository entries match the public edition.')
}
