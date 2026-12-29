// A visual replay of the actual car in world space. No replay inputs enter Race.
import {pointOn} from './navigator.js'
const MAX=3200,STRIDE=14,HZ=120,angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const mix=(a,b,t)=>a+(b-a)*t
function b64(bytes){
 let str=''
 for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(str).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
function put24(d,o,x){
 const v=Math.round(x*100)
 if(!Number.isFinite(v)||Math.abs(v)>8388607)throw Error('range')
 d.setUint16(o,v,true);d.setInt8(o+2,v>>16)
}
const get24=(d,o)=>(d.getUint16(o,true)+(d.getInt8(o+2)<<16))/100
export function encodeShadow(points){
 if(!Array.isArray(points)||points.length<2||points.length>MAX)return null
 const bytes=new Uint8Array(points.length*STRIDE),d=new DataView(bytes.buffer)
 let tick=0
 for(const [i,p] of points.entries()){
  const o=i*STRIDE,delta=p.tick-tick
  if(!Number.isSafeInteger(delta)||delta>65535||(i?delta<1:delta!==0)||
   ![p.x,p.y,p.z,p.yaw,p.pitch,p.bank].every(Number.isFinite)||Math.abs(p.y)>655)return null
  tick=p.tick
  d.setUint16(o,delta,true);put24(d,o+2,p.x);put24(d,o+5,p.z)
  d.setInt16(o+8,Math.round(p.y*50),true)
  const flags=(p.snap?32768:0)|(p.brake?16384:0)|(p.nitro?8192:0)
  d.setUint16(o+10,flags|(Math.round(p.yaw*4096/Math.PI)&8191),true)
  d.setInt8(o+12,clamp(Math.round(p.pitch*90),-127,127))
  d.setInt8(o+13,clamp(Math.round(p.bank*90),-127,127))
 }
 return 'g1.'+b64(bytes)
}
export function decodeShadow(code,expectedMs){
 try{
  if(typeof code!=='string'||code.length>60003||!/^g1\.[\w-]+$/.test(code))return null
  const str=atob(code.slice(3).replaceAll('-','+').replaceAll('_','/'))
  if(str.length%STRIDE||str.length<STRIDE*2||str.length>MAX*STRIDE)return null
  const d=new DataView(Uint8Array.from(str,c=>c.charCodeAt(0)).buffer),points=[]
  let tick=0
  for(let o=0;o<str.length;o+=STRIDE){
   const dt=d.getUint16(o,true),bits=d.getUint16(o+10,true)
   if(o?dt===0:dt!==0)return null
   tick+=dt
   const x=get24(d,o+2),z=get24(d,o+5),y=d.getInt16(o+8,true)/50
   const prev=points.at(-1),snap=!!(bits&32768)
   if(Math.abs(x)>40000||Math.abs(z)>40000||Math.abs(y)>655||
      prev&&!snap&&Math.hypot(x-prev.x,z-prev.z,y-prev.y)>dt*1.6+8)return null
   points.push({tick,x,y,z,yaw:angle((bits&8191)*Math.PI/4096),pitch:d.getInt8(o+12)/90,
    bank:d.getInt8(o+13)/90,snap,brake:!!(bits&16384),nitro:!!(bits&8192)})
  }
  const ms=Math.round(tick*1000/HZ)
  if(ms<=0||ms>86400000||expectedMs!=null&&ms!==expectedMs)return null
  return {points,ms}
 }catch{return null}
}
// Validate once at decode time. Binary search over ~2,000 poses while driving.
export function shadowAt(trace,seconds){
 if(!trace||!Number.isFinite(seconds)||seconds<0)return null
 const ps=trace.points,tick=seconds*HZ
 let lo=0,hi=ps.length-1
 if(tick>ps[hi].tick+1e-6)return null
 while(lo+1<hi){const m=(lo+hi)>>1;if(ps[m].tick<=tick)lo=m;else hi=m}
 const a=ps[lo],b=ps[hi]
 if(b.snap)return tick>=b.tick?b:a
 const f=clamp((tick-a.tick)/(b.tick-a.tick),0,1),state=f<.5?a:b
 return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),z:mix(a.z,b.z,f),yaw:a.yaw+angle(b.yaw-a.yaw)*f,
  pitch:mix(a.pitch,b.pitch,f),bank:mix(a.bank,b.bank,f),brake:state.brake,nitro:state.nitro}
}
export class Recorder{
 constructor(race){
  this.points=[];this.interval=6;this.car=race.me;this.capture(race,true)
 }
 capture(r,force=false,reset=false){
  if(this.invalid||this.car!==r.me||r.track.practice)return
  const c=r.me,tick=Math.round(r.time*HZ),ps=this.points,last=ps.at(-1)
  if(last&&tick<last.tick){this.invalid=true;return}
  if(!force&&last&&tick-last.tick<this.interval&&!c.finish&&!reset)return
  const q=pointOn(r.track,c)
  const y=c.jump?c.airY:q.y
  const jump=last&&Math.hypot(c.x-last.x,c.z-last.z,y-last.y)>8+1.6*(tick-last.tick)
  const p={tick,x:c.x,y,z:c.z,yaw:c.yaw,pitch:c.jump?c.airPitch:Math.atan(q.slope),bank:Math.atan(q.bank),
   brake:c.brake,nitro:c.nitro>0,snap:!!(jump||reset)}
  if(last&&tick===last.tick){if(tick)ps[ps.length-1]=p;return}
  if(last&&tick-last.tick>Math.max(this.interval*2,120)){this.invalid=true;return}
  ps.push(p)
  if(ps.length>MAX){
   // Preserve both sides of every reset and both endpoints, even for slow laps.
   this.interval*=2
   this.points=ps.filter((pt,i)=>i%2===0||pt.snap||ps[i+1]?.snap||i===ps.length-1)
   if(this.points.length>MAX-10)this.invalid=true
  }
 }
 seal(r){
  if(this.invalid||r.me!==this.car||!r.me.finish||r.track.practice)return null
  try{
   this.capture(r,true)
   if(this.invalid)return null
   const frames=this.points
   // Capture only immutable poses, never a Race, renderer or player profile.
   return ()=>encodeShadow(frames)
  }catch{return null}
 }
 finish(r){
  const pack=this.seal(r)
  return pack?pack():null
 }
}
