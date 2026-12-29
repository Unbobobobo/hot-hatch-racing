import {localize,setLanguage,t} from './locale.js'
import release from './release-notes.json'
import {applyLandscape,preferLandscape} from './screen.js'
import {Ghosts} from './ghost-store.js'
import {Recorder} from './shadow.js'
import {WhatsNew} from './whats-new.js'
import {TouchDrive,isPhone} from './controls.js'
import {Settings} from './settings.js'
import {PaintStudio} from './paint-studio.js'
import {Memorial} from './memorial.js'
import {Track,courses,playableIds,regularIds as ordinary} from './track.js'
import {models,focusIndex,palette,special,validPaint,paintColor} from './fleet.js'
import {Race,nitroSegments} from './race.js'
import {View} from './view.js'
import {Overlay} from './hud.js'
import {RaceAudio} from './sound.js'
import {Records,read,save} from './records.js'
import {titleLayout} from './career-titles.js'
import {DriverForm} from './driver.js'
import {tierChoices,variant} from './progression.js'
import {CloudPanel,recoverCloud} from './cloud-panel.js'
import {Rankings} from './rankings.js'
const fixed=1/120,keys={},road=document.getElementById('road')
// V5.7 shared one paint for all three hatchbacks. Use that value as a
// fallback for either new slot without replacing the original preference.
const paintKey=i=>i===4?'paint-4-a180':'paint-'+i
const input={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Space:'hand',KeyS:'brake'}
const held=new Set()
let touchDrive
function resetKeys(){touchDrive?.reset();held.clear();for(const k in keys)keys[k]=false}
import {FrameClock,frameRates} from './timing.js'
import {nordId} from './nord-menu.js'
class Game{
 constructor(){
  setLanguage(read('language','zh'));this.updateLanguage(false)
  this.mobile=isPhone()
  document.documentElement.classList.toggle('touch',this.mobile)
  this.rotated=applyLandscape(this.mobile)
  if(this.mobile)preferLandscape()
  this.touch=touchDrive=new TouchDrive(this,this.mobile)
  this.fullMap=read('map-overview',false)===true
  this.nordSelect=false
  this.clock=new FrameClock();this.onFrame=ms=>this.loop(ms)
  const rate=read('web-fps',60),quality=read('web-quality','auto')
  this.fps=frameRates(this.mobile).includes(rate)?rate:60
  this.view=new View(road,this.mobile,['auto','low','medium','high'].includes(quality)?quality:'auto');this.ui=new Overlay(document.querySelector('#hud'),this.mobile)
  this.audio=new RaceAudio();this.sound=read('sound',true);if(!this.sound)this.audio.enable(false)
  this.cloudOK=recoverCloud()
  this.records=new Records();this.rankings=new Rankings(this,resetKeys);this.driver=new DriverForm(this,resetKeys)
  const setting=(key,limit,def=0)=>{const v=read(key,def);return Number.isInteger(v)&&v>=0&&v<limit?v:def}
  this.model=setting('model',models.length,1)
  if(!this.records.canDrive(this.model))this.model=1
  this.audio.setCar(this.model,this.records.progress[this.model].tier)
  this.achievements=null
  this.selected=setting('course',courses.length)
  if(!playableIds.includes(this.selected))this.selected=ordinary[0]
  this.solo=read('solo',false)===true
  this.paints=models.map((m,i)=>{
   const limit=palette.length+Number(this.records.hasPaint(i))
   return setting(paintKey(i),limit,i===4?setting('paint-4',limit,m.defaultPaint):m.defaultPaint)
  })
  this.variantPaints=new Map()
  // Prior editions stored one choice for several variants. Only migrate
  // an explicitly customized, previously selected upgrade, once per save.
  if(!read('separate-paints-v60',false)){
   for(const [i,p] of this.records.progress.entries()){
    if(!p.tier||i===4||i===6||i===7||i===5&&p.tier===2)continue
    const target='paint-'+variant(i,p.tier).paintSlot,old=read(paintKey(i),null)
    if(read(target,null)==null&&old!==models[i].defaultPaint&&validPaint(i,old,p.tier,this.records.hasPaint(i)))save(target,old)
   }
   save('separate-paints-v60',true)
  }
  this.manual=read('manual',false)===true
  this.level=read('level',0);if(!this.canSelectLevel(this.level))this.level=0
  this.phase='menu';this.toast=0;this.raf=null
  this.ghosts=new Ghosts(this)
  this.settings=new Settings(this,resetKeys)
  this.cloud=new CloudPanel(this,resetKeys)
  this.paintStudio=new PaintStudio(this,resetKeys)
  this.memorial=new Memorial(this,resetKeys)
  this.load(this.selected);this.listen()
  this.rankings.syncWins()
  this.news=new WhatsNew(this,resetKeys)
  document.querySelector('#note').style.display='none'
 }
 updateLanguage(redraw=true){
  document.title=t('竞速小钢炮','Hot Hatch Racing')+' V'+release.version.replace(/\.0$/,'')
  localize(document.getElementById('update-game'))
  localize(document.getElementById('note'))
  if(redraw)this.redraw()
 }
 canSelectLevel(level){return Number.isInteger(level)&&level>=0&&level<4}
 currentSpec(){return variant(this.model,this.records.progress[this.model].tier)}
 reloadCareer(){
  this.records=new Records()
  const pending=this.rankings.round
  if(this.phase==='finish'&&pending?.profile&&pending.profile===this.cloud.sync.binding?.writer)
   pending.records=this.records
  const candidate=read('model',1)
  this.model=Number.isInteger(candidate)&&this.records.canDrive(candidate)?candidate:1
  this.variantPaints.clear()
  this.paints=models.map((m,i)=>{
   const p=read(paintKey(i),m.defaultPaint)
   return validPaint(i,p,0,this.records.hasPaint(i))?p:m.defaultPaint
  })
  this.race.records=this.records
  if(!this.canSelectLevel(this.level))this.level=1
  this.race.level=this.level
  if(this.phase==='menu'){
   this.syncPaint();this.race.model=this.model;this.race.reset();this.view.refresh();this.redraw()
  }else if(this.phase==='finish'){
   this.race.model=this.model
  }
  this.rankings.syncWins()
 }
 syncPaint(){
  const spec=this.currentSpec(),slot=spec.paintSlot
  if(slot&&!this.variantPaints.has(slot)){
   const former=this.model===4?read('paint-4-amg',read('paint-4',null)):null
   const stored=read('paint-'+slot,former==null||former===4?spec.defaultPaint:former)
   const valid=validPaint(this.model,stored,spec.tier,this.records.hasPaint(this.model))
   this.variantPaints.set(slot,valid?stored:spec.defaultPaint)
  }
  this.paint=slot?this.variantPaints.get(slot):this.paints[this.model]
  if(!this.records.canUseColor(this.model,spec.tier,this.paint))this.paint=spec.defaultPaint
  const design=this.paintStudio.stored()
  this.customPaint=this.paint!==special&&design?.equipped===true?design:null
  if(this.race){this.race.paint=this.paint;this.race.customPaint=this.customPaint}
 }
 previewPaint(design){
  const car=this.race.me
  car.customPaint=design
  car.special=!design&&this.paint===special
  car.color=design?.colors[0]??paintColor(car.model,this.paint,car.spec.tier)
  this.view.refresh();this.redraw()
 }
 load(id){
  if(id!==courses.length&&!playableIds.includes(id))return
  this.syncPaint()
  this.race=new Race(new Track(id,null,this.solo),(...a)=>this.audio.cue(...a),this.level,this)
  this.view.load(this.race)
  this.phase=this.race.track.practice?'practice':'menu'
  this.ghosts.select(this.race.track);this.redraw()
 }
 get live(){return this.phase==='running'||this.phase==='count'}
 get shotTime(){return this.phase==='runout'||this.phase==='finish'&&!this.race.track.practice?this.finishElapsed:undefined}
 redraw(){
  this.view.garage=this.phase==='garage';this.view.paintPreview=this.paintStudio.opened
  this.view.draw(0,['menu','practice','garage'].includes(this.phase),true,this.shotTime);this.ui.draw(this)
 }
 option(key,value){
  if(!['menu','garage','practice'].includes(this.phase))return
  if(key==='model'&&!this.records.canDrive(value))return
  if(key==='paint'&&(!this.records.canUseColor(this.model,this.currentSpec().tier,value)||!this.paintStudio.unequip()))return
  if(key==='level'&&(!this.canSelectLevel(value)||this.phase!=='menu'||this.solo))return
  if(key==='manual'&&(this.race.track.practice||this.currentSpec().manualOnly))return
  if(key==='manual')this.race.gearPreference=!!value
  this.audio.unlock();this.audio.cue('ui')
  this[key]=value;this.race[key]=value
  if(key==='paint'){
   const slot=this.currentSpec().paintSlot
   if(slot)this.variantPaints.set(slot,value)
   else this.paints[this.model]=value
   save(slot?'paint-'+slot:paintKey(this.model),value)
  }
  else save(key,value)
  if(key==='model'||key==='paint')this.syncPaint()
  if(key==='model'||key==='paint'||key==='level'){this.race.reset();this.view.refresh();this.redraw()}
  else this.ui.draw(this)
 }
 garage(){this.phase=this.phase==='garage'?(this.race.track.practice?'practice':'menu'):'garage';this.audio.unlock();this.audio.cue('ui');this.redraw();if(this.phase==='menu')this.cloud.sync.schedule()}
 selectTier(tier){
  if(this.phase!=='garage'||!this.records.chooseTier(this.model,tier))return
  this.syncPaint()
  this.race.reset();this.view.refresh();this.audio.cue('ui');this.redraw()
 }
 setSolo(value){
  if(this.phase!=='menu'||this.solo===value)return
  this.solo=value;save('solo',value);this.audio.cue('ui')
  this.load(this.selected)
 }

