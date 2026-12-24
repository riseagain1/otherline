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
    assert.equal(link.searchParams.get('q'),OTHERLINE.prompt(i));
    assert.ok(!link.href.includes('SENSITIVE'));
    assert.equal(bridge.quick,undefined);
  }
});
test('story links and full prompts keep future causes and past knowledge separate',()=>{
  for(const lang of [0,1]){
    for(const memory of [true,false]){
      const script=new URL(bridge.launch(lang,true,true,false,memory)).searchParams.get('q');
      const full=OTHERLINE.prompt(lang,'','',memory,true);
      assert.equal(script,full);
      const [future,past]=script.split('🟣');
      assert.match(future,lang?/only confirmed facts through today/:/只编今天之后|今天及以前只用已确认的事实/);
      assert.match(future,lang?/concrete step/:/哪步带来得失|怎样改变了日常/);
      assert.match(future,lang?/follow up/:/主动追问|忍不住追问/);
      assert.match(past,lang?/only what I knew then/:/当时已知|那时已经知道/);
      assert.match(past,lang?/conviction I might overturn.*Wait/s:/(笃定却可能错|深信、我却可能推翻).*(我答即|等我亲口回答)/s);
    }
  }
});
test('full stories ask for a single choice, never guess dates and preserve receipt authorship',()=>{
 for(const lang of [0,1])for(const memory of [false,true])for(const fiction of [false,true]){
  const url=new URL(bridge.launch(lang,true,true,fiction,memory));
  const text=url.searchParams.get('q');
  assert.equal(url.origin,'https://chatgpt.com');
  assert.equal(text,OTHERLINE.prompt(lang,'','',memory,true,true,fiction));
  assert.doesNotMatch(text,/ChatGPT|OpenAI|Claude|Gemini/i);
  assert.match(text,lang?/Never script my lines.*dates are unknown, use relative time/s:/别替我选难题.*别猜日历/s);
  assert.match(text,lang?/verbatim excerpt.*player-authored.*relayed.*assistant lines.*Omit the entire receipt/s:/本局玩家本人.*连续原话.*传话.*所有助手台词.*省略整条回执/s);
  assert.match(text,lang?/What’s one choice.*Don’t invent my dilemma/s:/你最近在犹豫什么.*别替我选难题/s);
  assert.equal(bridge.launch(lang,true,true,fiction,memory,'PRIVATE'),url.href);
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
