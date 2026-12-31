// Build a smaller PNG only from a copy. The JSON download always uses the
// complete validated original, including anything omitted from that PNG.
import {VERSION,pack} from './world.js?v=27.2'
import {encodePacket} from './codec.js?v=27.2'

// Test the actual four-code encoder. The single-code letter has a
// different capacity. Older saves with no room cache still render once.
function fits(packet){
  try{encodePacket(packet);return true}catch{return false}
}
export async function saveImage(rules,state,lang,render){
  let packet=pack(rules,state,lang)
  const options={kind:'save',lang,count:state.lines.length,revision:state.revision,version:VERSION}
  let trimmed=false
  try{
    if(state.extra?.rooms?.list.some(room=>room.recent.length)&&!fits(packet)){
      const copy=structuredClone(state)
      for(const limit of [16,8,4,0]){
        for(const r of copy.extra.rooms.list)r.recent=limit?r.recent.slice(-limit):[]
        packet=pack(rules,copy,lang)
        if(fits(packet)){trimmed=true;break}
      }
      if(!trimmed)return {mode:'backup',image:null}
    }
    const image=await render(packet,options)
    if(image)return {mode:trimmed?'shortened':'compact',image}
  }catch{
    // A failed readback never authorizes retries with less content.
  }
  return {mode:'backup',image:null}
}
