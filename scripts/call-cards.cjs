// Print the same full prompts used on the web. Run with @napi-rs/canvas and
// Noto Sans/Serif CJK SC installed. No player-specific information is included.
const {createCanvas}=require('@napi-rs/canvas');
const {blindCall}=require('../web/blind.js');
const {digest}=require('./return-ticket.cjs');
const fs=require('node:fs');
const path=require('node:path');
const target=path.resolve(__dirname,'../media/calls');
const cards={};
for(const id of Object.keys(blindCall.cards)) {
  for(const lang of [0,1]) {
    const canvas=createCanvas(1,1);
    blindCall.paint(canvas,lang,id,{createCanvas});
    const file=blindCall.cards[id].code+(lang?'e':'')+'.jpg';
    const bytes=canvas.toBuffer('image/jpeg',96);
    cards[file]={
      promptSha256:digest(blindCall.prompt(lang,id)),
      imageSha256:digest(bytes)
    };
    fs.writeFileSync(path.join(target,file),bytes);
  }
}
fs.writeFileSync(path.join(target,'cards.json'),JSON.stringify(cards,null,2)+'\n');
