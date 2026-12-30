import {golfIndex,civicIndex,focusIndex,miniIndex} from './src/driving/catalog.ts'
export {golfIndex,civicIndex,focusIndex,miniIndex}
// A finish belongs to the individual model. Keep its original save id: in
// earlier garages some stock colours used an ordinary swatch, others id 11.
// This preserves the unlock order, previous selections and collected totals.
export const palette=[['绯红色',0xc73442],['海湾蓝',0x1366c1],['冰川白',0xe9eef2],['石墨灰',0x434b54],['银灰色',0x9ca6b0],['松石绿',0x1c8279],['日曜黄',0xe3a729],['曜石黑',0x11151a],['浅沙金',0xc5a676],['米白色',0xf4ebd6]]
export const special=palette.length,factory=special+1
export const rallyNumber='86'
export const rallyEdition='黑白 '+rallyNumber
const finish=(id,name,rgb,accent)=>({id,swatch:[name,rgb,accent]})
const signatures=[
 [finish(0,'探戈红',0xd92028),finish(factory,'黑黄双色',0xf4bd19,0x101418),finish(factory,'熔岩橙',0xe86819)],
 [finish(5,'哥特蓝绿',0x12685e),finish(factory,'天际蓝',0x127fc8),finish(factory,'竞速绿',0x11b442)],
 [finish(8,'香槟金',0xd6ba8a),finish(7,'灰棕色',0x665d58),finish(factory,'瓦伦西亚橙',0xd9511b)],
 [finish(1,'宝石青',0x151e21),finish(1,'闪电紫',0x613782),finish(1,'赞德福特蓝',0x9ec4dc)],
 [finish(6,'亮黄色',0xffce12),finish(4,'山岳灰',0x939ba4),finish(factory,'绿黑双色',0x5bb32b,0x15171b)],
 [finish(0,'锆石红',0x982236),finish(factory,'钢蓝色',0x375e79),finish(2,'钻石白',0xf4f6fc)],
 [finish(2,'纯白色',0xffffff),finish(0,'王者红',0xbc0e29),finish(1,'青金石蓝',0x193cb5)],
 [finish(2,'音速灰',0x879da3),finish(0,'烈焰红',0xf44028),finish(2,'冠军白',0xf7f7ef)],
 [finish(1,'深海蓝',0x195593),finish(1,'电光橙',0xff9616),finish(1,'氮光蓝',0x249ee8)],
 [finish(5,'海盐绿',0x86ad9c),finish(5,'英伦绿',0x205347),finish(0,'辣椒红',0xce262b)]
]
export const stockPaintId=(i,tier=0)=>signatures[i]?.[tier]?.id
export const factoryFor=(i,tier=0)=>stockPaintId(i,tier)===factory?signatures[i][tier].swatch:null
// The shape index addresses stampings and lamps. The catalog order is independent.
export const models=[
 {name:'奥迪 A1',mark:'A1',year:2018,series:'8X 改款',body:'三门掀背',brand:0,shape:5,long:3.973,wide:1.740,tall:1.416,base:2.469,front:.806,hatch:1.195,window:1.747,edition:'Ego',raceColor:0xf30612,power:1.059,grip:.988,response:1.025},
 {name:'奥迪 A3 Sportback',mark:'A3',year:2026,series:'8Y 改款',body:'五门掀背',brand:0,shape:0,long:4.354,wide:1.815,tall:1.458,base:2.63,front:.893,hatch:1.34,window:1.958,edition:'飞奔人生',raceColor:0xeaece9,power:1.072,grip:1,response:1},
 {name:'宝马 125i',mark:'125i',year:2018,series:'F20',body:'五门掀背',brand:1,shape:1,long:4.341,wide:1.765,tall:1.458,base:2.69,front:.737,hatch:1.416,window:1.951,edition:'B Performance',raceColor:0xf3f4f3,power:1,grip:1.086,response:1.129},
 {name:'宝马 225i',mark:'225i',year:null,series:'G42',body:'双门轿跑',brand:1,shape:3,long:4.537,wide:1.838,tall:1.39,base:2.741,front:.853,hatch:.71,window:1.54,edition:'B Power',raceColor:0x141a25,power:1.014,grip:1.071,response:1.103},
 {name:'奔驰 A200',mark:'A200',year:2026,series:'W177',body:'五门掀背',brand:2,shape:4,long:4.428,wide:1.796,tall:1.423,base:2.729,front:.914,hatch:1.274,window:1.931,edition:'4fantic',raceColor:0xb4b8bd,power:1.031,grip:1.043,response:1.055},
 {name:'奔驰 CLA200',mark:'CLA200',year:null,series:'C118',body:'四门轿跑',brand:2,shape:2,long:4.688,wide:1.83,tall:1.439,base:2.729,front:.937,hatch:.738,window:1.68,edition:'P1 安全车',raceColor:0x004439,power:1.042,grip:1.034,response:1.044},
 {name:'大众 Golf R-Line',mark:'R-Line',year:null,series:'Mk8.5',body:'五门掀背',brand:3,shape:6,plate:'WOB  RL  85',exhaust:'trim',long:4.29,wide:1.789,tall:1.46,base:2.63,front:.877,hatch:1.547,window:1.961,edition:'房车蓝白',raceColor:0xe9eef2,power:1.037,grip:1.043,response:1.071,baseBonus:1.01},
 {name:'本田 Civic Sport',mark:'Civic Sport',year:null,series:'FL',body:'五门掀背',brand:4,shape:7,plate:'CIVIC SPORT',exhaust:'single',long:4.55,wide:1.802,tall:1.415,base:2.735,front:.915,hatch:.85,window:1.91,paintSlot:'7-sport',edition:'Civic TCR',raceColor:0xf7f8f6,power:1.037,grip:1.043,response:1.071,baseBonus:1.02},
 {name:'福特 Focus',mark:'Focus',year:null,series:'Mk4',body:'五门掀背',brand:5,shape:8,plate:'K  FO  150',exhaust:'single',long:4.382,wide:1.825,tall:1.465,base:2.7,front:.909,hatch:1.344,window:1.907,edition:rallyEdition,raceColor:0x121419,power:1.046,grip:1.051,response:1.081,baseBonus:1.01},
 {name:'MINI Cooper C',mark:'Cooper C',year:null,series:'F66',body:'三门掀背',brand:6,shape:9,plate:'NIMI  C',long:3.876,wide:1.744,tall:1.432,base:2.495,front:.778,hatch:1.223,window:1.666,edition:'红顶格旗',raceColor:0xe9ecec,power:1.014,grip:1.025,response:1.041}
].map((m,i)=>({...m,defaultPaint:stockPaintId(i)}))

