const known=new WeakMap()

// This fingerprint describes the submitted layout. Layout revisions start
// a new table. A street tune of the same drawing can carry its original key.
export function layoutKey(t){
 const variant=t.width||t.widthStops||t.crossings?.some(x=>x.upper==='flat')?
  JSON.stringify([t.width||0,t.widthStops||[],t.crossings?.filter(x=>x.upper==='flat')||[]]):''
 const cached=known.get(t.points)
 if(cached&&cached.variant===variant&&cached.open===!!t.open&&cached.shortcuts===t.shortcuts&&
  cached.cuts===t.manualCuts&&cached.jumps===t.jumps)return cached.key
 let n=2166136261
 for(const ch of JSON.stringify([!!t.open,t.points,t.shortcuts||[],t.manualCuts||[],t.jumps||[]])+variant){
  n=Math.imul(n^ch.charCodeAt(0),16777619)
 }
 const key='times-'+(n>>>0).toString(36)
 known.set(t.points,{key,variant,open:!!t.open,shortcuts:t.shortcuts,cuts:t.manualCuts,jumps:t.jumps})
 return key
}
