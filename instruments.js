import {vehicleLabel} from './names.js'
import {clamp} from './track.js'

const white='#f4f8fc',ice='#9afbff',slate='#aebdcb'
const widths=[24,22,23,25,17,20,25]
const faceRows=[
 [
  ['Turbo','#d7e9f5','#1e3345'],['4uattro','#ff766f','#382132'],['4uattro','#ff614a','#402026']
 ],
 [
  ['BAMAO','#ffc681','#382a23'],['BAMAO','#77c9ff','#152d42'],['BAMAO','#ff9268','#3b2123']
 ],
 [
  ['MEICHI','#71e5dc','#143d42'],['4fantic','#ffcf61','#3a3022'],['4fantic+','#ff9bc7','#3e223a']
 ],
 [
  ['R-Line','#81c6ff','#173252','GOF'],['GTI','#ff7366','#42222a','GOF'],['R','#839fff','#222952','GOF']
 ],
 [
  ['Sport','#9ad7f4','#193447','MUTIAN'],['Si','#ffb66b','#3a2820','MUTIAN'],['Type R','#ff615b','#42212a','MUTIAN']
 ],
 [
  ['Turbo','#7bd7ef','#18384c'],['ST','#ff9864','#402921','FUDE'],['RS','#69dafc','#132e4c','AWD']
 ],
 [
  ['Choper C','#f6d37f','#383223','NIMI'],['Choper S','#7ee2b4','#183d34','NIMI'],['JCW','#ff746f','#42242a','NIMI']
 ]
]
const faces=faceRows.map((models,id)=>models.map(([label,color,dark,tag=label],tier)=>({
 label,color,dark,tag,id,tier,count:widths[id]+tier*(id===6?1:2)
})))
export function faceOf({spec}){
 const trims=faces[spec.brand]??faces[0]
 const face=trims[spec.tier]??trims[0]
 if((face.id===0||face.id===2)&&spec.drive!=='AWD')return trims[0]
 return face
}

// All faces occupy the same control-safe footprint. Each family has its own
// case, trim and tachometer layout. Only the rev fill and readouts draw live.
const cases=[
 'M-63-45H63L76-32V31L66 38H-66L-76 31V-32Z',
 'M-74-27Q-70-47-44-47Q-14-47 0-37Q14-47 44-47Q70-47 74-27L76 26Q75 38 60 38H-60Q-75 38-76 26Z',
 'M-76-18Q-73-46-43-46H43Q73-46 76-18V24Q76 38 61 38H-61Q-76 38-76 24Z',
 'M-65-45H65Q75-45 75-35V27L64 38H-64L-75 27V-35Q-75-45-65-45Z',
 'M-69-33L-51-42H66L76-32V29L66 38H-66L-76 29V-26Z',
 'M-62-44H62L76-29L71 29L57 38H-57L-71 29L-76-29Z',
 'M-66-2H-45A45 45 0 0 1 45-2H66Q76-2 76 9V23Q76 36 63 38H-63Q-76 36-76 23V9Q-76-2-66-2Z'
]
const accents=[
 ['M-68-26V26L-61 31M68-26V26L61 31','M-57-41H-21M21-41H57'],
 ['M-68-20Q-64-38-48-40M68-20Q64-38 48-40','M-67 10Q-64 27-50 31M67 10Q64 27 50 31'],
 ['M-68-9V-16Q-67-37-49-38M68-9V-16Q67-37 49-38','M-65 12V23Q-65 29-56 29M65 12V23Q65 29 56 29'],
 ['M-67-27V26L-61 32H-47M67-27V26L61 32H47','M-56-40H56'],
 ['M-67-20L-62-24M65-22L70-16','M-68 28H-49M49 28H68'],
 ['M-64-24L-62-9L-57-5M64-24L62-9L57-5','M-59 19L-56 26L-48 30M59 19L56 26L48 30'],
 ['M-61 1H-47M47 1H61','M-43-2A43 43 0 0 1 43-2M-44 9Q-42 16-37 20M44 9Q42 16 37 20']
]
const {PI,sin,cos,min,abs}=Math
const lerp=(a,b,x)=>a+(b-a)*x
const track=[
 (t,i,f)=>[lerp(-62,62,t),-33-4*min(t*6,(1-t)*6,1),3.1,
  f.tier===2?5.2+3*t:i%4===0?7.8:5.7,f.tier*.08],
 (t,i,f)=>[lerp(-58,58,t),-30-9*abs(sin(t*2*PI)),f.tier===1?3.0:1.65,
  i%4===0?8.5:6.4,-.22*sin(t*4*PI)],
 (t,i,f)=>[lerp(-59,59,t),-29-10*sin(t*PI),f.tier===2?2.18:3.4,i%4===0?7.1:5.4,(t-.5)*.31],
 (t,i,f)=>[lerp(-60,60,t)+(t<.5?-1.3:1.3),-33,3.4,f.tier===1?7.6-(i%3===2?2:0):5.9,0],
 (t,i,f)=>[lerp(-62,62,t),-30-5*t,4.3,(f.tier===2?5.2:3.7)+4.2*t,.085],
 (t,i,f)=>[lerp(-60,60,t),-35+5*abs(.5-t)*2,f.tier===1?4:2.9,i%4===0?7.4:5.2,(t-.5)*.26],
 (t,i,f)=>{
  const a=lerp(PI+.21,2*PI-.21,t),r=36
  return [r*cos(a),-2+r*sin(a),f.tier===2?2.45:1.65,i%5===0?7.3:4.5,a-PI*1.5]
 }
]