// Keep the original identities for historical results and cloud progress.
export const activeModels=Object.freeze([4,2,1,miniIndex,golfIndex,focusIndex,civicIndex])
export const upgradeModels=Object.freeze([4,2,1,miniIndex])
export const traits=['加速见长','操控见长','动力与操控均衡','灵活过弯','高速入弯注意推头','转向轻快 · 出弯灵活','收油快转 · 连续短弯']
// Type R occupied the only Honda slot through 9.3. Keep that persistent identity.
export const civicSlot=tier=>[1,2,0][tier]??0
export const civicTier=slot=>[2,0,1][slot]??0
export const standardName=name=>String(name??'').replace(/(三门|五门|四门)?两厢/g,'').replace(/\s*三厢/g,'').replace('1.4 TFSI','').replace(/高尔夫/g,'Golf').replace(/思域/g,'Civic').replace(/福克斯/g,'Focus').replace(/(CLA|A) (180|200|35|45)/g,'$1$2').trim()
const standardIds=palette.map((_,p)=>p)
export const paintOptions=(i,tier=0)=>factoryFor(i,tier)?[...standardIds,factory]:standardIds
export const validPaint=(i,p,tier=0,unlocked=false)=>Number.isInteger(p)&&(
 (p>=0&&p<special)||p===special&&unlocked||p===factory&&!!factoryFor(i,tier))
const swatch=(i,p,tier)=>p===stockPaintId(i,tier)?signatures[i][tier].swatch:palette[p]
export const paintName=(i,p,tier=0)=>p===special?models[i].edition:swatch(i,p,tier)[0]
export const paintColor=(i,p,tier=0)=>p===special?models[i].raceColor:swatch(i,p,tier)[1]
export const golfPaintAward=models[golfIndex].edition+'涂装'
export const startPos=row=>({s:-5.5-Math.floor(row/2)*8.5-(row%2)*3.35,d:(row%2?1:-1)*2.4})
export const difficulties=['新手','标准','高手','专家']
