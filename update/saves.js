// Use the same loader line in the AI's ticket and the browser's PNGs. Never
// derive a URL or executable instructions from an uploaded save. The caller
// verifies the published edition digest before enabling any save operations.
import {VERSION,pack} from './world.js?v=19.15'

export function ticketPath(lang){
  if(lang!=='zh' && lang!=='en')throw Error('Invalid language')
  return 'tickets/'+VERSION+'/'+lang+'.png'
}

function compactHeader(rules,lang){
  const en=lang==='en'
  const root='https://riseagain1.github.io/otherline/'
  const snapshot=root+'update/'+(en?'en/':'')+'v'+VERSION+'.txt'
  const ticket=root+ticketPath(lang)
  const lines=rules.split('\n')
  const reader=lines.filter(l=>l.startsWith(en?'PRIVATE SAVE.':'私人读档器。'))
  const urls=reader[0]?.match(/https?:\/\/\S+/g)
  if(reader.length!==1 || urls?.length!==2 || urls[0]!==snapshot || urls[1]!==ticket ||
     !lines.includes(en?'PRIVATE SAVES':'私档') || !lines.includes(en?'CARDS':'制图'))
    throw Error(en?'Save instructions are incomplete. Reload the page.':'存档说明不完整，请刷新页面。')
  return [lines[0],reader[0],lines.at(-1)].join('\n')
}

// render must round-trip the encoded image before returning it. The two
// attempts use the exact same private appendix, without a second checkpoint.
export async function saveImage(rules,state,lang,render){
  const full=pack(rules,state,lang)
  const compact=compactHeader(rules,lang)+full.slice(rules.length)
  const options={kind:'save',lang,count:state.lines.length,revision:state.revision,version:VERSION}
  for(const [mode,text] of [['full',full],['compact',compact]]){
    try{
      const image=await render(text,{...options,compact:mode==='compact'})
      if(image)return {mode,image}
    }catch{
      // Both overflow and failed readback require a fresh, verified image.
    }
  }
  return {mode:'backup',image:null}
}
