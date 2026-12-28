// Independent public exports: no access to the dashboard, history or save state.
import {readers} from './readers.js?v=26.0'
import {publicDraft,letter} from './share.js?v=26.0'
import {storyPNG} from './mail.js?v=26.0'
import {prepareEdition} from './formats.js?v=26.0'
import {drawReading} from './keepsake.js?v=26.0'
export function edition(source){return prepareEdition(source,publicDraft)}
export function readingPreview(d){
  if(d.kind==='film'||d.kind==='letter'&&d.hidden)return null
  const canvas=document.createElement('canvas')
  try{return drawReading(canvas,d)}
  catch(e){canvas.width=canvas.height=0;if(e instanceof RangeError&&d.kind==='letter')return null;throw e}
}
export async function makeEdition(source) {
  const d=edition(source)
  const lang=d.lang==='en'?'en':'zh'
  const preview=readingPreview({...d,hidden:!!source.hidden})
  let reading=null
  if(preview){
    try{reading=await new Promise(resolve=>preview.toBlob(resolve,'image/png'))}
    finally{preview.width=preview.height=0}
  }
  if(preview&&!reading)throw Error('PNG unavailable')
  if(d.kind==='moment'&&!source.attach||d.kind==='challenge'&&source.only)return {reading,interactive:null}
  const packet=letter(readers[lang],{alias:d.alias,body:d.packetBody},lang)
  const interactive=await storyPNG(packet,{lang,quote:source.hidden?'':d.quote})
  return {reading,interactive}
}
