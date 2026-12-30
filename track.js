import {angle} from './src/math/angle.ts'
export {angle}
import {initCrossroads,crossingAt} from './crossroads.js'
import {widthProfile,streetWidth} from './src/track/widths.ts'
import {compileShortcuts} from './shortcut.js'
import * as T from 'three'
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, wrap=(x,l)=>((x%l)+l)%l, ease=(v,t,k,dt)=>lerp(v,t,1-Math.exp(-k*dt))
import {practiceCourse} from './practice.js'
import {designs} from './sketches.js'
export const courses=designs
// Catalog order remains the save schema and the source of memorial layouts.
export const retiredCourses=courses.filter(t=>t.source===3||t.source===5)
export const playableCourses=courses.filter(t=>!retiredCourses.includes(t))
export const playableIds=playableCourses.map(t=>courses.indexOf(t))
export const regularCourses=playableCourses.filter(t=>t.source!==14)
export const regularIds=regularCourses.map(t=>courses.indexOf(t))
export const originalPaintCourses=courses.filter(t=>t.source>=1&&t.source<=8)
export const paintCourses=originalPaintCourses.filter(t=>regularCourses.includes(t))
// Fixed for a given layout, irrespective of opponents, selected car or lap time.
// Use the source slot rather than the display order or the leaderboard key.
const courseStars={1:3,2:4,3:2,4:3,5:2,6:4,7:1,8:4,9:5,10:3,11:5,12:4,13:3,14:5}
export const difficultyStars=t=>t.practice?0:courseStars[t.source]??3
export const events=[...courses,practiceCourse]

