import {models,golfIndex,civicIndex,focusIndex,miniIndex,upgradeModels,validPaint,paintOptions} from './fleet.js'
import {previousCourseCount,pre90CourseCount,previousAwards,milestoneFlag,preserveCollection,preserveHonda,preservePreMiniCollection,legacyV80,normalizeV80,validCounterKey,validVariantKey,validTitleId} from './career-titles.js'
import {regularIds} from './track.js'
import {prefix,compact,validEntry,localScoreRow,validName,civicCourses,legacyRows,scoreParts,scoreKey,currentCourseName} from './records.js'
import {variant,highestTier,focusStage} from './progression.js'

export const schema=6
const n=models.length,challengeLength=civicCourses.length,columns=n*2+1+challengeLength
const oldColumns=[previousCourseCount,pre90CourseCount].map(size=>focusIndex*2+1+size)
const padded=(arr,length)=>[...arr,...Array(length-arr.length).fill(0)]
const assert=ok=>{if(!ok)throw Error('invalid')}
const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9
const choice=x=>Number.isInteger(x)&&x>=0&&x<=2
const paintSlots=models.flatMap((m,i)=>[0,1,2].map(t=>{
 const spec=variant(i,t)
 const key='paint-'+(spec.paintSlot??(i===4?'4-a180':i))
 return {key,i,t,defaultPaint:spec.defaultPaint}
}))
const sortedList=a=>[...new Set(a)].sort()
const checkedList=a=>{
 assert(Array.isArray(a)&&a.length<=256&&a.every(s=>typeof s==='string'&&s.length>0&&s.length<=48))
 return sortedList(a)
}
const checkedCourses=a=>sortedList(checkedList(a).map(currentCourseName))
const isMap=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const writerKey=s=>typeof s==='string'&&/^[0-9A-HJKMNP-TV-Z]{24}$/.test(s)

function checkedSparseMap(map,validKey,validValue=count){
 assert(isMap(map))
 const output={}
 for(const key of Object.keys(map).sort()){
  const value=map[key]
  assert(validKey(key)&&validValue(value,key))
  if(value)output[key]=value
 }
 return output
}

function validPaintMask(value,key){
 if(!Number.isSafeInteger(value)||value<0||value>3071)return false
 const [model,tier]=key.split('.').map(Number)
 const mask=paintOptions(model,tier).reduce((bits,color)=>bits|(1<<color),0)
 return (value&~mask)===0
}

function checkedCareer80(raw){
 assert(isMap(raw))
 const counts=checkedSparseMap(raw.counts,validCounterKey)
 const legacy=checkedSparseMap(raw.legacy,validCounterKey)
 const paints=checkedSparseMap(raw.paints,validVariantKey,validPaintMask)
 assert(raw.equipped===''||validTitleId(raw.equipped))
 return {counts,legacy,paints,equipped:raw.equipped}
}

function checkedReceipts(map,totals){
 assert(isMap(map))
 const receipts={}
 for(const id of Object.keys(map).sort()){
  assert(writerKey(id))
  const events=checkedSparseMap(map[id],validCounterKey)
  for(const [key,credit] of Object.entries(events))assert(credit<=(totals[key]||0))
  if(Object.keys(events).length)receipts[id]=events
 }
 return receipts
}
function best(rows,solo=false){
 assert(Array.isArray(rows)&&rows.every(r=>validEntry(r)&&(r.tier==null||choice(r.tier))&&(r.mode==null||r.mode==='race'||r.mode==='solo')))
 return compact(rows,solo).map(r=>{
  const {name,model,level,paint,manual,date,time,kind}=r
  const row={name,model,tier:r.tier??0,level,paint,manual,date,time,kind,mode:r.mode}
  if(typeof r.carName==='string'&&r.carName.length<=60)row.carName=r.carName
  return row
 })
}
const checks=arr=>Array.isArray(arr)&&arr.length===columns&&arr.every(count)
const empty=()=>Array(columns).fill(0)
// Writer arrays are car pairs, followed by Golf R finishes and map wins.
// Insert new car slots *before* that suffix so old receipts keep their owner.
function expanded(arr,oldCars){
 const pairEnd=oldCars*2
 return padded([...arr.slice(0,pairEnd),...Array((n-oldCars)*2).fill(0),...arr.slice(pairEnd)],columns)
}
const latestPrefs=(prefs,oldCars)=>({...prefs,...Object.fromEntries(paintSlots
 .filter(slot=>slot.i>=oldCars).map(slot=>[slot.key,slot.defaultPaint]))})
