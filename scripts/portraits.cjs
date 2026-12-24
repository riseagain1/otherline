// Optional README artwork. The web app renders the same portraits live.
const fs=require('node:fs');
const {createCanvas}=require('@napi-rs/canvas');
const {paint}=require('../web/portraits.js').portraits;
const {ids}=require('../web/contacts.js').contacts;
for(const id of ids){
 const canvas=createCanvas(510,300),ctx=canvas.getContext('2d');
 paint(ctx,id,2.65);
 ctx.globalCompositeOperation='destination-over';
 ctx.fillStyle='#06090f';ctx.fillRect(0,0,510,300);
 fs.writeFileSync(__dirname+'/../media/contact-'+id+'.jpg',canvas.toBuffer('image/jpeg',92));
}
