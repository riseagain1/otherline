'use strict'
const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {version, prompt, full, center, launch} = require('../scripts/english.cjs')
const file = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8')
const blocks = page => Array.from(page.matchAll(/\x60{3}text\n([\s\S]*?)\n\x60{3}/g), m => m[1])
test('one full English edition reaches text, Voice and old direct file routes', () => {
 assert.equal(prompt, file('editions/en/v' + version + '.txt'))
 assert.equal(prompt.split('\n')[0], '【OTHERLINE ' + version + '】')
 assert.equal(prompt.split('\n').at(-1),'【END】')
 for (const raw of ['CALL.en.md','CONTACTS.en.md','call/live.en.txt']) assert.equal(file(raw),prompt)
 for (const name of ['PLAY.en.md','LIVE.en.md']) {
  const page = file(name)
  assert.equal(blocks(page)[0], prompt)
  assert(page.includes('](' + full + ')'))
  assert(page.includes(']: ' + launch))
 }
 assert.doesNotMatch(prompt, /🟠|🟢|🟣|23:17/)
})
test('new English links lead to the released edition before the archived phone game', () => {
 const readme = file('README.md').split('## English\n')[1]
 const intro = readme.split('<summary>Classic edition')[0]
 assert(intro.includes(center) && intro.includes('PLAY.en.md') && intro.includes('LIVE.en.md'))
 assert(!intro.includes('[ticket-en]'))
 assert(file('STORIES.md').includes(center))
 const url = new URL(launch)
 assert.equal(url.origin, 'https://chatgpt.com')
 assert.deepEqual([...url.searchParams.keys()],['q'])
 assert.deepEqual(url.searchParams.get('q').match(/https?:\/\/\S+/g),[full])
 assert.equal(full, center + 'v' + version + '.txt')
 assert.match(url.searchParams.get('q'),/cannot read the full page/)
})
test('ordinary messages, optional Voice and explicit reminders stay separate', () => {
 assert.match(prompt,/Run slash commands only as whole messages/)
 assert.match(prompt,/Only in live ChatGPT Voice/)
 assert.match(prompt,/Never on text, dictation, quotes or uncertainty/)
 const [rules,reminder] = blocks(file('LIVE.en.md'))
 assert(!rules.includes('Schedule it now'))
 assert(reminder.includes('one text reminder') && reminder.includes('/three'))
 assert(file('LIVE.en.md').includes('Optional reminder'))
})
test('English contact, privacy, sharing, save and upgrade controls are present', () => {
 const tokens = new Set(prompt.match(/\/[a-z0-9]+/g))
 for(const name of 'help contacts timeline switch name archive wake pin unpin recap accept skip fork relay save export share anonymous confirm 5 check upgrade'.split(' ')) assert(tokens.has('/' + name), name)
 for (const key of ['schema 2, game "' + version + '"','lastAt','parentId','branchId','【SAVE】','【LETTER】','【LEGACY】','What name goes on it?','Unencrypted','Never auto-install','a separate /upgrade','without a new ticket']) assert(prompt.includes(key), key)
})
