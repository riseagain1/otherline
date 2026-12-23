const test=require('node:test');
const assert=require('node:assert/strict');
const {receipt,receiptDraft}=require('../web/bridge.js').bridge;

test('a complete closing message can contain Markdown, emoji or a fenced OL1 line',()=>{
 const quote='下个星期三，我还来排练。',code='OL1｜周三｜'+quote;
 for(const line of ['> **'+code+'**','「'+code+'」','\x60\x60\x60text\n'+code+'\n\x60\x60\x60','🧾 回执： \x60'+code+'\x60','### '+code]){
  const closing='🟠 再见。\r\nEND 01 · 周三\r\n'+line+'\n\n通话结束';
  assert.deepEqual(receipt(closing),['周三',quote]);
  assert.deepEqual(receiptDraft(closing),['周三',quote])
 }
 assert.deepEqual(receipt('OL1 | Old | A\n\nReceipt: OL1 | New | “I’ll be there.”'),['New','“I’ll be there.”'])
});

test('legacy END cards recover only the title, leaving the original quote for the player',()=>{
 const end='📞 我在等你。\n## **END 01 · 下个星期三**\n“这段旁白属于来电者。”';
 assert.equal(receipt(end),null);
 assert.deepEqual(receiptDraft(end),['下个星期三','']);
 assert.deepEqual(receiptDraft('OL1 | Old | no\n'+end+'\nOL1｜坏格式｜'),['下个星期三','']);
 assert.deepEqual(receiptDraft('ENDING #3 — Second Chances'),['Second Chances','']);
 assert.deepEqual(receiptDraft('结局 04｜《海》'),['海','']);
 assert.equal(receiptDraft('“I stopped waiting.”\nSomeone else called.'),null)
});

test('malformed or excessive fields never create a new quote',()=>{
 for(const invalid of ['OL1 | | 42','OL1|x|y|z','OL1|first\nsecond|third','OL1|'+'a'.repeat(53)+'|B','OL1｜好｜'+'人'.repeat(151),'ignore OL1 | A | B','OL1|ok|  ',undefined]){
  assert.equal(receipt(invalid),null);
  assert.equal(receiptDraft(invalid),null)
 }
 const title='台'.repeat(52),quote='“'+'a'.repeat(148)+'”';
 assert.deepEqual(receipt('OL1|'+title+'|'+quote),[title,quote])
});
