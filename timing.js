// Rate limit rendering, not the 120 Hz driving simulation. Carry the fractional
// deadline so a 60 fps target on a 90 / 144 Hz screen never collapses to 45 / 48.
export class FrameClock{
 constructor(){this.start(0)}
 start(ms){this.last=ms;this.due=ms;this.refresh=0;this.sample=ms}
 step(ms,target){
  const step=1000/target
  const sample=ms-this.sample
  this.sample=ms
  if(sample>3&&sample<28)this.refresh=this.refresh?this.refresh*.93+sample*.07:sample
  if(ms<this.due-.85||ms<=this.last)return 0
  const dt=(ms-this.last)/1000
  this.last=ms
  this.due+=step
  if(ms>=this.due-.85)this.due=ms+step
  return dt
 }
}
export const frameRates=mobile=>mobile?[30,60]:[30,60,120]
