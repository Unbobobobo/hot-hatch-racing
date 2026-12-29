import {courseName} from './names.js'
import {isEnglish} from './locale.js'
import {Track,courses} from './track.js'
export {regularCourses} from './track.js'
export const nordId=courses.findIndex(t=>t.source===14)
let preview
const lime='#ffd23c',ink='#0a151e',white='#f6fafc',muted='#a6bfce',cyan='#7beade'
export function nordButton(u,g,x,y,w,h){
 const over=u.hover==='nord',active=g.race.track.source===14
 u.box(x,y,w,h,over?'#2c4953':active?'#203934':'#172b38')
 u.box(x+1,y+8,3,h-16,active?lime:cyan,2)
 u.fit(courseName(courses[nordId]),x+10,y+h*.35,w-20,isEnglish()?12.3:16.8,white,830)
 u.txt('20.832 km',x+9,y+h*.74,u.mobile?10.5:9.3,active?lime:cyan,800)
 if(!u.mobile)u.keycap('N',x+w-27,y+h-23,18,17,muted)
 else u.line([[x+w-20,y+h*.5-5],[x+w-15,y+h*.5],[x+w-20,y+h*.5+5]],cyan,2.2)
 u.hit('nord',x,y,w,h)
}
export function nordDialog(u,g){
 const x=(u.w-494)/2,y=(u.h-330)/2
 const track=g.race.track.source===14?g.race.track:(preview??=new Track(nordId))
 const earned=g.records.v80.counts.ring||0
 u.hits=[]
 u.box(-u.w,-u.h,u.w*3,u.h*3,'#020a11cb')
 u.box(x,y,494,330,u.grad(x,y,x+400,y+210,[[0,'#192f3c'],[1,'#0c1924']]),14)
 u.slash(x+28,y,71,5,lime,.55);u.slash(x+105,y,15,5,white,.55)
 u.bold('特别赛道',x+27,y+31,12.4,lime)
 u.txt(courseName(track),x+26,y+67,28.5,white,860,'left',.09)
 u.txt('20.832 公里   /   完整 1 圈',x+29,y+95,14.6,muted,650)
 u.txt(g.records.focusUnlocked?'Focus已解锁':'Focus挑战   ≤   07:00.000',x+29,y+119,12.6,lime,690)
 u.stars(track,x+29,y+141,12,3)
 u.outline(track,x+290,y+24,130,114)
 u.box(x+439,y+17,36,36,u.hover==='nordClose'?'#385364':'#223744',8)
 for(const sign of [1,-1])u.line([[x+450,y+35-7*sign],[x+464,y+35+7*sign]],white,2)
 u.hit('nordClose',x+434,y+12,46,46)
 u.box(x+26,y+157,442,1,'#344e5b')
 u.txt('完赛称号',x+28,y+182,13.4,muted,680)
 u.txt('已完赛 '+earned+' 次',x+467,y+182,12.8,cyan,670,'right')
 for(const [i,title] of ['赛车迷','万人敌','威震天'].entries()){
  const left=x+28+i*150,unlocked=earned>i
  u.box(left,y+199,138,35,unlocked?'#2d422c':'#1b303e',6)
  u.txt((i+1)+' 次',left+11,y+217,12.6,unlocked?lime:muted,670)
  u.fit(title,left+37,y+217,unlocked?74:95,isEnglish()?12:14.2,unlocked?lime:white,780)
  if(unlocked)u.trophy(left+120,y+217,.68,lime)
 }
 for(const [i,key,title] of [[0,'nordRace','八人赛'],[1,'nordSolo','单人计时']]){
  const left=x+27+226*i
  u.box(left,y+254,214,53,i?(u.hover===key?'#335065':'#243d50'):(u.hover===key?'#ffe88c':lime),7)
  if(!u.mobile)u.keycap(String(i+1),left+15,y+270,22,20,i?white:ink,i?'#ffffff16':'#0a151512')
  u.txt(title,left+106,y+281,18.5,i?white:ink,810,'center',.1)
  u.line([[left+188,y+275],[left+194,y+281],[left+188,y+287]],i?cyan:ink,2.4)
  u.hit(key,left,y+254,214,53)
 }
}
