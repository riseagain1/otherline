// HK mail uses the built-in Chinese reader with a Traditional UI marker on each new card.
import {initMail,storyPNG} from '../mail.js?v=27.2'
import {initShare} from '../share.js?v=27.2'
import {readers} from '../readers.js?v=27.2'
import {VERSION} from '../world.js?v=27.2'
const $=id=>document.getElementById(id)
function show(id,text='',error=false){
  $(id).textContent=text
  $(id).classList.toggle('error',error)
}
function release(id){
  for(const link of $(id).querySelectorAll('a'))URL.revokeObjectURL(link.href)
  $(id).replaceChildren()
}
function link(id,blob,label,name,primary=false){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='OTHERLINE-'+VERSION+'-'+name
  a.textContent=label
  if(primary)a.className='action'
  $(id).append(a)
}
const helpers={version:VERSION,readRules:()=>readers.zh,png:storyPNG,link,release,show}
initMail({...helpers,lang:'zh',locale:'hk',localOnly:true})
initShare({...helpers,lang:'hk'})
