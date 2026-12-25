'use strict'
const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {version, prompt, center, ticket} = require('../scripts/english.cjs')
const home = require('../scripts/home.cjs')
const file = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8')
const publicRoot='https://riseagain1.github.io/otherline/'

test('English compatibility routes retain a byte-exact current edition', () => {
 assert.equal(prompt, file('editions/en/v' + version + '.txt'))
 assert.equal(prompt.split('\n')[0], '【OTHERLINE ' + version + '】')
 assert.equal(prompt.split('\n').at(-1),'【END】')
 for (const raw of ['CALL.en.md','CONTACTS.en.md','call/live.en.txt']) assert.equal(file(raw),prompt)
 assert.doesNotMatch(prompt, /🟠|🟢|🟣|23:17/)
})

test('both current guides and README direct new games to original PNGs only', () => {
 assert.equal(ticket, publicRoot + '#play-en')
 const zh = file('editions/zh/v'+version+'.txt')
 assert(zh.startsWith('【异时来电'+version+'】\n') && zh.endsWith('\n【正文完】'))
 for (const name of ['README.md','PLAY.en.md','LIVE.en.md']) {
  const page = file(name)
  for(const key of [ticket, publicRoot + '#play)', 'v'+version, 'PNG', center+'models.html']) assert(page.includes(key), name+' missing '+key)
  assert(!page.includes(prompt) && !page.includes(zh))
  assert.doesNotMatch(page,/\x60{3}|【OTHERLINE |【异时来电\d|\.txt\b|\/editions\/|CALL\.en\.md|CONTACTS\.en\.md|chatgpt\.com\/\?q=|raw\.githubusercontent|复制|提示词|完整文本|全文|full prompt|plain text|paste the|copy the/i)
 }
 const readme = file('README.md')
 assert.equal(readme,home(version))
 assert(readme.includes('只发送这张原图') && readme.includes('同版本的主票原图'))
 assert(readme.includes('original image by itself'))
 const intro = readme.split('## English\n')[1]
 assert(intro.includes(center) && intro.includes('PLAY.en.md') && intro.includes('LIVE.en.md'))
 assert(!readme.includes('[ticket-en]'))
 assert(!readme.includes('](PLAY.zh.md)') && !readme.includes('](LIVE.zh.md)'))
 assert(file('STORIES.md').includes(center))
 for(const key of ['/1','/4','/5','/分享全部','/确认制作','/分岔','/存档','/导出','/时间线']) assert(readme.includes(key),key)
})

test('ordinary messages, optional Voice and explicit reminders stay separate', () => {
 assert.match(prompt,/Run slash commands only as whole messages/)
 assert.match(prompt,/Only in live ChatGPT Voice/)
 assert.match(prompt,/Never on text, dictation, quotes or uncertainty/)
 const voice = file('LIVE.en.md')
 assert(voice.includes('Operator, connect me') && voice.includes('original ticket PNG'))
 assert(voice.includes('Optional reminder') && voice.includes('one-time reminder') && voice.includes('/three'))
 assert(!prompt.includes('Schedule it now'))
})

test('English contact, privacy, sharing, save and upgrade controls are present', () => {
 const tokens = new Set(prompt.match(/\/[a-z0-9]+/g))
 for(const name of 'help contacts timeline switch name archive wake pin unpin recap accept skip fork relay save export share anonymous confirm 5 check upgrade'.split(' ')) assert(tokens.has('/' + name), name)
 for (const key of ['schema 2, game "' + version + '"','lastAt','parentId','branchId','【SAVE】','【LETTER】','【LEGACY】','What name goes on it?','Unencrypted','Never auto-install','a separate /upgrade','without a new ticket']) assert(prompt.includes(key), key)
})
