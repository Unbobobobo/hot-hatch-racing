import {activeModels,upgradeModels,civicSlot,civicTier,standardName,models,difficulties,golfIndex,civicIndex,focusIndex,miniIndex,golfPaintAward,validPaint,special} from './fleet.js'

import {courses,regularIds,regularCourses,originalPaintCourses,paintCourses} from './track.js'
import {layoutKey} from './course-key.js'
import {previousCourseCount,pre90CourseCount,previousAwards,preserveCollection,preserveHonda,preservePreMiniCollection,worldMilestones,legacyV80,normalizeV80,rowsFor,allDifficultyProgress,winCount,addCount,finishCounters,colorState} from './career-titles.js'
import {progressFor,availableTier,variant,tierChoices,focusLimit,focusSources,focusWinKey,focusStage} from './progression.js'
// Keep prior GitHub saves in place. The wire format is independent of the
// browser's storage namespace, and another localhost game may own other keys.
export const prefix='hhr-local-v12-'
export function read(key,fallback){
 try { return JSON.parse(localStorage.getItem(prefix+key))??fallback } catch { return fallback }
}
export function save(key,data){
 try {
  localStorage.setItem(prefix+key,JSON.stringify(data))
  globalThis.lastGameWrite=Date.now()
  if(typeof window!=='undefined'&&/^(career|model|driver|paint-|times-)/.test(key))window.dispatchEvent(new Event('savechanged'))
  return true
 } catch { return false }
}
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null
export const charCount=s=>Array.from(segmenter?segmenter.segment(s):s).length
export function cleanName(value){
 if(typeof value!=='string')return ''
 const s=value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,'').trim().replace(/\s+/gu,' ')
 return s.replace(/[\p{Cf}\p{Mn}\p{Me}\s\u2800\u3164\uffa0]/gu,'')?s:''
}
export function validName(value){
 const name=cleanName(value)
 return name.length<=144&&charCount(name)<=12?name:''
}
export const driverKey=s=>cleanName(s).normalize('NFKC').toLowerCase()
export function courseKey(t){
 // Stable layout + distance fingerprint shared with the ranking service.
 const distance=!t.open&&t.laps===1?'-one':t.laps>2?'-laps'+t.laps:''
 return (t.streetFlow?.recordKey??layoutKey(t))+distance
}
// Victory totals persist across layout revisions. Times and replay data
// are keyed by actual geometry so unlike circuits never share a ghost.
const originalBoards={13:'times-1q3lqfp-one',14:'times-1p6bo2s-one'}
export const winBoardKey=t=>originalBoards[t.source]??courseKey(t)
export const scoreKeyFor=(t,solo=t.solo)=>courseKey(t)+(solo?'-solo':'')
const trophyKeys=courses.map(t=>t.name)
// Older career saves used display names. A rename must move both the trophy
// and all three difficulty medals together, without creating a second cup.
const oldNames=['风暴海岸','崎岖峡湾','风车群岛','矿洞急坠','黄金文明','不夜工厂','圣托里尼','田园瀑布','拦江大坝','航天基地','盘根错节']
const aliases=new Map(oldNames.map((name,i)=>[name,courses.find(t=>t.source===i+1)?.name]))
// Map names used by the old offline edition to shared career identifiers.
aliases.set('努南',courses.find(t=>t.source===13).name)
aliases.set('努北',courses.find(t=>t.source===14).name)
export const currentCourseName=name=>aliases.get(name)??name
const asCourseNames=names=>Array.isArray(names)?names.map(currentCourseName):[]
// The original eight wins constitute the paint challenge. Other events
// still earn their own trophies and count towards the player's car wins.
export {paintCourses}
// The cloud schema retains the V9.1 14-entry array, including the original Nürburgring trophy.
export const civicCourses=courses
const isTrophyCourse=t=>!t.practice&&trophyKeys.includes(t.name)
// A career belongs to a garage slot. A timed result belongs to the car
// that actually crossed the line, even when the catalogue changes.
const previousModels={
 '2:1':'宝马 M135i','2:2':'宝马 M140i','3:2':'宝马 M235i Gran Coupé',
 '5:1':'奔驰 A 250 三厢','5:2':'奔驰 AMG A 35 三厢'
}
export function resultCar(e){
 if(typeof e.carName==='string'&&e.carName.length>0&&e.carName.length<=60)return standardName(e.carName)
 if(e.model===civicIndex)return variant(civicIndex,2).name
 return standardName(previousModels[e.model+':'+e.tier]||variant(e.model,e.tier).name)
}
export const scoreKey=k=>/^times-[a-z0-9]{1,14}(-one|-laps[3-9])?(-solo)?$/.test(k)
export const sharedKey=k=>k.replace(/^(times-.+)-solo$/,'$1')
export const validEntry=e=>e&&typeof e==='object'&&validName(e.name)&&
 Number.isInteger(e.model)&&models[e.model]&&Number.isInteger(e.level)&&difficulties[e.level]&&
 validPaint(e.model,e.paint,e.tier,true)&&typeof e.manual==='boolean'&&
 Number.isFinite(e.time)&&e.time>0&&Number.isFinite(e.date)&&e.date>0&&
 (e.kind==='total'||e.kind==='lap')&&(e.mode==null||e.mode==='race'||e.mode==='solo')&&
 (e.tier==null||Number.isInteger(e.tier)&&e.tier>=0&&e.tier<=2)