 practice(){
  this.stop();resetKeys();this.driver.hide()
  this.audio.unlock();this.audio.cue('ui')
  this.load(courses.length)
 }
 menu(){
  this.syncPaint()
  this.recorder=null;this.view.setGhost(null)
  this.stop();resetKeys();this.driver.hide()
  if(this.race.track.practice)this.load(this.selected)
  else{
   this.phase='menu';this.race.reset();this.view.refresh();this.view.clear();this.ghosts.select(this.race.track);this.redraw()
  }
  this.audio.cue('ui');this.cloud.sync.schedule()
 }
 showAchievements(page=0){
  if(this.rankings.opened||this.phase!=='menu')return
  resetKeys()
  this.achievements={page,category:0,sheet:0}
  this.ui.hover=''
  this.audio.unlock();this.audio.cue('ui')
  this.ui.draw(this)
 }
 achievementAction(name){
  const a=this.achievements
  if(!a||!name)return
  if(name==='close'){
   this.achievements=null
   this.cloud.sync.schedule()
  }else if(/^tab[0-6]$/.test(name)){
   a.page=Number(name.slice(3))
  }else if(name==='previous'||name==='following'){
   a.page=(a.page+(name==='previous'?6:1))%7
  }else if(a.page===4&&/^category[0-3]$/.test(name)){
   a.category=Number(name.slice(-1));a.sheet=0
  }else if(a.page===4&&['backSheet','nextSheet'].includes(name)){
   const {pages}=titleLayout(this.records.titleRows(),a.category)
   a.sheet=(a.sheet+(name==='backSheet'?pages-1:1))%pages
  }else if(a.page===4&&name.startsWith('wear-')){
   const id=name.slice(5)
   this.records.equipTitle(this.records.v80.equipped===id?'':id)
  }else if(name==='removeTitle'){
   this.records.equipTitle('')
  }else if(a.page===6&&name.startsWith('focus-')){
   const solo=name==='focus-time'
   const [,type,slot]=name.split('-')
   const id=courses.findIndex(t=>t.source===(solo?14:Number(slot)))
   if(id<0)return
   if(!solo){
    const tier=Number(type)
    if(![0,1].includes(tier)||!this.records.chooseTier(focusIndex,tier))return
    this.model=focusIndex;save('model',this.model)
    this.level=1;save('level',1)
   }
   this.achievements=null
   this.solo=solo;this.selected=id;save('solo',solo);save('course',id)
   this.load(id)
  }else if(name.startsWith('challenge-')){
   const [,level,id]=name.split('-').map(Number)
   if(!playableIds.includes(id)||!this.canSelectLevel(level))return
   this.achievements=null
   this.level=level;this.selected=id;this.solo=false
   save('level',level);save('course',id);save('solo',false)
   this.load(id)
  }else return
  this.ui.hover='';resetKeys();this.audio.cue('ui');this.ui.draw(this)
 }
 start(){
  if(this.nordSelect||this.news?.opened||this.updates?.opened||this.settings.opened||this.cloud.opened||this.rankings?.opened||this.paintStudio.opened||this.memorial.opened||this.achievements)return
  if(!this.canSelectLevel(this.level))this.level=1
  this.race.level=this.level
  this.syncPaint()
  this.audio.setCar(this.model,this.currentSpec().tier||0)
  this.audio.unlock()
  this.rankings.clearFinish();this.driver.hide();this.finishedEntry=null;this.result=null;this.rewardPage=0;this.resultDetails=false;this.finishElapsed=0
  this.finishedShadow=null
  const repeat=this.phase==='finish'||this.phase==='pause'
  this.touch.reset();this.race.reset();this.race.startSoundTracking(this.sound);this.view.refresh();this.view.clear();this.count=2.34;this.phase='count';this.toast=0;this.pb=false
  if(repeat)this.ghosts.select(this.race.track)
  this.recorder=this.race.track.solo&&this.cloud.sync.binding&&navigator.onLine!==false?new Recorder(this.race):null
  this.view.setGhost(this.ghosts.entry)
  this.audio.cue('count');this.race.me.rpm=1200
  this.acc=0;this.redraw();this.play()
 }
 play(){
  this.clock.start(performance.now());this.view.resetTiming()
  if(this.raf===null)this.raf=requestAnimationFrame(this.onFrame)
 }
 stop(){
  if(this.raf!==null)cancelAnimationFrame(this.raf)
  this.raf=null;this.audio.update(0,{active:false})
 }
 pause(){
  if(!this.live)return
  this.before=this.phase;this.phase='pause';resetKeys();this.stop();this.ui.draw(this)
 }
 resume(){
  if(this.phase!=='pause')return
  this.audio.unlock();this.audio.cue('ui');this.phase=this.before;this.play()
 }
 finish(){
  if(this.phase!=='running'||!this.race.me.finish)return
  if(this.race.track.practice){
   this.phase='finish';resetKeys();this.stop()
   this.result={newTitles:this.records.finishPractice(this.race)}
   this.driver.hide()
   return
  }
  // Save before the cinematic so even a mid-shot close retains this finish.
  resetKeys();this.ui.hover='';this.driver.hide()
  this.phase='runout';this.finishElapsed=0;this.resultDetails=false
  this.result=this.records.stage(this.race)
  if(this.result){
   // Capture the fresh result once for ranking, then commit locally immediately.
   this.finishedEntry=this.records.draft
   const candidate=this.recorder
   // Defer encoding until the server acknowledges this exact run as the leader.
   this.finishedShadow=candidate?.seal(this.race)??null
   this.recorder=null
   if(this.race.track.solo)try{this.rankings.finish()}catch{this.rankings.finishStatus='本次未上传'}
   this.result=this.records.commit(this.records.name)
   if(!this.race.track.solo&&this.race.rank===1)this.rankings.syncWins()
   this.finishedShadow=null
  }
  this.fieldReady=this.race.advanceFinish(0)
  this.skipShot=false
 }
 finishToResults(dt=0){
  if(this.phase!=='runout')return
  this.finishElapsed=Math.min(2.6,this.finishElapsed+dt)
  if(!this.fieldReady){
   // Accelerate the remaining field independently of display frames. Even
   // if the player skips early, keep rendering between physics batches.
   const until=performance.now()+(this.skipShot?7:2.3)
   do{this.fieldReady=this.race.advanceFinish(120)}
   while(!this.fieldReady&&performance.now()<until)
  }
  if(!this.fieldReady||(!this.skipShot&&this.finishElapsed<2.6-1e-8))return
  this.finishElapsed=2.6
  this.stop();this.phase='finish';resetKeys();this.ui.hover=''
  this.ui.draw(this)
  this.cloud.sync.schedule()
 }
 showWorldRank(){
  this.rankings?.open()
 }
 chooseGhost(id,mode,source){
  if(!playableIds.includes(id)||mode!=='solo'||!['world','off'].includes(source))return
  if(!['menu','finish'].includes(this.phase))return
  resetKeys();this.ui.hover=''
  if(this.phase==='finish'){this.stop();this.driver.hide();this.phase='menu'}
  const solo=mode==='solo'
  if(this.race.track.id!==id||this.race.track.solo!==solo||this.race.me.finish){
   this.selected=id;this.solo=solo;save('course',id);save('solo',solo)
   save('ghost-source-'+mode,source)
   this.load(id)
  }else{this.ghosts.set(this.race.track,source);this.redraw()}
  this.cloud.sync.schedule()
 }
 soundToggle(){
  this.sound=!this.sound;this.audio.enable(this.sound);save('sound',this.sound)
  if(this.live||this.phase==='pause')this.race.noteSound(this.sound)
  if(this.sound)this.audio.cue('ui')
  if(this.live){this.msg=this.sound?'已开启声音':'已静音';this.toast=1.2}
  this.ui.draw(this)
 }
 changeLevel(){
  if(this.phase!=='menu'||this.solo)return
  this.option('level',(this.level+1)%4)
 }
 select(dir){
  if(this.phase!=='menu')return
  this.audio.unlock();this.audio.cue('ui')
  const i=ordinary.indexOf(this.selected)
  this.chooseCourse(ordinary[i<0?(dir>0?0:ordinary.length-1):(i+dir+ordinary.length)%ordinary.length])
 }
 chooseCourse(id){
  if(!ordinary.includes(id)||this.phase!=='menu')return
  this.selected=id;this.load(id);save('course',id)
 }
 nordAction(action){
  if(this.phase!=='menu'||nordId<0)return
  if(!this.nordSelect&&action!=='nord')return
  resetKeys();this.ui.hover='';this.audio.unlock();this.audio.cue('ui')
  if(action==='nordRace'||action==='nordSolo'){
   this.nordSelect=false;this.selected=nordId;this.solo=action==='nordSolo'
   save('course',nordId);save('solo',this.solo);this.load(nordId)
   this.cloud.sync.schedule()
  }else{
   this.nordSelect=action==='nord';this.ui.draw(this)
   if(!this.nordSelect)this.cloud.sync.schedule()
  }
 }
 act(name){
  if(!name||this.driver.dialog.open)return
  if(this.news?.opened||this.updates?.opened||this.cloud.opened||this.settings.opened||this.rankings?.opened||this.paintStudio.opened||this.memorial.opened)return
  if(this.nordSelect||name==='nord'){
   if(['nord','nordRace','nordSolo','nordClose'].includes(name))this.nordAction(name)
   return
  }
  if(this.achievements){this.achievementAction(name);return}
  if(this.phase==='runout'){
   if(name==='skipFinish'){
    this.skipShot=true;this.finishToResults()
    if(this.phase==='finish')this.redraw()
    else this.ui.draw(this)
   }
   return
  }
  if(name==='settings')this.settings.open()
  else if(name==='memorial')this.memorial.open()
  else if(name==='mapZoom'){this.fullMap=!this.fullMap;save('map-overview',this.fullMap);this.ui.draw(this)}
  else if(name==='reset'&&this.live)this.resetCar()
  else if(name==='cloud')this.cloud.open()
  else if(name==='achievements')this.showAchievements()
  else if(name==='titles')this.showAchievements(4)
  else if(name==='levelLocked')this.showAchievements(5)
  else if(name==='resultDetails'&&this.phase==='finish'&&!this.race.track.solo&&!this.race.track.practice){
   this.resultDetails=!this.resultDetails;this.rewardPage=0;this.ui.hover='';this.audio.cue('ui');this.ui.draw(this)
  }
  else if(name==='rewards'&&this.phase==='finish'){
   const total=(this.result?.newTitles?.length||0)+(this.result?.newColors?.length||0)
   if(!this.race.track.solo)this.resultDetails=true
   this.rewardPage=(this.rewardPage+1)%(1+Math.ceil(total/8))
   this.audio.cue('ui');this.ui.draw(this)
  }
  else if(name==='practice')this.practice()
  else if(name==='format0'||name==='format1')this.setSolo(name==='format1')
  else if(name.startsWith('tier'))this.selectTier(Number(name.slice(4)))
  else if(name==='toMenu')this.menu()
  else if(name==='editName'&&this.phase==='finish')this.driver.editFinish()
  else if(name==='ghostPicker'&&this.ghosts.source==='world')this.chooseGhost(this.selected,'solo','off')
  else if(name==='world'||name==='ghostPicker')this.showWorldRank()
  else if(name==='sound')this.soundToggle()
  else if(name==='level')this.changeLevel()
  else if(name==='garage')this.garage()
  else if(name==='paintStudio')this.paintStudio.open()
  else if(name.startsWith('course'))this.chooseCourse(Number(name.slice(6)))
  else if(name==='restore')this.option('paint',this.currentSpec().defaultPaint)
  else if(name.startsWith('model'))this.option('model',Number(name.slice(5)))
  else if(name.startsWith('paint'))this.option('paint',Number(name.slice(5)))
  else if(name.startsWith('level'))this.option('level',Number(name.slice(5)))
  else if(name.startsWith('gear'))this.option('manual',name==='gear1')
  else if(name==='prev'||name==='next')this.select(name==='prev'?-1:1)
  else if(name==='pause')this.pause()
  else if(name==='home')this.menu()
  else if(name==='primary'&&this.phase==='pause')this.resume()
  else if(name==='start'||name==='restart'||name==='primary')this.start()
 }
 resetCar(){
  if(this.race.penaltyLeft>0){this.race.recover();return}
  if(this.race.track.practice){this.stop();resetKeys();this.start();return}
  if(this.phase!=='running')return
  this.race.recover();this.recorder?.capture(this.race,true,true);this.view.clear();this.msg='已回到赛道';this.toast=1;this.audio.cue('ui')
 }
 shift(direction){
  if(!this.race.manual||this.phase!=='running')return
  if(!this.race.shift(direction)&&!this.race.track.practice&&direction<0&&this.race.me.gear>1){
   this.msg='转速过高，先减速';this.toast=.79
  }
 }
 tick(dt){
  if(this.phase==='count'){
   const last=Math.ceil(this.count/.78)
   this.count-=dt;this.race.me.rpm+=((this.mobile?this.touch.state(keys,0).up:keys.up)?4900+520*Math.sin(this.count*19)-this.race.me.rpm:1200-this.race.me.rpm)*dt*11
   if(this.count<=.0001){this.phase='running';this.audio.cue('go')}
   else if(Math.ceil(this.count/.78)!==last)this.audio.cue('count')
  }else if(this.phase==='running'){
   const wasWaiting=this.race.needsReset
   this.race.step(dt,this.touch.state(keys,dt))
   if(wasWaiting&&!this.race.needsReset){this.view.clear();this.audio.cue('ui')}
   this.records.observeRace(this.race)
   if(this.recorder){
    const leader=this.ghosts.entry
    if(leader&&this.race.time>leader.time+.001)this.recorder=null
    else this.recorder.capture(this.race,false,wasWaiting&&!this.race.needsReset)
   }
   if(this.race.me.finish)this.finish()
  }else if(this.phase==='runout')this.finishToResults(dt)
 }
 loop(ms){
  this.raf=null;if(!this.live&&this.phase!=='runout')return
  const limit=this.phase==='runout'?Math.min(60,this.fps):this.fps
  let dt=this.clock.step(ms,limit)
  if(!dt){this.raf=requestAnimationFrame(this.onFrame);return}
  if(dt>1.4&&this.live){this.pause();return}
  if(this.live)this.view.frameTime(dt,limit===120&&this.clock.refresh>10?(this.clock.refresh<13?90:60):limit)
  dt=Math.min(.12,dt);this.toast-=dt
  if(this.phase==='runout')this.finishToResults(dt)
  else{
   this.acc+=dt
   while(this.acc>=fixed&&this.live){this.tick(fixed);this.acc-=fixed}
  }
  const c=this.race.me
  const runout=this.phase==='runout'
  const fade=runout?Math.max(0,1-this.finishElapsed/2.6):1
  this.audio.update(dt,{speed:Math.abs(c.v)*fade,gear:c.gear,brake:runout?this.finishElapsed>.56:c.brake,transmission:c.spec.gearType,shiftTime:c.spec.shiftTime,rpm:runout?1050+Math.max(0,c.rpm-1050)*fade:c.rpm,offroad:c.off,slip:c.slip*fade,nitro:runout?0:c.nitro,throttle:runout?0:+!!(keys.up||this.mobile&&this.touch.frame.up),active:this.live||runout&&fade>.07})
  this.view.draw(dt,false,false,this.shotTime);this.ui.draw(this)
  if(this.live||runout)this.raf=requestAnimationFrame(this.onFrame)
 }
 listen(){
  const ui=this.ui
  const hit=e=>ui.locate(e.clientX,e.clientY)
  ui.el.addEventListener('pointermove',e=>{
   if(this.news?.opened||this.updates?.opened||this.cloud.opened||this.settings.opened||this.rankings?.opened)return
   // Avoid a synchronous layout read on every mouse or passive touch move in a race.
   if(this.live&&(!this.touch.enabled||!this.touch.fingers.has(e.pointerId)))return
   const h=hit(e)
   if(this.touch.move(e,h)||e.pointerType==='touch'||ui.hover===h)return
   ui.hover=h;ui.el.style.cursor=h?'pointer':'default';if(!this.live)ui.draw(this)
  })
  ui.el.addEventListener('pointerdown',e=>{
   if(e.button!==0||this.news?.opened||this.updates?.opened||this.settings.opened||this.cloud.opened||this.rankings.opened)return
   const key=hit(e)
   e.preventDefault()
   if(this.touch.down(e,key))return
   if(this.mobile&&e.pointerType==='touch'&&!e.isPrimary&&!this.live)return
   this.act(key)
  })
  const release=e=>this.touch.up(e.pointerId)
  for(const event of ['pointerup','pointercancel','lostpointercapture'])ui.el.addEventListener(event,release)
  window.addEventListener('pointerup',release)
  window.addEventListener('pointercancel',release)
  window.addEventListener('contextmenu',e=>{if(!this.driver.active&&!this.cloud.opened&&!this.updates?.opened)e.preventDefault()})
  window.addEventListener('keydown',e=>{
   if(this.driver.dialog.open){return}
   if(this.memorial.opened){this.memorial.keydown(e);return}
   if(this.paintStudio.opened){this.paintStudio.keydown(e);return}
   if(this.news?.opened){this.news.key(e);return}
   if(e.code==='KeyF'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&!e.isComposing&&
     !e.target?.matches?.('input,textarea,select')&&!this.cloud.opened&&!this.rankings.opened){
    e.preventDefault();this.settings.fullscreen();return
   }
   if(this.settings.opened){
    if(e.code==='Escape'||e.key==='Escape'){e.preventDefault();this.settings.close()}
    return
   }
   if(this.nordSelect){
    const action={Escape:'nordClose',Digit1:'nordRace',Digit2:'nordSolo',Enter:'nordRace',KeyQ:'nordSolo'}[e.code]
    if(action){e.preventDefault();if(!e.repeat)this.nordAction(action)}
    return
   }
   if(this.cloud.opened){
    if(e.key==='Escape'||e.code==='Escape'){e.preventDefault();this.cloud.back()}
    return
   }
   if(this.rankings.opened){this.rankings.key(e);return}
   if(this.driver.active||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented||e.target?.isContentEditable||e.target?.matches?.('input,textarea,select')){
    return
   }
   const code=e.code||e.key,key=input[code]
   if(this.phase==='runout'){
    e.preventDefault()
    if(!e.repeat&&['Enter','NumpadEnter','Space','Escape'].includes(code))this.act('skipFinish')
    else if(!e.repeat&&code==='KeyM')this.soundToggle()
    return
   }
   if(this.phase==='finish'&&code==='KeyT'){
    e.preventDefault();if(!e.repeat)this.act('resultDetails')
    return
   }
   if(this.achievements){
    const action={KeyH:'close',Escape:'close',ArrowLeft:'previous',ArrowRight:'following',Digit1:'tab0',Digit2:'tab1',Digit3:'tab2',Digit4:'tab3',Digit5:'tab4',Digit6:'tab5',Digit7:'tab6',ArrowUp:'backSheet',ArrowDown:'nextSheet',PageUp:'backSheet',PageDown:'nextSheet'}[code]
    if(action){e.preventDefault();if(!e.repeat)this.achievementAction(action)}
    return
   }
   if((code==='Comma'||code==='Escape')&&this.phase==='menu'&&!e.repeat){e.preventDefault();this.settings.open();return}
   if(code==='KeyC'&&this.phase==='menu'&&!e.repeat){e.preventDefault();this.cloud.open();return}
   if(code==='KeyB'&&this.phase==='menu'&&!e.repeat){e.preventDefault();this.showWorldRank();return}
   if(code==='KeyJ'&&this.phase==='menu'&&!e.repeat){e.preventDefault();this.act('memorial');return}
   if(code==='KeyC'&&this.phase==='garage'&&!e.repeat){e.preventDefault();this.paintStudio.open();return}
   if(!key&&!['KeyH','KeyQ','KeyT','KeyB','KeyN','Enter','NumpadEnter','KeyP','Escape','KeyM','KeyA','KeyD','KeyW','KeyR','KeyG','Space'].includes(code))return
   if(code==='KeyS'&&!this.live)return
   if((code==='KeyA'||code==='KeyD')&&(!this.race.manual||this.phase!=='running'))return
   e.preventDefault()
   if(e.repeat||held.has(code))return
   held.add(code);if(key)keys[key]=true
   const ok=code==='Enter'||code==='NumpadEnter'
   if(code==='KeyM'){this.soundToggle();return}
   if(code==='KeyN'&&this.phase==='menu'){this.act('nord');return}
   if(code==='KeyH'&&this.phase==='menu'){this.showAchievements();return}
   if(code==='KeyT'&&this.phase==='menu'){this.practice();return}
   if(this.phase==='menu'){
    if(key==='up'||ok)this.start()
    else if(code==='KeyQ')this.setSolo(!this.solo)
    else if(code==='KeyG')this.garage()
    else if(key==='down'){keys.down=false;this.changeLevel()}
    else if(key==='right'||key==='left')this.select(key==='right'?1:-1)
   }else if(this.phase==='practice'){
    if(ok||key==='up')this.start()
    else if(code==='Escape'||code==='KeyT')this.menu()
    else if(code==='KeyG')this.garage()
   }else if(this.phase==='garage'){
    if(code==='KeyQ'){
     const p=this.records.progress[this.model],choices=tierChoices(p)
     this.selectTier(choices[(choices.indexOf(p.tier)+1)%choices.length])
    }
    if(code==='Escape'||code==='KeyG'||ok)this.garage()
    const colors=[...this.records.colorProgress(this.model,this.currentSpec().tier).available]
    if(this.records.hasPaint(this.model))colors.push(special)
    if(key==='left'||key==='right')this.option('paint',colors[(colors.indexOf(this.paint)+(key==='right'?1:-1)+colors.length)%colors.length])
    if(key==='up'||key==='down'){
     const order=this.records.visibleModels.filter(i=>this.records.canDrive(i))
     this.option('model',order[(order.indexOf(this.model)+(key==='down'?1:-1)+order.length)%order.length])
    }
   }else if(this.phase==='finish'){
    if(code==='Escape'&&this.rewardPage){this.rewardPage=0;this.ui.draw(this)}
    else if(code==='Escape')this.menu()
    else if(key==='down')this.act('rewards')
    else if(ok||code==='KeyR'||key==='up')this.start()
   }else if(this.phase==='pause'){
    if(ok||code==='KeyP'||code==='Escape'||key==='up')this.resume()
    else if(code==='KeyR'&&this.race.track.practice)this.start()
    else if(code==='KeyR'&&this.before==='running'){this.resume();this.resetCar()}
   }else if(code==='KeyP'||code==='Escape')this.pause()
   else if(code==='KeyR'&&this.phase==='running')this.resetCar()
   else if(this.phase==='running'){
    if(code==='KeyA'||code==='KeyD'){
     if(!this.race.shift(code==='KeyD'?1:-1)&&!this.race.track.practice&&code==='KeyA'&&this.race.me.gear>1){
      this.msg='转速过高，先减速';this.toast=.79
     }
    }
    if(code==='KeyW'&&this.race.boost())this.toast=0
    else if(code==='KeyW'&&this.race.me.nitro<=0){
     const n=nitroSegments(this.race.me)
     this.msg=this.race.track.practice?'换挡练习中氮气停用':this.race.me.v<-.2?'倒车时不能喷射':n===1?'氮气攒满 100% 后一次释放':n===4?'氮气达到 25% 即可喷射':n===3?'每三分之一槽可喷射一次':'氮气达到半槽即可喷射';this.toast=.73
    }
   }
  })
  window.addEventListener('keyup',e=>{
   if(this.news?.opened||this.updates?.opened||this.cloud.opened||this.settings.opened||this.rankings?.opened)return
   if(e.isComposing)return
   const code=e.code||e.key;held.delete(code)
   const key=input[code];if(key){keys[key]=Array.from(held).some(code=>input[code]===key);e.preventDefault()}
  })
  const lose=()=>{resetKeys();this.pause()}
  window.addEventListener('online',()=>{
   if(this.phase==='menu')this.ghosts.select(this.race.track)
   this.rankings.syncWins()
  })
  window.addEventListener('blur',lose)
  window.addEventListener('pagehide',lose)
  window.addEventListener('gamevisibility',e=>{if(e.detail.hidden)lose()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)lose()})
  let resizeFrame=0
  const resize=()=>{
   if(resizeFrame)return
   resizeFrame=requestAnimationFrame(()=>{
    resizeFrame=0
    const rotated=applyLandscape(this.mobile)
    if(rotated!==this.rotated){resetKeys();this.rotated=rotated}
    this.view.resize();ui.resize()
    if(!this.live)this.redraw()
   })
  }
  window.addEventListener('resize',resize)
  document.addEventListener('fullscreenchange',resize)
  document.addEventListener('webkitfullscreenchange',resize)
  if(this.mobile){
   window.addEventListener('orientationchange',()=>{resetKeys();resize()})
   window.screen?.orientation?.addEventListener?.('change',resize)
   ui.el.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false})
   document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false})
   document.addEventListener('touchmove',e=>{if(e.target===ui.el)e.preventDefault()},{passive:false})
  }
  road.addEventListener('webglcontextlost',e=>{e.preventDefault();lose()})
  road.addEventListener('webglcontextrestored',()=>this.redraw())
 }
}
window.game=new Game()
