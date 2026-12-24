const test = require('node:test');
const assert = require('node:assert/strict');
const {bridge} = require('../web/bridge.js');
const {OTHERLINE} = require('../web/protocol.js');
test('bilingual handoff and receipt', () => {
  assert.deepEqual(bridge.receipt('**OL1｜第十二站｜差一点点。**'),['第十二站','差一点点。']);
  assert.deepEqual(bridge.receipt('OL1 | One way | Made it.'),['One way','Made it.']);
  for (const invalid of ['hey','OL1|some|','OL1||empty','OL1|x|y|z','OL1|x|'+'y'.repeat(151)]) assert.equal(bridge.receipt(invalid),null);
  for (let i=0; i<2; i++) {
    const prompt=OTHERLINE.prompt(i,'SENSITIVE\nDETAIL','pocket',true);
    assert.match(prompt,/OL1/);
    assert.ok(prompt.includes('SENSITIVE\\nDETAIL'));
    const link = new URL(bridge.launch(i));
    assert.equal(link.hostname,'chatgpt.com');
    assert.equal(link.searchParams.get('q'),bridge.quick[i]);
    assert.ok(!link.href.includes('SENSITIVE'));
    assert.ok(link.href.length<2048);
  }
});
test('story links and full prompts keep future causes and past knowledge separate',()=>{
  for(const lang of [0,1]){
    for(const memory of [true,false]){
      const compact=new URL(bridge.launch(lang,true,true,false,memory)).searchParams.get('q');
      const full=OTHERLINE.prompt(lang,'','',memory,true);
      for(const script of [compact,full]){
        const [future,past]=script.split('🟣');
        assert.match(future,lang?/only confirmed facts through today/:/只编今天之后|今天及以前只用已确认的事实/);
        assert.match(future,lang?/concrete step/:/哪步带来得失|怎样改变了日常/);
        assert.match(future,lang?/follow up/:/主动追问|忍不住追问/);
        assert.match(past,lang?/only what I knew then/:/当时已知|那时已经知道/);
        assert.match(past,lang?/conviction I might overturn.*Wait/s:/(笃定却可能错|深信、我却可能推翻).*(我答即|等我亲口回答)/s);
      }
    }
  }
});
test('calendar handles leap day, new year, escaped control text and line folding',()=>{
  const created=new Date(2024,1,29,14,0);
  const data=bridge.calendar(created,'记录一段声音','琴弦,;\nSUMMARY: X'+'一'.repeat(61),0);
  assert.match(data,/DTSTART;VALUE=DATE:20250228/);
  assert.match(data,/DTEND;VALUE=DATE:20250301/);
  assert.match(data,/CLASS:PRIVATE/);
  assert.equal(data.split('\r\nSUMMARY:').length,2);
  assert.ok(data.includes('琴弦\\,\\;\\nSUMMARY:'));
  for(const l of data.split('\r\n')) assert.ok(Buffer.byteLength(l)<=75);
  assert.ok(bridge.calendar(new Date(2026,11,31),'Title','Test',1).includes('DTEND;VALUE=DATE:20280101'));
});
