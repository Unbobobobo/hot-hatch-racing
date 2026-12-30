import {driveSetup} from './src/driving/driveline.ts'
import {transmission} from './src/driving/transmission.ts'
import {driftSetup} from './src/driving/drift-boost.ts'
import {models,golfIndex,civicIndex,focusIndex,miniIndex,stockPaintId} from './fleet.js'

// The garage slots persist across promotions. A model's index always
// identifies its original family, including in older local race results.
export const milestones=[0,10,20]
export const focusLimit=420
export const focusSources=[9,10,11,12,13]
export const focusWinKey=(tier,source)=>'focus.'+tier+'.'+source
export function focusStage(counts){
 if(!counts?.focusLap)return -1
 for(const tier of [0,1])if(!focusSources.every(source=>counts[focusWinKey(tier,source)]))return tier
 return 2
}
// Equal performance within a trim. The number of races only earns rewards.
export const fixedPerformance=1.10
const engineGains=[1.015,1.015,1.015,1.01,1.01,1.005,1]
export const highestTier=wins=>wins>=milestones[2]?2:wins>=milestones[1]?1:0
export const availableTier=p=>p.miniLocked?-1:p.maxed?2:p.focusTier??(p.civic!=null?(p.civic?2:Number(p.wins>=10)):highestTier(p.wins))
export const tierChoices=p=>{
 if(p.miniLocked)return []
 if(p.maxed)return [0,1,2]
 if(p.civic!=null)return [0,...(p.wins>=10?[1]:[]),...(p.civic?[2]:[])]
 if(p.golfMask!=null)return [0,1,2].filter(tier=>p.golfMask&(1<<tier))
 return [0,1,2].slice(0,availableTier(p)+1)
}

const upgrades=[
 [
  {name:'奥迪 S1',mark:'S1',plate:'IN  S  101',series:'8X',exhaust:'quad'},
  {name:'奥迪 A1 quattro',mark:'A1 quattro',plate:'IN  Q  333',series:'8X 限量版',exhaust:'dual'}
 ],
 [
  {name:'奥迪 S3 Sportback',mark:'S3',plate:'IN  S  326',series:'8Y',exhaust:'quad'},
  {name:'奥迪 RS3 Sportback',mark:'RS3',plate:'IN  RS  3',series:'8Y',exhaust:'oval'}
 ],
 [
  {name:'宝马 M140i',mark:'M140i',plate:'M  MB  140',series:'F20',exhaust:'dual'},
  {name:'宝马 1M',mark:'1M',plate:'M  EB  182',series:'E82',body:'双门轿跑',long:4.380,wide:1.803,tall:1.420,base:2.660,front:.771,hatch:.745,window:1.565,exhaust:'quad'}
 ],
 [
  {name:'宝马 M240i',mark:'M240i',plate:'M  SE  240',series:'G42',tall:1.39,wide:1.838,exhaust:'dual'},
  {name:'宝马 M2',mark:'M2',plate:'M  G  872',series:'G87',body:'双门轿跑',long:4.58,wide:1.887,tall:1.403,base:2.747,front:.849,hatch:.712,window:1.53,exhaust:'quad'}
 ],
 [
  {name:'奔驰 AMG A35',mark:'A35',plate:'S  HA  35',series:'W177',paintSlot:'4-a35',exhaust:'dual'},
  {name:'奔驰 AMG A45 S',mark:'A45 S',plate:'S  HA  45',series:'W177',paintSlot:'4-a45',exhaust:'quad'}
 ],
 [
  {name:'奔驰 AMG CLA35',mark:'CLA35',plate:'S  AE  35',series:'C118',exhaust:'dual'},
  {name:'奔驰 AMG CLA45 S',mark:'CLA45 S',plate:'S  CL  45',series:'C118',paintSlot:'5-cla45',body:'四门轿跑',long:4.693,wide:1.857,tall:1.413,base:2.729,front:.936,hatch:.738,window:1.68,exhaust:'quad'}
 ],
 [
  {name:'大众 Golf GTI',mark:'GTI',plate:'WOB  GT  8',series:'Mk8.5',exhaust:'dual',paintSlot:'6-gti',tall:1.45},
  {name:'大众 Golf R',mark:'R',plate:'WOB  R  8',series:'Mk8.5',exhaust:'quad',paintSlot:'6-r',tall:1.446}
 ],
 [
  {name:'本田 Civic Si',mark:'Civic Si',plate:'CIVIC SI',series:'FE',body:'四门轿车',long:4.674,wide:1.802,tall:1.415,base:2.735,front:.915,hatch:.92,window:1.91,paintSlot:'7-si',exhaust:'dual'},
  {name:'本田 Civic Type R',mark:'Civic Type R',plate:'CIVIC TYPE R',series:'FL5',long:4.595,wide:1.89,tall:1.405,base:2.735,front:.915,hatch:.85,window:1.91,paintSlot:'7',manualOnly:true,performanceTier:2,exhaust:'triple'}
 ],
 [
  {name:'福特 Focus ST',mark:'Focus ST',plate:'K  ST  280',series:'Mk4',exhaust:'dual'},
  {name:'福特 Focus RS',mark:'Focus RS',plate:'K  RS  350',series:'Mk3',exhaust:'dual',long:4.39,wide:1.858,tall:1.473,base:2.648,front:.925,hatch:1.411,window:1.926}
 ],
 [
  {name:'MINI Cooper S',mark:'Cooper S',plate:'NIMI  S',power:1.029},
  {name:'MINI JCW',mark:'JCW',plate:'NIMI  JCW',long:3.879,tall:1.431,power:1.041,exhaust:'centre'}
 ]
]
const catalog=models.map((base,i)=>[base,...(upgrades[i]||[]).map((up,j)=>({
 ...base,...up,tier:j+1,year:null,
 defaultPaint:stockPaintId(i,j+1),
 paintSlot:up.paintSlot??(i+'-tier'+(j+1))
}))].map((spec,tier)=>({...spec,...transmission(i,tier),...driveSetup(i,tier,spec),miniBoost:driftSetup(i,tier,spec.brand)})))
export function variant(model,tier=0){
 return catalog[model][tier]||catalog[model][0]
}