// Align the two lips with the chord of the drawn gap. Keep route distances
// stable so the drawing's branch and overpass anchors still address the
// same places. Only the approach and run-out blend into the adjacent bends.
function shapeJumps(track,points,spline){
 const {len,open,ds}=track
 const sample=s=>spline.getPointAt((open?clamp(s,0,len):wrap(s,len))/len)
 for(const j of track.jumps){
  const a=sample(j.from),b=sample(j.to),span=j.to-j.from
  const distance=Math.hypot(b.x-a.x,b.z-a.z)
  const dx=(b.x-a.x)/(distance||1),dz=(b.z-a.z)/(distance||1)
  const pitch=Math.tan(j.ramp*Math.PI/180)
  const rise=(b.y+j.drop-a.y)*.56
  const top=a.y+rise,bottom=top-j.drop
  const approach=clamp(Math.max(65,Math.abs(rise)*12),65,180)
  const runout=clamp(Math.max(72,Math.abs(b.y-bottom)*14),72,195)
  const smooth=x=>x*x*(3-2*x)
  for(const [i,p] of points.entries()){
   let u=i*ds-j.from
   if(!open)u=wrap(u+approach,len)-approach
   if(u< -approach||u>span+runout)continue
   if(u>=0&&u<=span){
    const f=u/span
    const insert=Math.min(1.85,span*.29)
    const inside=smooth(clamp((u-insert)/(span-2*insert),0,1))
    p.set(lerp(a.x,b.x,f),lerp(top+pitch*u,bottom-.035*(u-span),inside),lerp(a.z,b.z,f))
    continue
   }
   const before=u<0,edge=before?a:b,rel=before?u:u-span
   const length=before?approach:runout
   const f=clamp(Math.abs(rel)/length,0,1)
   const blend=smooth(clamp((Math.abs(rel)-6)/42,0,1))
   p.x=lerp(edge.x+dx*rel,p.x,blend)
   p.z=lerp(edge.z+dz*rel,p.z,blend)
   p.y=lerp(before?top:bottom,p.y,smooth(f))+rel*(before?pitch:-.035)*(1-f)**2
  }
 }
}
export class Track {
 constructor(id=0,override=null,solo=false){
  this.id=id; Object.assign(this,override||events[id]);this.open=!!this.open
  this.difficulty=difficultyStars(this)
  this.laps=this.open?1:clamp(Math.floor(this.laps||2),1,9)
  this.solo=!!solo&&!this.practice
  const spline=new T.CatmullRomCurve3(this.points.map(([x,z,y])=>new T.Vector3(x,y,z)),!this.open,'catmullrom',this.source?.5:.48)
  spline.arcLengthDivisions= Math.max(3000,this.points.length*14)
  this.len=spline.getLength(); this.n=Math.ceil(this.len/1.45);this.ds=this.len/this.n
  this.w=this.width||7.15; this.limit=this.practice?this.w+.15:this.w===7.15?9.42:this.w+2.27
  const width=widthProfile(this.widthStops,this.len,!this.open,this.w)
  this.widthAt=streetWidth(width,this.streetFlow?.width,this.len,!this.open)
  this.customWidth=!!(this.width||this.widthStops||this.streetFlow?.width?.length)&&!this.practice
  this.limitAt=this.customWidth?s=>this.widthAt(s)+2.27:()=>this.limit
  const pts=spline.getSpacedPoints(this.n);if(!this.open)pts.pop()
  this.jumps=(this.jumps||[]).filter(j=>Number.isFinite(j.from)&&Number.isFinite(j.to)&&j.to>j.from+.5)
  if(this.jumps.length)shapeJumps(this,pts,spline)
  const key=i=>this.open?clamp(i,0,this.n):wrap(i,this.n)
  this.pts=pts.map((p,i)=>{
   const a=pts[key(i-1)], b=pts[key(i+1)]
   const yaw=Math.atan2(b.x-a.x,a.z-b.z)
   return {x:p.x,y:p.y,z:p.z,yaw,rx:Math.cos(yaw),rz:Math.sin(yaw),slope:(b.y-a.y)/((this.open&&(!i||i===this.n)?1:2)*this.ds)}
  })
  for(let i=0;i<pts.length;i++){
   const pt=this.pts[i]; const bend=(m)=>angle(this.pts[key(i+m)].yaw-this.pts[key(i-m)].yaw)/((this.open?key(i+m)-key(i-m):2*m)*this.ds)
   if(this.customWidth)pt.roadHalf=this.widthAt(i*this.ds)
   pt.k=bend(3);pt.bank=clamp(-bend(11)*3.4,-.085,.085)
  }
  initCrossroads(this)
  // Group a complete bend into one warning. A tiny ripple in the spline
  // should never briefly send the driver in the opposite direction.
  this.turns=[]
  let bend=null
  for(let s=0;s<this.len;s+=2){
   const k=angle(this.at(s+13).yaw-this.at(s-13).yaw)/26
   const dir=Math.sign(k)
   if(Math.abs(k)<.0077)continue
   if(!bend||dir!==bend.dir||s-bend.end>18){
    bend={start:s,end:s,dir,peak:Math.abs(k),amount:0};this.turns.push(bend)
   }
   bend.end=s;bend.peak=Math.max(bend.peak,Math.abs(k));bend.amount+=Math.abs(k)*2
  }
  this.turns=this.turns.filter(b=>b.amount>.36&&(b.peak>.0112||b.amount>.87))
  const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z)
  this.bounds={minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
  compileShortcuts(this)
  if(this.flatArms.length){
   const atFork=this.clearRoad
   this.clearRoad=(s,side)=>!!this.atCrossing(s,side)||atFork(s,side)
  }
  this.branches=this.cuts
  this.shortcutCount=this.cuts.filter(b=>!b.parallel).length
  this.mainForks=this.cuts.filter(b=>b.parallel)
  for(const b of this.cuts)for(const p of b.pts){
   this.bounds.minX=Math.min(this.bounds.minX,p.x);this.bounds.maxX=Math.max(this.bounds.maxX,p.x)
   this.bounds.minZ=Math.min(this.bounds.minZ,p.z);this.bounds.maxZ=Math.max(this.bounds.maxZ,p.z)
  }
 }
 atCrossing(s,side=0){return crossingAt(this,s,side)}
 nextJump(s){
  if(!this.jumps.length)return null
  const base=this.open?0:Math.floor(s/this.len)*this.len
  let best=null
  for(const j of this.jumps){
   let from=j.from+base,to=j.to+base
   if(!this.open&&from<s-1e-6){from+=this.len;to+=this.len}
   if(this.open&&from<s-1e-6)continue
   const dist=from-s
   if(dist>=-1e-6&&dist<180&&(best===null||dist<best.dist))best={...j,from,to,dist}
  }
  return best
 }
 jumpAt(s){
  if(!this.jumps.length)return null
  for(const j of this.jumps){
   if(this.open){
    if(s>j.from&&s<j.to)return j
   }else{
    const base=Math.floor(s/this.len)*this.len
    for(const k of [base-this.len,base,base+this.len]){
     if(s>j.from+k&&s<j.to+k)return {...j,from:j.from+k,to:j.to+k}
    }
   }
  }
  return null
 }
 at(s,d=0){
  const loc=this.open?clamp(s,0,this.len):wrap(s,this.len),extra=this.open?s-loc:0
  const u=loc/this.ds,i=Math.min(this.n-1,Math.floor(u)),a=this.pts[i],b=this.pts[this.open?i+1:(i+1)%this.n],t=u-i
  const rx=lerp(a.rx,b.rx,t),rz=lerp(a.rz,b.rz,t),bank=lerp(a.bank,b.bank,t)
  return {roadHalf:this.customWidth?this.widthAt(s):undefined,x:lerp(a.x,b.x,t)+rx*d+extra*rz,z:lerp(a.z,b.z,t)+rz*d-extra*rx,y:lerp(a.y,b.y,t)+bank*d+extra*lerp(a.slope,b.slope,t),rx,rz,bank,yaw:Math.atan2(rz,rx),slope:lerp(a.slope,b.slope,t),k:extra?0:lerp(a.k,b.k,t)}
 }
 nextTurn(s,speed){
  if(speed<14)return null
  const loc=this.open?s:wrap(s,this.len)
  for(const b of this.turns){
   if(loc>=b.start-10&&loc<=b.end-4)return null
  }
  const ahead=this.turns.find(b=>b.start>loc)||(this.open?null:this.turns[0])
  if(!ahead)return null
  const dist=this.open?ahead.start-loc:wrap(ahead.start-loc,this.len)
  if(dist<10||dist>Math.min(145,2.45*speed+8))return null
  const recommended=Math.sqrt(22/ahead.peak)
  const urgent=speed>recommended+2.5&&dist<(speed*speed-recommended*recommended)/29+.59*speed
  return {dir:ahead.dir,dist,urgent}
 }
 project(x,z,s){
  for(let i=0;i<3;i++){
   const p=this.at(s), ds=(x-p.x)*p.rz-(z-p.z)*p.rx, d=(x-p.x)*p.rx+(z-p.z)*p.rz
   if(Math.abs(ds)<.0002)break
   s+=ds/clamp(1-p.k*d,.4,1.6)
  }
  const p=this.at(s)
  return {s,d:(x-p.x)*p.rx+(z-p.z)*p.rz,p}
 }
}
