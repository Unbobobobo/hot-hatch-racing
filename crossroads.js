// A flat intersection joins road surfaces, never course progress. Each car
// continues to project onto the stroke on which it entered the crossing.
const {abs,cos,sin,max,min,sign}=Math
const limit=(t,s)=>t.limitAt?.(s)??t.limit
const offset=(t,s,a)=>t.open?s-a:s-a-Math.round((s-a)/t.len)*t.len
const inside=(t,s)=>!t.open||s>=0&&s<=t.len
const clamp=(x,lo,hi)=>max(lo,min(x,hi))
function otherRoad(t,leg,x,z){
 const p=t.at(leg.other)
 const seed=leg.other+(x-p.x)*p.rz-(z-p.z)*p.rx
 const hit=t.project(x,z,seed)
 if(!inside(t,hit.s)||abs(hit.s-leg.other)>leg.extent+6)return null
 return hit
}
export function initCrossroads(t){
 t.flatCrossings=(t.crossings||[]).filter(c=>c.upper==='flat')
 t.flatArms=[]
 for(const [index,c] of t.flatCrossings.entries()){
  const a=t.at(c.a),b=t.at(c.b)
  const sine=abs(sin(a.yaw-b.yaw))
  // A shallow X has different openings on the left and right. Exact
  // boundary projection below narrows this broad-phase interval.
  const extent=clamp((limit(t,c.a)+limit(t,c.b)+4)/max(.2,sine),16,100)
  for(const arm of ['a','b']){
   const station=c[arm],other=arm==='a'?c.b:c.a
   t.flatArms.push({station,other,index,arm,extent})
  }
 }
 if(!t.flatArms.length)return
 // Crossfall must go to zero as well as elevation. Otherwise two
 // nominally level roads can leave a wheel-high lip at either edge.
 for(const [i,p] of t.pts.entries()){
  let bank=1
  for(const leg of t.flatArms){
   const d=abs(offset(t,i*t.ds,leg.station))-leg.extent-2
   const f=clamp(d/28,0,1)
   bank=min(bank,f*f*(3-2*f))
  }
  p.bank*=bank
 }
}
export function crossingAt(t,s,side=0){
 if(!inside(t,s))return null
 let best=null,distance=Infinity
 for(const leg of t.flatArms){
  const ds=abs(offset(t,s,leg.station))
  if(ds>leg.extent||ds>=distance)continue
  if(side){
   const p=t.at(s,side*limit(t,s))
   const hit=otherRoad(t,leg,p.x,p.z)
   if(!hit||abs(hit.d)>limit(t,hit.s)+1.16||abs(hit.p.y-p.y)>1)continue
  }
  distance=ds;best=leg
 }
 return best
}
// Return true while the car is using a bit of the other road past the
// usual wall line. The driver can still straighten up inside the junction.
// Crossing the full boundary onto the wrong street starts the countdown.
export function crossedExit(r,c){
 const t=r.track
 if(c.id||c.route||!t.flatArms.length)return false
 const leg=t.atCrossing(c.s)
 if(!leg)return false
 const p=t.project(c.x,c.z,c.s),edge=limit(t,p.s)
 if(abs(p.d)<edge-2.1)return false
 const open=t.atCrossing(p.s,Math.sign(p.d))
 if(!open)return false
 const q=otherRoad(t,open,c.x,c.z)
 if(!q||abs(q.d)>limit(t,q.s)+.4)return false
 c.s=p.s;c.d=p.d
 if(abs(p.d)>edge+.25){
  const station=p.s-offset(t,p.s,open.station)
  // Never advance progress on a penalty, even when reversing or crossing
  // the circuit seam. Do not put a stopped car back into cross traffic.
  const reset=max((r.lap-1)*t.len,min(p.s,station-open.extent-5))
  r.penaltyStation=reset
  r.penaltyLeft=3
  r.needsReset=true;r.resetQueued=false
  r.wrong=0
  Object.assign(c,{v:0,vy:0,turn:0,steer:0,slip:0,sideV:0,nitro:0,brake:true})
 }
 return true
}

// Cars on two different strokes at a flat intersection can be kilometres
// apart on the lap counter. Resolve their oriented footprints in world
// coordinates and project each correction back onto its own stroke.
export function crossingContact(r,a,b,pass){
 const t=r.track
 const A=t.atCrossing(a.s),B=t.atCrossing(b.s)
 if(!A||!B||A.index!==B.index||A.arm===B.arm)return false
 const p=t.at(a.s,a.d),q=t.at(b.s,b.d)
 const dx=q.x-p.x,dz=q.z-p.z
 if(dx*dx+dz*dz>30||abs(p.y-q.y)>1.42)return false
 const direction=(car,pt)=>{
  const yaw=car.id?pt.yaw+Math.atan2(car.sideV,max(8,car.v)):car.yaw
  const x=sin(yaw),z=-cos(yaw)
  return {x,z,length:car.spec.long*.5,velocityX:car.v*x-car.vy*z,velocityZ:car.v*z+car.vy*x}
 }
 const u=direction(a,p),v=direction(b,q)
 const radius=(d,x,z)=>d.length*abs(x*d.x+z*d.z)+.96*abs(z*d.x-x*d.z)
 let depth=Infinity,nx=0,nz=0
 for(const [x,z] of [[u.x,u.z],[-u.z,u.x],[v.x,v.z],[-v.z,v.x]]){
  const signed=dx*x+dz*z,overlap=radius(u,x,z)+radius(v,x,z)-abs(signed)
  if(overlap<=0)return false
  if(overlap<depth){depth=overlap;nx=x*(sign(signed)||1);nz=z*(sign(signed)||1)}
 }
 const impact=max(0,(u.velocityX-v.velocityX)*nx+(u.velocityZ-v.velocityZ)*nz)
 const separate=(car,pt,dir,side)=>{
  const force=side*impact*.55,s=(depth+.015)*side*.5
  const hit=t.project(pt.x+s*nx,pt.z+s*nz,car.s)
  const bound=max(.2,limit(t,hit.s)-1)
  car.s=hit.s;car.d=clamp(hit.d,-bound,bound)
  const target=t.at(car.s,car.d)
  car.x=target.x;car.z=target.z
  car.v=max(car.id?0:-9.5,car.v+force*(nx*dir.x+nz*dir.z))
  const kick=force*(nz*dir.x-nx*dir.z)
  if(car.id)car.sideV=clamp(car.sideV+kick,-5.6,5.6)
  else car.vy=clamp(car.vy+kick,-7,7)
 }
 separate(a,p,u,-1);separate(b,q,v,1)
 if(!a.id||!b.id){
  r.carContact(a.id||b.id)
  if(!pass)r.impact(clamp(impact/22,.12,.86))
 }
 return true
}

// A genuine crossing has two separate stations per lap. The short double
// junction is shown as one continuous cue, without flickering in the middle.
export function straightAhead(r){
 const t=r.track,c=r.me
 if(r.needsReset||r.penaltyLeft>0||c.route||c.finish||c.jump||c.s<0||c.v<-.5||r.wrong>.2||!t.flatArms?.length)return false
 const lead=clamp(c.v*2.0+10,42,138)
 for(const {station,extent} of t.flatArms){
  const gap=-offset(t,c.s,station)
  if(gap>=-min(18,extent*.65)&&gap<=lead&&c.s+gap<r.total)return true
 }
 return false
}
