import {activeModels,models,paintOptions,golfIndex,civicIndex,focusIndex,miniIndex,civicSlot} from './fleet.js'
import {variant,highestTier,focusWinKey,focusSources} from './progression.js'
import {courses,regularCourses,originalPaintCourses,paintCourses} from './track.js'

const brandNames=['奥迪','宝马','奔驰','大众 Golf','本田 Civic','福特 Focus','NIMI']
const brandTitles=['环环相扣','蓝天白云','三叉星辉','Das Auto','破本田','蓝色椭圆','弯心见']
const collectorTitles=['奥迪车主','宝马车主','奔驰车主','有点肝哦','只玩推头','福特车主','NIMI 车主']
// The v5 save has used 7.0 for Type R since 7.0. Sport and Si take new keys.
export const variantKey=(i,t=0)=>i+'.'+(i===civicIndex?civicSlot(t):t)
const variants=models.flatMap((m,i)=>[0,1,2].map(t=>({
 model:i,tier:t,brand:m.brand,key:variantKey(i,t),stock:variant(i,t).defaultPaint,
 colors:paintOptions(i,t),slot:'paint-'+(variant(i,t).paintSlot??(i===4?'4-a180':i))
})))
const byKey=new Map(variants.map(v=>[v.key,v]))
const activeVariants=variants.filter(v=>activeModels.includes(v.model))
export const validVariantKey=key=>byKey.has(key)
export const finishKey=(model,tier=0)=>'runs.'+variantKey(model,tier)
export const raceKey=(track,level)=>'win.'+track.source+'.'+level
const thresholds=[1,5,20]
const numberTitles=name=>thresholds.map((_,i)=>name+(i+1))
// Milestones, not event counters. Their merge operation is max, even if
// two devices independently earn a title before either one synchronizes.
export const worldMilestones=[
 ['worldEntry','初登榜单','首次登上世界排名',Infinity],
 ['world10','崭露头角','任一赛道世界排名进入前 10',10],
 ['world3','登上领奖台','任一赛道世界排名进入前 3',3],
 ['world1','世界之巅','任一赛道世界排名第 1',1],
]
export const worldFlag=key=>worldMilestones.some(([k])=>k===key)
export const ringKey='ring'
const focusFlags=new Set(['focusLap','legacyPaintAll','legacyCivicPaint',...focusSources.flatMap(id=>[focusWinKey(0,id),focusWinKey(1,id)])])
export const milestoneFlag=key=>focusFlags.has(key)||worldFlag(key)
const fixed=[
 ['clean','操控之神','无碰撞完赛','驾驶'],
 ['cleanWin','了然于胸','无碰撞夺冠','驾驶'],
 ['noBoost','让你一步','全程不用氮气完赛','驾驶'],
 ['noBoostWin','不中用啊','全程不用氮气夺冠','驾驶'],
 ['contacts','马路杀手','撞击其他车辆','驾驶'],
 ['full','只玩大的','一局只用满槽喷射，至少 3 次','驾驶'],
 ['partial','只玩小的','一局只短喷，二段 4 次、三段 6 次、四段 8 次','驾驶'],
 ['noHand','抓地更稳','不用手刹完赛','驾驶'],
 ['noFoot','漂移更帅','不用脚刹完赛','驾驶'],
 ['manual','只玩手动','手动挡完赛','驾驶'],
 ['speed','火箭发射','单场车速突破 300 km/h','驾驶'],
 ['jumps','跳跳乐','飞跃跳台','驾驶'],
 ['pb','精益求精','刷新个人赛道总用时纪录','生涯'],
 ['settings',['会玩游戏','准备就绪','你有病啊开20次设置'],'打开设置','生涯'],
 ['last',['头号输家','你假赛吧？'],'对战获得最后一名','生涯',[1,10]],
 ['mute',['小心老板'],'全程静音完赛','生涯',[1]],
 ['practice','偷偷卷','完成 400 米换挡练习','生涯',[1,3,5]],
 ...worldMilestones.map(([k,name,description])=>[k,[name],description,'挑战',[1]])
]
const keys=new Set([...focusFlags,...fixed.map(row=>row[0])])
keys.add(ringKey)
for(const v of variants)keys.add(finishKey(v.model,v.tier))
for(const track of courses){
 keys.add('oldwin.'+track.source)
 for(let level=0;level<4;level++)keys.add(raceKey(track,level))
}
export const validCounterKey=key=>keys.has(key)
const definitions=[]
function define(group,names,description,category,goals=thresholds){
 const labels=typeof names==='string'?numberTitles(names):names
 for(const [index,target] of goals.entries()){
  const stage=index+1
  definitions.push({group,id:group+'-'+stage,name:labels[index],description,category,stage,target})
 }
}
for(const d of fixed)define(...d)
define('finishes',['会拧钥匙','该换胎了','疯了吗你这家伙这能玩20把？'],'累计完赛','生涯')
for(const [brand,name] of brandNames.entries()){
 define('brand'+brand,[brandTitles[brand]],'驾驶'+name+'系完赛','生涯',[40])
 define('paint'+brand,[collectorTitles[brand]],'集齐'+name+'现役车型的车色和限定涂装','收藏',[activeVariants.filter(v=>v.brand===brand).length])
}
define('paintAll',['懂车肝帝'],'集齐所有现役车型的车色和限定涂装','收藏',[activeVariants.length])
define('king',['王者之姿'],'在每条现役常规赛道赢下新手、标准与高手','挑战',[regularCourses.length*3])
define('once',['有点东西'],'每条常规赛道至少夺冠 1 次','挑战',[regularCourses.length])
define('twice',['有点实力'],'每条常规赛道至少夺冠 2 次','挑战',[regularCourses.length])
define('ring',['赛车迷','万人敌','威震天'],'纽博格林北环完整跑完','挑战',[1,2,3])
const titleIds=new Set(definitions.map(row=>row.id))
export const validTitleId=id=>titleIds.has(id)
export function normalizeV80(raw){
 const normalized={counts:{},legacy:{},paints:{},equipped:validTitleId(raw?.equipped)?raw.equipped:''}
 for(const field of ['counts','legacy','paints']){
  for(const [key,value] of Object.entries(raw?.[field]||{})){
   if(!Number.isSafeInteger(value)||value<1||value>1e9)continue
   if(field==='paints'){
    const v=byKey.get(key)
    if(!v)continue
    const mask=v.colors.reduce((bits,c)=>bits|(1<<c),0)
    if(value&mask)normalized.paints[key]=value&mask
   }else if(validCounterKey(key))normalized[field][key]=value
  }
 }
 return normalized
}
function rememberColor(data,v,paint){
 if(v?.colors.includes(paint)&&paint!==v.stock)data.paints[v.key]=(data.paints[v.key]||0)|(1<<paint)
}
// Pre-8.0 scores retain only the fastest finish per nickname and difficulty.
// Use those as lower bounds, and preserve the player's previously selected paint.
export function legacyV80(career={},scores={},prefs={}){
 const data=normalizeV80()
 for(const v of variants){
  let paint=prefs[v.slot]
  if(v.model===4&&paint==null){
   const shared=v.tier?(prefs['paint-4-amg']??prefs['paint-4']):prefs['paint-4']
   paint=v.tier&&shared===4?v.stock:shared
  }
  rememberColor(data,v,paint)
 }
 const seen=new Set()
 for(const rows of Object.values(scores)){
  if(!Array.isArray(rows))continue
  for(const row of rows){
   if(!row||row.kind!=='total'||!(row.time>0)||!Number.isFinite(row.date))continue
   const v=byKey.get(variantKey(row.model,row.model===civicIndex?2:row.tier??0))
   if(!v)continue
   rememberColor(data,v,row.paint)
   const id=v.key+'-'+row.date+'-'+row.time
   if(seen.has(id))continue
   seen.add(id)
   const key=finishKey(v.model,v.tier)
   data.legacy[key]=(data.legacy[key]||0)+1
   if(row.manual)data.legacy.manual=(data.legacy.manual||0)+1
  }
 }
 for(const [index,t] of courses.entries()){
  let confirmed=0
  for(let level=0;level<3;level++){
   const medal=Number(!!career.winsByLevel?.[level]?.includes(t.name))
   const victories=level===2?Math.max(medal,Math.min(2,Number(career.expertWins?.[index])||0)):medal
   if(victories)data.legacy[raceKey(t,level)]=victories
   confirmed+=victories
  }
  if(!confirmed&&career.wins?.includes(t.name))data.legacy['oldwin.'+t.source]=1
 }
 // A single-model series and Golf R have exact historical counters.
 for(const [model,tier,value] of [[civicIndex,2,career.cars?.[civicIndex]?.finishes],[golfIndex,2,career.rFinishes]]){
  const k=finishKey(model,tier)
  if(value>0)data.legacy[k]=Math.max(data.legacy[k]||0,value)
 }
 return normalizeV80(data)
}
export const countOf=(state,key)=>(state.counts[key]||0)+(state.legacy[key]||0)
export function addCount(state,key,n=1){
 if(!validCounterKey(key)||!Number.isSafeInteger(n)||n<=0)return
 state.counts[key]=Math.min(1e9,(state.counts[key]||0)+n)
}
export function winCount(state,track,level){
 if(!track)return 0
 if(level!=null)return countOf(state,raceKey(track,level))
 let sum=countOf(state,'oldwin.'+track.source)
 for(let i=0;i<4;i++)sum+=countOf(state,raceKey(track,i))
 return sum
}
// Freeze awards earned on the ten- and eleven-course releases at import.
// No new medals are invented, and missing old awards require the full grid.
export const previousCourseCount=10,pre90CourseCount=11
export function previousAwards(expertWins,civicWins,state,size=previousCourseCount){
 const previousCourses=courses.slice(0,size),earned=[]
 if(previousCourses.length!==size)return earned
 if(previousCourses.every((t,i)=>expertWins[i]===2)){
  earned.push('civic')
  if(previousCourses.every(t=>civicWins.includes(t.name)))earned.push('civicPaint')
 }
 if(state){
  if(previousCourses.every(t=>winCount(state,t)>=1))earned.push('once')
  if(previousCourses.every(t=>winCount(state,t)>=2))earned.push('twice')
  if(previousCourses.every(t=>[0,1,2].every(level=>winCount(state,t,level))))earned.push('king')
 }
 return earned.sort()
}
export function allDifficultyProgress(state){
 let won=0
 for(const course of regularCourses)for(let level=0;level<3;level++)if(winCount(state,course,level)>0)won++
 return {won,total:regularCourses.length*3}
}
export function colorState(state,model,tier=0,all=false){
 const v=byKey.get(variantKey(model,tier))
 if(!v)return {colors:[],available:[],finishes:0,unlocked:0,total:0}
 const finishes=countOf(state,finishKey(model,tier))
 const mask=state.paints[v.key]||0
 const retained=v.colors.filter(c=>c!==v.stock&&(mask&(1<<c)))
 const remaining=v.colors.filter(c=>c!==v.stock&&!retained.includes(c))
 const colors=[v.stock,...retained,...remaining]
 const available=all?colors:colors.slice(0,1+retained.length+finishes*2)
 return {colors,available,finishes,unlocked:available.length,total:colors.length}
}
// Preserve the previously earned all-colours award when a new family is
// added. All old models, wraps and swatches need actual completion evidence.
export function preserveCollection(data,cars,levels,rFinishes,civicPaint){
 if(!civicPaint||rFinishes<10||!levels?.every(names=>originalPaintCourses.every(t=>names.includes(t.name))))return
 if(variants.filter(v=>v.model<focusIndex&&(v.model!==civicIndex||v.tier===2)).every(v=>{
  if(v.model<golfIndex&&highestTier(cars?.[v.model]?.wins??0)<v.tier)return false
  const p=colorState(data,v.model,v.tier)
  return p.unlocked===p.total
 }))data.counts.legacyPaintAll=1
}
// A V9 garage had only the Type R. Evaluate that older collection once,
// before adding the Sport and Si, without granting colours on either new car.
export function preserveHonda(b){
 if(!b.civicPaint)return
 const complete=v=>ownsVariant(b,v)&&colorState(b.v80,v.model,v.tier).unlocked===v.colors.length
 const old=variants.filter(v=>v.model<miniIndex&&(v.model!==civicIndex||v.tier===2))
 if(complete(old.find(v=>v.model===civicIndex)))b.v80.counts.legacyCivicPaint=1
 if(old.every(complete))b.v80.counts.legacyPaintAll=1
}
function ownsVariant(b,v,hasCupWrap=b.paintWins===paintCourses.length){
 if(v.model===focusIndex)return b.focusPaint&&b.focusTier>=v.tier
 if(v.model===civicIndex)return b.civicPaint&&(v.tier!==1||b.progress[civicIndex].wins>=10)
 if(v.model===golfIndex)return !!(b.golfMask&(1<<v.tier))&&b.rFinishes>=10
 return highestTier(b.progress[v.model].wins)>=v.tier&&hasCupWrap
}
export function preservePreMiniCollection(b,originalWins=b.paintWins){
 if(variants.filter(v=>v.model<miniIndex).every(v=>ownsVariant(b,v,originalWins===originalPaintCourses.length)&&colorState(b.v80,v.model,v.tier).unlocked===v.colors.length)){
  b.v80.counts.legacyPaintAll=1
 }
}
export function rowsFor(b){
 const values={}
 for(const [key] of fixed)values[key]=countOf(b.v80,key)
 values.finishes=0
 for(let brand=0;brand<brandNames.length;brand++){
  const finishes=models.reduce((n,m,i)=>n+(m.brand===brand?b.progress[i].finishes:0),0)
  values['brand'+brand]=finishes
  values.finishes+=finishes
  values['paint'+brand]=0
 }
 values.paintAll=0
 for(const v of activeVariants){
  if(!ownsVariant(b,v))continue
  const p=colorState(b.v80,v.model,v.tier)
  if(p.unlocked===p.total){values['paint'+v.brand]++;values.paintAll++}
 }
 values.king=allDifficultyProgress(b.v80).won
 values.once=regularCourses.filter(t=>winCount(b.v80,t)>0).length
 values.twice=regularCourses.filter(t=>winCount(b.v80,t)>1).length
 values.ring=countOf(b.v80,ringKey)
 return definitions.map(d=>{
  const value=values[d.group],unlocked=value>=d.target||!!b.retained?.includes(d.group)||(d.group==='paint4'&&!!b.v80.counts.legacyCivicPaint)||(d.group==='paintAll'&&!!b.v80.counts.legacyPaintAll)
  return {...d,value,unlocked,equipped:unlocked&&b.v80.equipped===d.id}
 })
}
export function finishCounters(state,r){
 const fields=r.telemetry||{}
 const victory=!r.track.solo&&r.rank===1
 const noBoost=r.me.chargesUsed===0&&!fields.fullBoosts&&!fields.partialBoosts
 const solo=r.track.solo
 const clean=fields.collided===false&&!fields.carContacts
 const partialGoal=r.me.spec.brand===5?8:[2,4].includes(r.me.spec.brand)?6:4
 const conditions={
  clean,cleanWin:clean&&victory,noBoost,noBoostWin:noBoost&&victory,
  full:fields.fullBoosts>=3&&!fields.partialBoosts,
  partial:fields.partialBoosts>=partialGoal&&!fields.fullBoosts,
  noHand:fields.usedHandbrake===false,noFoot:fields.usedFootbrake===false,
  manual:r.manual,last:!solo&&r.cars?.length>1&&r.rank===r.cars.length,mute:fields.mutedAll
 }
 for(const [k,ok] of Object.entries(conditions))if(ok)addCount(state,k)
 const track=courses.find(t=>t.name===r.track.name)
 if(victory&&track)addCount(state,raceKey(track,r.level))
 addCount(state,finishKey(r.model,r.me.spec.tier))
 if(track?.source===14&&!r.track.practice&&r.me?.finish)addCount(state,ringKey)
}
export const titleCategories=['驾驶','生涯','收藏','挑战']
export function titleLayout(rows,category=0){
 const groups=new Map()
 for(const row of rows){
  if(row.category!==titleCategories[category])continue
  if(!groups.has(row.group))groups.set(row.group,[])
  groups.get(row.group).push(row)
 }
 const pages=Math.max(1,Math.ceil(groups.size/4))
 return {groups:[...groups.values()],pages,perPage:Math.ceil(groups.size/pages)}
}
