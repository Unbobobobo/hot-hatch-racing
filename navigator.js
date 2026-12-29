import {driveForce} from './driveline.js'
import {cancelMiniBoost} from './drift-boost.js'
import {clamp,wrap,angle,ease,lerp} from './track.js'
const {abs,min,max,sign,sin,cos,sqrt}=Math
const parallelPace=[.972,1.079,1.082,1.082]
const shortcutPace=[.966,1.055,1.074,1.074]
const mainLimit=(t,s)=>t.limitAt?.(s)??t.limit
export function pointOn(t,c,ds=0,d=c.d){
 if(c.jump?.isDrop){
  const j=c.jump,p=t.at(j.s+ds,j.d+d-c.d)
  return {...p,y:c.airY+ds*p.slope,bank:p.bank*j.blend,slope:Math.tan(c.airPitch)}
 }
 return c.route?c.route.at(c.u+ds,d):t.at(c.s+ds,d)
}
export function startBranch(t,c,road,force=false){
 if(!road||c.route)return false
 if(!force&&(c.d*road.side<2.56||c.v<=0))return false
 const local=t.open?c.s:wrap(c.s,t.len)
 let base=c.s-local
 if(local<road.from-5)base-=t.len
 const q=road.project(c.x,c.z,Math.max(0,local-road.from))
 if(abs(q.d)>road.limitAt(q.u)-.82||q.u>road.len||q.u< -2.5)return false
 c.route=road;c.u=q.u;c.base=base;c.d=q.d;c.s=base+road.progress(c.u)
 c.nextThink=0;c.goal=0;if(!road.parallel)c.taken=(c.taken||0)+1
 return true
}
export function exitBranch(t,c,projection=null){
 const b=c.route
 if(!b)return
 const atEnd=c.u>b.len/2
 const best=projection||t.project(c.x,c.z,c.base+(atEnd?b.to:b.from))
 c.s=best.s;c.d=best.d;c.route=null;c.u=0;c.nextThink=0;c.goal=c.d
 c.returnCD=.26
 if(c.id){
  const limit=mainLimit(t,c.s)-.97
  c.d=clamp(c.d,-limit,limit)
  const q=t.at(c.s,c.d);c.x=q.x;c.z=q.z
 }
}
export function followSlip(r,c,dt){
 const road=c.route,q=road.at(c.u)
 const v=abs(c.v),limit=road.limitAt(c.u)-.95
 const skill=(road.parallel?parallelPace:shortcutPace)[r.level]*c.skill
 const upgraded=r.level>=2
 let target=road.parallel?min((c.nitro>0?69:57.4)*skill*(1+c.chase),73.4):min(54*skill*(1+c.chase)+(c.nitro>0?7:0),67)
 if(upgraded)target*=c.spec.speed
 for(let i=0;i<=100;i+=9){
  const k=c.u+i<=road.len?road.at(c.u+i).k:r.track.at(c.base+road.to+(c.u+i-road.len)).k
  target=min(target,sqrt(22.2*skill*skill*c.spec.grip/(abs(k)+.0005)+2*14.6*Math.max(0,i-6)))
 }
 let goal=clamp(q.k*68,-1.37,1.37)
 for(const b of r.cars){
  if(c===b||b.finish||b.route!==road)continue
  const ahead=b.u-c.u
  if(ahead> -3&&ahead<16){
   goal=b.d>0?-1.65:1.65
   if(ahead>0&&ahead<9&&abs(b.d-c.d)<2.08)target=min(target,max(4,b.v+(ahead-6.4)*1.8))
  }
 }
 c.sideV=ease(c.sideV,clamp((goal-c.d)*1.98,-4.9,4.9),8,dt)
 c.d=clamp(c.d+c.sideV*dt,-limit,limit)
 c.brake=target<v-1.7
 const speed=upgraded?v/c.spec.speed:v
 let thrust=(11.8-.108*speed-.00145*speed*speed)*c.spec.power*(1+c.chase*1.59)+(c.nitro>0?8.45:0)
 if(upgraded)thrust=thrust*c.spec.acceleration*(c.shiftCut>0?.48:1)-q.slope*8.3
 if(thrust>0)thrust=driveForce(c,thrust,c.steer,dt)
 const braking=upgraded?18.5*c.spec.braking:18.5
 c.v=clamp(v+clamp(target-v,-braking*dt,thrust*dt),0,upgraded?c.spec.speed*70:70)
 c.u+=sqrt(max(0,c.v*c.v-c.sideV*c.sideV))*dt/clamp(1-q.k*c.d,.79,1.26)
 c.s=c.base+road.progress(c.u)
 const p=road.at(c.u,c.d);c.x=p.x;c.z=p.z;c.yaw=p.yaw+Math.atan2(c.sideV,max(8,c.v));c.turn=p.k*c.v;c.steer=clamp(p.k*25,-1,1)
 c.roll+=c.v*dt/.332;r.gears(c,dt,c.v>v)
 if(c.u>=road.len)exitBranch(r.track,c)
}
// A lower road is eligible only when it is directly under the exposed
// shoulder. The departure and landing coordinates are never inferred from
// the branch's fractional progress: that would teleport across turns.
function beginDrop(r,c){
 const b=c.route
 const top=b.at(c.u,c.d),dest=b.lowerRoad(c.u,top,c.base)
 if(!dest)return false
 const t=r.track,angleToRoad=angle(c.yaw-dest.p.yaw)
 const speed=c.v*cos(angleToRoad)-c.vy*sin(angleToRoad)
 const sideV=c.v*sin(angleToRoad)+c.vy*cos(angleToRoad)
 const vz=c.v*top.slope*cos(c.yaw-top.yaw)
 // Do not use the other circuit lap or a jump void as the receiving deck.
 const lapStart=t.open?0:(r.lap-1)*t.len
 const low=max(lapStart,c.base+b.from),high=min(lapStart+t.len,c.base+b.to)
 if(dest.s<low||dest.s>=high-.1)return false
 let lower=low,upper=high-.1
 for(const gap of t.jumps){
  const a=gap.from+lapStart,z=gap.to+lapStart
  if(z<dest.s)lower=max(lower,z+1.6)
  else if(a>dest.s)upper=min(upper,a-1.6)
  else return false
 }
 if(dest.s<lower||dest.s>upper)return false
 c.jump={isDrop:true,from:c.s,s:dest.s,d:dest.d,lower,upper,top:top.y,vz,elapsed:0,
  vx:speed,sideways:sideV,blend:0,height:top.y-dest.ground.y}
 c.airY=top.y;c.airV=vz;c.air=c.jump.height;c.airPitch=Math.atan(top.slope)
 c.off=c.brake=false;c.slip=c.turn=0
 r.cue('jump')
 return true
}
export function flyDrop(r,c,dt,keys){
 const j=c.jump,t=r.track
 const steer=Number(!!keys?.right)-Number(!!keys?.left)
 c.steer=ease(c.steer,steer,4,dt)
 j.elapsed+=dt
 // Resolve horizontal drift in the frame of the receiving road, just as
 // on the existing jump ramps. The outside wall is solid even in flight.
 const before=t.at(j.s),ds=j.vx*dt/clamp(1-before.k*j.d,.55,1.45)
 j.s=clamp(j.s+ds,j.lower,j.upper)
 if(j.s===j.lower||j.s===j.upper)j.vx=0
 const width=mainLimit(t,j.s)-1.15
 j.sideways=ease(j.sideways,steer*1.75,3.1,dt)
 const d=j.d+j.sideways*dt
 j.d=clamp(d,-width,width)
 if(j.d!==d){
  if(abs(j.sideways)>1){r.impact(min(.42,abs(j.sideways)/32));r.telemetry.collided=true}
  j.sideways=0;j.vx*=.94
 }
 const p=t.at(j.s,j.d)
 c.x=p.x;c.z=p.z
 c.airY=j.top+j.elapsed*(j.vz-4.905*j.elapsed)
 c.airV=j.vz-9.81*j.elapsed
 c.air=max(0,c.airY-p.y)
 j.blend=clamp(1-c.air/j.height,0,1)
 c.airPitch=clamp(Math.atan2(c.airV,max(8,abs(j.vx)))*.62,-.4,.25)
 const direction=p.yaw+Math.atan2(j.sideways,max(3,abs(j.vx)))
 c.yaw=angle(c.yaw+angle(direction-c.yaw)*(1-Math.exp(-dt*3.1)))
 c.v=sign(j.vx)*Math.hypot(j.vx,j.sideways)
 c.roll+=c.v*dt/.332
 r.gears(c,dt)
 if(c.airY>p.y)return
 // Commit only the actual projected station, after reaching the road.
 // Keeping the departure route while airborne also makes reset safe.
 exitBranch(t,c,{s:j.s,d:j.d})
 c.jump=null;c.air=c.airV=c.airPitch=0;c.airY=p.y
 c.v=j.vx;c.vy=j.sideways;c.steer*=.35;c.turn=0;c.sideV=0
 c.returnCD=.65;r.shake=max(r.shake,.18);r.cue('land',.18)
}
export function projectPlayer(r,c,oldS,dt){
 const t=r.track
 if(c.route){
  const b=c.route,q=b.project(c.x,c.z,c.u)
  c.u=q.u;c.s=c.base+b.progress(c.u);c.d=q.d
  if(c.u>=b.len||c.u< -3)exitBranch(t,c)
  else if(b.junctionAt(c.u)){
   const merging=b.junctionAt(c.u)===1,side=merging?b.exitSide:b.side
   const inward=-c.d*side,limit=b.limitAt(c.u)-.94-abs(sin(c.yaw-q.p.yaw))*1.04
   if(inward>2.15){
    const p=b.mainProjection(c.x,c.z,c.u,c.base)
    const onDeck=p&&abs(p.d)<=mainLimit(t,p.s)-.94&&abs(p.p.y+p.d*p.p.bank-q.p.y-q.d*q.p.bank)<1.05
    const aimedHome=onDeck&&sin(c.yaw-q.p.yaw)*side<-.025&&
      abs(angle(c.yaw-p.p.yaw))<abs(angle(c.yaw-q.p.yaw))
    const followingBranch=onDeck&&!merging&&sin(c.yaw-p.p.yaw)*side>.12&&
      abs(angle(c.yaw-q.p.yaw))<.18
    if(onDeck&&followingBranch&&inward>=limit-.08){
     // A side-by-side car can nudge us across the seam before the fork.
     // There is still tarmac under both axles and no wall along the seam.
     return angle(c.yaw-q.p.yaw)
    }
    if(onDeck&&(inward>=limit-.08||inward>2.55&&(merging||aimedHome))){
     exitBranch(t,c,p)
     if(!merging&&!b.parallel)c.taken=max(0,c.taken-1)
    }
   }
  }
 }else{
  const p=t.project(c.x,c.z,c.s);c.s=p.s;c.d=p.d
  if(t.open&&c.s< -50){
   c.s=-50;const q=t.at(c.s,c.d);c.x=q.x;c.z=q.z;c.v=0
  }
  if(c.returnCD<=0&&c.s>oldS){
   const station=t.open?c.s:wrap(c.s,t.len)
   for(const b of t.cuts){
    const ahead=station-b.from
    if(ahead<0||ahead>max(23,b.joinA-b.from)||ahead>b.to-b.from)continue
    const toward=b.side*sin(c.yaw-p.p.yaw)
    // On the outside of a hairpin the two centre lines stay alongside
    // each other. Let the actual branch projection decide during overlap.
    const landingTurn=b.overpass&&toward>.092&&ahead<19&&t.jumps.some(j=>b.from>j.to&&b.from-j.to<80)
    const edge=b.outsideEntry?2.56:landingTurn?3.15:min(7.35,3.12+.208*ahead)
    if(c.d*b.side<edge||toward<-.12)continue
    if(startBranch(t,c,b))break
   }
  }
 }
 const p=pointOn(t,c,0,0)
 const yaw=angle(c.yaw-p.yaw)
 const edge=c.route?c.route.limitAt(c.u):mainLimit(t,c.s)
 const stop=edge-.94-abs(sin(yaw))*1.04
 if(c.route&&!c.id&&abs(c.d)>stop&&c.route.canDrop(c.u,sign(c.d))){
  // Crossing a tyre over the open lip is reversible. Only let go once
  // the centre of mass has actually cleared the upper deck.
  if(abs(c.d)<edge||beginDrop(r,c))return yaw
 }
 if(abs(c.d)>stop){
  if(!c.id){r.telemetry.collided=true;cancelMiniBoost(c,.26)}
  const side=sign(c.d),force=max(0,side*(c.v*sin(yaw)+c.vy*cos(yaw)))
  c.d=side*(stop-.065);const q=pointOn(t,c);c.x=q.x;c.z=q.z
  if(force>.38){
   const heading=cos(yaw)<0?Math.PI:0
   c.yaw=angle(p.yaw+heading+angle(yaw-heading)*.24-side*sign(c.v)*.042*(heading?-1:1))
   c.v*=clamp(.951-force*(c.route?.028:.021),.25,.951)
   c.vy=-side*min(4,force*.3)*(heading?-1:1);c.turn*=.225
   r.impact(clamp(force/17,.06,1))
  }
 }
 return yaw
}
