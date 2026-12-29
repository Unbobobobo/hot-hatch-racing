import {isEnglish,t} from './locale.js'
import {rallyNumber,rallyEdition} from './fleet.js'

// These are display names. The original model and course names remain the
// identifiers used by saved careers, the ranking service and replay lookup.
const courseLabels=[
 ['雷暴海岸','Thunder Coast'],['崎岖峡湾','Rugged Fjord'],['风车群岛','Windmill Isles'],
 ['矿洞急坠','Mine Drop'],['黄金文明','Golden Ruins'],['不夜工厂','Nightshift Works'],
 ['圣托里尼','Santorini'],['田园瀑布','Meadow Falls'],['拦江大坝','River Dam'],
 ['航空基地','Launch Base'],['盘根错节','Urban Tangle'],['海底隧道','Undersea Tunnel'],
 ['努南','HardSouth'],['努北','HardNorth']
]

export function courseName(course){
 const name=courseLabels[course.source-1]
 return name?t(...name):t(course.name)
}

export function courseFormat(course){
 return course.open?t('单程 1 圈','Point to point'):
  t('环线 '+course.laps+' 圈',course.laps+'-lap circuit')
}

const replacements=[
 [/沿山林村落驶过木廊桥/g,'沿山城大道驶过 dami 天桥','passes under the dami skybridge'],
 [/小米桥/g,'dami 桥','dami bridge'],
 [/黑底白金字的 Xiaomi SU7 Ultra 桥牌/g,'dami 桥牌','dami sign'],
 [/\bF1\b/g,'P1','P1'],
 [/\bMINI\b/gi,'NIMI','NIMI'],
 [/\bCooper\b/gi,'Choper','Choper'],
 [/\bM\s+Performance\b/gi,'B Performance','B Performance'],
 [/\bM\s+Power\b/gi,'B Power','B Power'],
 [/\b4MATIC\b/gi,'4fantic','4fantic'],
 [/\bquattro\b/gi,'4uattro','4uattro'],
 [/黑白\s*43|Black & White 43|B&W 43/g,rallyEdition,'Black & White '+rallyNumber],
 [/奥迪|\bAudi\b/gi,'奥北','Aobei'],
 [/奔驰|\bMercedes(?:-Benz)?\b/gi,'梅驰','Meichi'],
 [/宝马|\bBMW\b/gi,'巴矛','Bamao'],
 [/大众|\bVolkswagen\b/gi,'太从','Taicong'],
 [/本田|\bHonda\b/gi,'木田','Mutian'],
 [/福特|\bFord\b/gi,'富德','Fude'],
 [/高尔夫|\bGolf\b/gi,'高夫','Gof'],
 [/思域|\bCivic\b/gi,'斯宇','Sibik'],
 [/福克斯|\bFocus\b/gi,'富可思','Forks'],
 [/纽博格林北环|纽北环线|纽北|\bNordschleife\b/gi,'努北','HardNorth'],
 [/纽博格林\s*GP|纽环 GP|\bNürburgring GP\b/gi,'努南','HardSouth']
]

const hasAlias=new RegExp(['飞驰人生',...replacements.map(([pattern])=>pattern.source)].join('|'),'i')

export function vehicleLabel(value,english=isEnglish()){
 let name=String(value??'')
 if(!hasAlias.test(name))return name
 name=name.replace(/飞驰人生2?/g,english?'Run for Life':'飞奔人生')
 if(name==='赞德福特蓝')return name
 for(const [pattern,zh,en] of replacements)name=name.replace(pattern,english?en:zh)
 return name
}

const trimCode=/(?:\s*[（(](?:8[XY]|[CFGVWZ]\d{2,3})[）)])|\s+\d{2}\s+(?:TFSI|TSI)\b/gi
export function garageName(value){
 const name=vehicleLabel(value).replace(trimCode,'').replace(/\bAMG\s+/g,'')
 return isEnglish()?name.replace(' 三厢',' Sedan').replace('（旧版）',' (original)'):name
}
