import {miniIndex,stockPaintId} from './fleet.js'

// 9.1 strictly validates known achievement counters and equipped titles.
// Keep newer data in an optional section of the same encrypted save so an
// unchanged desktop client can still read, play and merge its own career.
const ringTitle=id=>/^ring-[123]$/.test(id)
const writer=id=>/^[0-9A-HJKMNP-TV-Z]{24}$/.test(id)
const miniPrefs=['paint-'+miniIndex,...[1,2].map(t=>`paint-${miniIndex}-tier${t}`)]
const miniRuns=[0,1,2].map(t=>`runs.${miniIndex}.${t}`)
// Continue serving the old save format until there is MINI data for an old
// client to lose. A newer envelope makes old writers stop before changing it.
function legacyFormat(doc){
 if(doc?.v!==6)return doc
 const mini=doc.career.cars[miniIndex],progress=doc.career.v80,offset=miniIndex*2
 const hasMini=mini.finishes||mini.wins||mini.tier||doc.prefs.model===miniIndex||
  miniPrefs.some((key,tier)=>doc.prefs[key]!==stockPaintId(miniIndex,tier))||
  miniRuns.some((key,tier)=>progress.counts[key]||progress.legacy[key]||progress.paints[`${miniIndex}.${tier}`])||
  ['brand6-1','paint6-1'].includes(progress.equipped)||
  Object.values(doc.scores).some(rows=>rows.some(row=>row.model===miniIndex))||
  Object.values(doc.writers).some(receipt=>receipt[offset]||receipt[offset+1])
 if(hasMini)return doc
 const out=JSON.parse(JSON.stringify(doc))
 out.v=5;out.career.cars.splice(miniIndex,1)
 for(const key of miniPrefs)delete out.prefs[key]
 for(const receipt of Object.values(out.writers))receipt.splice(offset,2)
 return out
}
function saveRing(doc){
 const state=doc?.career?.v80
 if(doc?.v!==5||!state?.counts?.ring)return doc
 const out=JSON.parse(JSON.stringify(doc)),v=out.career.v80
 const extra={finishes:v.counts.ring,receipts:{}}
 delete v.counts.ring
 if(ringTitle(v.equipped)){extra.equipped=v.equipped;v.equipped=''}
 for(const [id,events] of Object.entries(out.eventWriters)){
  if(events.ring){extra.receipts[id]=events.ring;delete events.ring}
  if(!Object.keys(events).length)delete out.eventWriters[id]
 }
 out.nord92=extra
 return out
}
function loadRing(doc){
 if(doc?.v!==5||!Object.hasOwn(doc,'nord92'))return doc
 const out=JSON.parse(JSON.stringify(doc)),extra=out.nord92,v=out.career?.v80
 delete out.nord92
 if(!v?.counts||!extra?.receipts||Array.isArray(extra.receipts)||typeof extra.receipts!=='object'||
   !Number.isSafeInteger(extra.finishes)||extra.finishes<1||extra.finishes>1e9||!out.eventWriters)throw Error('invalid')
 v.counts.ring=extra.finishes
 if(extra.equipped){
  if(!ringTitle(extra.equipped)||Number(extra.equipped.slice(-1))>extra.finishes)throw Error('invalid')
  v.equipped=extra.equipped
 }
 for(const [id,count] of Object.entries(extra.receipts)){
  if(!writer(id)||!Number.isSafeInteger(count)||count<1||count>extra.finishes)throw Error('invalid')
  ;(out.eventWriters[id]??={}).ring=count
 }
 return out
}

// Older v5 clients only understand one Honda. Their view always keeps the
// historical Type R slot. New paints and per-device increments travel inside
// the existing encrypted envelope. Never copy unvalidated extension keys.
const trimEvents=['runs.7.1','runs.7.2','legacyCivicPaint']
const trimPaints=['7.1','7.2']
const trimPrefs=['paint-7-sport','paint-7-si']
function extract(obj,keys){
 const picked={}
 for(const k of keys)if(Object.hasOwn(obj,k)){picked[k]=obj[k];delete obj[k]}
 return picked
}
export function toWire(doc){
 doc=legacyFormat(doc)
 if(doc?.v!==5||!doc.career?.v80||!Object.hasOwn(doc.prefs,'paint-7-sport'))return saveRing(doc)
 const out=JSON.parse(JSON.stringify(doc)),v=out.career.v80,car=out.career.cars[7]
 const extra={slot:car.tier,prefs:extract(out.prefs,trimPrefs),paints:extract(v.paints,trimPaints),
  counts:extract(v.counts,trimEvents),legacy:extract(v.legacy,trimEvents),receipts:{}}
 car.tier=0
 for(const [id,events] of Object.entries(out.eventWriters)){
  const found=extract(events,trimEvents)
  if(Object.keys(found).length)extra.receipts[id]=found
  if(!Object.keys(events).length)delete out.eventWriters[id]
 }
 out.civic100=extra
 return saveRing(out)
}
function restore(target,map,keys){
 if(!map||Array.isArray(map)||typeof map!=='object')throw Error('invalid')
 for(const [k,n] of Object.entries(map)){
  if(!keys.includes(k)||!Number.isSafeInteger(n)||n<0||n>1e9)throw Error('invalid')
  target[k]=n
 }
}
export function fromWire(doc){
 const base=loadRing(doc)
 if(base?.v!==5||!Object.hasOwn(base,'civic100'))return base
 const out=JSON.parse(JSON.stringify(base)),e=out.civic100,v=out.career?.v80
 delete out.civic100
 if(!v||!out.career.cars?.[7]||!out.prefs||!out.eventWriters||![0,1,2].includes(e?.slot)||
    !e.receipts||typeof e.receipts!=='object'||Array.isArray(e.receipts))throw Error('invalid')
 out.career.cars[7].tier=e.slot
 restore(out.prefs,e.prefs,trimPrefs)
 restore(v.paints,e.paints,trimPaints)
 restore(v.counts,e.counts,trimEvents)
 restore(v.legacy,e.legacy,trimEvents)
 for(const [id,events] of Object.entries(e.receipts)){
  if(!writer(id))throw Error('invalid')
  restore(out.eventWriters[id]??={},events,trimEvents)
 }
 return out
}
