// Keep snow history separate from the browser's native text-editing history.
import {tuning} from './settings.js'
export function historyFor(parts){
 const past=[],future=[]
 let touched=false,last=-Infinity
 const capture=()=>parts.map(part=>part.snapshot())
 function save(gesture=false){
   if(!tuning.undo)return
   const now=performance.now()
   if(!gesture||now-last>350){
     past.push(capture())
     if(past.length>25)past.shift()
   }
   last=gesture?now:-Infinity
   future.length=0
   touched=true
 }
 document.addEventListener('input',()=>{touched=false})
 document.addEventListener('keydown',e=>{
   if(!document.documentElement.hasAttribute("data-snow")||!touched||!tuning.undo||e.altKey||!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='z'||e.composedPath()[0].closest?.('input,textarea,[contenteditable]'))return
   const from=e.shiftKey?future:past,to=e.shiftKey?past:future
   if(!from.length)return
   e.preventDefault()
   to.push(capture())
   const snapshot=from.pop()
   parts.forEach((part,i)=>part.restore(snapshot[i]))
   last=-Infinity
 })
 return save
}
