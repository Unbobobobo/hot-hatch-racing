import * as T from 'three'
import {gameSize} from './screen.js'
import {createCar} from './car.js'
import {RenderBudget} from './src/rendering/render-budget.ts'
import {FinishShot} from './finish-shot.js'
import {makeWorld} from './world.js'
import {makeCrates} from './crates.js'
import {angle,clamp,ease} from './track.js'
import {pointOn} from './src/track/point-on.ts'
import {models,palette} from './fleet.js'
import {shadowAt} from './src/replay/playback.ts'
const {sin,cos,abs,min,max}=Math
function shadowMap(){
 const cv=document.createElement('canvas');cv.width=128;cv.height=256
 const cx=cv.getContext('2d')
 for(let i=0;i<20;i++){
  cx.fillStyle='rgba(0,0,0,'+(.013+i*.0078)+')'
  cx.beginPath();cx.roundRect(2+i*.96,3+i*1.35,124-i*1.92,250-i*2.7,27-i*.5);cx.fill()
 }
 const tex=new T.CanvasTexture(cv);return tex
}
export class View {
 constructor(canvas,mobile=false,qualityMode='auto'){
  this.mobile=mobile
  this.renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:mobile?'low-power':'high-performance'})
  this.camera=new T.PerspectiveCamera(58,1.5,.12,1400)
  this.budget=new RenderBudget(mobile,qualityMode);this.cache=new Map()
  this.resize()
 }
 get qualityMode(){return this.budget.mode}
 setQuality(mode){
  this.budget.set(mode);this.resize()
 }
 resetTiming(){this.budget.reset()}
 frameTime(dt,target=60){
  if(this.budget.sample(dt,target))this.resize()
 }
 resize(){
  const {w,h}=gameSize(this.mobile)
  const ratio=this.budget.ratio(w,h,devicePixelRatio)
  if(this.w===w&&this.h===h&&this.quality===ratio)return
  this.w=w;this.h=h;this.quality=ratio
  // One allocation per resize. setPixelRatio followed by setSize allocated
  // a second drawing buffer at the old viewport during orientation changes.
  this.renderer.setDrawingBufferSize(w,h,ratio)
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
 }
 load(race){
  this.setGhost(null)
  if(this.scene){this.world.noise.dispose();this.world.cityLight?.dispose()
   const used=new Set()
   this.scene.traverse(o=>{if(o.geometry)used.add(o.geometry);if(o.material){used.add(o.material);if(o.material.map)used.add(o.material.map)}})
   for(const res of used)res.dispose()
   this.renderer.renderLists.dispose()
   this.world=this.crates=this.models=this.traces=this.dust=null
  }
  for(const mat of this.cache.values())mat.dispose()
  this.cache.clear()
  this.scene=new T.Scene()
  this.scene.matrixAutoUpdate=false
  this.race=race
  this.world=makeWorld(this.scene,race.track,this.mobile)
  this.crates=makeCrates(this.scene,race)
  const mat=new T.MeshBasicMaterial({map:shadowMap(),color:0x0c1d32,transparent:true,opacity:.74,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-2})
  const geo=new T.PlaneGeometry(2.69,5.31)
  this.models=race.cars.map((c,i)=>{
   const model=createCar(c.color,c.model,race.track.theme,this.cache,c.special,c.spec.tier,i!==0,c.customPaint), car=new T.Group()
   const shadow=new T.Mesh(geo,mat)
   shadow.rotation.x=-Math.PI/2;shadow.position.set(.008,.043,.016)
   car.add(shadow,model);this.scene.add(car)
   return {car,model,id:c.model,color:c.color,special:c.special,customPaint:c.customPaint,tier:c.spec.tier,shadow}
  })
  this.traces=new T.BufferGeometry()
  this.tread=new T.BufferAttribute(new Float32Array(6*3*360),3).setUsage(T.DynamicDrawUsage)
  this.traces.setAttribute('position',this.tread)
  const skid=new T.Mesh(this.traces,new T.MeshBasicMaterial({color:0x1e2433,transparent:true,opacity:.46,side:T.DoubleSide,depthWrite:false}))
  skid.frustumCulled=false;this.scene.add(skid)
  this.dust=[]
  const dust=new T.IcosahedronGeometry(1,0)
  for(let i=0;i<32;i++){
   const m=new T.Mesh(dust,new T.MeshBasicMaterial({color:0xf0eee9,transparent:true,depthWrite:false,opacity:.34}))
   m.visible=false;this.scene.add(m);this.dust.push(m)
  }
  this.clear()
 }
 setGhost(entry){
  if(this.ghost?.entry===entry)return
  if(this.ghost){
   const old=this.ghost
   this.scene.remove(old.car)
   const used=new Set(old.textures.values())
   old.model.traverse(o=>{if(o.geometry)used.add(o.geometry);if(o.material)used.add(o.material)})
   for(const r of used)r.dispose()
   this.ghost=null
  }
  if(entry?.source!=='world'||!entry.trace||this.race.track.practice||!this.race.track.solo||entry.mode!=='solo')return
  // Rebuild the model that actually set the time, without sharing its
  // materials, upload cache or collision objects with a real contender.
  const color=0xffac31,textures=new Map()
  const model=createCar(color,entry.model,this.race.track.theme,textures,false,entry.tier||0,true)
  const car=new T.Group(),materials=new Set()
  model.traverse(o=>{
   const mat=o.material
   if(!mat||materials.has(mat))return
   materials.add(mat);mat.transparent=true;mat.depthWrite=false;mat.opacity=.34
   mat.forceSinglePass=true
   if(mat.emissive)mat.emissive.setHex(color).multiplyScalar(.32)
   else if(mat.color)mat.color.lerp(new T.Color(color),.28)
  })
  car.visible=false;car.add(model);this.scene.add(car)
  this.ghost={entry,car,model,materials,textures}
 }
 drawGhost(time,player){
  const ghost=this.ghost
  if(!ghost)return
  const {car,model,entry,materials}=ghost
  const pose=shadowAt(entry.trace,time)
  if(!pose){car.visible=false;return}
  const dx=pose.x-player.x,dz=pose.z-player.z
  const distance=Math.hypot(dx,dz)
  car.visible=distance<190&&dx*sin(player.yaw)-dz*cos(player.yaw)>-3.5&&distance>.85
  if(!car.visible)return
  const opacity=.36*clamp((distance-.85)/3,0,1)*clamp((190-distance)/25,0,1)
  for(const m of materials)m.opacity=opacity
  car.position.set(pose.x,pose.y+.032,pose.z)
  car.rotation.set(pose.pitch,-pose.yaw,pose.bank,'YXZ')
  model.userData.setDistance(distance*distance,16)
  model.userData.update(time*35,0,pose.brake,pose.nitro?1:0)
 }
 clear(){
  this.resetTiming();this.finishShot=null
  this.yaw=undefined;this.pitch=undefined;this.boostFov=0;this.tread.array.fill(0);this.tread.needsUpdate=true;this.skidIx=0;this.prev=null
  this.dust.forEach(d=>d.visible=false);this.emit=0
 }
 refresh(){
  this.race.cars.forEach((c,index)=>{
   const a=this.models[index]
   const sameTrim=a.id===c.model&&a.tier===c.spec.tier
   if(sameTrim&&c.customPaint&&a.customPaint){
    if(a.customPaint!==c.customPaint){
     a.model.userData.setCustomPaint(c.customPaint)
     a.customPaint=c.customPaint;a.color=c.color
    }
    return
   }
   if(sameTrim&&!a.customPaint&&!c.customPaint&&a.color===c.color&&a.special===c.special)return
   const old=a.model
   a.car.remove(old)
   old.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
   a.id=c.model;a.color=c.color;a.special=c.special;a.customPaint=c.customPaint;a.tier=c.spec.tier
   a.model=createCar(c.color,c.model,this.race.track.theme,this.cache,c.special,c.spec.tier,index!==0,c.customPaint);a.car.add(a.model)
  })
 }
 particles(dt,p,c=this.race.me){
  const X=cos(c.yaw),Z=sin(c.yaw)
  if(!c.jump&&(c.slip>.25||c.off)&&abs(c.v)>5){
   const marks=[]
   for(const side of [-1,1]){
    for(const r of [.68,.92]){
     const x=c.x-1.46*Z+side*X*r,z=c.z+1.46*X+side*Z*r
     marks.push([x,p.y+.046+(x-c.x)*(p.bank*p.rx+p.slope*p.rz)+(z-c.z)*(p.bank*p.rz-p.slope*p.rx),z])
    }
   }
   if(this.prev)for(const k of [0,2]){
    this.tread.array.set([...this.prev[k],...this.prev[k+1],...marks[k],...marks[k],...this.prev[k+1],...marks[k+1]],(this.skidIx++%360)*18)
    this.tread.needsUpdate=true
   }
   this.prev=marks;this.emit-=dt
   if(this.emit<=0){
    for(const side of [0,2]){
     const d=this.dust.find(d=>!d.visible)
     if(!d)break
     d.visible=true;d.position.set(...marks[side]);d.position.y+=.12
     d.material.color.set(c.off?0xe5ba84:0xe0e9f1);d.userData.t=.46;d.userData.side=side-1
    }
    this.emit=.047
   }
  }else this.prev=null
  for(const d of this.dust)if(d.visible){
   d.userData.t-=dt
   if(d.userData.t<=0){d.visible=false;continue}
   d.position.x+=dt*(X*d.userData.side-Z);d.position.z+=dt*(Z*d.userData.side+X)
   d.position.y+=dt*1.48;d.scale.setScalar(.15+(.46-d.userData.t)*1.56);d.material.opacity=d.userData.t*.67
  }
 }
 draw(dt=0,menu=false,snap=false,elapsed){
  const race=this.race,t=race.track,camera=this.camera;let m=race.me
  let shot=null
  if(!menu&&Number.isFinite(elapsed)&&!t.practice){
   if(this.finishShot?.source!==m)this.finishShot=new FinishShot(race,this)
   shot=this.finishShot.frame(elapsed)
   m=shot.poses[0]
  }
  const stageS=this.previewS??Math.min(t.len*.88,({gp:38,nord:64,ocean:t.len*.22,kowloon:118,space:2,dam:293,falls:690,factory:5410,santorini:5860,runway:132,storm:487,cliff:105,wind:245,sun:489,dusk:185,mine:2573,gold:349}[t.theme]??80))
  if(menu){
   const a=t.at(stageS,.2)
   m={...m,s:stageS,d:.2,...a,route:null,jump:null,airPitch:0}
  }
  const p=shot?m.surface:pointOn(t,m)
  this.crates(m,menu)
  const cars=shot?shot.poses:race.cars
  const detail=this.qualityMode==='high'?40:this.qualityMode==='low'?14:this.mobile?18:24
  const dx=sin(m.yaw),dz=cos(m.yaw)
  cars.forEach((c,i)=>{
   if(i===0)c=m
   const {car,model,shadow}=this.models[i]
   shadow.visible=!c.jump
   const inFrame=shot?c.age<2.2&&(!t.open||c.s<race.total+102):!c.finish||race.time-c.finish<2.2
   const x=c.x-m.x,z=c.z-m.z,d2=x*x+z*z
   car.visible=i===0||(!menu&&inFrame&&d2<228**2&&x*dx-z*dz>-6.25)
   if(!car.visible)return
   if(i)model.userData.setDistance(d2,detail)
   const q=i?pointOn(t,c):p
   // airY belongs to the launch trajectory. On the ground the preview,
   // main road and shortcuts each supply their own surface height.
   car.position.set(c.x,(c.jump?c.airY:q.y)+.026,c.z)
   car.rotation.set(c.jump?c.airPitch:Math.atan(q.slope),-q.yaw,Math.atan(q.bank),'YXZ')
   car.rotateY(-angle(c.yaw-q.yaw))
   model.rotation.z=-clamp(c.turn*c.v*.0016,-.056,.056)
   model.rotation.x=c.brake&&abs(c.v)>1?-.021:0
   model.userData.update(c.roll,c.steer*.29,c.brake,c.nitro,!menu&&!shot&&c.spec.miniBoost?c.driftBoost:0)
  })
  this.drawGhost(menu||shot?-1:race.time,m)
  if(!menu&&dt>0)this.particles(dt,p,m)
  if(shot){
   this.finishShot.camera(camera,shot)
  }else if(menu){
   const yaw=m.yaw,rx=cos(yaw),rz=sin(yaw)
   function at(x,y,z){return new T.Vector3(m.x+rx*x-rz*z,p.y+y,m.z+rz*x+rx*z)}
   camera.position.copy(at(3.94,2.0,6.02))
   const mobileOffset=1.72*camera.aspect/1.5+(this.paintPreview?.38:0)
   camera.up.set(0,1,0);camera.lookAt(at(this.mobile?-Math.min(2.8,mobileOffset):-1.72,this.garage?.26:.645,.73))
   camera.fov=this.garage?44.8:41.5
  }else{
   const v=Math.abs(m.v),power=clamp(v/59,0,1)
   const target=m.yaw+clamp(angle(p.yaw-m.yaw),-.47,.47)*.16
   this.yaw=snap||this.yaw===undefined?target:this.yaw+angle(target-this.yaw)*(1-Math.exp(-dt*9))
   const ahead=pointOn(t,m,v*.18+6),dir=cos(m.yaw-p.yaw)>=0?1:-1
   const inJump=t.jumpAt(m.s+v*.18+6)
   const aimSlope=m.jump?clamp(m.airPitch*.52-.065,-.22,.08):clamp((p.slope*.69+(inJump?0:ahead.slope)*.31)*dir,-.2,.2)
   this.pitch=snap||this.pitch===undefined?aimSlope:ease(this.pitch,aimSlope,9.5,dt)
   this.boostFov=ease(this.boostFov,m.nitro>0?1:0,6.4,dt)
   const back=(this.mobile?8.33:7.46)+power*.49+this.boostFov*.21,y=(this.mobile?3.21:3.74)+power*.11,shake=race.shake*.13+(m.off?.025*power:0)
   const yaw=this.yaw,rx=cos(yaw),rz=sin(yaw),noise=()=>(Math.random()*2-1)*shake
   const eyeX=m.x-rz*back,eyeZ=m.z+rx*back
   const carY=m.jump?m.airY:p.y
   camera.position.set(eyeX+noise(),carY+y-this.pitch*back+noise(),eyeZ+noise())
   const lookYaw=yaw+clamp(angle(m.yaw-yaw),-.24,.24)*.52+clamp(angle(ahead.yaw-yaw),-.47,.47)*.21*dir
   const roll=clamp(.019*m.turn+.22*p.bank,-.04,.04)
   camera.up.set(rx*roll,1,rz*roll)
   const targetY=(this.mobile?1.14:1.45)+6.4*this.pitch
   camera.lookAt(m.x+sin(lookYaw)*6.4,carY+targetY,m.z-cos(lookYaw)*6.4)
   camera.fov=54+7*power+this.boostFov*4.25
  }
  if(this.mobile&&!shot){
   const shift=menu?0:.10
   camera.setViewOffset(1000*camera.aspect,1000,0,shift*1000,1000*camera.aspect,1000)
  }
  camera.updateProjectionMatrix();this.world.updateSky(camera,dt,this.race.time+(shot?.clock||0),m);this.world.light(m.s);this.renderer.render(this.scene,camera)
 }
}