function polygon(path,x,y,w,h,angle,skew){
 const a=cos(angle),b=sin(angle)
 const corners=[[-w/2+skew,-h/2],[w/2+skew,-h/2],[w/2-skew,h/2],[-w/2-skew,h/2]]
 for(const [i,[u,v]] of corners.entries())path[i?'lineTo':'moveTo'](x+u*a-v*b,y+u*b+v*a)
 path.closePath()
}
function revPaths(f){
 const idle=new Path2D(),live=[new Path2D()],warning=[live[0]],limit=[live[0]]
 for(let i=0;i<f.count;i++){
  const [x,y,w,h,a]=track[f.id]((i+.5)/f.count,i,f)
  const tick=new Path2D()
  polygon(tick,x,y,w,h,a,[.4,0,0,0,.45,.35,0][f.id])
  idle.addPath(tick)
  const next=arr=>{
   const row=new Path2D(arr[i])
   row.addPath(tick)
   return row
  }
  live.push(next(live))
  warning.push(i/f.count>=.82?next(warning):warning[i])
  limit.push(i/f.count>=.93?next(limit):limit[i])
 }
 return {idle,live,warning,limit}
}
function type(c,text,x,y,size,color,weight=750,align='center'){
 c.font=weight+' '+size+'px "Avenir Next", "Helvetica Neue", sans-serif'
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=color
 c.fillText(text,x,y)
}
function stroke(c,path,color,width){
 c.strokeStyle=color;c.lineWidth=width
 c.stroke(new Path2D(path))
}
function brandTrim(c,f){
 if(f.id===1&&f.tier){
  for(const [i,color] of ['#7bd0ff','#4681e5','#ef5964'].entries()){
   const p=new Path2D()
   polygon(p,-63,9+i*3.8,5.0,2.1,-.14,.3)
   c.fillStyle=color;c.fill(p)
  }
 }else if(f.id===3&&f.tier===1){
  for(let i=0;i<8;i++){
   c.fillStyle=i%2?'#712c36':'#ac4b50';c.fillRect(-67+(i%2)*4,-2+Math.floor(i/2)*4,4,4)
   c.fillRect(63-(i%2)*4,-2+Math.floor(i/2)*4,4,4)
  }
 }else if(f.id===4&&f.tier===2){
  for(const sign of [-1,1])stroke(c,`M${sign*69} 0l${-sign*7} 5 0 10`,'#ff625d99',1.3)
 }else if(f.id===6){
  const path=new Path2D()
  path.arc(0,-2,39.5,0,PI*2)
  c.strokeStyle=f.tier===2?'#bc5553':'#748b86';c.lineWidth=1.25;c.stroke(path)
 }
}
function paintSkin(c,f,mark,phone){
 const face=new Path2D(cases[f.id]),gloss=c.createLinearGradient(0,-47,0,39)
 gloss.addColorStop(0,f.dark)
 gloss.addColorStop(.62,'#0b1622')
 gloss.addColorStop(1,'#080d17')
 c.fillStyle=gloss;c.fill(face)
 c.strokeStyle=f.color+'85';c.lineWidth=1.1;c.stroke(face)
 const [outer,inner]=accents[f.id]
 stroke(c,outer,f.color+'a5',1.2)
 stroke(c,inner,f.color+'62',.8)
 brandTrim(c,f)
 if(f.id===6){
  type(c,mark,0,-22,11.7,white,820)
  type(c,f.tag,-57,16,7.8,f.color,840)
 }else{
  const tag=(f.tag===mark?'':f.tag)
  type(c,mark,-58,-18,12.4,white,820,'left')
  if(tag)type(c,tag,60,-18,8.6,f.color,860,'right')
 }
 type(c,'KM/H',44,17,8.0,slate,730)
 if(!phone)type(c,'×1000 RPM',0,28,8.2,slate,700)
}