export const normalizeCheckpoint=base=>{
 const families=base?.tiers?.length
 if(families!==7&&families!==focusIndex&&families!==miniIndex)return base
 const length=base.totals?.length
 assert(Array.isArray(base.totals)&&Array.isArray(base.sent)&&base.sent.length===length&&Array.isArray(base.tiers))
 assert(families===7?length===15:families===miniIndex?length===miniIndex*2+1+challengeLength:oldColumns.includes(length))
 const totals=expanded(base.totals,families),sent=expanded(base.sent,families)
 const out={...base,totals,sent,tiers:padded(base.tiers,n),prefs:latestPrefs(base.prefs,families)}
 if(families===7){
  // V6.1 retained expert medals but had no counters for individual tracks.
  for(let i=0;i<8;i++)totals[n*2+1+i]=1
  out.legacy=true
 }
 return out
}
function from61(raw){
 const old=raw.career
 assert(old?.cars?.length===7&&Array.isArray(old.winsByLevel?.[2])&&raw.writers&&raw.prefs)
 const writers={}
 for(const [id,arr] of Object.entries(raw.writers)){
  assert(/^[0-9A-HJKMNP-TV-Z]{24}$/.test(id)&&Array.isArray(arr)&&arr.length===15&&arr.every(count))
  writers[id]=[...arr.slice(0,14),0,0,arr[14],...Array(previousCourseCount).fill(0)]
 }
 const career={...old,cars:[...old.cars,{finishes:0,wins:0,tier:0}],expertWins:civicCourses.slice(0,previousCourseCount).map(t=>Number(old.winsByLevel[2].map(currentCourseName).includes(t.name))),civicWins:[]}
 return {...raw,v:2,career,prefs:{...raw.prefs,'paint-7':2},writers}
}
export function canonical(raw){
 if(raw?.v===1)raw=from61(raw)
 const oldFormat=raw?.v===2,tenMaps=oldFormat||raw?.v===3
 if(!tenMaps&&raw?.v!==4&&raw?.v!==5&&raw?.v!==schema)throw Error('version')
 const savedMaps=tenMaps?previousCourseCount:raw.v===4?pre90CourseCount:challengeLength
 const c=raw.career,oldFamilies=raw.v===schema?n:raw.v===5?miniIndex:focusIndex
 assert(c&&Array.isArray(c.cars)&&c.cars.length===oldFamilies&&Array.isArray(c.winsByLevel)&&c.winsByLevel.length===3)
 const cars=c.cars.map(p=>{
  assert(p&&count(p.finishes)&&count(p.wins)&&p.wins<=p.finishes&&choice(p.tier))
  return {finishes:p.finishes,wins:p.wins,tier:p.tier}
 })
 while(cars.length<n)cars.push({finishes:0,wins:0,tier:0})
 assert(count(c.rFinishes)&&c.rFinishes<=cars[golfIndex].finishes)
 const career={wins:checkedCourses(c.wins),cars,winsByLevel:c.winsByLevel.map(checkedCourses),rFinishes:c.rFinishes}
 assert(Array.isArray(c.expertWins)&&c.expertWins.length===savedMaps&&c.expertWins.every(choice))
 if(raw.v<5)assert(cars[civicIndex].tier===0)
 career.expertWins=c.expertWins.map((v,i)=>Math.max(v,Number(career.winsByLevel[2].includes(civicCourses[i].name))))
 career.expertWins=padded(career.expertWins,challengeLength)
 career.civicWins=checkedCourses(c.civicWins).filter(n=>civicCourses.some(t=>t.name===n&&t.source<=savedMaps))
 const q=oldFamilies<n?latestPrefs(raw.prefs,oldFamilies):raw.prefs
 assert(q&&validName(q.driver)&&Number.isInteger(q.model)&&models[q.model]&&q.model<oldFamilies)
 const prefs={driver:validName(q.driver),model:q.model}
 for(const {key,i,t} of paintSlots){
  const value=i===civicIndex&&t<2&&q[key]===undefined?variant(i,t).defaultPaint:q[key]
  assert(validPaint(i,value,t,true))
  prefs[key]=value
 }
 const grouped={},writers={},evidence={}
 assert(raw.scores&&typeof raw.scores==='object'&&!Array.isArray(raw.scores))
 for(const key of Object.keys(raw.scores).sort()){
  assert(scoreKey(key))
  const rows=raw.scores[key]
  assert(Array.isArray(rows))
  if(oldFormat)evidence[key]=legacyRows(rows)
  for(const [target,part,solo] of scoreParts(key,rows)){
   if(!part.length)continue
   const entries=best([...(grouped[target]||[]),...part],solo)
   if(entries.length)grouped[target]=entries
  }
 }
 const scores=Object.fromEntries(Object.keys(grouped).sort().map(key=>[key,grouped[key]]))
 assert(raw.writers&&typeof raw.writers==='object'&&!Array.isArray(raw.writers))
 for(const k of Object.keys(raw.writers).sort()){
  const receipt=raw.writers[k]
  assert(writerKey(k)&&Array.isArray(receipt)&&receipt.length===oldFamilies*2+1+savedMaps&&receipt.every(count))
  writers[k]=expanded(receipt,oldFamilies)
 }
 // Legacy evidence is a lower bound. Taking it from the old document once
 // keeps upgrades on two devices from claiming the same historic events.
 career.v80=checkedCareer80(oldFormat?legacyV80(career,evidence,prefs):c.v80)
 const possible=previousAwards(career.expertWins,career.civicWins,oldFormat?null:career.v80)
 const retained=tenMaps?possible:c.retained===undefined?[]:checkedList(c.retained)
 assert(retained.every(key=>possible.includes(key)))
 if(savedMaps===pre90CourseCount&&savedMaps<challengeLength){
  retained.push(...previousAwards(career.expertWins,career.civicWins,career.v80,savedMaps))
 }
 if(retained.length)career.retained=sortedList(retained)
 if(oldFamilies<miniIndex){
  preserveCollection(career.v80,career.cars,career.winsByLevel,career.rFinishes,
   retained.includes('civicPaint')||career.expertWins.every(v=>v===2)&&career.civicWins.length===challengeLength)
  career.v80=checkedCareer80(career.v80)
 }
 const olderHonda=raw.prefs?.['paint-7-sport']===undefined
 if(olderHonda||raw.v===5){
  const civicPaint=retained.includes('civicPaint')||regularIds.every(i=>career.expertWins[i]===2&&career.civicWins.includes(civicCourses[i].name))
  const won=names=>civicCourses.slice(0,8).filter(t=>names.includes(t.name)).length
  const garage={v80:career.v80,civicPaint,progress:cars,rFinishes:c.rFinishes,
   focusPaint:cars[focusIndex].finishes>=10,focusTier:focusStage(career.v80.counts),paintWins:won(career.wins),
   golfMask:career.winsByLevel.reduce((n,row,i)=>n|(won(row)===8?1<<i:0),0)}
  if(olderHonda)preserveHonda(garage)
  if(raw.v===5)preservePreMiniCollection(garage)
 }
 const eventWriters=oldFormat?{}:checkedReceipts(raw.eventWriters,career.v80.counts)
 return {v:schema,career,prefs,scores,writers,eventWriters}
}
function decode(storage,k,fallback){
 const raw=storage.getItem(prefix+k)
 if(raw==null)return fallback
 try{return JSON.parse(raw)??fallback}catch{throw Error('local')}
}
export function snapshot(records,storage=localStorage){
 if(records.draft)throw Error('draft')
 if(!records.persisted)throw Error('local')
 const scores={},prefs={driver:records.name,model:decode(storage,'model',1)}
 if(!Number.isInteger(prefs.model)||!records.canDrive(prefs.model))prefs.model=1
 const cars=records.persistedCars()
 const career={cars,wins:[...records.wins],winsByLevel:records.winsByLevel.map(set=>[...set]),rFinishes:records.rFinishes,expertWins:records.expertWins.slice(),civicWins:[...records.civicWins]}
 if(records.retained?.length)career.retained=records.retained.slice()
 for(const {key,i,t,defaultPaint} of paintSlots){
  let fallback=defaultPaint
  if(i===4){
   const prev=t?decode(storage,'paint-4-amg',decode(storage,'paint-4',null)):decode(storage,'paint-4',null)
   if(prev!=null&&(!t||prev!==4))fallback=prev
  }
  const val=decode(storage,key,fallback)
  prefs[key]=validPaint(i,val,t,records.hasPaint(i))&&records.canUseColor(i,t,val)?val:defaultPaint
 }
 for(let i=0;i<storage.length;i++){
  const raw=storage.key(i)
  if(!raw?.startsWith(prefix))continue
  const key=raw.slice(prefix.length)
  if(!scoreKey(key))continue
  const rows=decode(storage,key,null)
  if(!Array.isArray(rows)||!rows.every(localScoreRow))throw Error('local')
  scores[key]=rows.filter(validEntry)
 }
 career.v80=normalizeV80(records.v80)
 return timeTrialSave(canonical({v:schema,career,scores,prefs,writers:{},eventWriters:{}}))
}
export function summary(x){
 const c=x.career
 return {name:x.prefs.driver,finishes:c.cars.reduce((a,v)=>a+v.finishes,0),wins:c.cars.reduce((a,v)=>a+v.wins,0),cups:c.wins.length,records:Object.values(x.scores).reduce((a,r)=>a+r.length,0)}
}
export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function timeTrialSave(doc){
 const scores=Object.fromEntries(Object.entries(doc.scores).filter(([key])=>key.endsWith('-solo')))
 return {...doc,scores}
}
const totals=doc=>[...doc.career.cars.flatMap(p=>[p.wins,p.finishes-p.wins]),doc.career.rFinishes,...doc.career.expertWins]
const tiers=doc=>doc.career.cars.map(c=>c.tier)
export function checkpoint(doc,id){
 return {
  totals:totals(doc),prefs:{...doc.prefs},tiers:tiers(doc),sent:doc.writers[id]?.slice()??empty(),
  eventCounts:{...doc.career.v80.counts},eventSent:{...doc.eventWriters[id]},equipped:doc.career.v80.equipped,
 }
}
function unionBoard(a,b,editedName){
 const scores={}
 for(const key of sortedList([...Object.keys(a),...Object.keys(b)])){
  const remote=a[key]||[],local=b[key]||[],r=remote[0],l=local[0]
  // A post-finish rename targets the exact run that was just synchronized.
  // It must not rename an equal time set earlier or the other mode.
  const renamed=editedName&&l?.name===editedName&&r&&l.date===r.date&&l.time===r.time&&l.model===r.model&&l.tier===r.tier
  scores[key]=best(renamed?[...local,...remote]:[...remote,...local],key.endsWith('-solo'))
 }
 return scores
}
// A device only contributes increments since its last applied checkpoint.
// The cloud keeps each writer's acknowledged counters so a lost HTTP reply,
// an offline restart or two concurrent devices cannot double count a finish.
// Events observed since V8.0 use a sparse per-device vector. A historical
// best, one trophy or an old selected colour is evidence, not a new event.
function mergeCareer80(out,local,id,base){
 const target=out.career.v80,from=local.career.v80
 const remoteSent=out.eventWriters[id]||{}
 const nextSent={...remoteSent}
 const previousCounts=base?.eventCounts??{}
 const previousSent=base?.eventSent??{}
 // A 9.1 client can re-save a profile without optional web-only fields.
 // Restore the known local count and receipt without treating it as new races.
 // Older clients only write counters they know. Keep the local receipts for
 // new trims if an older client was the last writer.
 if(base)for(const key of ['runs.7.1','runs.7.2']){
  if(!target.counts[key]&&from.counts[key]&&previousCounts[key]){
   target.counts[key]=previousCounts[key]
   if(previousSent[key])nextSent[key]=previousSent[key]
  }
 }
 if(base&&!target.counts.ring&&from.counts.ring&&previousCounts.ring){
  target.counts.ring=previousCounts.ring
  if(previousSent.ring)nextSent.ring=previousSent.ring
  if(!target.equipped&&base.equipped?.startsWith('ring-'))target.equipped=base.equipped
 }
 checkedSparseMap(previousCounts,validCounterKey)
 checkedSparseMap(previousSent,validCounterKey)
 if(base)assert((base.eventCounts==null)===(base.eventSent==null))
 for(const [key,localValue] of Object.entries(from.counts)){
  const current=target.counts[key]||0
  if(!base||milestoneFlag(key)){
   target.counts[key]=Math.max(current,localValue)
   continue
  }
  const accrued=(previousSent[key]||0)+Math.max(0,localValue-(previousCounts[key]||0))
  const acknowledged=nextSent[key]||0
  const delta=Math.max(0,accrued-acknowledged)
  if(delta){
   target.counts[key]=current+delta
   nextSent[key]=accrued
  }
 }
 if(Object.keys(nextSent).length)out.eventWriters[id]=nextSent
 for(const [key,value] of Object.entries(from.legacy))target.legacy[key]=Math.max(target.legacy[key]||0,value)
 for(const [key,value] of Object.entries(from.paints))target.paints[key]=(target.paints[key]||0)|value
 if(base&&from.equipped!==(base.equipped||''))target.equipped=from.equipped
}

