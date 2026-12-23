const assert = require('node:assert/strict');
global.window = {};
require('../web/episodes.js');
const stories = window.EPISODES;
assert.equal(stories.length, 2);
assert.equal(new Set(stories.map(s=>s.id)).size, stories.length);
function pair(text, key) {
  assert.ok(Array.isArray(text) && text.length === 2, key);
  const [zh,en] = text;
  assert.match(zh, /\p{Script=Han}/u, key);
  assert.match(en, /[a-z]/i, key);
  assert.doesNotMatch(en, /\p{Script=Han}/u, key);
  assert.ok(zh.trim() === zh && en.trim() === en, key);
}
for (const story of stories) {
  const {id,nodes,start,title,fork} = story;
  pair(title,id); pair(fork,id);
  const seen = new Set(), ends = new Set(), lengths = new Set();
  const longest = [0,0,0,0];
  let paths = 0;
  for (const [key,node] of Object.entries(nodes)) {
    const {line,say,choices,end,keepsake} = node;
    assert.ok(['a','b','past','both'].includes(line),key);
    assert.ok(say.length && say.length <=3,key);
    for (const item of say) {
      pair(item,key);
      item.forEach((a,i)=>longest[i]=Math.max(longest[i],a.length));
      if (item[0].length>23 || item[1].length>76) console.log('long scene', key, item);
    }
    if (choices) {
      assert.ok(choices.length === 2 || choices.length === 3,key);
      assert.equal(new Set(choices.map(c=>c.to)).size, choices.length,key);
      for (const {text,to} of choices) {
        pair(text,key); assert.ok(Object.hasOwn(nodes,to), key);
        text.forEach((a,i)=>longest[i+2]=Math.max(longest[i+2],a.length));
        if (text[0].length>16 || text[1].length>36) console.log('long choice', key, text);
      }
    } else {
      pair(end,key); pair(keepsake,key);
      assert.ok(end[0].length>=4 && end[0].length<=9,key);
    }
  }
  function traverse(current, history=[]) {
    assert.ok(!history.includes(current),history.join(' > '));
    const node = nodes[current];
    seen.add(current);
    if (node.choices) for (const choice of node.choices) traverse(choice.to,history.concat(current));
    else {
      assert.ok(history.length>=5 && history.length<=8,current);
      assert.match(history.map(k=>nodes[k].line).join(''),/^a+b+(past)+$/);
      ends.add(current); lengths.add(history.length); paths++;
    }
  }
  traverse(start);
  assert.equal(seen.size,Object.keys(nodes).length);
  assert.equal(ends.size,6);
  console.log({id,nodes:seen.size,ends:ends.size,lengths:[...lengths],paths,longest});
}
