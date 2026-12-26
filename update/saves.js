// pack validates the current edition and copies only its fixed reader and
// the exact private JSON. A malformed save must fail before we offer a file.
import {VERSION,pack} from './world.js?v=22.1'

export async function saveImage(rules,state,lang,render){
  const packet=pack(rules,state,lang)
  const options={kind:'save',lang,count:state.lines.length,revision:state.revision,version:VERSION}
  try{
    // The renderer verifies the final PNG by decoding all four codes.
    const image=await render(packet,options)
    if(image)return {mode:'compact',image}
  }catch{
    // Overflow and failed readback both leave the original JSON untouched.
  }
  return {mode:'backup',image:null}
}
