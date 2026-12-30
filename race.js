import {driveForce,axleBalance,clearAxles} from './src/driving/driveline.ts'
import {advanceMiniBoost,cancelMiniBoost} from './src/driving/drift-boost.ts'
import {crossedExit,crossingContact} from './crossroads.js'
import {flyDrop,pointOn,startBranch,exitBranch,followSlip,projectPlayer} from './navigator.js'
import {clamp,lerp,ease,angle,wrap} from './track.js'
import {models,palette,startPos,difficulties,paintColor,special,miniIndex} from './fleet.js'
import {practiceStep,newDrill,noteShift,perfectShift} from './practice.js'
import {drivingSpec,variant} from './progression.js'
export {difficulties}
const {sin,cos,abs,sign,max,min,hypot,sqrt}=Math
const feel={response:10.55,release:16.5,gain:1.245,yaw:16.1}
// All trims of a brand share the same tank, recharge, thrust and speed ceiling.
const tanks=[
 // segments, seconds/segment, recharge, thrust, speed ceiling
 [2,1.525,1,1,1.226], [2,1.45,1.05,.96,1.20], [3,1,1.15,.91,1.19],
 [1,3.50,.95,1.05,1.25], [3,1.10,.90,1.08,1.23], [4,.75,.90,.96,1.21], [1,3,1.10,.96,1.20]
].map(([segments,seconds,charge,force,speed])=>({segments,seconds,charge,force,speed}))
const tank=c=>tanks[c.spec.brand]??tanks[0]
export const nitroSegments=c=>tank(c).segments
export const nitroUnitTime=c=>tank(c).seconds
export const fullBoostTime=c=>nitroUnitTime(c)*nitroSegments(c)
const focusDrift=[
 {duration:.16,cooldown:.8},
 {duration:.20,cooldown:1},
 {duration:.25,cooldown:1.2}
]
export const nitroChargeRate=c=>tank(c).charge
export const nitroForce=c=>tank(c).force
export const nitroSpeedLimit=c=>62*tank(c).speed
export function nitroReady(c,charge=c.charge){
 const n=nitroSegments(c)
 return clamp(Math.floor((charge+1e-9)*n),0,n)
}
const speedSkills=[.991,.947,1.013,.915,.958,.973,.903]
const rivalPace=[.972,1.079,1.082,1.082]
const liveries=[8,4,1,0,9,5,0,7,6]
const typeOrder=[2,4,1,miniIndex,2,1,4,2,miniIndex]
// Fastest expert cars start at the front so the pack fans out instead of a
// quick car behind a slow one diving into the same braking zone on lap one.
const expertGrid=[7,6,1,miniIndex,2,4,8]
const expertSkills=[.982,.970,.961,.975,.956,.966,.959]
// Master inherits the former expert pace. Expert takes faster corners and
// exits within the same speed limits, calibrated to a 90 s win at GP.
const expertTrackFactors=[.931,.941,.931,.931,.931,.931,.931,.931,.931,.931]
const expertPaceScale=1.24

function raceTelemetry(soundEnabled){
 return {collided:false,carContacts:0,fullBoosts:0,partialBoosts:0,usedFootbrake:false,
  usedHandbrake:false,mutedAll:soundEnabled===false,jumps:0,peakKmh:0}
}

// Compare running time rather than length alone: a narrow hairpin or a ramp
// can make the shorter-looking path slower. Cache the survey per track.
const routeSurveys=new WeakMap()
function expertRouteTimes(t){
 if(routeSurveys.has(t))return routeSurveys.get(t)
 function estimate(length,sample,grip){
  const steps=Math.max(2,Math.ceil(length/5)),ds=length/steps,limits=[]
  for(let i=0;i<=steps;i++){
   const road=sample(i*ds),curvature=Math.abs(road.k)+.0005
   limits.push(Math.min(62,Math.sqrt(grip/curvature)))
  }
  for(let i=steps-1;i>=0;i--)limits[i]=Math.min(limits[i],Math.sqrt(limits[i+1]**2+2*16.2*ds))
  let speed=Math.min(limits[0],39),seconds=0
  for(let i=1;i<=steps;i++){
   const next=Math.min(limits[i],Math.sqrt(speed*speed+2*5.2*ds))
   seconds+=2*ds/(speed+next);speed=next
  }
  return seconds
 }
 const table=new Map(t.cuts.map(b=>[b,estimate(b.to-b.from,s=>t.at(b.from+s),24.6)-
   estimate(b.len,s=>b.at(s),b.parallel?24.6:22.5)]))
 routeSurveys.set(t,table);return table
}
export const lapsTime=v=>!v||!Number.isFinite(v)?'––:––.––':Math.floor(v/60).toString().padStart(2,'0')+':'+(Math.floor(v*100)%6000/100).toFixed(2).padStart(5,'0')

