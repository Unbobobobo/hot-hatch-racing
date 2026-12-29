// One driver uses the same gearbox, engine and tyre model as a manual race.
export const practiceCourse={
 name:'换挡练习',tag:'400 M',theme:'runway',practice:true,open:true,laps:1,width:5.8,
 points:[0,100,200,300,400].map(s=>[0,-s,4]),shortcuts:[]
}
export const brakingPoint=300
export function newDrill(){
 return {up:0,down:0,peakGear:1,perfect:0,refused:0,halfTime:0,last:'',until:0,lineSpeed:0}
}
export const perfectShift=rpm=>rpm>=6300&&rpm<=7530
export function noteShift(r,delta,accepted){
 const drill=r.drill,car=r.me
 if(!accepted){
  if(delta<0&&car.gear>1)drill.refused++
  drill.last=delta>0?'已到最高挡':car.gear===1?'已在一挡':'车速过高，先减速'
 }else if(delta>0){
  drill.up++
  drill.peakGear=Math.max(drill.peakGear,car.gear)
  const ideal=perfectShift(car.rpm)
  if(ideal)drill.perfect++
  drill.last=ideal?'升挡时机刚好':car.rpm<6300?'升挡偏早':'升挡偏晚'
 }else{
  drill.down++
  drill.last='已降至 '+car.gear+' 挡'
 }
 drill.until=r.time+.72
}
export function instruction(r){
 const m=r.me,drill=r.drill
 if(drill.until>r.time)return drill.last
 if(m.v<1)return m.gear>1?'A  降至一挡，再起步':'↑  按住加速'
 if(m.brake&&m.gear>1&&r.canShift(-1))return 'A  可降一挡'
 if(m.rpm>=6300&&m.gear<m.spec.gearCount&&!m.brake)return 'D  升一挡'
 if(m.gear>1&&m.rpm<3400&&r.canShift(-1))return 'A  降一挡'
 if(m.gear===m.spec.gearCount)return '已到最高挡  ·  M'+m.gear
 return m.s<brakingPoint?'↑  加速至 6300 转':'自由冲线  ·  也可减速练降挡'
}
export function practiceStep(r,dt,keys){
 r.time+=dt
 r.shake*=Math.exp(-6.5*dt)
 r.contact-=dt
 const m=r.me,previous=m.s
 r.drive(dt,keys)
 if(m.s<0){
  const p=r.track.at(0,m.d)
  m.s=0;m.x=p.x;m.z=p.z
  m.v=0;m.vy=0
 }
 if(!r.drill.halfTime&&previous<r.total/2&&m.s>=r.total/2)r.drill.halfTime=r.time-dt*(m.s-r.total/2)/(m.s-previous)
 if(m.s<r.total)return
 const overshoot=(m.s-r.total)/Math.max(.001,m.s-previous)
 r.time-=dt*Math.min(1,overshoot)
 m.finish=r.time
 r.drill.lineSpeed=m.v*3.6
 r.splits=[r.time]
 r.cue('finish')
}
