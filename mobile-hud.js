import {courseFormat} from './names.js'
import {reference,garageName,gearboxLabel,gearboxChoices,manualOnlyLabel} from './specifications.js'
import {regularCourses,nordButton,nordDialog} from './nord-menu.js'
import {phoneFace} from './instruments.js'
import {clamp,courses,regularIds} from './track.js'
import {lapsTime,nitroSegments,nitroReady,fullBoostTime,difficulties} from './race.js'
import {navigatorMap} from './pilot-map.js'
import {canBoost,canCoast,shiftDirection} from './controls.js'
import {instruction,brakingPoint} from './practice.js'
import {targetTime} from './achievements.js'
import {civicIndex,focusIndex,golfIndex,special,models,paintColor,factory,factoryFor} from './fleet.js'
import {variant,tierChoices,milestones} from './progression.js'
import {paintCourses} from './records.js'
const lime='#ffd23c',white='#f7fafb',dim='#beccd4',ink='#0b171e',cyan='#62f1e4',orange='#ffb485',panel='#0a1722e6'
export function gearIcon(u,x,y,s=1){
 const c=u.c
 c.save();c.translate(x,y);c.scale(s,s)
 u.box(-20,-19,40,38,u.hover==='settings'?'#324653':'#101d29ea',7)
 for(let i=0;i<8;i++){c.rotate(Math.PI/4);u.box(-2.1,-11,4.2,5,white,1)}
 u.dot(0,0,8.8,white);u.dot(0,0,4.1,ink)
 c.restore();u.hit('settings',x-22*s,y-21*s,44*s,42*s)
}
function prompt(u,x,y,text,col=lime,w=218){
 u.slash(x-w/2,y-16,w,32,'#06131eeb',.22)
 u.fit(text,x,y+1,w-20,15.8,col,790,'center')
}
function gauge(u,r,cx,cy,w){
 const c=u.c,m=r.me,shifting=r.manual&&m.gear<m.spec.gearCount&&m.rpm>6860
 const news=m.nitro>0,accent=shifting?'#ff9d67':news?cyan:lime
 const small=w<700,sz=small?.89:1
 c.save();c.translate(cx,cy);c.scale(sz,sz)
 phoneFace(u,r)
 if(!r.track.practice){
  const n=nitroSegments(m),ready=nitroReady(m),usable=canBoost(r)
  const val=m.charge+(news?m.nitro/fullBoostTime(m):0)
  const gap=4,span=(125-(n-1)*gap)/n
  for(let i=0;i<n;i++){
   const x=-62.5+(span+gap)*i,f=clamp(val*n-i,0,1)
   u.box(x,22,span,8,'#364955',2)
   if(f>0)u.box(x,22,Math.max(1,span*f),8,news||usable&&i<ready?cyan:'#76adbe',2)
  }
 }else u.txt('升 '+r.drill.up+'    /    降 '+r.drill.down,0,25,13,accent,730,'center')
 c.restore()
}
function pad(u,g,key,x,y,w,h,kind,dir=0){
 const r=g.race,boost=kind==='boost',brake=kind==='brake'
 const c=u.c,pushed=g.touch.held(key),available=g.phase==='running'&&canBoost(r)
 c.save();c.translate(x,y)
 if(boost&&!available)c.globalAlpha=.27
 const tone=boost?cyan:brake?orange:white
 const bg=boost&&available?cyan:pushed?tone:brake?'#271e1bbb':'#07131da8'
 const fg=pushed||boost&&available?ink:tone
 const rad=kind==='turn'||brake?18:13
 u.box(-w/2,-h/2,w,h,bg,rad)
 c.beginPath();c.roundRect(-w/2+.85,-h/2+.85,w-1.7,h-1.7,rad)
 c.lineWidth=pushed||boost?2.3:1.6;c.strokeStyle=boost||pushed||brake?tone:'#ffffff73';c.stroke()
 c.lineCap='round';c.lineJoin='round'
 if(kind==='turn'){
  u.line([[-dir*8,-15],[dir*7,0],[-dir*8,15]],fg,5.6)
 }else if(boost){
  c.save();c.scale(.85,.85)
  u.line([[3,-18],[-12,2],[-1,2],[-5,18],[13,-5],[2,-5]],fg,0,true)
  c.restore()
 }else if(brake){
  const w0=29,h0=20
  c.save();c.translate(0,-9)
  u.box(-w0/2,-h0/2,w0,h0,fg,4)
  for(let k=-1;k<=1;k++)u.box(k*(w0/4)-1,-h0/2+3,2,h0-6,pushed?tone:ink,.9)
  c.restore();u.txt(g.touch.stopped>=.38&&!r.track.practice?'倒车':'刹车',0,h/2-16,13.4,fg,740,'center')
 }else if(kind==='hand'||kind==='coast')u.fit(kind==='hand'?'手刹':'收油',0,1,w-5,w>74?16.4:14.3,fg,780,'center')
 else{
  const up=shiftDirection(key)>0,flash=!up&&g.touch.assistedUntil>r.time&&!pushed
  const color=flash?cyan:fg
  u.bold(up?'+':'−',-13,0,21,color,'center',0)
  u.txt(up?'升':'降',9,.5,14.5,color,760,'center')
 }
 c.restore()
 u.hit(key,x-w/2-2,y-h/2-2,w+4,h+4)
}
export function mobileRace(u,g){
 const r=g.race,m=r.me,t=r.track,c=u.c,W=u.w,H=u.h,M=W/2,f=g.touch.scheme
 u.box(-110,-100,W+220,190,u.grad(0,0,0,89,[[0,'#0309139c'],[1,'#07121b00']]))
 u.box(-110,H-121,W+220,230,u.grad(0,H-121,0,H,[[0,'#05121c00'],[1,'#050b14a3']]))
 if(m.nitro>0)for(const side of [0,W]){
  u.box(side?W-92:0,0,92,H,u.grad(side,0,side?W-92:92,0,[[0,'#32e4ffab'],[1,'#32e4ff00']]))
  for(let j=0;j<11;j++){
   const f=(j*.61+r.time*1.3)%1,x=side+(side?-1:1)*(1-f)*88,y=(j+.5)*H/11
   u.line([[x,y],[x+(side?-1:1)*29,y*.88+H*.06]],'#bdf9ffa6',1.1)
  }
 }
 u.box(12,12,167,48,panel,9)
 u.bold(t.practice||t.solo?Math.floor(clamp(m.s/r.total,0,1)*100)+'%':String(r.rank),24,36,24,lime)
 if(!t.practice&&!t.solo)u.bold('/ '+r.cars.length,24+(r.rank>9?38:21),38,14.2,white)
 u.line([[94,22],[89,50]],'#76828a',1.1)
 u.txt(t.practice?'练习':t.laps===1?'剩余':'圈数',102,26,11.4,dim)
 u.bold(t.practice?Math.round(t.len)+' m':t.laps===1?Math.ceil(Math.max(0,r.total-m.s))+' m':r.lap+' / '+t.laps,102,44,14.2,white)
 if(!t.practice)navigatorMap(u,r,12,67,142,96,g.fullMap)
 u.ghostHUD(g,W-170,66)
 u.box(W-265,12,136,48,panel,9)
 u.txt(t.solo?'单人计时':t.practice?'换挡练习':'比赛用时',W-251,26,11.6,dim)
 u.bold(r.time>0?lapsTime(r.time):'00:00.00',W-251,44,16,white)
 for(const [x,key] of [[W-95,'reset'],[W-37,'pause']]){
  u.box(x-25,12,50,48,key==='reset'&&r.needsReset?'#bc572a':panel,10)
  if(key==='reset'){
   c.beginPath();c.strokeStyle=white;c.lineWidth=2.35;c.arc(x,36,9.7,-2.41,2.31);c.stroke()
   u.line([[x-6,22],[x-8,30],[x,31]],white,2.4)
  }else for(const i of [-1,1])u.box(x+i*4.6-2.1,27,4.2,18,white,1)
  u.hit(key,x-26,9,52,54)
 }
 if(t.practice){
  const pct=clamp(m.s/r.total,0,1)
  let tip=instruction(r).replace(/^A  /,'−  ').replace(/^D  /,'＋  ').replace(/^S  /,'').replace(/^↑  /,'')
  if(tip.includes('按住加速'))tip='自动加速'
  if(g.phase==='count')tip='自动起步，留意转速'
  prompt(u,M,87,tip,tip.includes('降')?orange:lime,253)
  u.box(M-103,103,206,4,'#354a58',2);u.box(M-103+206*brakingPoint/r.total,103,206*(1-brakingPoint/r.total),4,orange,2)
  u.box(M-103,103,206*pct,4,lime,2)
 }else if(m.chase>.002){
  u.slash(163,70,99,23,'#0b1826b9');u.txt('追赶 +'+(m.chase*223.2).toFixed(1),213,82,12,white,650,'center')
 }
 const s=clamp((W-174)/580,.915,1),lower=H-64,upper=lower-83*s
 const control=(k,x,y,w,h,kind,dir)=>pad(u,g,k,x,y,w*s,h*s,kind,dir)
 gauge(u,r,M,lower+5,W)
 if(m.driftBoost>0&&!m.finish)u.txt('漂移小喷',M,lower-61,13.7,lime,800,'center')
 if(f===0){
  // Left thumb steers. All other actions are within the right thumb's arc.
  control('left',69*s,lower,97,88,'turn',-1)
  control('right',176*s,lower,97,88,'turn',1)
  const x=W-69*s
  control('brakeR',x,lower,101,88,'brake')
  control('hand',W-173*s,lower,86,84,'hand')
  if(r.manual){
   control('downshift',x,upper,99,59,'shift')
   control('upshift',W-173*s,upper,85,59,'shift')
  }
  if(canCoast(r))control('coastR',W-248*s,lower,54,72,'coast')
  if(!t.practice)control('boostR',r.manual?W-261*s:x,upper,r.manual?70:98,59,'boost')
 }else{
  // Mirror both brakes so the free thumb can initiate a drift in either direction.
  for(const side of [-1,1]){
   const a=side<0?'L':'R',x=q=>side<0?q*s:W-q*s
   control(side<0?'left':'right',x(68),lower,96,88,'turn',side)
   control('brake'+a,x(170),lower,87,84,'brake')
   if(!t.practice)control('boost'+a,x(68),upper,88,60,'boost')
   control(side<0?'handL':'hand',x(170),upper,86,59,'hand')
   // Use the gap below the map for a third, index-finger row. The outer
   // plus sits over boost; the inner minus lines up with the foot brake.
   if(r.manual){
    const shiftY=upper-67*s
    control(side<0?'upshiftL':'upshift',x(68),shiftY,88,55,'shift')
    control(side<0?'downshift':'downshiftR',x(170),shiftY,86,55,'shift')
   }
   if(canCoast(r))control('coast'+a,x(248),lower,54,72,'coast')
  }
 }
 if(g.phase==='count'||r.time<.74){
  const n=g.phase==='count'?String(Math.max(1,Math.ceil(g.count/.78))):'GO'
  c.save();c.shadowColor=ink;c.shadowBlur=14;c.shadowOffsetY=3
  u.bold(n,M,H*.35,63,n==='GO'?lime:white,'center');c.restore()
 }else if(r.wrong>.75)prompt(u,M,96,'逆向行驶 · 可点右上角复位','#ff8965')
 else if(r.flash>0)prompt(u,M,87,(r.lap===t.laps?'最后一圈':'第 '+r.lap+' 圈')+'   '+lapsTime(r.splits.at(-1)))
 if(u.junctionCue(g,M,H*.29))return
 if(r.hintUntil>r.time&&g.phase==='running')prompt(u,M,H*.365,r.hintText,lime,178)
 if(g.toast>0)prompt(u,M,119,g.msg,white,268)
}

