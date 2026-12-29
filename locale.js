import messages from './english.json' with {type:'json'}

let language='zh'
export const isEnglish=()=>language==='en'
export function setLanguage(value){
 language=value==='en'?'en':'zh'
 if(typeof document!=='undefined')document.documentElement.lang=isEnglish()?'en':'zh-Hans'
}

export function t(source,english){
 if(!isEnglish()||typeof source!=='string')return source
 if(english!==undefined)return english
 if(!/\p{Script=Han}/u.test(source))return source
 const key=source.trim().replace(/\s+/g,' ')
 if(Object.hasOwn(messages,key))return messages[key]
 const values=[]
 const pattern=key.replace(/\d+(?:\.\d+)?/g,value=>{values.push(value);return '#'})
 if(Object.hasOwn(messages,pattern)){
  let i=0
  return messages[pattern].replace(/#+/g,marker=>marker.slice(1)+values[i++])
 }
 const parts=key.split(/( [·/] )/)
 if(parts.length>1)return parts.map(part=>t(part)).join('')
 if(key.includes('、'))return key.split('、').map(part=>t(part)).join(', ')
 return source
}

// Only apply to rendered UI templates. Proper names, codes and input values
// are passed through as data by their renderers.
const labels=new WeakMap()
const attributes=['aria-label','placeholder','title']
function localized(node,key,source){
 const previous=labels.get(node)??{}
 const original=source===previous[key]?.shown?previous[key].original:source
 const shown=t(original)
 previous[key]={original,shown};labels.set(node,previous)
 return shown
}
export function localize(root){
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 for(let node=walk.nextNode();node;node=walk.nextNode()){
  if(!node.parentElement?.closest('[data-literal]'))node.nodeValue=localized(node,'text',node.nodeValue)
 }
 for(const node of [root,...root.querySelectorAll('[aria-label],[placeholder],[title]')]){
  for(const attr of attributes){
   const value=node.getAttribute(attr)
   if(value!=null)node.setAttribute(attr,localized(node,attr,value))
  }
 }
}