// Cache the current face on each layout. Changing paint or track can reuse it.
const skins=[null,null]
function skinFor(m,phone){
 const f=faceOf(m),mark=vehicleLabel(m.spec.mark,true),i=Number(phone)
 const cached=skins[i]
 if(cached?.f===f&&cached.mark===mark)return cached
 const canvas=document.createElement('canvas'),scale=3
 canvas.width=156*scale;canvas.height=90*scale
 const c=canvas.getContext('2d'),rev=revPaths(f)
 c.scale(scale,scale);c.translate(78,49)
 paintSkin(c,f,mark,phone)
 c.fillStyle='#5c718470';c.fill(rev.idle)
 return skins[i]={f,mark,canvas,rev}
}
function drawFace(u,r,phone){
 const m=r.me,{f,canvas,rev}=skinFor(m,phone),c=u.c
 const speed=Math.round(abs(m.v)*3.6),gear=m.gear<0?'R':(r.manual?'M':'D')+m.gear
 const boosting=m.nitro>0,shift=r.manual&&m.gear>0&&m.gear<m.spec.gearCount&&m.rpm>7130
 const steps=clamp(Math.round(m.rpm/8150*f.count),0,f.count)
 c.drawImage(canvas,-78,-49,156,90)
 c.fillStyle=boosting?ice:f.color;c.fill(rev.live[steps])
 if(steps>f.count*.82){c.fillStyle='#ffce73';c.fill(rev.warning[steps])}
 if(steps>f.count*.93){c.fillStyle='#ff614b';c.fill(rev.limit[steps])}
 u.bold(String(speed),f.id===6?16:13,3.4,phone?33:35,boosting?ice:white,'right',f.id===2?.025:.103)
 const fill=boosting?ice:shift?'#ffac72':f.color
 const xb=27,w=34
 if(f.id===0||f.id===4||f.id===5)u.slash(xb,-6,w,18,fill,.17)
 else u.box(xb,-6,w,18,fill,f.id===6?8:3.5)
 u.bold(gear,44,3.1,13,'#101622','center',0)
}
export function phoneFace(u,r){
 drawFace(u,r,true)
}
export function desktopFace(u,r){
 const c=u.c
 c.save();c.translate(630,383);c.scale(1.04,1.22)
 drawFace(u,r,false)
 c.restore()
}