// V6 stored a zeroed placeholder alongside completed times. Other unknown
// shapes must survive locally for recovery instead of being silently pruned.
export const localScoreRow=e=>validEntry(e)||(e?.kind==='total'&&e.time===0&&e.date===0)
const order=(a,b)=>a.time-b.time||a.date-b.date
// Pre-8.0 saves inferred completed runs and paint unlocks from the old
// leaderboard. Collect that evidence before reducing scores to a single PB.
export function legacyRows(entries){
 const winners=new Map()
 for(const e of entries){
  if(!validEntry(e))continue
  const key=e.kind+'-'+e.level+'-'+driverKey(e.name)
  if(!winners.has(key)||order(e,winners.get(key))<0)winners.set(key,e)
 }
 return [...winners.values()]
}
export function compact(entries,solo=false){
 let winner
 for(const e of entries){
  if(validEntry(e)&&e.kind==='total'&&(!winner||order(e,winner)<0))winner=e
 }
 if(!winner)return []
 const row={...winner,mode:solo||winner.mode==='solo'?'solo':'race'}
 // Only scalar PB data belongs in localStorage, the save journal and v5 sync.
 delete row.shadow
 return [row]
}
// 9.0–9.2 used a single bucket with an explicit mode. Earlier solo records
// only carried the key suffix. Never infer another finish from the same row.
export function scoreParts(key,rows){
 const race=[],solo=[],base=sharedKey(key),timed=key!==base
 for(const row of rows){
  const isSolo=row?.mode==null?timed:row.mode==='solo'
  if(isSolo)solo.push(row)
  else race.push(row)
 }
 return [[base,race,false],[base+'-solo',solo,true]]
}
function pairFor(key){
 const base=sharedKey(key),keys=[base,base+'-solo']
 const raw=keys.map(k=>{try{return localStorage.getItem(prefix+k)}catch{return undefined}})
 const tables=raw.map(v=>{try{const rows=v===null?[]:JSON.parse(v);return Array.isArray(rows)?rows:null}catch{return null}})
 const parts=tables.map((rows,i)=>scoreParts(keys[i],rows||[]))
 const best=keys.map((_,i)=>compact([...parts[0][i][1],...parts[1][i][1]],i===1))
 return {keys,raw,tables,best,misplacedRace:parts[1][0][1].length>0}
}
function readBests(key,prior=[]){
 const i=key.endsWith('-solo')?1:0
 return compact([...pairFor(key).best[i],...prior],i===1)
}
function storePair(pair){
 const {keys,raw,tables,best,misplacedRace}=pair
 if(tables.some(rows=>!rows||!rows.every(localScoreRow)))return false
 const put=(i,rows)=>{
  const text=JSON.stringify(rows)
  if(raw[i]===text||(!rows.length&&raw[i]===null))return true
  if(rows.length){
   if(!save(keys[i],rows))return false
  }else{
   try{localStorage.removeItem(prefix+keys[i])}catch{return false}
  }
  raw[i]=rows.length?text:null
  return true
 }
 // Persist relocated results before trimming their old bucket. If both
 // buckets contain misplaced winners, stage both at the base key first.
 if(misplacedRace&&best[0].length&&!put(0,[...best[0],...best[1]]))return false
 return put(1,best[1])&&put(0,best[0])
}
function saveBest(key,rows){
 const pair=pairFor(key)
 pair.best[key.endsWith('-solo')?1:0]=rows
 return storePair(pair)
}
function migrateScores(records,hasCareer){
 try{
  const keys=new Set()
  for(let i=0;i<localStorage.length;i++){
   const raw=localStorage.key(i)
   if(raw?.startsWith(prefix)&&scoreKey(raw.slice(prefix.length)))keys.add(sharedKey(raw.slice(prefix.length)))
  }
  let careerSafe=hasCareer
  for(const key of keys){
   const pair=pairFor(key),[raceRows,soloRows]=pair.tables
   if(!raceRows||!soloRows)continue
   const discarded=pair.best[0].length>0
   pair.best[0]=[]
   if(pair.best.every((rows,i)=>JSON.stringify(rows)===(pair.raw[i]??'[]')))continue
   // One total and its lap carry identical legacy evidence after merging.
   // Do not upgrade the original career unless pruning would lose evidence.
   if(!careerSafe&&(discarded||[...raceRows,...soloRows].filter(r=>validEntry(r)&&r.kind==='total').length>1)){
    const prior=JSON.parse(localStorage.getItem(prefix+'career')??'{}')
    if(!prior||typeof prior!=='object'||Array.isArray(prior)||!records.saveCareer())return
    careerSafe=true
   }
   storePair(pair)
  }
 }catch{}
}
export class Records{
 constructor(){
  this.cache=new Map()
  this.name=validName(read('driver','车手'))||'车手'
  this.persisted=true
  const career=read('career',{})
  this.fullGarage=false
  this.winsByLevel=difficulties.slice(0,3).map((_,level)=>{
   const won=asCourseNames(career?.winsByLevel?.[level])
   return new Set(originalPaintCourses.filter(t=>won.includes(t.name)).map(t=>t.name))
  })
  this.rFinishes=Number.isSafeInteger(career?.rFinishes)?Math.max(0,career.rFinishes):0
  // 6.1 kept one expert trophy per original course, not an exact count.
  this.expertWins=civicCourses.map((t,i)=>Math.max(Number(this.winsByLevel[2].has(t.name)),
   Number.isInteger(career?.expertWins?.[i])?Math.min(2,career.expertWins[i]):0))
  this.civicWins=new Set(asCourseNames(career?.civicWins).filter(name=>trophyKeys.includes(name)))
  this.progress=models.map((_,i)=>progressFor(career?.cars?.[i],this.fullGarage,i===golfIndex?this.golfMask:null))
  this.wins=new Set(asCourseNames(career?.wins).filter(name=>trophyKeys.includes(name)))
  for(const level of this.winsByLevel)for(const name of level)this.wins.add(name)
  const achieved=read('champions',[])
  if(Array.isArray(achieved)){
   for(const t of courses)if(achieved.includes(t.streetFlow?.recordKey??layoutKey(t)))this.wins.add(t.name)
   // Preserve the seven V4.0 trophies when distance, elevation or jumps change.
   const previous={'times-yheh2l':'风暴海岸','times-1izia63':'崎岖峡湾','times-1285x52':'风车群岛',
    'times-137bu8c':'矿洞急坠','times-1q4jlul':'黄金文明','times-1j0y1l5':'不夜工厂','times-1ry5j6t':'圣托里尼'}
   for(const [key,name] of Object.entries(previous)){
    if(achieved.includes(key)&&trophyKeys.includes(currentCourseName(name)))this.wins.add(currentCourseName(name))
   }
  }
  this.observed=new WeakMap()
  this.finishedDrills=new WeakSet()
  if(career?.v80)this.v80=normalizeV80(career.v80)
  else{
   // Old saves have no per-model run totals. Only import verifiable scores,
   // colours and medals. Do not write over the original save just by opening it.
   const scores={},prefs={}
   try{
    for(let i=0;i<localStorage.length;i++){
     const name=localStorage.key(i)
     if(!name?.startsWith(prefix))continue
     const key=name.slice(prefix.length)
     if(key.startsWith('times-')){
      const rows=read(key,[])
      if(Array.isArray(rows))scores[key]=legacyRows(rows)
     }else if(key.startsWith('paint-'))prefs[key]=read(key,null)
    }
   }catch{}
   this.v80=legacyV80({...career,wins:[...this.wins],expertWins:this.expertWins,
    winsByLevel:this.winsByLevel.map(s=>[...s])},scores,prefs)
  }
  const past=career?.expertWins?.length
  const eligible=size=>previousAwards(this.expertWins,[...this.civicWins],career?.v80&&this.v80,size)
  const retained=eligible(previousCourseCount).filter(k=>Array.isArray(career?.retained)&&career.retained.includes(k))
  if((past===previousCourseCount||past===pre90CourseCount)&&past<civicCourses.length)retained.push(...eligible(past))
  this.retained=[...new Set(retained)].sort()
  const honda=this.progress[civicIndex]
  honda.civic=this.civicUnlocked
  const chosen=civicTier(career?.cars?.[civicIndex]?.tier??0)
  honda.tier=tierChoices(honda).includes(chosen)?chosen:0
  this.progress[focusIndex]=progressFor(career?.cars?.[focusIndex],this.fullGarage,null,this.focusTier)
  if(career?.cars?.length===focusIndex)preserveCollection(this.v80,career.cars,this.winsByLevel.map(s=>[...s]),this.rFinishes,this.civicPaint)
  if(career&&!career.garage10&&read('paint-7-sport',null)==null)preserveHonda(this)
  if(career?.cars?.length===miniIndex)preservePreMiniCollection(this,originalPaintCourses.filter(t=>this.won(t)).length)
  const mini=this.progress[miniIndex]
  mini.miniLocked=!this.miniUnlocked
  if(mini.miniLocked)mini.tier=0
  migrateScores(this,!!career?.v80)
  // Recover an interrupted write, including an unconfirmed 9.1 finish, locally.
  this.draft=read('result-draft',null)
  if(this.draft){
   const d=this.draft
   if(typeof d.key==='string'&&scoreKey(d.key)&&Array.isArray(d.rows)&&d.rows.every(validEntry)){
    const original=d.rows.filter(e=>e.kind==='total').sort(order)[0]
    if(original){
     const solo=original.mode==null?d.key.endsWith('-solo'):original.mode==='solo'
     d.key=sharedKey(d.key)+(solo?'-solo':'')
     d.rows=compact([original],solo)
     this.commit(d.name)
    }
   }
   this.draft=null
  }
 }
 titleRows(){return rowsFor(this)}
 get equippedTitle(){return this.v80.equipped?this.titleRows().find(row=>row.equipped)?.name||'':''}
 equipTitle(id){
  if(id!==''&&!this.titleRows().some(row=>row.unlocked&&row.id===id))return false
  this.v80.equipped=id
  this.persisted=this.saveCareer()
  return true
 }
 get expertProgress(){return allDifficultyProgress(this.v80)}
 get expertUnlocked(){return true}
 mapWinCount(course,level){
  return winCount(this.v80,typeof course==='string'?courses.find(t=>t.name===currentCourseName(course)):course,level)
 }
 winTotals(course){
  const levels=difficulties.map((_,level)=>this.mapWinCount(course,level))
  const total=this.mapWinCount(course)
  return [...levels,Math.max(0,total-levels.reduce((sum,n)=>sum+n,0),Number(!total&&this.won(course)))]
 }
 golfWins(level){return paintCourses.filter(t=>this.winsByLevel[level]?.has(t.name)).length}
 colorProgress(model,tier=0){return colorState(this.v80,model,tier,this.fullGarage)}
 canUseColor(model,tier=0,paint){
  return validPaint(model,paint,tier,this.hasPaint(model))&&
   (paint===special||this.colorProgress(model,tier).available.includes(paint))
 }
 earned(){return new Set(this.titleRows().filter(row=>row.unlocked).map(row=>row.id))}
 gained(previous){return this.titleRows().filter(row=>row.unlocked&&!previous.has(row.id)).map(row=>row.name)}
 recordEvent(key){
  const before=this.earned()
  addCount(this.v80,key)
  this.persisted=this.saveCareer()
  return this.gained(before)
 }
 recordWorldRank(rank){
  if(!Number.isSafeInteger(rank)||rank<1)return []
  const earned=worldMilestones.filter(([k,,,limit])=>rank<=limit&&!this.v80.counts[k])
  if(!earned.length)return []
  for(const [key] of earned)this.v80.counts[key]=1
  this.persisted=this.saveCareer()
  return earned.map(([,name])=>name)
 }
 visitSettings(){return this.recordEvent('settings')}
 finishPractice(r){
  if(!r.track.practice||!r.drill||!r.me.finish||this.finishedDrills.has(r.drill))return []
  this.finishedDrills.add(r.drill)
  return this.recordEvent('practice')
 }
 // Contacts and launches are events, including on an attempt that is later
 // restarted. Polling the same frame or revisiting results earns no repeats.
 observeRace(r){
  const f=r.telemetry
  if(!f||r.track.practice)return
  let seen=this.observed.get(f)
  if(!seen){
   seen={hits:0,jumps:0,speed:false,titles:[]}
   this.observed.set(f,seen)
  }
  if(!(f.carContacts>seen.hits||f.jumps>seen.jumps||!seen.speed&&f.peakKmh>300))return
  const before=this.earned()
  if(f.carContacts>seen.hits){addCount(this.v80,'contacts',f.carContacts-seen.hits);seen.hits=f.carContacts}
  if(f.jumps>seen.jumps){addCount(this.v80,'jumps',f.jumps-seen.jumps);seen.jumps=f.jumps}
  if(!seen.speed&&f.peakKmh>300){addCount(this.v80,'speed');seen.speed=true}
  seen.titles.push(...this.gained(before))
  this.persisted=this.saveCareer()
 }
 get civicMedals(){return regularIds.reduce((sum,i)=>sum+this.expertWins[i],0)}
 get civicPaintWins(){return regularCourses.filter(t=>this.civicWins.has(t.name)).length}
 get civicUnlocked(){return this.retained.includes('civic')||regularIds.every(i=>this.expertWins[i]>=2)}
 get civicPaint(){return this.civicUnlocked&&(this.retained.includes('civicPaint')||this.civicPaintWins===regularCourses.length)}
 get focusTier(){return focusStage(this.v80.counts)}
 get focusUnlocked(){return this.focusTier>=0}
 get focusFinishes(){return this.progress[focusIndex].finishes}
 get focusPaint(){return this.focusFinishes>=10}
 get focusWins(){
  return [0,1].map(tier=>new Set(focusSources.filter(source=>this.v80.counts[focusWinKey(tier,source)])))
 }
 get golfMask(){
  return this.winsByLevel.reduce((mask,_,i)=>this.golfWins(i)===paintCourses.length?mask|(1<<i):mask,0)
 }
 get visibleModels(){
  return activeModels.filter(i=>i===miniIndex||this.canDrive(i))
 }
 canDrive(i){return activeModels.includes(i)&&tierChoices(this.progress[i]).length>0}
 get miniRegularWins(){return regularCourses.filter(t=>this.won(t)).length}
 get miniUnlockWins(){return Math.min(3,this.miniRegularWins)}
 get miniUnlocked(){
  if(this.fullGarage)return true
  const p=this.progress?.[miniIndex]
  if(p&&(p.finishes>0||p.wins>0||p.tier>0))return true
  const counts=this.v80?.counts,legacy=this.v80?.legacy
  if(counts&&legacy&&[0,1,2].some(t=>counts['runs.9.'+t]||legacy['runs.9.'+t]))return true
  return courses.filter(t=>t.source!==14&&this.won(t)).length>=3
 }
 hasPaint(i){return i===focusIndex?this.fullGarage||this.focusPaint:i===civicIndex?this.fullGarage||this.civicPaint:i===golfIndex?this.fullGarage||this.rFinishes>=10:this.unlocked}
 get paintWins(){return paintCourses.filter(course=>this.won(course)).length}
 get unlocked(){return this.fullGarage||this.paintWins===paintCourses.length}
 won(t){return isTrophyCourse(t)&&this.wins.has(t.name)}
 persistedCars(){
  return this.progress.map(({finishes,wins,tier},i)=>({
   finishes,wins,tier:i===civicIndex?this.civicStorageTier(tier):tier
  }))
 }
 civicStorageTier(tier){
  // A locked old profile stored zero. Keep it unchanged until a trim is selected.
  return tier===0&&!this.civicUnlocked&&!this.fullGarage?0:civicSlot(tier)
 }
 saveCareer(){
  const cars=this.persistedCars()
  return save('career',{garage10:true,v80:this.v80,retained:this.retained.length?this.retained:undefined,wins:[...this.wins],cars,expertWins:this.expertWins,civicWins:[...this.civicWins],winsByLevel:this.winsByLevel.map(set=>[...set]),rFinishes:this.rFinishes})
 }
 chooseTier(model,tier){
  const progress=this.progress[model]
  if(!this.canDrive(model)||!tierChoices(progress).includes(tier))return false
  progress.tier=tier
  this.persisted=this.saveCareer()
  return true
 }
 advance(r){
  const p=this.progress[r.model],hadPaint=this.unlocked
  this.observeRace(r)
  const already=this.earned(),tier=r.me.spec.tier??0
  const priorColors=this.colorProgress(r.model,tier).available
  finishCounters(this.v80,r)
  p.finishes++
  // This counter is already shared by the three variants and reconciled
  // per device. The wrap can coincide with a promotion or be earned in solo.
  const focusWrap=r.model===focusIndex&&this.focusFinishes===10&&!this.fullGarage
  const victory=!r.track.solo&&r.rank===1
  const source=r.track.source,priorFocus=this.focusTier
  let focusAward=null,focusStep=false
  if(source===14&&r.track.laps===1&&r.time<=focusLimit+1e-7&&priorFocus<0){
   this.v80.counts.focusLap=1;focusStep=true
  }else if(r.model===focusIndex&&victory&&r.level===1&&tier===priorFocus&&tier<2&&focusSources.includes(source)){
   const k=focusWinKey(tier,source)
   if(!this.v80.counts[k]){this.v80.counts[k]=1;focusStep=true}
  }
  if(this.focusTier>priorFocus){
   const focus=this.progress[focusIndex]
   focus.focusTier=this.focusTier
   if(!this.fullGarage){
    focus.tier=this.focusTier
    focusAward=variant(focusIndex,focus.tier).name
   }
  }
  const first=victory&&isTrophyCourse(r.track)&&!this.won(r.track)
  if(first)this.wins.add(r.track.name)
  let golfAward=null,levelFirst=false
  if(victory&&r.level<3&&paintCourses.some(course=>course.name===r.track.name)){
   const won=this.winsByLevel[r.level]
   const prior=this.golfMask
   levelFirst=!won.has(r.track.name)
   won.add(r.track.name)
   if(this.golfMask!==prior){
    const golf=this.progress[golfIndex]
    golf.golfMask=this.golfMask
    if(!tierChoices(golf).includes(golf.tier))golf.tier=r.level
    if(!this.fullGarage)golfAward=variant(golfIndex,r.level).name
   }
  }
  const inGolf=r.model===golfIndex,inCivic=r.model===civicIndex
  let civicAward=null,civicStep=false
  if(victory&&r.level===2){
   const index=civicCourses.findIndex(c=>c.name===r.track.name)
   if(index!==-1&&source!==14){
    const carBefore=this.civicUnlocked,wrapBefore=this.civicPaint
    if(this.expertWins[index]<2){this.expertWins[index]++;civicStep=true}
    if(inCivic&&tier===2&&carBefore&&!this.civicWins.has(r.track.name)){this.civicWins.add(r.track.name);civicStep=true}
    this.progress[civicIndex].civic=this.civicUnlocked
    if(!carBefore&&this.civicUnlocked)this.progress[civicIndex].tier=2
    if(!this.fullGarage){
     if(!carBefore&&this.civicUnlocked)civicAward='本田 Civic Type R'
     else if(!wrapBefore&&this.civicPaint)civicAward='Civic TCR 涂装'
    }
   }
  }
  let golfWrap=false
  if(inGolf&&r.me.spec.tier===2){
   this.rFinishes++
   golfWrap=this.rFinishes===10&&!this.fullGarage
   if(golfWrap&&!golfAward)golfAward=golfPaintAward
  }
  const previous=availableTier(p)
  if(victory)p.wins++
  const si=inCivic&&victory&&p.wins===10&&!this.fullGarage
  if(si){
   if(p.tier===0&&!civicAward)p.tier=1
   civicAward=civicAward?civicAward+'、Civic Si':'本田 Civic Si'
  }
  const promoted=upgradeModels.includes(r.model)&&availableTier(p)>previous
  if(promoted)p.tier=availableTier(p)
  const newTitles=[...(this.observed.get(r.telemetry)?.titles||[]),...this.gained(already)]
 const newColors=this.colorProgress(r.model,tier).available.filter(paint=>!priorColors.includes(paint))
 const mini=this.progress[miniIndex]
 const miniUnlock=!!mini.miniLocked&&this.miniUnlocked
 if(miniUnlock)mini.miniLocked=false
 return {newTitles,newColors,first,levelFirst,golfAward,golfWrap,civicAward,civicStep,focusAward,focusStep,focusWrap,miniUnlock,bonus:first&&!hadPaint&&this.unlocked,promoted,wonSaved:this.saveCareer()}
 }
 setName(value){
  const name=validName(value)
  if(!name)return false
  this.name=name;this.persisted=save('driver',name)
  return true
 }
 renameFinish(finish,name){
  if(!this.setName(name))return false
  const row=finish?.rows?.[0]
  if(row?.mode!=='solo')return true
  // Rename only this run's PB. Later edits must not replace a faster record.
  const rows=readBests(finish.key,this.cache.get(finish.key))
  const best=rows[0]
  if(best&&best.time===row.time&&best.date===row.date&&best.model===row.model){
   const updated=[{...best,name:this.name}]
   this.cache.set(finish.key,updated)
   this.persisted=saveBest(finish.key,updated)&&this.persisted
  }
  return this.persisted
 }
 entries(t,fresh=false){
  if(!t.solo)return []
  const key=scoreKeyFor(t)
  if(fresh||!this.cache.has(key))this.cache.set(key,readBests(key,this.cache.get(key)))
  return this.cache.get(key)
 }
 list(t,kind='total',level=-1){
  if(kind!=='total')return []
  return this.entries(t).filter(e=>level<0||e.level===level).map(e=>({...e,rank:1,mine:true}))
 }
 best(t,kind='total',level=-1,model=null){
  return this.list(t,kind,level).find(e=>model==null||e.model===model)
 }
 bestFor(t,solo=t.solo){
  if(!solo)return undefined
  const key=scoreKeyFor(t,solo)
  if(!this.cache.has(key))this.cache.set(key,readBests(key))
  return this.cache.get(key)[0]
 }
 stage(r){
  const t=r.track
  if(t.practice||r.resultStaged||!r.me.finish||r.splits.length!==t.laps||!Number.isFinite(r.time)||r.time<=0||
    !r.splits.every(v=>Number.isFinite(v)&&v>0)||Math.abs(r.time-r.splits.reduce((x,y)=>x+y,0))>.001)return null
  if(this.draft)this.commit(this.draft.name)
  r.resultStaged=true
  const key=scoreKeyFor(t)
  const result=this.advance(r)
  // The same immutable finish identifies a later optional nickname edit.
  const name=validName(this.name)||'车手'
  const common={name,model:r.model,tier:r.me.spec.tier,carName:r.me.spec.name,paint:r.paint,level:t.solo?1:r.level,manual:r.manual,date:Date.now()}
  const rows=[{...common,kind:'total',mode:t.solo?'solo':'race',time:r.time}]
  this.draft={key,rows,name,...result}
  const data=this.entries(t,true)
  this.persisted=(!t.solo||save('result-draft',this.draft))&&result.wonSaved
  return this.evaluate(this.draft,data).result
 }
 evaluate(d,data){
  const name=validName(d.name)||'车手',rows=d.rows.map(row=>({...row,name}))
  const item=rows[0]
  const timed=item.mode==='solo'
  const old=data[0],next=timed?compact([...data,...rows],true):[]
  return {next,result:{pb:timed&&(!old||item.time<old.time),lap:false,
    previous:timed?old?.time||0:0,best:timed?Math.min(old?.time??Infinity,item.time):0,rank:1,
    newTitles:d.newTitles||[],newColors:d.newColors||[],
    first:d.first,levelFirst:d.levelFirst,focusAward:d.focusAward,focusStep:d.focusStep,focusWrap:!!d.focusWrap,civicAward:d.civicAward,civicStep:d.civicStep,golfAward:d.golfAward,golfWrap:d.golfWrap,miniUnlock:!!d.miniUnlock,bonus:d.bonus,promoted:d.promoted,name,stored:this.persisted}}
 }
 rename(value){
  if(!this.draft)return null
  this.draft.name=validName(value)||'车手'
  this.persisted=(this.draft.rows[0].mode!=='solo'||save('result-draft',this.draft))&&this.draft.wonSaved
  return this.evaluate(this.draft,this.cache.get(this.draft.key)||[]).result
 }
 commit(value){
  const d=this.draft
  if(!d)return null
  d.name=validName(value)||'车手'
  const timed=d.rows[0]?.mode==='solo'
  const data=timed?readBests(d.key,this.cache.get(d.key)):[]
  const {next,result}=this.evaluate(d,data)
  this.name=d.name
  if(timed)this.cache.set(d.key,next)
  const wrote=!timed||saveBest(d.key,next)
  if(wrote&&result.previous>0&&result.pb){
   result.newTitles=[...result.newTitles,...this.recordEvent('pb')]
   d.wonSaved=d.wonSaved&&this.persisted
  }
  if(wrote)save('result-draft',null)
  this.persisted=save('driver',this.name)&&wrote&&d.wonSaved
  result.stored=this.persisted;this.draft=null
  return result
 }
 finish(r){
  const name=this.name
  return this.stage(r)?this.commit(name):null
 }
}
