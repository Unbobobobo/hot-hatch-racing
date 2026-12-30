import {angle,clamp,lerp} from './track.js'
import {pointOn} from './src/track/point-on.ts'

const {abs,min,max,sin,cos,exp}=Math
const smooth=x=>{const p=clamp(x,0,1);return p*p*(3-2*p)}
// Ease the playback rate from real time down to a slow-motion tracking
// shot. Its integral determines wheel rotation, scenery and the whole grid.
const screenTime=t=>.22*t+.78*(1-exp(-4.8*t))/4.8

export class FinishShot {
 constructor(race,view){
  this.source=race.me
  this.track=race.track
  const m=race.me,p=pointOn(this.track,m)
  this.yawOffset=angle((view.yaw??m.yaw)-p.yaw)
  this.pitch=view.pitch??p.slope
  this.boost=view.boostFov
  this.mobile=view.mobile
  this.total=race.total
  this.grid=race.cars.map(c=>{
   const q=pointOn(this.track,c)
   return {...c,deltaYaw:angle(c.yaw-q.yaw),dx:c.x-q.x,dz:c.z-q.z,
    // An AI's newly published finish time belongs to the results table,
    // not to the physical instant captured by this camera.
    age:c.finish&&c.finish<=m.finish?m.finish-c.finish:0}
  })
  // Look from the open side, taking account of a rival next to the rear
  // bumper. Never put the lens outside the rail to get a wider angle.
  const cost=side=>this.grid.slice(1).reduce((score,c)=>{
   const ahead=c.s-m.s,lateral=(c.d-m.d)*side
   return score+(ahead<3.8&&ahead> -11&&lateral>0&&lateral<7.4?max(0,10-abs(ahead+2))*.8:0)
  },max(0,m.d*side-1.5)*5)
  this.side=cost(1)<=cost(-1)?1:-1
 }
 frame(elapsed){
  const t=clamp(elapsed,0,2.6),clock=screenTime(t),road=this.track
  const soften=1-exp(-clock*6),out=smooth((t-.13)/2.25)
  const poses=this.grid.map(c=>{
   const v=clamp(c.v,0,95)
   // The open courses have a 110 m paved run-out. Even at maximum
   // nitro speed this shot advances less than 70 m along that road.
   const travel=v*clock-min(3.35,v*.46)*clock*clock
   let s=c.s+travel,d=c.d,u=c.u+travel,b=c.route
   if(b){
    if(u<b.len)s=c.base+b.progress(u)
    else{s=c.base+b.to+u-b.len;d+=b.exitOffset;b=null}
   }
   const w=(b||road).limit-1.13
   d=lerp(d,clamp(d,-w,w),soften)
   const q=b?b.at(u,d):road.at(s,d),yaw=q.yaw+c.deltaYaw*(1-soften)
   const braking=(c.brake&&t<.72)||travel>1.5&&t>.56+.03*c.id
   return {...c,s,d,route:b,u,x:q.x+c.dx*(1-soften),z:q.z+c.dz*(1-soften),
    yaw,steer:lerp(c.steer,clamp(q.k*15,-.58,.58),soften),turn:lerp(c.turn,q.k*v*.68,soften),
    v:v-min(6.7,v*.92)*clock,roll:c.roll+travel/.332,slip:c.slip*(1-soften),
    brake:braking,nitro:min(c.nitro,max(0,.42-t)),surface:q}
  })
  const hero=poses[0]
  // Once a car is across the line its speed no longer participates in
  // collisions. Ease close, same-lane cars into a convoy for the shot.
  for(const c of poses.slice(1)){
   const gap=this.grid[c.id].s-this.grid[0].s
   if(c.route||abs(gap)>90||abs(c.d-hero.d)>2.04||abs(gap)<.1)continue
   const clearance=min(abs(gap),(hero.spec.long+c.spec.long)*.5+.28)
   const target=gap>0?max(c.s,hero.s+clearance):min(c.s,hero.s-clearance)
   if(target===c.s)continue
   c.roll+=(target-c.s)/.332
   c.s=target;c.surface=road.at(c.s,c.d)
   c.x=c.surface.x;c.z=c.surface.z;c.yaw=c.surface.yaw+c.deltaYaw*(1-soften)
  }
  return {t,out,clock,poses}
 }
 camera(camera,{t,out,poses}){
  const m=poses[0],p=m.surface,track=this.track
  const mobile=this.mobile,power=clamp(abs(this.source.v)/59,0,1)
  const earlyYaw=p.yaw+this.yawOffset*exp(-t*3)
  const arc=smooth(t/2.7),yaw=earlyYaw-this.side*arc*1.085
  const radius=lerp((mobile?8.33:7.46)+power*.49+this.boost*.21,mobile?6.45:6.8,out)
  const x=m.x-sin(yaw)*radius,z=m.z+cos(yaw)*radius
  // Project onto the local deck, even with overlapping start/finish
  // lines or a banked hairpin. Keep the eye inside the gantry uprights.
  const eye=track.project(x,z,m.s-radius*cos(yaw-p.yaw))
  const base=track.at(eye.s,clamp(eye.d,-8.53,8.53))
  const lift=lerp((mobile?3.21:3.74)+power*.11,1.35,out)
  const incline=lerp(this.pitch,p.slope,1-exp(-t*5))
  const low=base.y+lift
  const initial=p.y+lift-incline*radius
  camera.position.set(base.x,lerp(initial,low,smooth(t/.52)),base.z)
  const ahead=track.at(m.s+6.4,m.d)
  const follow=earlyYaw+clamp(angle(m.yaw-earlyYaw),-.24,.24)*.52+clamp(angle(ahead.yaw-earlyYaw),-.47,.47)*.21
  const focus=smooth(t/1.65),distance=lerp(6.4,.28,focus)
  const lookY=lerp(mobile?1.14:1.45,.97,focus)+distance*incline
  const roll=clamp(.019*m.turn+.22*p.bank,-.04,.04)*(1-out)
  camera.up.set(cos(yaw)*roll,1,sin(yaw)*roll)
  camera.lookAt(m.x+sin(follow)*distance,p.y+lookY,m.z-cos(follow)*distance)
  camera.fov=lerp(54+7*power+this.boost*4.25,mobile?33:40.5,out)
  if(mobile)camera.setViewOffset(1000*camera.aspect,1000,0,100*(1-focus),1000*camera.aspect,1000)
 }
}