// Read the full lap once. Reverse integration locates braking points before the
// actual bends. A rolling average prevents bumps in a sketch from confusing AI.
function drivingPlan(t){
 const S=5,N=Math.ceil(t.len/S),ds=t.len/N,rows=[]
 for(let i=0;i<N;i++){
  const s=i*ds,near=t.at(s),ahead=t.at(s+16),behind=t.at(s-16)
  const k=angle(ahead.yaw-behind.yaw)/32
  const next=angle(t.at(s+66).yaw-t.at(s+20).yaw)/46
  const last=angle(t.at(s-24).yaw-t.at(s-55).yaw)/31
  const radiusK=.69*Math.abs(k)+.31*Math.abs(near.k)
  const line=clamp(225*k-119*next-78*last,-4.1,4.1)
  rows.push({k,radiusK,line,raw:Math.min(63,Math.sqrt(23.8/(radiusK+.00043)))})
 }
 for(let i=2*N-1;i>=0;i--){
  const a=rows[i%N],b=t.open?rows[Math.min(i%N+1,N-1)]:rows[(i+1)%N]
  a.target=Math.min(a.raw,Math.sqrt((b.target??b.raw)**2+2*15.1*ds))
 }
 for(let i=0;i<N;i++){
  let a=rows[i],sum=0
  for(let j=-4;j<=4;j++)sum+=rows[t.open?clamp(i+j,0,N-1):wrap(i+j,N)].line*(5-Math.abs(j))
  a.ideal=sum/25;a.straight=Math.min(...Array.from({length:18},(_,j)=>rows[t.open?min(i+j,N-1):(i+j)%N].raw))
 }
 return s=>rows[t.open?clamp(Math.floor(s/ds),0,N-1):Math.floor(wrap(s,t.len)/ds)%N]
}
export class Race{
 constructor(track,cue=()=>{},level=1,options={}){
  this.track=track;this.level=level;this.cue=cue
  this.soundAtStart=options.sound!==false
  this.gearPreference=!!options.manual
  this.records=options.records
  this.model=options.model??1
  this.paint=options.paint??variant(this.model,this.records?.progress[this.model]?.tier).defaultPaint
  this.customPaint=options.customPaint??null
  this.plan=drivingPlan(track)
  this.reset()
 }
 reset(){
  const {practice,solo}=this.track
  this.manual=!!practice||this.gearPreference
  this.drill=practice?newDrill():null
  this.resultStaged=false
  this.penaltyLeft=0;this.penaltyStation=0;this.needsReset=false;this.resetQueued=false
  this.finishSimulation=null
  this.telemetry=raceTelemetry(this.soundAtStart)
  this.contactTimes=new Map()
  const upgradedGrid=this.level>=2&&!practice&&!solo
  this.expertTimes=upgradedGrid?expertRouteTimes(this.track):null
  const trackFactor=expertTrackFactors[this.track.id]??.931
  const paceScale=trackFactor*(this.level===3?expertPaceScale:1)
  const size=practice||solo?1:expertGrid.length+1
  this.cars=Array.from({length:size},(_,id)=>{
   const row=id===0?size-1:id-1
   const {s,d}=practice?{s:0,d:0}:solo?{s:-3,d:0}:startPos(row)
   const p=this.track.at(s,d)
   const upgraded=!!id&&upgradedGrid
   const model=id?(upgraded?expertGrid:typeOrder)[id-1]:this.model
   const progress=upgraded?{tier:2,maxed:true,civic:model===7,golfMask:7}:
    id?null:this.records?.progress[model]
   const spec=drivingSpec(model,progress)
   let color=id?liveries[id-1]:this.paint
   if(id&&model===this.model&&color===this.paint)color=(color+2)%palette.length
   const design=id||color===special?null:this.customPaint
   const skill=upgraded?expertSkills[id-1]*paceScale:speedSkills[id-1]??1
   return {id,model,spec,air:0,airPitch:0,airY:p.y,airV:0,jump:null,jumpCount:0,customPaint:design,special:!design&&color===special,color:design?.colors[0]??paintColor(model,color,spec.tier),s,d,x:p.x,z:p.z,yaw:p.yaw,v:0,vy:0,steer:0,turn:0,roll:0,brake:false,slip:0,gear:1,forwardGear:1,rpm:1050,off:false,finish:0,
     goal:d,line:d,sideV:0,nextThink:0,safeSpeed:99,skill,shiftCut:0,driftBoost:0,driftTime:0,driftStart:0,driftLock:0,driftExit:0,driftPower:0,charge:0,nitro:0,chargesUsed:0,maxS:0,chase:0,gapToLead:0,bump:0,returnCD:0,route:null,taken:0,choice:null,u:0,base:0}
  })
  this.manual||=!!this.cars[0].spec.manualOnly
  for(const car of this.cars)clearAxles(car)
  this.boxes=this.track.cuts.flatMap((cut,k)=>cut.compact||cut.parallel?[]:[.37,.69].map((f,j)=>({
   cut,u:cut.len*f,d:((k+j)%2?1:-1)*(cut.widthAt(cut.len*f)-1.24),broken:false,when:0,seed:2*k+j
  })))
  const track=this.track
  this.hints=track.cuts.filter(c=>!c.parallel).flatMap(c=>{
   const afterJump=track.streetFlow?.landingHint&&track.jumps.some(j=>c.from>j.to&&c.from-j.to<110)
   const text=afterJump?'捷径 · 落地靠'+(c.side<0?'左':'右'):'前方有捷径'
   return Array.from({length:track.laps},(_,lap)=>({at:lap*track.len+c.from,shown:false,text}))
  })
  this.hintUntil=0
  this.hintText=''
  this.me=this.cars[0];this.time=0;this.lap=1;this.last=0;this.splits=[];this.flash=0;this.shake=0;this.contact=0;this.wrong=0;this.crossed=false;this.peak=0;this.boostAlert=0
 }
 startSoundTracking(enabled){
  this.soundAtStart=!!enabled
  this.telemetry.mutedAll=!enabled
 }
 noteSound(enabled){
  if(enabled)this.telemetry.mutedAll=false
 }
 carContact(id){
  this.telemetry.collided=true
  cancelMiniBoost(this.me,.26)
  const previous=this.contactTimes.get(id)
  if(previous===undefined||this.time-previous>.36)this.telemetry.carContacts++
  this.contactTimes.set(id,this.time)
 }
 get total(){return this.track.len*this.track.laps}
 get rank(){
  let rank=1,m=this.me;for(const b of this.cars)if(b!==m&&(m.finish?b.finish>0&&b.finish<m.finish:b.finish>0||b.s>m.s))rank++;return rank}
 get order(){return this.cars.slice().sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.s-a.s)}
 recover(){
  if(this.penaltyLeft>0){
   if(this.needsReset)this.resetQueued=true
   return false
  }
  const c=this.me,t=this.track
  if(this.needsReset){
   c.s=this.penaltyStation
   this.needsReset=this.resetQueued=false
  }
  const gap=c.jump||(!c.route&&t.jumpAt(c.s))
  if(gap){
   if(!gap.isDrop)c.s=gap.from-48
   c.jump=null;c.air=c.airPitch=c.airV=0
  }
  let d=0,best=-Infinity
  for(const x of (c.route?[0,-1.62,1.62]:[0,-2.85,2.85,-5.65,5.65])){
   if(abs(x)>(c.route?c.route.limitAt(c.u):t.limitAt(c.s))-1)continue
   let free=1
   for(const b of this.cars)if(b.id&&!b.finish)free=Math.min(free,Math.max(abs(this.gap(c,b))/6.7,abs(b.d-x)/2.5))
   const score=free-abs(x)*.011
   if(score>best){best=score;d=x}
  }
  if(t.practice)d=0
  const p=pointOn(t,c,0,d)
  c.airY=p.y
  Object.assign(c,{d,x:p.x,z:p.z,yaw:p.yaw,v:Math.min(10,Math.max(0,c.v*.45)),vy:0,steer:0,turn:0,slip:0,gear:1,forwardGear:1,off:false,brake:false,rpm:1050,shiftCut:0,nitro:0,driftBoost:0,driftTime:0,driftLock:0})
  cancelMiniBoost(c)
  clearAxles(c)
  this.wrong=0;this.shake=0
 }
 gap(c,b){if(c.route&&b.route===c.route)return b.u-c.u;if(this.track.open)return b.s-c.s;const len=this.track.len;let x=b.s-c.s;return x-Math.round(x/len)*len}
 canShift(inc){
  const c=this.me
  if(this.needsReset||this.penaltyLeft>0||!this.manual||c.finish||c.gear<1)return false
  const g=c.forwardGear+sign(inc)
  return g>=1&&g<=c.spec.gearCount&&(inc>0||c.v<=c.spec.limits[g]*c.spec.speed*1.065*(1+c.chase))
 }
 shift(inc){
  const accepted=this.canShift(inc)
  if(accepted){
   const c=this.me
   c.forwardGear+=sign(inc)
   c.gear=c.forwardGear
   c.shiftCut=inc>0?(perfectShift(c.rpm)?c.spec.perfectTime:c.spec.shiftTime*1.15):c.spec.shiftTime*.54
  }
  if(this.drill)noteShift(this,inc,accepted)
  if(accepted)this.me.rpm=this.rpm(this.me)
  return accepted
 }
 rpm(c){return clamp(1000+6700*abs(c.v)/(c.gear===-1?10:c.spec.limits[c.gear]*c.spec.speed),1050,8150)}
 gears(c,dt,gas=false){
  c.shiftCut=max(0,c.shiftCut-dt)
  if(c.v<-.4)c.gear=-1
  else{
   if(!this.manual||c.id){
    let g=c.forwardGear
    const ratio=c.spec.limits
    if(g<c.spec.gearCount&&c.v>=ratio[g]*c.spec.speed*.943)g++
    else if(g>1&&c.v<ratio[g-1]*c.spec.speed*.812)g--
    if(c.forwardGear!==g)c.shiftCut=c.spec.autoTime
    c.forwardGear=g
   }
   c.gear=c.forwardGear
  }
  c.rpm=ease(c.rpm,this.rpm(c)+(gas?225:0),16,dt)
 }
 boost(c=this.me){
  if(!c.id&&(this.needsReset||this.penaltyLeft>0)||this.track.practice||c.finish||!nitroReady(c)||c.nitro>0||c.v<-.2)return false
  const segments=nitroSegments(c)
  const portion=segments===2&&c.charge>=1-1e-9?1:1/segments
  c.charge=max(0,c.charge-portion);c.nitro=fullBoostTime(c)*portion;c.chargesUsed++
  c.nitroTotal=c.nitro;this.boostAlert=0
  if(!c.id){
   if(portion===1)this.telemetry.fullBoosts++
   else this.telemetry.partialBoosts++
   this.cue('nitro')
  }
  return true
 }
 energy(c,dt,leader,rank=this.order.indexOf(c)+1){
  // Assistance never changes the car's position. Only the power reserve and
  // reachable speed change. Lap count is kept in the gap calculation.
  const gap=c.gapToLead=max(0,leader-c.s)
  // Position sets a hard ceiling. Distance only tapers that ceiling so
  // swapping first and second at the line does not create a surge.
  const allowance=(rank-1)*(1.64-.031*(rank-2))
  const bonus=allowance/(62*3.6)*(.29+.71*min(1,gap/105))
  c.chase=rank<=1||gap<=.02?0:min(allowance/(62*3.6),ease(c.chase,bonus,2.8,dt))
  if(c.finish)return
  const delta=max(0,c.s-c.maxS),prev=c.charge
  c.maxS=max(c.maxS,c.s)
  // Most charge comes from new track distance. The rest is a clock that runs
  // while driving, scaled to course length, so both long and short races work.
  const moving=c.v>2&&delta>0
  c.charge=min(1,c.charge+nitroChargeRate(c)*(2.16*delta+(moving?dt*24.8:0))/this.total)
  if(!c.id&&nitroReady(c,prev)<nitroReady(c)){this.cue('ready');this.boostAlert=1.33}
 }
 planPass(c,desired,road){
  const s=c.s
  let ideal=lerp(c.id%2?-2.4:2.4,road.ideal+.74*sin(s/68+c.id*3.14),clamp((s-4)/62,0,1))
  const split=this.track.nextCut(c.s)
  c.choice=null
  if(split&&split.dist<116&&this.time>1.5){
   const lap=Math.floor(c.s/this.track.len),b=split.cut
   const preference=(c.id*7+Math.floor(b.from/32)+lap*2)%9
   const upgraded=this.level>=2
   const traffic=upgraded?this.cars.reduce((count,car)=>count+Number(car!==c&&!car.finish&&car.route===b&&car.u<58),0):0
   const gain=upgraded?(this.expertTimes.get(b)??0)-.53*traffic:0
   // Drivers have slightly different risk tolerances and avoid a full lane.
   const willing=upgraded?gain>(b.parallel?-.6:.12)+.10*(preference-4):
    preference<(b.parallel?5:[3,4][this.level])
   if(willing){
    let ok=true
    for(const a of this.cars)if(a!==c&&!a.finish&&a.route===b&&a.u<10&&split.dist<9)ok=false
    if(ok){c.choice=b;ideal=lerp(ideal,b.offset,clamp((116-split.dist)/52,0,1))}
   }else if(split.dist<72){
    ideal=lerp(ideal,clamp(ideal*b.side,-5.5,1.12)*b.side,clamp((72-split.dist)/36,0,1))
   }
  }
  const others=[]
  let clear=99
  for(const b of this.cars){
   if(b===c||b.finish||b.route)continue
   const gap=this.gap(c,b)
   if(gap>max(52,c.v*1.82)||gap< -14)continue
   others.push({gap,b})
   if(gap>0&&abs(b.d-c.d)<2.22)clear=min(clear,gap)
  }
  let best=1e9,target=ideal
  const candidates=[ideal,c.goal,-5.5,-4.1,-2.7,-1.35,0,1.35,2.7,4.1,5.5]
  for(let x of candidates){
   const side=Math.abs(x-c.d)
   let cost=abs(x-ideal)*(c.choice?1.78:.912)+side*.225+abs(x-c.goal)*.31+abs(x)*.056
   for(const {gap,b} of others){
    const dv=c.v-b.v, sideGap=abs(x-b.d)
    const sec=clamp((gap-4)/max(1,dv),0,.95)
    const approx=b.d+clamp((b.id?b.sideV:b.vy)*sec,-.85,.85)
    const crossing=(x-b.d)*(c.d-b.d)<0
    if(gap<6.6&&gap> -7&&(crossing||sideGap<2.36))cost+=43+(2.5-min(2.5,sideGap))*12
    if(gap>0&&gap<max(17,16+dv*1.48)){
     if(abs(x-approx)<2.62)cost+=(1+max(0,dv)*.15)*(1-gap/105)*5.7*clamp((2.78-abs(x-approx))/.86,0,1)
     if(crossing&&gap<9+side*.85)cost+=8
    }
    if(gap<0&&gap> -12&&b.v-c.v>2&&sideGap<2.25)cost+=6
   }
   if(cost<best){best=cost;target=x}
  }
  c.goal=clamp(target,-5.62,5.62)
  c.safeSpeed=99
  for(const {gap,b} of others)if(gap>0&&gap<35&&abs(c.d-b.d)<2.15){
   const dv=max(0,c.v-b.v),passing=abs(c.goal-b.d)>2.22
   const limit=5.4+dv*(passing?.24:.57)
   if(gap<limit+3.9)c.safeSpeed=min(c.safeSpeed,max(1,b.v+(gap-limit)*1.92))
  }
  const reserve=nitroReady(c)
  if(this.level>=2){
   const remaining=this.total-s
   const room=clear>max(15,.42*c.v)
   const cornerSpeed=this.plan(s+max(34,c.v*1.35)).target
   if(reserve&&room&&c.v>15&&cornerSpeed>c.v*.87&&
      (road.straight>42&&(reserve===nitroSegments(c)||c.gapToLead>26)||remaining<145))this.boost(c)
   return
  }
  const useNow=reserve===nitroSegments(c)||reserve>0&&(this.total-s<200||c.gapToLead>60&&road.straight>51||c.spec.brand===2&&road.straight>48)
  if(useNow&&c.v>15&&clear>10&&(road.straight>41||this.total-s<135||c.charge===1&&this.total-s<280&&road.straight>34))this.boost(c)
 }
 ai(c,dt){
  if(c.route){followSlip(this,c,dt);return}
  const oldS=c.s
  if(c.finish){
   c.s+=c.v*dt;c.v=max(0,c.v-5*dt);c.roll+=c.v*dt/.342
   return
  }
  const t=this.track,p=t.at(c.s),road=this.plan(c.s),pow=rivalPace[this.level]*c.skill
  const perf=(1+c.chase),nos=c.nitro>0
  const targetLinear=(nos?57.4*tank(c).speed:57.4)*pow*perf
  // Ordinary difficulty corner targets are calibrated to the original stock
  // tyre scale. The fixed 10% applies to the vehicle, not the AI skill curve.
  const bendTarget=road.target*pow*sqrt(c.spec.grip/c.spec.practice)*(1+c.chase*.43)+(nos&&road.target>45?5:0)
  let target=min(targetLinear,bendTarget,nos?c.spec.speed*nitroSpeedLimit(c):73.4)
  const upgraded=this.level>=2
  if(upgraded){
   // Follow the surveyed braking curve, then deploy upgraded power on exits.
   const speedCap=c.spec.speed*(nos?nitroSpeedLimit(c):62*(1+c.chase))
   const corner=road.target*pow*sqrt(c.spec.grip)
   target=min(speedCap,(nos?73:61)*pow*c.spec.speed*perf,corner)
   if(nos&&road.straight>51)target=min(speedCap,target+6*nitroForce(c))
  }
  if(this.time>=c.nextThink){
   this.planPass(c,target,road)
   c.nextThink=this.time+.084+(c.id%3)*.009
  }
  target=min(target,c.safeSpeed)
  c.brake=target<c.v-2.2
  const before=c.v
  let accel=(12.48-.112*c.v-.00153*c.v*c.v)*pow*c.spec.power*(1+c.chase*1.66)+(nos?8.6*nitroForce(c):0)
  if(upgraded){
   const speed=c.v/c.spec.speed
   accel=((12.48-.112*speed-.00153*speed*speed)*c.spec.power+(nos?8.6*nitroForce(c):0))*
     c.spec.acceleration*pow*(1+c.chase*1.45)*(c.shiftCut>0?.48:1)
   accel-=p.slope*8.3
  }
  if(!upgraded&&c.shiftCut>0)accel*=.48
  if(accel>0)accel=driveForce(c,accel,c.steer,dt)
  const braking=upgraded?18.8*c.spec.braking:19.6
  c.v=clamp(c.v+clamp(target-c.v,-braking*dt,max(.6,accel)*dt),0,nos?c.spec.speed*nitroSpeedLimit(c):upgraded?c.spec.speed*76:74)
  const lateral=clamp((c.goal-c.d)*1.98,-5.6,5.6)*min(1,c.v/10)
  c.sideV=ease(c.sideV,lateral,7.1*c.spec.response,dt)
  const maxD=t.customWidth?max(1.1,t.widthAt(c.s)-.7):6.45
  c.d=clamp(c.d+dt*c.sideV,-maxD,maxD)
  c.s+=sqrt(max(0,c.v*c.v-c.sideV*c.sideV))*dt/max(.72,1-p.k*c.d)
  c.steer=clamp(p.k*24+c.sideV*.026,-1,1);c.turn=p.k*c.v
  c.roll+=c.v*dt/.332;this.gears(c,dt,c.v>before)
  if(c.choice&&c.d*c.choice.side>2.58){
   const loc=t.open?c.s:wrap(c.s,t.len)
   if(loc>=c.choice.from&&loc-c.choice.from<c.s-oldS+.002){
    const q=t.at(c.s,c.d);c.x=q.x;c.z=q.z
    startBranch(t,c,c.choice)
   }
  }
  if(!c.finish&&c.s>=this.total)c.finish=this.time
 }
 impact(a){
  if(a<.05)return
  cancelMiniBoost(this.me,.26)
  this.shake=max(this.shake,a)
  if(this.contact<=0){this.cue('hit',a);this.contact=.32}
 }
 driftRelease(c,dt,hand,foot){
  c.driftBoost=max(0,c.driftBoost-dt)
  c.driftLock=max(0,c.driftLock-dt)
  // Decimal second boundaries must behave consistently at 120 Hz.
  if(c.driftLock<1e-9)c.driftLock=0
  // A release is earned by sustained sideways motion on the road.
  // Moving backwards, recovering, or feathering the handbrake cannot farm it.
  if(c.v<9||foot||c.off||c.jump||this.needsReset||this.penaltyLeft>0||c.driftLock){
   c.driftTime=0;return
  }
  if(hand){
   if(abs(c.vy)<1.6||abs(c.turn)<.12){c.driftTime=0;return}
   if(!c.driftTime)c.driftStart=c.s
   c.driftTime+=dt
   return
  }
  const {duration,cooldown}=focusDrift[c.spec.tier??0]
  if(c.driftTime+1e-9>=duration&&c.s-c.driftStart>=2){
   c.v+=2/3.6
   c.driftBoost=.36;c.driftLock=cooldown
  }
  c.driftTime=0
 }
 drive(dt,keys,c=this.me){
  const t=this.track,p=pointOn(t,c,0,0),a=abs(c.v),dir=(+!!keys.right)-(+!!keys.left)
  const foot=keys.down||keys.brake
  const hand=keys.hand&&a>7,rev=keys.down&&!keys.brake&&c.v<.55&&!keys.up&&!t.practice,f=feel,spec=c.spec
  const nos=c.nitro>0
  const focus=spec.brand===5,steeringGain=f.gain*(focus ? .85 : 1)
  const {agility,lever,rack}=spec.chassis
  c.steer=ease(c.steer,dir,agility*(dir?(dir*c.steer<0?f.release+2:f.response):f.release)*spec.response,dt)
  c.returnCD-=dt;c.off=!t.practice&&abs(c.d)>(c.route?c.route.widthAt(c.u)+(c.route.parallel?.22:-.7):t.widthAt(c.s)+.22)
  c.brake=!!(foot||hand)
  const ratio=spec.limits,g=c.forwardGear,gearCap=ratio[g]*spec.speed*(1+c.chase*.92)*(nos&&g===spec.gearCount?max(1.16,nitroSpeedLimit(c)/ratio[g]):1)
  // Overlap between adjacent ratios: a downshift into the power band
  // restores wheel torque. A limiter prevents using a low gear above redline.
  const manual=this.manual&&!c.id
  const coasting=manual&&c.gear>0&&c.v>0&&!keys.up&&!foot&&!hand&&!nos
  const equivalent=a/spec.speed
  const fraction=equivalent/ratio[g]
  const torque=g===1?1:manual?clamp(.25+fraction*1.031,.27,1)+.051*clamp((fraction-.63)/.18,0,1):clamp(.28+.83*equivalent/(ratio[g-1]*.84),.24,1)
  let accel=0
  if(keys.up||nos){
   const power=1+(spec.power-1)*(1-.62*clamp((equivalent-33)/24,0,1))
   const thrust=(12.85-.119*equivalent)*torque*power*spec.engineGain*(1+c.chase*1.59)
   accel=c.v<-.8?19:(thrust+(nos?9.5*nitroForce(c):0))*spec.acceleration*(c.shiftCut>0?.25:1)
  }
  const driving=c.v>=0&&!foot&&!hand&&accel>0
  if(driving)accel=driveForce(c,accel,c.steer,dt)
  else c.frontForce=c.rearForce=0
  if(foot)accel=rev?-6.55:-sign(c.v)*20.8*spec.braking
  if(hand){
   const relief=!foot&&!nos&&c.driftTime>=.1?(spec.miniBoost?.brakeRelief??0):0
   accel-=sign(c.v)*10*(1-relief)
  }
  // Manual lift-off drag grows with RPM and gear reduction. Fade it out
  // near idle and let the clutch reconnect before applying it after a shift.
  if(coasting&&c.shiftCut<=0){
   const coupling=clamp((c.v-2)/6,0,1)
   const leverage=clamp(ratio[3]/ratio[g],.55,1.35)
   accel=-2.4*coupling*leverage*clamp(fraction,0,1)**2
  }
  const resist=.68+.00152*equivalent*equivalent+(c.off?3.6+.22*a:0)+abs(c.steer)*a*.033
  if(c.v>=gearCap&&manual&&!coasting){
   accel=min(accel,resist-.5-max(0,min(16,(c.v-gearCap)*3.9)))
  }
  if(!keys.up&&!foot&&!hand&&!nos&&a<.1)c.v=0
  else{
   const oldSpeed=c.v
   c.v+=dt*(accel-resist*sign(c.v)-p.slope*8.3*cos(c.yaw-p.yaw))
   if(foot&&!rev&&(oldSpeed*c.v<=0||a<.07))c.v=0
   const maxV=spec.speed*(nos?nitroSpeedLimit(c):62*(1+c.chase))
   if(c.v>maxV)c.v=max(maxV,c.v-9*dt)
   c.v=max(t.practice?0:-9.5,c.v)
  }
  axleBalance(c,a,hand,foot,dt)
  const grip=(c.off?.75:1)*spec.grip
  const lowSpeed=1+(lever*rack-1)*clamp((a-3)/8,0,1)
  const turnRate=min(.207*a*spec.steering,1.42*spec.steering*lowSpeed,(29.5+2.8*(foot?1:0))*grip/max(1,a))
  const liftYaw=spec.chassis.liftYaw&&!keys.up&&!foot&&!hand&&!nos&&!c.off&&c.v>0?
   spec.chassis.liftYaw*clamp((a-6)/10,0,1)*clamp((48-a)/15,0,1):0
  const balance=hand?1.43:1-c.frontPush+c.yawAssist+liftYaw
  c.turn=ease(c.turn,sign(c.v)*turnRate*c.steer*balance*steeringGain,(hand?7.1:f.yaw*spec.response)*agility,dt)
  c.yaw=angle(c.yaw+c.turn*dt)
  const da=c.turn*dt,forward=c.v*cos(da)+c.vy*sin(da)
  c.vy=c.vy*cos(da)-c.v*sin(da);c.v=forward
  c.vy*=Math.exp(-(hand?2.9:c.off?5.9:12.3*spec.grip*c.sideRecovery)*dt)
  if(foot&&!rev&&abs(c.v)<.01&&abs(c.vy)<.01)c.v=c.vy=0
  c.slip=clamp(max((abs(c.vy)-1.94)*.24,hand?.72:0,foot&&a>26?.29:0),0,1)
  if(focus&&!c.id&&!t.practice)this.driftRelease(c,dt,hand,foot)
  c.roll+=c.v*dt/.332
  c.x+=(sin(c.yaw)*c.v+cos(c.yaw)*c.vy)*dt
  c.z+=(-cos(c.yaw)*c.v+sin(c.yaw)*c.vy)*dt
  const yaw=crossedExit(this,c)?angle(c.yaw-t.at(c.s).yaw):projectPlayer(this,c,c.s,dt)
  if(!c.id)this.wrong=cos(yaw)*c.v< -1?this.wrong+dt:0
  this.gears(c,dt,keys.up||nos);if(!c.id)this.peak=max(this.peak,c.v*3.6)
 }
 // At each fork, main-road distance and shortcut distance are different
 // coordinate systems. Resolve vehicles in the shared entry/exit area in
 // world space, before returning to each vehicle’s own path coordinates.
 joinContact(a,b,pass){
  const branch=a.route||b.route
  if(!branch||abs(a.x-b.x)>9||abs(a.z-b.z)>9)return false
  const p=pointOn(this.track,a),q=pointOn(this.track,b),dx=q.x-p.x,dz=q.z-p.z
  if(dx*dx+dz*dz>29||abs(p.y-q.y)>1.6)return false
  const yaw=p.yaw+angle(q.yaw-p.yaw)*.5,X=cos(yaw),Z=sin(yaw)
  const ds=dx*Z-dz*X,dd=dx*X+dz*Z
  // At a fork the two paths can fan out while the cars are still side
  // by side. Project the real body headings, including the driver's drift,
  // onto the shared axes so a front corner cannot pass through a door.
  const ay=(a.id?p.yaw+Math.atan2(a.sideV,max(8,a.v)):a.yaw)-yaw
  const by=q.yaw+Math.atan2(b.sideV,max(8,b.v))-yaw
  const ac=abs(cos(ay)),as=abs(sin(ay)),bc=abs(cos(by)),bs=abs(sin(by))
  const across=(ac*a.spec.wide+as*a.spec.long+bc*b.spec.wide+bs*b.spec.long)*.5+.04-abs(dd)
  const along=(ac*a.spec.long+as*a.spec.wide+bc*b.spec.long+bs*b.spec.wide)*.5+.06-abs(ds)
  if(across<=0||along<=0)return false
  if(!a.id)this.carContact(b.id)
  else if(!b.id)this.carContact(a.id)
  const shift=(v,d)=>{
   const k=v.route?v.route.limitAt(v.u)-.985:this.track.customWidth?this.track.limitAt(v.s)-(v.id?2.51:1.08):v.id?6.91:8.34
   const d0=v.d;v.d=clamp(v.d+d,-k,k);return abs(v.d-d0)
  }
  const move=(v,d)=>{
   if(v.route){v.u+=d;v.s=v.base+v.route.progress(v.u)}
   else v.s+=d
  }
  const space=(v,k)=>(v.route?v.route.limitAt(v.u)-.985:this.track.customWidth?this.track.limitAt(v.s)-(v.id?2.51:1.08):v.id?6.91:8.34)-v.d*k
  const signX=sign(dd)||1
  // If drivers have already crossed their intended sides at a fork, they
  // cannot be forced apart sideways against two different path constraints.
  // When the car in front has already turned off and the other car is
  // pinned to the outer shoulder, sliding them apart makes the two lanes
  // cross. Resolve bumper-to-bumper instead so the lead car clears the fork.
  const leaving=a.route&&a.u<21&&dd*branch.side>0&&b.d*branch.side>4.55||
                b.route&&b.u<21&&dd*branch.side<0&&a.d*branch.side>4.55
  if(!leaving&&across<along*1.12&&space(a,-signX)+space(b,signX)>across+.1){
   const k=signX
   const first=shift(a,-k*across*.52)
   const rest=shift(b,k*(across-first+.018))
   if(first+rest<across)shift(a,-k*(across-first-rest+.014))
   if(a.id)a.sideV*=.39
   else if(!pass)a.vy-=k*.38
   b.sideV*=.39
  }else{
   const k=sign(ds)||1,closing=max(0,(a.v-b.v)*k)
   move(a,-k*(along+.022)*.54);move(b,k*(along+.022)*.46)
   a.v-=k*closing*.54;b.v=max(0,b.v+k*closing*.47)
  }
  if(a.id===0){
   const fixed=pointOn(this.track,a);a.x=fixed.x;a.z=fixed.z
   if(!pass&&across>.048&&along>.034)this.impact(.19)
  }
  return true
 }
 contacts(){
  // Resolve both AI/AI and AI/player pairs with the same track-space footprint.
  // Limit lateral pushes at the wall and transfer the residual to the other car.
  const t=this.track,cars=this.cars
  for(let pass=0;pass<3;pass++){
   let contact=false
   for(let i=0;i<cars.length;i++){
    const a=cars[i];if(a.finish||!a.id&&(this.needsReset||this.penaltyLeft>0))continue
    for(let j=i+1;j<cars.length;j++){
     const b=cars[j];if(b.finish||a.jump?.isDrop||b.jump?.isDrop)continue
     if((a.jump||b.jump)&&abs((a.jump?a.airY:pointOn(t,a).y)-(b.jump?b.airY:pointOn(t,b).y))>1.42)continue
     if(b.route!==a.route){if(this.joinContact(a,b,pass))contact=true;continue}
     const ds=this.gap(a,b),dd=a.d-b.d
     if(abs(ds)>5.7){
      if(!a.route&&t.flatArms.length&&crossingContact(this,a,b,pass))contact=true
      continue
     }
     // A rotating rear-driven car can present its rear corner to the adjacent
     // lane. Project the body on the road normal before rejecting the pair.
     if(abs(dd)>(a.id?2.55:4.1))continue
     const p=pointOn(t,a,0,0),yaw=a.id?0:angle(a.yaw-p.yaw),tilt=abs(sin(yaw))
     const len=(a.spec.long+b.spec.long)/2+.06
     const width=a.id?1.92:max(1.92,(abs(cos(yaw))*a.spec.wide+tilt*a.spec.long+b.spec.wide)*.5+.045)
     const across=width+.064*abs(b.sideV-a.sideV)-abs(dd),along=len-abs(ds)*clamp(1-p.k*(a.d+b.d)*.5,.77,1.25)
      if(across<=0||along<=0)continue
      if(!a.id)this.carContact(b.id)
      else if(!b.id)this.carContact(a.id)
     contact=true
     if(across<along*1.16){
      const side=dd<0?-1:1,lim=a.route?a.route.limitAt(a.u)-.99:(a.id?(t.customWidth?t.widthAt(a.s)-.24:6.91):t.limitAt(a.s)-1-tilt)
      const da=clamp(a.d+side*(across*.48+.006),-lim,lim)-a.d
      const limitB=b.route?b.route.limitAt(b.u)-.99:t.customWidth?t.widthAt(b.s)-.17:6.98
      const priorB=b.d
      b.d=clamp(b.d-side*(across-abs(da)+.009),-limitB,limitB)
      a.d=clamp(a.d+da+side*max(0,across-abs(da)-abs(b.d-priorB)),-lim,lim)
      const transverse=a.id?a.sideV:a.v*sin(yaw)+a.vy*cos(yaw)
      const hit=max(0,(b.sideV-transverse)*side)
      if(a.id)a.sideV+=side*hit*.5
      else {a.vy+=side*min(4,hit*.55);if(!pass&&hit>.66)this.impact(min(.57,.055+hit*.078))}
      b.sideV-=side*hit*.46
      b.goal=clamp(b.d-side*.38,-5.95,5.95);b.nextThink=this.time+.13
     }else{
      const side=sign(ds)||1,delta=(along+.009)/clamp(1-p.k*(a.d+b.d)*.5,.77,1.25)
      const closing=(a.v*cos(yaw)-b.v)*side
      if(a.route){
       a.u-=side*delta*.5;b.u+=side*delta*.5
       a.s=a.base+a.route.progress(a.u);b.s=b.base+b.route.progress(b.u)
      }else {a.s-=side*delta*.5;b.s+=side*delta*.5}
      if(closing>0){
       a.v-=side*closing*.54*cos(yaw);b.v=max(0,b.v+side*closing*.5)
       if(!i&&!pass&&closing>1.35)this.impact(clamp(closing/17,.075,.94))
      }
     }
     if(!i){const q=pointOn(t,a);a.x=q.x;a.z=q.z}
    }
   }
   if(!contact)break
  }
  for(let j=1;j<cars.length;j++){
   const c=cars[j],p=pointOn(t,c);c.x=p.x;c.z=p.z
   c.yaw=p.yaw+Math.atan2(c.sideV,max(8,c.v))
  }
 }
 obstacles(){
  for(const c of this.cars){
   if(!c.route||c.finish||c.jump?.isDrop)continue
   for(const b of this.boxes){
    if(b.cut!==c.route||b.broken||abs(b.u-c.u)>2.49||abs(b.d-c.d)>1.38)continue
    b.broken=true;b.when=this.time;b.speed=c.v
    c.v*=.956
    if(c===this.me){this.telemetry.collided=true;this.impact(.18)}
   }
  }
 }
 launch(c,oldS){
  const t=this.track
  if(!t.jumps.length||c.route||c.finish||c.s<=oldS)return
  const next=t.nextJump(oldS)
  // A nudge in the final contact pass can put the nose just over the lip.
  const j=next&&c.s>=next.from?next:t.jumpAt(c.s)
  if(!j||j.from<0)return
  const p=t.at(j.from,c.d),q=t.at(j.to,c.d)
  const span=j.to-j.from
  const vx=Math.max(8,c.v)
  const vz=vx*Math.tan(j.ramp*Math.PI/180)
  const drop=Math.max(.5,p.y-q.y)
  const natural=(vz+sqrt(vz*vz+19.62*drop))/9.81
  const duration=clamp(natural,span/vx,(span+Math.min(24,span*.55))/vx)
  const distance=duration*vx
  const landing=t.at(j.from+distance,c.d)
  // An arcade jump follows the drawn corridor, keeping the entry speed and
  // steering offset. Solve the ballistic arc against the lower landing deck.
  const gravity=2*(p.y-landing.y+vz*duration)/(duration*duration)
  const sideways=c.id?c.sideV:c.v*sin(c.yaw-p.yaw)+c.vy*cos(c.yaw-p.yaw)
  c.jump={...j,vx,vz,gravity,top:p.y,distance,sideways:clamp(sideways,-4.5,4.5)}
  c.airY=p.y;c.airV=vz;c.airPitch=Math.atan2(vz,vx)
  c.jumpCount++;c.off=c.brake=false;c.slip=c.turn=0
  if(!c.id){this.telemetry.jumps++;this.cue('jump')}
 }
 fly(c,dt,keys){
  if(c.jump?.isDrop)return flyDrop(this,c,dt,keys)
  const t=this.track,j=c.jump
  const dir=c.id?clamp((c.goal-c.d)*.5,-1,1):Number(!!keys.right)-Number(!!keys.left)
  c.steer=ease(c.steer,dir,4,dt)
  j.sideways=ease(j.sideways,dir*1.7,3.8,dt)
  c.d=clamp(c.d+j.sideways*dt,-t.limitAt(c.s)+1.1,t.limitAt(c.s)-1.1)
  c.s+=j.vx*dt
  c.roll+=c.v*dt/.332
  const flight=clamp((c.s-j.from)/j.vx,0,j.distance/j.vx)
  const p=t.at(c.s,c.d)
  c.x=p.x;c.z=p.z;c.yaw=p.yaw+Math.atan2(j.sideways,j.vx)*.4
  c.airY=j.top+flight*(j.vz-.5*j.gravity*flight)
  c.airV=j.vz-j.gravity*flight
  c.air=Math.max(0,c.airY-p.y)
  c.airPitch=clamp(Math.atan2(c.airV,j.vx)*.62,-.35,.25)
  this.gears(c,dt)
  if(c.s<j.to||c.s<j.from+j.distance&&c.airY>p.y)return
  c.jump=null;c.air=c.airPitch=c.airV=0;c.airY=p.y
  c.yaw=p.yaw;c.vy=c.sideV=0;c.steer*=.35;c.nextThink=0
  if(!c.id){this.shake=max(this.shake,.14);this.cue('land',.14)}
  if(c.id&&c.s>=this.total)c.finish=this.time
 }
 updateHints(previous){
  const m=this.me
  if(m.s<=previous||m.v<=0)return
  for(const hint of this.hints){
   const approach=max(0,hint.at-200)
   if(hint.shown||hint.at>this.total||m.s<approach)continue
   hint.shown=true
   if((!m.route||m.route.parallel)&&previous<=approach&&m.s<hint.at){
    this.hintUntil=this.time+3
    this.hintText=hint.text
   }
  }
 }
 // Run the same physics, passing decisions and collision resolution before
 // and after the player's finish. A null input advances only the contenders.
 advanceField(dt,keys){
  const t=this.track
  let lead=-Infinity
  for(const b of this.cars)lead=Math.max(lead,Math.min(b.s,this.total))
  const order=this.order
  for(let i=0;i<order.length;i++)this.energy(order[i],dt,lead,i+1)
  for(let i=1;i<=this.cars.length;i++){
   const car=this.cars[i%this.cars.length]
   if(keys===null&&car.finish||!car.id&&(this.needsReset||this.penaltyLeft>0))continue
   if(car.jump){clearAxles(car);car.driftTime=0;car.driftBoost=0;this.fly(car,dt,keys);continue}
   const old=car.s,route=car.route
   if(car.id)this.ai(car,dt)
   else this.drive(dt,keys)
   if(!route&&(car.id||!this.penaltyLeft))this.launch(car,old)
  }
  if(!t.solo)this.contacts()
  this.obstacles()
  advanceMiniBoost(this,this.me,dt,keys)
  // Advance all active tanks after propulsion, including the last full step.
  for(const car of this.cars)if(car.nitro>0){
   car.nitro=car.nitro<=dt+1e-9?0:car.nitro-dt
  }
 }
 // Freeze the visible grid at the flag. Continue the race in small 120 Hz
 // batches on private copies, publishing only the times as rivals cross.
 // The caller may pass zero to capture the snapshot before animating.
 advanceFinish(maxSteps=120){
  if(!this.me.finish)return false
  if(this.cars.every(c=>c.finish>0))return true
  let sim=this.finishSimulation
  if(!sim){
   const cars=this.cars.map(c=>({...c,jump:c.jump&&{...c.jump}}))
   const {track,level,plan,expertTimes}=this
   // Track geometry and car specs are read-only. In-flight lateral velocity,
   // broken crates, boost charge and the AI's steering plan are per-attempt.
   sim=this.finishSimulation=Object.assign(Object.create(Race.prototype),{
    track,level,plan,expertTimes,cars,me:cars[0],time:this.me.finish,
    boxes:this.boxes.map(box=>({...box})),cue:()=>{}
   })
  }
  const steps=Number.isFinite(maxSteps)?Math.floor(maxSteps):0
  for(let i=0;i<steps;i++){
   sim.time+=1/120
   sim.advanceField(1/120,null)
   if(sim.cars.every(c=>c.finish>0))break
  }
  for(let i=1;i<this.cars.length;i++){
   if(!this.cars[i].finish&&sim.cars[i].finish)this.cars[i].finish=sim.cars[i].finish
  }
  const done=this.cars.every(c=>c.finish>0)
  if(done)this.finishSimulation=null
  return done
 }
 step(dt,keys){
  if(this.me.finish)return
  if(keys.down||keys.brake)this.telemetry.usedFootbrake=true
  if(keys.hand)this.telemetry.usedHandbrake=true
  if(this.track.practice)return practiceStep(this,dt,keys)
  const t=this.track,c=this.me,previous=c.s
  this.time+=dt;this.contact-=dt;this.flash-=dt;this.boostAlert-=dt;this.shake*=Math.exp(-6.5*dt)
  const waiting=this.needsReset||this.penaltyLeft>0
  this.advanceField(dt,keys)
  if(waiting){
   this.penaltyLeft=max(0,this.penaltyLeft-dt)
   if(this.penaltyLeft<1e-8){
    this.penaltyLeft=0
    if(this.resetQueued)this.recover()
   }
   return
  }
  if(this.penaltyLeft>0)return
  this.telemetry.peakKmh=max(this.telemetry.peakKmh,this.peak,c.v*3.6)
  this.updateHints(previous)
  if(!this.crossed&&c.s>=0)this.crossed=true
  if(c.s>=t.len*this.lap){
   this.splits.push(this.time-this.last);this.last=this.time
   if(this.lap===t.laps){c.finish=this.time;this.cue('finish')}
   else {this.lap++;this.flash=2.45;this.cue('lap')}
  }
 }
}