export function progressFor(stored,maxed=stored?.maxed===true,golfMask=stored?.golfMask,focusTier=stored?.focusTier){
 const finishes=Number.isSafeInteger(stored?.finishes)?Math.max(0,stored.finishes):0
 const wins=Number.isSafeInteger(stored?.wins)?Math.min(finishes,Math.max(0,stored.wins)):0
 const selected=Number.isInteger(stored?.tier)?stored.tier:0
 const progress={finishes,wins,tier:0}
 if(maxed)progress.maxed=true
 if(focusTier!=null)progress.focusTier=focusTier
 if(golfMask!=null){
  progress.golfMask=golfMask
  const choices=tierChoices(progress)
  progress.tier=choices.includes(selected)?selected:choices[0]??0
 }else progress.tier=Math.max(0,Math.min(availableTier(progress),selected))
 return progress
}

export function drivingSpec(model,progress){
 const current=progressFor(progress,progress?.maxed===true,model===golfIndex?progress?.golfMask??0:null,model===focusIndex?progress?.focusTier??-1:null)
 if(model===civicIndex){
  current.civic=!!progress?.civic
  current.tier=tierChoices(current).includes(progress?.tier)?progress.tier:0
 }
 const tier=current.tier,spec=variant(model,tier),grade=spec.performanceTier??tier
 const practice=fixedPerformance
 // Preserve each stock car's response. A promotion primarily adds power,
 // with smaller changes to steering and grip to keep the same cornering feel.
 // Each family bonus applies once, independently of tier and race count.
 const base=practice*(spec.baseBonus??1)
 const handling=base*(1+.012*grade)
 const engineGain=engineGains[spec.brand]
 return {...spec,tier,practice,engineGain,steering:base,acceleration:base*(1+.055*grade),
  speed:base*(1+.026*grade),braking:base*(1+.025*grade),
  grip:spec.grip*handling,response:spec.response*handling}
}