function button(u,key,label,x,y,w,h,active=false,sz=15){
 const over=u.hover===key
 u.box(x,y,w,h,active?lime:over?'#304556':'#162733ed',8)
 u.fit(label,x+w/2,y+h/2+.6,w-10,sz,active?ink:white,active?820:690,'center')
 u.hit(key,x,y,w,h)
}
function options(u,x,y,w,title,key,labels,index,lockLast=false){
 const left=x+70,span=(w-70)/labels.length
 u.txt(title,x,y+20,14,dim,700)
 for(const [i,label] of labels.entries()){
  const a=left+span*i
  if(lockLast&&i===labels.length-1){
   u.box(a,y,span-3.5,40,'#1a2732ef',7)
   u.lock(a+9.2,y+20,.86,'#95a6b2')
   u.txt(label,a+span*.57,y+20,12.9,'#9eacb8',680,'center')
   u.hit('levelLocked',a,y,span-3.5,40)
  }else button(u,key+i,label,a,y,span-3.5,40,i===index,14.6)
 }
}
function primary(u,key,text,x,y,w){
 if(key==='start')u.box(x,y,w,54,u.hover===key?'#ffe88c':lime)
 else u.slash(x,y,w,54,u.hover===key?'#ffe88c':lime,.19)
 u.txt(text,x+w/2-8,y+27,20,ink,840,'center',.13)
 for(let i=0;i<2;i++){const a=x+w-38+i*8;u.line([[a,y+20],[a+5,y+27],[a-2,y+34]],ink,2.5)}
 u.hit(key,x,y,w,54)
}
function backdrop(u){
 const {w:W,h:H}=u
 u.box(-90,-45,W+180,H+90,u.grad(0,0,Math.min(W*.63,550),0,[[0,'#061018fb'],[.55,'#0a141eea'],[.77,'#0c131a95'],[1,'#080d1400']]))
 u.box(-150,-45,W+300,H+90,u.grad(0,0,0,H,[[0,'#06111bb5'],[.27,'#07152200'],[.6,'#07152200'],[1,'#06111bbd']]))
}
export function mobileMenu(u,g){
 const W=u.w,H=u.h,r=g.race,t=r.track,m=r.me.spec,x=21,w=Math.min(322,Math.max(282,W*.372))
 backdrop(u)
 if(g.nordSelect){nordDialog(u,g);return}
 const c=u.c;c.save();c.translate(-2,0);c.scale(.79,.79);u.wordmark();c.restore()
 const row=W-431
 button(u,'achievements','成就',row,14,96,42,false,13)
 button(u,'memorial','纪念阁',row+100,14,74,42,false,13)
 button(u,'world','世界排名',row+178,14,93,42,false,13)
 button(u,'practice','换挡练习',row+275,14,110,42,false,13)
 gearIcon(u,W-23,35,.98)
 const title=g.records.equippedTitle
 if(title){
  const xx=W-252,yy=65
  u.box(xx,yy,238,30,panel,6)
  u.trophy(xx+17,yy+15,.8,cyan)
  u.fit(title,xx+34,yy+15,197,13.2,cyan,730)
  u.hit('titles',xx,yy,238,32)
 }
 u.box(x,90,w,88,panel,10);u.box(x,98,3,72,lime,2)
 u.bold(t.source===14?'特别赛道':String(regularIds.indexOf(t.id)+1).padStart(2,'0')+' / '+regularCourses.length,x+42,109,12.6,lime)
 u.stars(t,x+96,108.5,12.5,2)
 u.courseName(t,x+41,134,w-145,22.7)
 u.fit('全程 '+(t.len*t.laps/1000).toFixed(2)+' km · '+courseFormat(t),x+42,159,w-132,11.9,dim,650)
 u.outline(t,x+w-99,100,56,43,false)
 if(g.records.won(t))u.courseTrophy(x+w-71,160)
 for(const [k,d] of [['prev',-1],['next',1]]){
  const a=d===-1?x+19:x+w-19
  u.line([[a-3*d,127],[a+4*d,134],[a-3*d,141]],white,2.6)
  u.hit(k,a-19,90,38,88)
 }
 u.hit('next',x+38,90,w-76,88)
 for(let i=0;i<regularCourses.length;i++){
  const course=regularCourses[i],id=courses.indexOf(course),span=(w-5)/regularCourses.length
  u.slash(x+4+i*span,184,span-3.6,4.5,t.id===id?lime:'#8499a3a1',.58)
  u.hit('course'+id,x+4+i*span,178,span,14)
 }
 options(u,x+3,198,w-3,'模式','format',['八人赛','单人计时'],Number(t.solo))
 if(t.solo)u.txt(t.source===14&&!g.records.focusUnlocked?'Focus挑战 · '+targetTime()+' 内完赛':'独自发车 · 挑战世界排名',x+5,266,14,cyan,690)
 else options(u,x+3,246,w-3,'对手','level',difficulties,g.level)
 if(m.manualOnly){
  u.txt('变速箱',x+3,314,14,dim,700)
  u.box(x+73,294,w-76,40,'#263829',8)
  u.txt(manualOnlyLabel(m),x+(w+73)/2,314,14.5,lime,780,'center')
 }else options(u,x+3,294,w-3,'变速箱','gear',gearboxChoices(m),Number(g.manual))
 nordButton(u,g,x,H-66,103,54)
 primary(u,'start',t.solo?'开始计时':'开始比赛',x+111,H-66,w-112)
 const width=Math.min(371,W-w-73),a=W-width-21
 u.box(a,H-63,width,48,panel,8)
 u.box(a+12,H-49,5.1,20,'#'+mColor(g).toString(16).padStart(6,'0'),2)
 u.fit(garageName(m.name),a+28,H-39,width-120,16.5,white,775)
 u.txt('车库',W-54,H-39,16,lime,790,'right')
 u.line([[W-46,H-44],[W-40,H-39],[W-46,H-34]],lime,2)
 u.hit('garage',a,H-67,width,56)
 u.ghostChip(g,W-265,H-107,244)
 u.hit('garage',Math.max(a,w+x+8),132,width,H-245)
}
function mColor(g){return g.race.me.color}
export function mobileGarage(u,g){
 const W=u.w,H=u.h,m=g.race.me.spec,b=g.records,p=b.progress[g.model],civic=g.model===civicIndex,golf=g.model===golfIndex
 backdrop(u)
 const x=19,w=Math.min(292,W*.353),R=W-18,sw=Math.min(410,W-w-60),sx=R-sw
 u.slash(23,22,12,19,lime,.32);u.slash(38,22,8,19,white,.32)
 u.fit('选择座驾',55,32,w-58,22,white,825)
 u.bold((b.visibleModels.indexOf(g.model)+1)+' / '+b.visibleModels.length,x+w-2,33,14.6,lime,'right')
 const pitch=Math.min(46,(H-76-56)/b.visibleModels.length)
 for(const [j,i] of b.visibleModels.entries()){
  const y=56+j*pitch,active=g.model===i,key='model'+i,unlocked=b.canDrive(i)
  u.box(x,y,w,pitch-3,active?lime:unlocked&&u.hover===key?'#344957':unlocked?'#182835ef':'#121d26f2',6)
  u.bold(String(j+1).padStart(2,'0'),x+12,y+(unlocked?pitch/2-1:pitch/2-6),12,active?'#493713':unlocked?'#9bb1bb':'#708691')
  u.fit(garageName(variant(i,b.progress[i].tier).name),x+43,y+(unlocked?pitch/2-1:pitch/2-7),unlocked?w-60:w-52,unlocked?15.2:13.8,active?ink:unlocked?white:'#c5d2d9',active?820:unlocked?640:600)
  if(!unlocked)u.txt('常规赛道夺冠 '+b.miniUnlockWins+'/3',x+43,y+pitch/2+8,10.2,lime,680)
  if(unlocked)u.hit(key,x,y-1,w,pitch)
 }
 primary(u,'garage','确认选择',x,H-66,w)
 u.box(sx,9,sw,101,panel,9)
 u.garageDrive(m,sx+12,24)
 u.txt(m.body,R-12,24,12.5,dim,660,'right')
 u.txt(reference(g.model,m.tier),sx+12,46,13.1,dim,670)
 u.txt(gearboxLabel(m,g.race.manual),R-12,46,12.5,dim,640,'right')
 const choices=tierChoices(p)
 for(let i=0;i<3;i++){
  const v=variant(g.model,i),on=i===p.tier,unlocked=choices.includes(i),a=sx+7+(sw-10)*i/3,pw=(sw-10)/3-4
  u.box(a,60,pw,44,on?lime:'#263947',6)
  u.fit((golf?'Golf ':'')+garageName(v.mark),a+pw/2,74,pw-5,13.1,on?ink:unlocked?white:dim,750,'center')
  u.txt(on?'使用中':unlocked?'切换':civic&&i===2?'高手双冠 '+regularCourses.length+' 图':g.model===focusIndex?'标准 '+(b.focusWins[i-1]?.size||0)+'/5':golf?difficulties[i]+' '+b.golfWins(i)+'/'+paintCourses.length:milestones[i]+' 胜解锁',a+pw/2,92,11.2,on?ink:dim,670,'center')
  if(unlocked)u.hit('tier'+i,a,59,pw,46)
 }
 const y=H-118
 u.paintStudioButton(g,R-151,y-42,151,35)
 u.box(sx,y,sw,107,panel,9)
 u.garagePaint(g,m,sx+12,y+18,106)
 u.txt('恢复默认',R-13,y+18,13.4,lime,735,'right');u.hit('restore',R-106,y,106,34)
 const state=b.colorProgress(g.model,m.tier)
 u.fit(state.unlocked===state.total?'普通车漆已集齐':state.unlocked+'/'+state.total+'  ·  每场解锁 2 色',sx+sw*.54,y+18,sw-214,12,cyan,660,'center')
 const ids=state.colors,distance=(sw-16)/ids.length
 for(const [j,id] of ids.entries()){
  const a=sx+8+distance*(j+.5),color='#'+paintColor(g.model,id,m.tier).toString(16).padStart(6,'0')
  u.dot(a,y+49,11.5,color,'#a4b2b6',1.2)
  if(id===factory&&factoryFor(g.model,m.tier)[2]){
   const c=u.c;c.save();c.beginPath();c.arc(a,y+49,11,0,Math.PI*2);c.clip()
   u.line([[a-13,y+50],[a+13,y+43],[a+13,y+35],[a-13,y+35]],'#131920',0,true);c.restore()
  }
  if(!state.available.includes(id)){
   u.dot(a,y+49,11.7,'#06131c99','#8395a2',.9)
   u.lock(a,y+49,1.05)
   continue
  }
  if(!g.customPaint&&g.paint===id)u.dot(a,y+49,14.1,'#0000',lime,2.15)
  u.hit('paint'+id,a-distance/2,y+32,distance,36)
 }
 const active=!g.customPaint&&g.paint===special,can=b.hasPaint(g.model)
 u.box(sx+7,y+70,sw-14,31,active?lime:'#243944',6)
 u.trophy(sx+25,y+85,.83,active?ink:lime)
 u.fit(m.edition,sx+43,y+86,sw*.5-21,13.7,active?ink:white,750)
 const text=can?(active?'已装备':'装备限定涂装'):g.model===focusIndex?'全系完赛 '+Math.min(10,b.focusFinishes)+'/10':civic?'Type R 高手 '+b.civicPaintWins+'/'+regularCourses.length:golf?'Golf R 完赛 '+b.rFinishes+'/10':'指定赛道夺冠 '+b.paintWins+'/'+paintCourses.length
 u.fit(text,R-16,y+86,sw*.47,13,active?ink:dim,640,'right')
 if(can)u.hit('paint'+special,sx+7,y+68,sw-14,36)
}