export function reconcile(remote,local,id,base=null){
 assert(writerKey(id))
 const out=canonical(remote),a=out.career,b=local.career
 const prev=out.writers[id]??empty(),here=totals(local)
 let delta=empty()
 if(base){
  base=normalizeCheckpoint(base)
  assert(checks(base.sent)&&checks(base.totals)&&Array.isArray(base.tiers)&&base.tiers.length===n&&base.prefs)
  const sent=here.map((num,j)=>base.sent[j]+Math.max(0,num-base.totals[j]))
  delta=sent.map((num,j)=>Math.max(0,num-prev[j]))
  if(sent.some(v=>v>0))out.writers[id]=sent.map((v,j)=>Math.max(v,prev[j]))
 }
 for(let i=0;i<n;i++){
  const p=a.cars[i],q=b.cars[i],prior=p.wins
  if(base){
   p.wins+=delta[2*i];p.finishes+=delta[2*i]+delta[2*i+1]
   if(q.tier!==base.tiers[i])p.tier=q.tier
  }else{
   // Two old profiles have no shared history. Keep the higher totals,
   // rather than counting the same races a second time on first binding.
   p.wins=Math.max(p.wins,q.wins);p.finishes=Math.max(p.finishes,q.finishes)
  }
  if(i===civicIndex&&base&&prior<10&&q.wins<10&&p.wins>=10&&!(p.tier===0&&(a.retained?.includes("civic")||regularIds.every(j=>a.expertWins[j]===2))))p.tier=2
  if(upgradeModels.includes(i)&&highestTier(p.wins)>highestTier(prior)&&(!base||highestTier(p.wins)>highestTier(q.wins)))p.tier=highestTier(p.wins)
 }
 a.rFinishes=base?a.rFinishes+delta[n*2]:Math.max(a.rFinishes,b.rFinishes)
 a.expertWins=a.expertWins.map((value,i)=>{
  const added=base?delta[n*2+1+i]:0
  return Math.min(2,Math.max(value+added,b.expertWins[i]))
 })
 a.civicWins=sortedList([...a.civicWins,...b.civicWins])
 if(b.retained?.length)a.retained=sortedList([...(a.retained||[]),...b.retained])
 a.wins=sortedList([...a.wins,...b.wins])
 a.winsByLevel=a.winsByLevel.map((xs,i)=>sortedList([...xs,...b.winsByLevel[i]]))
 const beforeFocus=focusStage(a.v80.counts)
 mergeCareer80(out,local,id,base)
 const nextFocus=focusStage(a.v80.counts)
 if(nextFocus>beforeFocus&&nextFocus>focusStage(b.v80.counts))a.cars[focusIndex].tier=nextFocus
 out.scores=unionBoard(out.scores,local.scores,base&&local.prefs.driver!==base.prefs.driver?local.prefs.driver:null)
 if(base)for(const k of Object.keys(out.prefs)){
  const prior=base.prefs[k]??(k==='paint-7-sport'?2:k==='paint-7-si'?0:undefined)
  if(local.prefs[k]!==prior||remote.prefs[k]===undefined&&k.startsWith('paint-7-'))out.prefs[k]=local.prefs[k]
 }
 return canonical(out)
}
export const bindingKey='cloud-v1'
const journal='cloud-rollback-v1',backup='cloud-backup-v1'
const managed=new Set(['career','champions','driver','model','paint-4-amg','paint-4','separate-paints-v60',...paintSlots.map(p=>p.key)])
function entriesFor(doc){
 return {...doc.prefs,career:doc.career,...doc.scores,'separate-paints-v60':true}
}
const allowed=k=>managed.has(k)||scoreKey(k)
export function recoverJournal(storage=localStorage){
 const old=decode(storage,journal,null)
 if(!old)return
 if(typeof old!=='object'||Array.isArray(old))throw Error('local')
 for(const [k,v] of Object.entries(old)){
  if((k!==bindingKey&&!allowed(k))||(v!==null&&typeof v!=='string'))throw Error('local')
 }
 for(const k of Object.keys(old)){
  if(old[k]==null)storage.removeItem(prefix+k)
  else storage.setItem(prefix+k,old[k])
 }
 storage.removeItem(prefix+journal)
}
export function backupOf(storage=localStorage){
 const b=decode(storage,backup,null)
 if(!b)return null
 return {date:b.date,doc:canonical(b.doc)}
}
export function saveBinding(value,storage=localStorage){
 try{
  if(value)storage.setItem(prefix+bindingKey,JSON.stringify(value))
  else storage.removeItem(prefix+bindingKey)
  globalThis.lastGameWrite=Date.now()
 }catch{throw Error('storage')}
}
export function install(doc,binding,previous=null,storage=localStorage){
 const entries=entriesFor(canonical(doc)),old=Object.create(null)
 for(let i=0;i<storage.length;i++){
  const raw=storage.key(i)
  if(raw?.startsWith(prefix)&&allowed(raw.slice(prefix.length)))old[raw.slice(prefix.length)]=storage.getItem(raw)
 }
 for(const k of Object.keys(entries))if(!(k in old))old[k]=null
 old[bindingKey]=storage.getItem(prefix+bindingKey)
 try{
  if(previous)storage.setItem(prefix+backup,JSON.stringify({doc:previous,date:Date.now()}))
  storage.setItem(prefix+journal,JSON.stringify(old))
  for(const k of Object.keys(old))if(k!==bindingKey&&!(k in entries))storage.removeItem(prefix+k)
  for(const [k,v] of Object.entries(entries))storage.setItem(prefix+k,JSON.stringify(v))
  saveBinding(binding,storage)
  storage.removeItem(prefix+journal)
 }catch{
  try{recoverJournal(storage)}catch{}
  throw Error('storage')
 }
}
export const loadBinding=(storage=localStorage)=>decode(storage,bindingKey,null)
