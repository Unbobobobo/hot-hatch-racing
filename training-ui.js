import {garageName,gearboxLabel} from './specifications.js'
import {instruction,brakingPoint} from './practice.js'
const lime='#ffd23c',white='#fbfcf9',muted='#bbcbd5',cyan='#61ece1',amber='#ffb55a',ink='#0b151e'
export function trainingMenu(ui,g){
 ui.backdrop();ui.audioIcon(g.sound,685,32)
 ui.box(29,19,105,30,ui.hover==='home'?'#354a57':'#172835',6)
 ui.txt('‹  主菜单',81,34,13.1,white,710,'center')
 ui.hit('home',23,13,119,42)
 ui.bold('400 m',30,84,34,lime)
 ui.txt('换挡练习',162,84,26,white,850,'left',.1)
 ui.box(29,123,276,204,'#101d27eb',9)
 ui.fit('自由练习   /   '+gearboxLabel(g.race.me.spec,true),46,146,242,13.3,cyan,730)
 const rows=ui.mobile?[
  ['自','自动起步','松开刹车，观察转速表'],
  ['＋','升挡','转速进入黄色区间时升挡'],
  ['刹','刹车','随时减速，自由练降挡'],
  ['−','降挡','降挡补油或直接冲线']
 ]:[['↑','起步加速','按住油门，观察转速表'],['D','升挡','转速进入黄色区间时升挡'],['S','刹车','随时减速，自由练降挡'],['A','降挡','降挡补油或直接冲线']]
 for(const [i,[key,title,hint]] of rows.entries()){
  const y=177+i*39
  ui.keycap(key,45,y-9,22,20)
  ui.fit(title,76,y+1,54,12.4,white,730)
  ui.fit(hint,134,y+1,165,11.7,muted,570)
 }
 ui.primary(28,358,276,'开始练习')
 ui.box(342,367,348,43,ui.hover==='garage'?'#223745':'#0c1823e8',6)
 ui.fit(garageName(g.race.me.spec.name),355,389,220,15.5,white,730)
 if(!ui.mobile)ui.keycap('G',605,379,21,19)
 ui.txt('车库',640,389,13.2,white,700)
 ui.hit('garage',339,156,354,255)
 ui.box(0,432,720,48,'#0b1117f4')
 ui.txt(ui.mobile?'点车身可进入车库换车':'↑  发车      G  换车      Esc  返回',30,456,13.1,white,650)
 ui.txt(ui.mobile?'手动降挡  ·  只累计练习称号':'只累计练习称号，完赛 1、3、5 次各得一枚',690,456,12.4,muted,620,'right')
}
export function trainingHUD(ui,g){
 const r=g.race,m=r.me,drill=r.drill,braking=m.brake
 const tip=instruction(r)
 const color=tip.includes('降')||tip.includes('脚刹')||braking?amber:lime
 ui.box(15,351,194,111,'#0b1621ee',7)
 ui.txt('转速',28,371,12.2,muted,630)
 ui.bold(Math.round(m.rpm)+' RPM',195,371,14.6,white,'right')
 for(let i=0;i<26;i++){
  const rpm=(i+.5)*8150/26
  const tone=rpm>7530?'#ff6544':rpm>=6300?lime:'#aabdc7'
  ui.slash(29+i*6.41,389,5.55,12,rpm<=m.rpm?tone:rpm>=6300&&rpm<=7530?'#80642a':'#344554',.14)
 }
 ui.txt('升挡',29,420,12.2,muted,670);ui.bold(String(drill.up),82,421,15,lime,'right')
 ui.txt('降挡',114,420,12.2,muted,670);ui.bold(String(drill.down),192,421,15,amber,'right')
 ui.txt('A  降挡     D  升挡     R  重来',28,446,11.9,white,640)
 const progress=Math.min(1,Math.max(0,m.s/r.total))
 ui.box(239,17,242,55,'#0a1621e8',6)
 ui.txt(g.phase==='count'?'一挡起步，按住 ↑':tip,360,36,14.6,color,760,'center')
 ui.box(254,55,212,4,'#394e5b',2)
 ui.box(254+212*brakingPoint/r.total,55,212*(1-brakingPoint/r.total),4,'#9a612a',2)
 if(progress>0)ui.box(254,55,212*progress,4,color,2)
 ui.dot(254+212*progress,57,4,white)
}
export function trainingFinish(ui,g){
 const r=g.race,d=r.drill
 ui.box(0,0,720,480,'#030a149b')
 ui.box(81,43,558,389,'#0d1822f7',12)
 ui.slash(109,43,73,5,lime,.5)
 ui.txt('400 米自由换挡练习',111,79,14.1,muted,670)
 ui.fit(garageName(r.me.spec.name),607,79,218,14.1,white,690,'right')
 ui.txt('练习完成',108,120,31,white,870,'left',.085)
 ui.bold(r.time.toFixed(3)+' s',608,122,30,lime,'right')
 const values=[['升挡次数',d.up],['降挡次数',d.down],['最佳时机升挡',d.up?d.perfect+' / '+d.up:'—']]
 for(const [i,[label,value]] of values.entries()){
  const x=108+i*169
  ui.box(x,156,162,75,'#1a2b37',6)
  ui.txt(label,x+14,175,12.6,muted,670)
  ui.bold(String(value),x+14,208,22,i===1?amber:lime)
 }
 ui.txt('最高挡位  M'+d.peakGear+'       冲线速度  '+Math.round(d.lineSpeed)+' km/h       降挡保护  '+d.refused+' 次',109,254,13.5,white,670)
 const advice=d.refused?'降挡前再多减一点速度，避免触发超转保护。':!d.up?'转速进入黄色区时可按 D 升挡。':d.perfect===d.up?'每次升挡都在黄色区间，换挡节奏很好。':'转速在 6300 至 7530 之间时升挡更顺畅。'
 ui.box(108,278,501,43,'#142e34',6)
 ui.fit(ui.mobile?advice.replace('按 D','点 ＋'):advice,123,300,331,13.1,cyan,650)
 if(d.halfTime)ui.fit('200 米分段  '+d.halfTime.toFixed(3)+' s',595,300,124,12.7,white,710,'right')
 if(g.result?.newTitles?.length)ui.txt('新称号  ·  '+g.result.newTitles.join('、'),358,333,13.5,lime,790,'center')
 ui.primary(107,346,240,'再练一次','primary')
 ui.box(365,347,242,47,ui.hover==='home'?'#304655':'#1d2d39',6)
 ui.txt('返回主菜单',486,370,15,white,720,'center')
 ui.hit('home',365,344,243,54)
}
