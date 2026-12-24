const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {OTHERLINE}=require('../web/protocol.js');
const {blindCall}=require('../web/blind.js');
const {digest,destination,wrap}=require('../scripts/return-ticket.cjs');
const file=name=>fs.readFileSync(path.join(__dirname,'..',name));
test('The printed return ticket matches the full game, its landing page and the film download',()=>{
  const manifest=require('../media/return-ticket.json');
  const script=OTHERLINE.prompt(0);
  assert.equal(manifest.destination,destination);
  assert.equal(manifest.promptSha256,digest(script),'Reprint the ticket and refresh all trailer endings');
  assert.equal(manifest.imageSha256,digest(file('media/return-ticket.jpg')));
  assert.equal(manifest.imageSha256,digest(file('web/return-ticket.jpg')));
  assert.ok(file('PLAY.zh.md').includes(script));
  for(const line of script.split('\n')){
    const rows=wrap(line,s=>Array.from(s).length<=43);
    assert.equal(rows.join(''),line);
    assert.ok(rows.every(s=>!/[\ud800-\udfff]/u.test(s)));
  }
});
test('Every printed blind card is bound to the full script for its language and extension',()=>{
  const cards=require('../media/calls/cards.json');
  for(const [id,card] of Object.entries(blindCall.cards))for(const lang of [0,1]){
    const image=card.code+(lang?'e':'')+'.jpg';
    const script=blindCall.prompt(lang,id);
    assert.equal(cards[image].promptSha256,digest(script),'Reprint '+image+' with scripts/call-cards.cjs');
    assert.equal(cards[image].imageSha256,digest(file('media/calls/'+image)));
    assert.equal(blindCall.visible(lang,id).join('\n'),script);
    assert.equal(new URL(blindCall.shortcut(lang,id)).searchParams.get('q'),script);
  }
});
