// Fullscreen is deliberately requested only inside a player action.
export function isFullscreen(){
 return !!(document.fullscreenElement||document.webkitFullscreenElement)
}
export async function toggleFullscreen(){
 const el=document.documentElement,exit=isFullscreen()
 const fn=exit?(document.exitFullscreen||document.webkitExitFullscreen):(el.requestFullscreen||el.webkitRequestFullscreen)
 if(!fn)throw Error('unavailable')
 await fn.call(exit?document:el)
}

// Width and height are in game coordinates, before the CSS quarter turn.
// A browser may reject a lock unless installed or in fullscreen. Never
// require fullscreen or await the orientation request to make the UI usable.
export function gameSize(touch){
 const w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight)
 const rotated=!!touch&&h>w
 return rotated?{w:h,h:w,rotated}:{w,h,rotated}
}
export function applyLandscape(touch){
 const {w,h,rotated}=gameSize(touch),el=document.documentElement
 el.classList.toggle('sideways',rotated)
 if(touch){
  el.style.setProperty('--game-w',w+'px')
  el.style.setProperty('--game-h',h+'px')
 }
 return rotated
}
export function preferLandscape(){
 const request=()=>{
  try{
   const api=window.screen?.orientation
   if(typeof api?.lock==='function')Promise.resolve(api.lock('landscape')).catch(()=>{})
  }catch{/* The layout already works with an unsupported or denied lock. */}
 }
 request()
 const enter=()=>{if(isFullscreen())request()}
 document.addEventListener('fullscreenchange',enter)
 document.addEventListener('webkitfullscreenchange',enter)
 window.addEventListener('pageshow',e=>{if(e.persisted)request()})
}
