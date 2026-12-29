// Only the 3D canvas is rescaled. Controls and the HUD retain their native
// resolution. Relative steps still work when the cap, not DPR, limits size.
const limits={
 // upper bounds: pixel ratio, long edge, pixel count
 desktop:{low:[.85,1120,720000],medium:[1.35,1440,1250000],auto:[1.6,1620,1560000],high:[2,2240,2850000]},
 mobile:{low:[.9,800,340000],medium:[1.15,960,480000],auto:[1.22,1080,560000],high:[1.55,1360,930000]}
}
export class RenderBudget{
 constructor(mobile,mode='auto'){
  this.mobile=mobile
  this.set(mode)
 }
 set(mode){
  this.mode=Object.hasOwn(limits.desktop,mode)?mode:'auto'
  this.scale=1
  this.reset()
 }
 reset(){
  this.elapsed=0;this.frames=0;this.stable=0;this.late=0;this.target=0;this.warmup=.9
 }
 ratio(w,h,dpr=1){
  const [density,edge,area]=limits[this.mobile?'mobile':'desktop'][this.mode]
  const native=this.mode==='high'?Math.max(1.4,dpr||1):Math.max(1,dpr||1)
  const base=Math.min(native,density,edge/Math.max(w,h),Math.sqrt(area/(w*h)))
  return base*this.scale
 }
 sample(dt,target=60){
  if(this.mode!=='auto')return false
  // Skip app switches, pauses, initial uploads and other isolated stalls.
  if(!Number.isFinite(dt)||dt<=0||dt>.75){this.reset();return false}
  const fps=Math.max(24,Math.min(120,target||60))
  if(Math.abs(this.target-fps)>3){this.reset();this.target=fps}
  dt=Math.min(.12,dt)
  if(this.warmup>0){this.warmup-=dt;return false}
  this.elapsed+=dt;this.frames++
  if(dt*fps>1.34)this.late++
  if(this.elapsed<1.5)return false
  const rate=this.frames/this.elapsed/fps,miss=this.late/this.frames
  this.stable=rate>.95&&miss<.07?this.stable+this.elapsed:0
  this.elapsed=0;this.frames=0;this.late=0
  const old=this.scale
  if(rate<.84&&miss>.13){
   this.scale=Math.max(this.mobile?.69:.72,this.scale-(rate<.62?.14:.08))
  }else if(this.stable>=6){
   this.scale=Math.min(1,this.scale+.06)
   this.stable=0
  }
  return old!==this.scale
 }
}
