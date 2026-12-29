import {read,save} from './records.js'
import {nitroReady} from './race.js'
import {miniIndex} from './fleet.js'

// Keep touch state separate from the computer keyboard. A held pedal can
// coexist with a steering thumb and an independent tap on either boost pad.
export const isPhone=()=>typeof window!=='undefined'&&(
 window.matchMedia?.('(pointer:coarse)').matches||
 (navigator.maxTouchPoints>0&&/Android|iPad|iPhone|Macintosh|Mobile/i.test(navigator.userAgent)))
const controls=new Set(['left','right','brakeL','brakeR','coastL','coastR','hand','handL','boostL','boostR','upshift','downshift','upshiftL','downshiftR'])
const pedalGroup=key=>key==='brakeR'||key==='brakeL'?'brake':key==='coastR'||key==='coastL'?'coast':null
export const canCoast=r=>r.manual||r.me.model===miniIndex
export const shiftDirection=k=>k==='upshift'||k==='upshiftL'?1:k==='downshift'||k==='downshiftR'?-1:0
export function canBoost(r){
 const m=r.me
 return !r.track.practice&&!m.finish&&m.v>=-.2&&m.nitro<=0&&nitroReady(m)>0
}
export class TouchDrive{
 constructor(game,enabled){
  this.game=game;this.enabled=enabled
  this.scheme=read('touch-scheme',0)===1?1:0
  this.assist=read('brake-assist',true)!==false
  this.braking=0;this.cooldown=0;this.assistedUntil=0
  this.fingers=new Map();this.stopped=0
  this.frame={}
 }
 choose(i){
  this.reset();this.scheme=i===1?1:0;save('touch-scheme',this.scheme)
 }
 setAssist(on){this.reset();this.assist=!!on;save('brake-assist',this.assist)}
 reset(){this.fingers.clear();this.stopped=0;this.frame={};this.braking=0;this.cooldown=0;this.assistedUntil=0}
 manualShift(delta){
  this.cooldown=.42;this.assistedUntil=0
  this.game.shift(delta)
 }
 held(k){for(const a of this.fingers.values())if(a.key===k||a.slide===k)return true;return false}
 shiftHeld(direction){
  for(const a of this.fingers.values()){
   const delta=shiftDirection(a.slide||a.key)
   if(delta&&(!direction||delta===direction))return true
  }
  return false
 }
 down(e,key){
  const g=this.game
  if(!this.enabled||!g.live||!controls.has(key))return false
  if(this.fingers.has(e.pointerId))return true
  const pedal=pedalGroup(key)
  if(pedal==='coast'&&!canCoast(g.race))return false
  const group=key==='left'||key==='right'?'steer':pedal||'tap'
  const delta=shiftDirection(key)
  const change=delta&&!this.shiftHeld(delta)
  this.fingers.set(e.pointerId,{key,group})
  try{g.ui.el.setPointerCapture(e.pointerId)}catch{}
  g.audio.unlock()
  if(g.phase==='running'){
   if(key==='boostL'||key==='boostR'){
    if(canBoost(g.race))g.race.boost()
   }else if(change)this.manualShift(delta)
  }
  return true
 }
 move(e,k){
  const held=this.fingers.get(e.pointerId)
  if(!held)return false
  if(held.group==='steer'&&(k==='left'||k==='right'))held.key=k
  // Keep braking or coasting while dragging to downshift. Returning to the
  // original kind of pedal rearms a second shift without engaging the other.
  if(held.group==='brake'||held.group==='coast'){
   if(pedalGroup(k)===held.group){held.key=k;held.slide=null;held.shifted=false}
   else if(shiftDirection(k)===-1&&!held.shifted&&this.game.race.manual&&this.game.phase==='running'){
    const change=!this.shiftHeld(-1)
    held.shifted=true;held.slide=k
    if(change)this.manualShift(-1)
   }
  }
  return true
 }
 up(id){this.fingers.delete(id)}
 state(keyboard,dt){
  if(!this.enabled||!this.game.live)return keyboard
  const r=this.game.race
  // One pass per simulation step, including opposite steering and brake fingers.
  let left=!!keyboard.left,right=!!keyboard.right,hand=!!keyboard.hand,b=false,coast=false,shifting=false
  for(const pad of this.fingers.values()){
   const k=pad.key
   if(k==='brakeL'||k==='brakeR')b=true
   else if(k==='coastL'||k==='coastR')coast=true
   else if(k==='hand'||k==='handL')hand=true
   else if(k==='left')left=true
   else if(k==='right')right=true
   if(shiftDirection(pad.slide||k))shifting=true
  }
  // A short press at rest is a foot brake. Reversing needs a deliberate
  // hold after the vehicle has stopped, even with automatic throttle.
  if(b&&!r.track.practice&&r.me.v<.55)this.stopped+=dt
  else this.stopped=0
  const rev=b&&this.stopped>=.38
  this.braking=b?this.braking+dt:0
  this.cooldown=Math.max(0,this.cooldown-dt)
  // Trigger only on a held touch brake. The manual shift buttons/slide,
  // practice strip, keyboard, handbrake and automatic mode remain independent.
  if(dt>0&&this.game.phase==='running'&&this.assist&&r.manual&&!r.track.practice&&b&&!rev&&
     this.braking>=.105&&this.cooldown<=0&&!r.me.jump&&!hand&&
     !shifting&&r.me.gear>1&&r.me.v>=0){
   const c=r.me,lower=c.gear-1
   const threshold=c.spec.limits[lower]*c.spec.speed*(lower===1?.72:.805)
   if(c.v<=threshold&&r.canShift(-1)&&r.shift(-1)){
    this.cooldown=.145;this.assistedUntil=r.time+.5
   }
  }
  const f=this.frame
  f.left=left
  f.right=right
  f.hand=hand
  f.down=!!keyboard.down||rev
  f.brake=!!keyboard.brake||b&&!rev
  f.up=!(b||keyboard.down||keyboard.brake||f.hand||coast)
  return f
 }
}
