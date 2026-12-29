import {courseFormat,courseName,vehicleLabel} from './names.js'
import {isEnglish,t as l} from './locale.js'
import {gameSize} from './screen.js'
import {reference,garageName,gearboxLabel,gearboxChoices,manualOnlyLabel} from './specifications.js'
import {regularCourses,nordButton,nordDialog} from './nord-menu.js'
import {straightAhead} from './crossroads.js'
import {desktopFace} from './instruments.js'
import {gearIcon,mobileMenu,mobileRace,mobileGarage} from './mobile-hud.js'
import {navigatorMap} from './pilot-map.js'
import {lapsTime,difficulties,nitroSegments,nitroReady,fullBoostTime} from './race.js'
import {clamp,wrap,courses,regularIds} from './track.js'
import {focusLimit,variant,tierChoices,milestones} from './progression.js'
import {paintCourses,civicCourses} from './records.js'
import {models,paintName,paintColor,traits,special,golfIndex,civicIndex,focusIndex,golfPaintAward,rallyEdition,factory,factoryFor} from './fleet.js'
import {showAchievements,targetTime} from './achievements.js'
import {trainingMenu,trainingHUD,trainingFinish} from './training-ui.js'
const sun='#ffd23c',white='#fbfcf9',ink='#0c1319',pale='#bfced5',cyan='#53f2e9'
const eventName=r=>r.track.practice?'400 米自由练习':courseFormat(r.track)+'    /    '+(r.track.solo?'单人计时':l(difficulties[r.level])+l('竞速',' race'))
export class Overlay{
 constructor(canvas,mobile=false){
  this.mobile=mobile
  this.el=canvas;this.c=canvas.getContext('2d');this.hover=''
  this.resize()
 }
 resize(){
  this.viewport=gameSize(this.mobile)
  const {w:innerWidth,h:innerHeight}=this.viewport
  const dpr=devicePixelRatio||1
  const s=this.mobile
   ?Math.min(1.75,dpr,1360/innerWidth)
   :Math.min(3,Math.max(1.44,innerWidth*dpr/720),2.5)*720/innerWidth
  this.el.width=Math.round(s*innerWidth);this.el.height=Math.round(s*innerHeight)
  const safe=getComputedStyle(document.getElementById('safe'))
  const inset=side=>this.mobile?parseFloat(safe['padding'+side])||0:0
  this.safe={l:inset('Left'),r:inset('Right'),t:inset('Top'),b:inset('Bottom')}
  const style=document.documentElement.style
  style.setProperty('--cu',Math.min(innerWidth/105,innerHeight/61)+'px')
  this.layout(false)
 }
 layout(wide){
  const {w:innerWidth,h:innerHeight}=this.viewport
  const {l,r,t,b}=this.safe
  const width=Math.max(1,innerWidth-l-r),height=Math.max(1,innerHeight-t-b)
  this.h=wide?414:480
  this.w=wide?clamp(this.h*width/height,720,1160):720
  const k=Math.min(width/this.w,height/this.h)
  this.sx=this.mobile?k:innerWidth/720;this.sy=this.mobile?k:innerHeight/480
  this.ox=l+(width-this.sx*this.w)/2;this.oy=t+(height-this.sy*this.h)/2
  const px=this.el.width/innerWidth,py=this.el.height/innerHeight
  this.c.setTransform(px*this.sx,0,0,py*this.sy,px*this.ox,py*this.oy)

 }
 locate(x,y){
  const b=this.el.getBoundingClientRect()
  const u=this.viewport.rotated?y-b.top:x-b.left
  const v=this.viewport.rotated?b.right-x:y-b.top
  return this.find((u-this.ox)/this.sx,(v-this.oy)/this.sy)
 }
 txt(msg,x,y,size,color=white,weight=650,align='left',slant=0,font='"Avenir Next", "Helvetica Neue", "PingFang SC", sans-serif',literal=false){
  const c=this.c;c.save();c.translate(x,y);c.transform(1,0,-slant,1,0,0)
  c.font=weight+' '+size+'px '+font;c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;c.fillText(literal?msg:vehicleLabel(l(msg)),0,0);c.restore()
 }
 bold(msg,x,y,size,color=white,align='left',slant=.18){
  this.txt(msg,x,y,size,color,900,align,slant,'"Arial Black", "Avenir Next", "Helvetica Neue", "PingFang SC", sans-serif')
 }
 line(points,color,width=1,close=false){
  const c=this.c;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineJoin='round';c.lineCap='round'
  if(close){c.closePath();c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 }
 box(x,y,w,h,color,r=0){
  const c=this.c;c.fillStyle=color
  if(this.mobile&&!r&&x===0&&w===720&&h===480){x=-720;y=-480;w=2160;h=1440}
  if(!r)c.fillRect(x,y,w,h)
  else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 }
 slash(x,y,w,h,fill,slant=.2){
  const d=h*slant;this.line([[x+d,y],[x+w,y],[x+w-d,y+h],[x,y+h]],fill,0,true)
 }
 grad(x,y,x2,y2,stops){const g=this.c.createLinearGradient(x,y,x2,y2);for(const [p,color] of stops)g.addColorStop(p,color);return g}
 hit(key,x,y,w,h){this.hits.push({key,x,y,w,h})}
 find(x,y){return this.hits?.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.key||''}
 keycap(label,x,y,w=21,h=19,color=white,fill='#f0f9ff1a'){
  const c=this.c
  this.box(x,y,w,h,fill,4);c.beginPath();c.roundRect(x+.55,y+.55,w-1.1,h-1.1,3.6);c.lineWidth=1;c.strokeStyle=color+'7c';c.stroke()
  this.fit(label,x+w/2,y+h/2,w-3,label==='↑'||label==='↓'||label==='→'||label==='←'?14:11,color,740,'center')
 }
 audioIcon(on,x=677,y=35){
  const c=this.c;c.save();c.translate(x,y)
  this.box(-18,-16,36,32,this.hover==='sound'?ink:'#0a1b30aa',8)
  this.line([[-10,-3],[-6,-3],[-1,-7],[-1,7],[-6,3],[-10,3]],white,0,true)
  if(on){
   for(const r of [5,9]){c.beginPath();c.strokeStyle=white;c.lineWidth=1.8;c.arc(-1,0,r,-.78,.78);c.stroke()}
  }else{this.line([[3,-3],[9,3]],white,1.8);this.line([[3,3],[9,-3]],white,1.8)}
  c.restore();this.hit('sound',x-20,y-18,40,36)
 }
 dot(x,y,r,col,stroke,w=1){
  const c=this.c;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 outline(t,x,y,w,h,active=false){
  if(!active&&(t.source===13||t.source===14)){
   // Course previews compare grades, without using a circuit silhouette as a badge.
   const c=this.c,margin=w>100?9:3,chartH=h*.63
   const heights=Array.from({length:97},(_,i)=>t.at(i*t.len/96).y)
   if(!t.profileRange){
    let lo=Infinity,hi=-Infinity
    for(const p of t.pts){lo=Math.min(lo,p.y);hi=Math.max(hi,p.y)}
    t.profileRange={lo,hi}
   }
   const {lo,hi}=t.profileRange,base=y+h*.8
   const px=i=>x+margin+(w-2*margin)*i/96,py=v=>base-chartH*(v-lo)/Math.max(1,hi-lo)
   c.save();c.beginPath()
   heights.forEach((v,i)=>i?c.lineTo(px(i),py(v)):c.moveTo(px(0),py(v)))
   c.strokeStyle='#fbd14f';c.lineJoin='round';c.lineWidth=w>100?2.3:1.6;c.stroke()
   c.lineTo(px(96),base+1);c.lineTo(px(0),base+1);c.closePath()
   const fill=c.createLinearGradient(0,base-chartH,0,base)
   fill.addColorStop(0,'#ffc84379');fill.addColorStop(1,'#ffc84308');c.fillStyle=fill;c.fill()
   c.restore()
   if(w>100)this.txt('Δ '+Math.round(hi-lo)+' m',x+w*.5,base+12,12,'#d7e6ee',700,'center')
   return
  }
  const c=this.c,b=t.bounds,sc=Math.min(w/(b.maxX-b.minX||1),h/(b.maxZ-b.minZ||1))
  const X=v=>x+w*.5+(v-(b.minX+b.maxX)/2)*sc,Y=v=>y+h*.5+(v-(b.minZ+b.maxZ)/2)*sc
  const key=[x,y,w,h].join('.')
  if(this.mapT!==t){this.mapT=t;this.paths={}}
  if(!this.paths[key]){
   const shape=(pts,close=false,step=1)=>{
    const path=new Path2D()
    for(let i=0;i<pts.length;i+=step){const p=pts[i];if(!i)path.moveTo(X(p.x),Y(p.z));else path.lineTo(X(p.x),Y(p.z))}
    if(close)path.closePath()
    else{const p=pts.at(-1);path.lineTo(X(p.x),Y(p.z))}
    return path
   }
   this.paths[key]=[shape(t.pts,!t.open,5),...t.cuts.map(b=>shape(b.pts))]
  }
  const [path,...cuts]=this.paths[key]
  c.save();c.lineWidth=active?6.9:4.5;c.strokeStyle='#081118bd';c.lineJoin='round';c.lineCap='round';c.stroke(path)
  c.lineWidth=active?3.5:2.4;c.strokeStyle=active?'#eff2eee2':'#f8f9f8';c.stroke(path)
  for(const [i,p] of cuts.entries()){
   const parallel=t.cuts[i].parallel
   c.strokeStyle='#0e2229';c.lineWidth=active?4.8:2.9;c.stroke(p);c.strokeStyle=parallel?white:'#adc4cb';c.lineWidth=parallel?(active?3.5:2.4):active?2.35:1.83;c.stroke(p)
  }
  const end=t.at(t.len)
  if(t.open)this.dot(X(end.x),Y(end.z),active?3.7:2.32,'#ff7859',ink,1)
  this.dot(X(0),Y(0),active?3.4:2.9,sun,ink,1.3)
  c.restore()
  return {X,Y}
 }
 controls(manual){
  this.box(0,432,720,48,'#0b1117ed')
  this.box(0,432,720,1,'#eef5fa26')
  const entries=manual?[[17,'↑','加速'],[92,'↓S','脚刹'],[197,'←→','转向'],[295,'W','氮气'],[373,'A','降挡'],[449,'D','升挡'],[524,'空格','手刹'],[624,'R','复位']]:
   [[23,'↑','加速'],[103,'↓S','脚刹'],[215,'←→','转向'],[321,'W','氮气'],[404,'空格','手刹'],[510,'R','复位'],[582,'P','暂停'],[651,'M','声音']]
  for(const [x,key,desc] of entries){
   let w=21
   if(key==='←→'||key==='↓S'){this.keycap(key[0],x,446);this.keycap(key[1],x+23,446);w=44}
   else{w=key==='空格'||key==='Shift'?36:21;this.keycap(key,x,446,w)}
   const next=entries.find(entry=>entry[0]>x)?.[0]??715
   this.fit(desc,x+w+5,456,next-x-w-8,12.1,'#eff3f4',560)
  }
 }
 backdrop(){
  this.box(0,0,720,480,this.grad(0,12,381,76,[[0,'#080e14fc'],[.535,'#0b1219ed'],[.72,'#0b141cc2'],[1,'#080e1400']]))
  this.box(0,271,720,209,this.grad(0,272,0,454,[[0,'#09111900'],[.52,'#080e143d'],[.86,'#060c11dc'],[1,'#090e14']]))
  this.box(0,0,720,118,this.grad(0,0,0,117,[[0,'#070b118c'],[1,'#070b1100']]))
 }
 wordmark(){
  const c=this.c
  for(let k=0;k<3;k++)this.slash(34+k*8,25,9,12,[sun,'#ffe88c',white][k],.35)
  this.bold('H O T   H A T C H',68,31.7,11,white,'left',.16)
  if(isEnglish()){
   this.bold('RACING',29,73,46,sun,'left',.17)
   return
  }
  c.save();c.translate(29,74);c.transform(1,-.024,-.17,1,0,0)
  c.font='900 48px "PingFang SC", sans-serif';c.textAlign='left';c.textBaseline='middle';c.lineJoin='round'
  for(let i=0;i<5;i++){
   c.fillStyle=c.strokeStyle=i>1?sun:white;c.lineWidth=1.55
   c.strokeText('竞速小钢炮'[i],i*47,0);c.fillText('竞速小钢炮'[i],i*47,0)
  }
  c.restore()
 }
 lock(x,y,sz=1,color='#d4e1e5'){
  const c=this.c;c.save();c.translate(x,y);c.scale(sz,sz)
  c.beginPath();c.strokeStyle=color;c.lineWidth=1.45;c.arc(0,-1.5,2.8,Math.PI,0);c.stroke()
  this.box(-4.15,-1.8,8.3,6.4,color,1.25)
  this.dot(0,1.1,.94,'#263746')
  c.restore()
 }
 selectRow(y,title,key,items,sel,lockLast=false){
  this.txt(title,31,y+14,13.2,'#d6e1e3',600)
  const left=94,span=186,w=span/items.length
  this.box(left,y,span,29,'#263039d6',5)
  for(let i=0;i<items.length;i++){
   const x=left+w*i,active=sel===i,name=key+i
   if(i)this.box(x,y+7,.85,15,'#ffffff1c')
   if(lockLast&&i===items.length-1){
    if(this.hover==='levelLocked')this.box(x+1.5,y+1.5,w-3,26,'#34424f',4)
    this.lock(x+9.2,y+14.4,.86,'#91a2ac')
    this.txt(items[i],x+w*.61,y+14.8,12.5,'#97a7b1',685,'center')
    this.hit('levelLocked',x,y-2,w,33)
    continue
   }
   if(active||this.hover===name)this.box(x+1.5,y+1.5,w-3,26,active?'#ffd23c':'#384652',4)
   this.fit(items[i],x+w*.5,y+14.8,w-5,13.2,active?ink:white,active?800:590,'center')
   this.hit(name,x,y-2,w,33)
  }
 }
 primary(x,y,w,label,action='start'){
  const active=this.hover===action
  this.slash(x,y,w,49,active?'#ffe88c':sun,.19)
  if(!this.mobile)this.keycap(action==='start'?'↑':'↵',x+20,y+12,27,24,ink,'#0a151508')
  this.txt(label,x+w*.51,y+25,18.6,ink,850,'center',.11)
  for(let j=0;j<2;j++)this.line([[x+w-40+j*8,y+19],[x+w-35+j*8,y+25],[x+w-42+j*8,y+31]],ink,2.6)
  this.hit(action,x,y-1,w,52)
 }
 stars(t,x,y,diameter=12,gap=2){
  const c=this.c
  c.save();c.lineJoin='round';c.lineWidth=.85
  for(let i=0;i<5;i++){
   const cx=x+diameter/2+i*(diameter+gap),lit=i<t.difficulty
   c.beginPath()
   for(let k=0;k<10;k++){
    const a=Math.PI*k/5-Math.PI/2,r=diameter*(k%2?.239:.5)
    const px=cx+Math.cos(a)*r,py=y+Math.sin(a)*r
    if(k)c.lineTo(px,py);else c.moveTo(px,py)
   }
   c.closePath()
   c.fillStyle=lit?'#ffcf63':'#344753';c.fill()
   c.strokeStyle=lit?'#ffcf63':'#899ba7';c.stroke()
  }
  c.restore()
 }
 trophy(x,y,sc=1,col=sun){
  const c=this.c;c.save();c.translate(x,y);c.scale(sc,sc)
  this.line([[-6,-7],[-5,-1],[-3,2],[0,3],[3,2],[5,-1],[6,-7]],col,0,true)
  this.line([[-8,-7],[8,-7]],col,1.8)
  for(const side of [1,-1])this.line([[side*6,-5],[side*9,-5],[side*8,-2],[side*6,0],[side*4,0]],col,1.45)
  this.line([[0,2],[0,6]],col,2);this.line([[-4,7],[4,7]],col,2)
  c.restore()
 }
 fit(msg,x,y,w,size,color=white,weight=650,align='left',literal=false){
  msg=literal?msg:vehicleLabel(l(msg))
  const c=this.c;c.save();c.font=weight+' '+size+'px "Avenir Next","Helvetica Neue","PingFang SC",sans-serif'
  const width=c.measureText(msg).width
  if(width>w&&isEnglish()&&!literal&&width<=w*1.55){
   c.restore()
   return this.txt(msg,x,y,size*(w-.8)/width,color,weight,align,0,undefined,true)
  }
  if(width>w){
   const str=Array.from(msg)
   while(str.length&&c.measureText(str.join('')+'…').width>w)str.pop()
   msg=str.join('')+'…'
  }
  c.restore()
  this.txt(msg,x,y,size,color,weight,align,0,undefined,true)
 }
 // The track name owns its entire row. The badge has its own space
 // beneath the route preview, clear of both the lettering and the stars.
 courseName(t,x,y,maxWidth,size,slant=0){
  const c=this.c
  c.save()
  c.font='830 '+size+'px "Avenir Next","Helvetica Neue","PingFang SC",sans-serif'
  const name=courseName(t),width=c.measureText(name).width
  c.restore()
  this.txt(name,x,y,Math.min(size,size*(maxWidth-2)/Math.max(1,width)),white,830,'left',slant)
 }
 courseTrophy(x,y){
  this.box(x-12,y-10,24,20,'#ffd23c1c',5)
  this.trophy(x,y,.92,sun)
 }
 identity(g){
  const buttons=[
   ['achievements','成就','H',253,88],
   ['memorial','纪念阁','J',345,82],
   ['world','世界排名','B',431,114],
   ['practice','换挡练习','T',549,108]
  ]
  for(const [key,label,shortcut,x,width] of buttons){
   const hover=this.hover===key
   this.box(x,16,width,32,hover?'#304150':'#0b1925e8',6)
   this.keycap(shortcut,x+7,22.5,19,19,white,'#ffffff0d')
   const col=key==='achievements'||hover?sun:white
   this.fit(label,x+(width+25)/2,33,width-32,isEnglish()?11.5:12.3,col,750,'center')
   this.hit(key,x-2,12,width+4,40)
  }
  const title=g.records.equippedTitle
  if(title){
   this.box(306,89,239,28,this.hover==='titles'?'#244751':'#0b1925e8',5)
   this.trophy(322,103,.76,cyan)
   this.fit(title,340,103,197,13,cyan,750)
   this.hit('titles',306,87,239,33)
  }
 }
 ghostChip(g,x,y,w){
  if(!g.race.track.solo)return
  const {source,status,entry}=g.ghosts
  const color=source==='world'?'#ffca70':pale
  this.box(x,y,w,34,this.hover==='ghostPicker'?'#254256':'#0b1925ed',6)
  this.dot(x+15,y+17,4,color)
  const label=source==='world'?'世界第一':'关闭'
  this.fit('影子  ·  '+label,x+27,y+17,111,12.8,color,740)
  this.fit(entry?lapsTime(entry.time):source==='off'?'跟跑世界第一':status,x+w-26,y+17,w-165,12.3,white,680,'right')
  this.txt(source==='world'?'×':'›',x+w-12,y+16,18.4,pale,740,'center')
  this.hit('ghostPicker',x,y-2,w,38)
 }
 ghostHUD(g,x,y){
  const entry=g.view.ghost?.entry
  if(!entry||g.race.track.practice)return
  this.box(x,y,156,26,'#0a1621dc',5)
  this.txt('世界第一',x+9,y+13,11.6,'#ffca70',730)
  this.bold(lapsTime(entry.time),x+147,y+13,12.8,white,'right',.06)
 }

 menu(g){
  const t=g.race.track,m=g.race.me.spec
  this.backdrop();this.wordmark();gearIcon(this,685,32,.9)
  if(g.nordSelect)return nordDialog(this,g)
  const weather={factory:'夜间  /  钢铁工业区',mine:'黄昏  /  矿港下坡',gold:'晴朗  /  古城遗迹',port:'黄昏  /  金色海港',storm:'阵雨  /  礁岸灯塔',wind:'晴朗  /  海上风场',cliff:'多云  /  山地峡湾',sun:'晴朗  /  海滨小镇',dusk:'黄昏  /  落日山口'}
  this.identity(g)
  const weatherY=70
  this.box(568,weatherY-13,134,26,'#081621a1',5)
  weather.santorini='晴朗  /  爱琴海白城'
  weather.falls='晴朗  /  梯田瀑布'
  weather.dam='晨雾  /  峡江水库'
  weather.space='晴朗  /  航天发射场'
  weather.gp='晴朗  /  丘陵果园'
  weather.nord='多云  /  山城大道'
  weather.ocean='深海  /  玻璃隧道'
  weather.kowloon='暮色  /  九龙城寨'
  if(g.cloud.sync.binding){
   const label=g.cloud.status
   this.txt('云存档 · '+label,322,70,12.1,label==='已同步'?cyan:'#ffcd9b',730)
   this.hit('cloud',306,52,130,34)
  }
  this.fit(weather[t.theme]??'自绘赛道',690,weatherY,119,12.2,white,650,'right')
  this.box(29,113,252,94,'#121c24df',8)
  this.box(29,113,3.4,94,sun,1.5)
  this.bold(t.source===14?l('特别赛道','Special'):String(regularIds.indexOf(t.id)+1).padStart(2,'0')+' / '+regularCourses.length,45,130,12.1,sun)
  this.fit('难度',99,130,26,11.4,pale,670)
  this.stars(t,129,130,11.6,1.8)
  this.outline(t,201,124,59,48,false)
  this.courseName(t,45,153,146,23,.085)
  this.fit('全程 '+(t.len*t.laps/1000).toFixed(2)+' 公里 · '+courseFormat(t)+' · '+(t.solo?'单人':'8 车'),45,187,196,12.1,'#dce6e9',610)
  if(g.records.won(t))this.courseTrophy(258,187)
  this.hit('next',36,110,221,99)
  // Course pager doubles as a direct selector for all courses.
  for(let i=0;i<regularCourses.length;i++){
   const course=regularCourses[i],id=courses.indexOf(course),x=53+i*(204/regularCourses.length),w=204/regularCourses.length-5
   this.slash(x,215,w,4.5,id===t.id?sun:this.hover==='course'+id?'#e2e7e8':'#ffffff45',.62)
   this.hit('course'+id,x-1,208,w+4,18)
  }
  for(const [x,dir,key] of [[38,-1,'prev'],[271,1,'next']]){
   this.line([[x-dir*2.6,211.8],[x+dir*2.6,217],[x-dir*2.6,222.2]],this.hover===key?sun:white,2)
   this.hit(key,x-13,205,24,23)
  }
  this.selectRow(234,'模式','format',['八人赛','单人计时'],Number(t.solo))
  if(t.solo)this.txt(t.source===14&&!g.records.focusUnlocked?'Focus挑战  ·  '+targetTime()+' 内完赛':'独自发车，挑战世界排名',33,285,13,cyan,650)
  else this.selectRow(271,'对手','level',difficulties,g.level)
  if(m.manualOnly){
   this.txt('变速箱',31,322,13,pale,650)
   this.box(94,308,186,29,'#253829',6)
   this.txt(manualOnlyLabel(m),187,323,13.4,sun,740,'center')
  }else this.selectRow(308,'变速箱','gear',gearboxChoices(m),g.manual?1:0)
  nordButton(this,g,29,359,93,52)
  this.box(128,359,155,52,this.hover==='start'?'#ffe88c':sun)
  this.fit(t.solo?'开始计时':'开始比赛',188,385,111,17.8,ink,850,'center')
  for(const dx of [0,7])this.line([[243+dx,380],[248+dx,385],[242+dx,391]],ink,2.3)
  this.hit('start',128,357,155,56)
  const over=this.hover==='garage'
  this.box(330,374,361,41,over?'#111e29ec':'#0c131ad9',7)
  this.box(345,387,5,16,'#'+g.race.me.color.toString(16).padStart(6,'0'),1)
  this.fit(garageName(m.name),360,395,223,16.5,white,770)
  this.keycap('G',591,385,21,19,white,'#dae0f510')
  this.fit('车库',620,395,45,14.3,over?sun:white,730)
  this.line([[667,390],[672,395],[667,400]],sun,2)
  this.hit('garage',325,369,375,51)
  this.ghostChip(g,447,330,244)
  this.hit('garage',338,167,342,158)
  this.controls(g.race.manual)
 }
 // Front axle at the top. The text also identifies the driven wheels.
 garageDrive(m,x,y){
  const tone='#526977'
  this.box(x+7,y-5,.95,10,tone)
  for(const side of [-1,1]){
   const a=y+side*5,on=m.drive==='AWD'||m.drive===(side<0?'FWD':'RWD')
   this.box(x+3,a-.75,9,1.5,on?sun:tone)
   for(const at of [x,x+11])this.box(at,a-3.5,4,7,on?sun:tone,1.1)
  }
  this.txt(m.driveLabel,x+22,y,13.2,sun,810)
  this.box(x+56,y-5.5,1,11,'#627781')
  this.fit(m.driveHint,x+65,y,129,12.8,white,650)
 }
 garagePaint(g,m,x,y,w){
  if(g.customPaint){this.txt('自定义涂装',x,y,13.5,sun,750);return}
  const stock=g.paint===m.defaultPaint
  if(stock){
   this.box(x,y-7.5,28,15,'#ffd23c',3)
   this.fit(l('专属','Stock'),x+14,y,25,10.2,ink,770,'center')
  }
  const gap=stock?33:0
  this.fit(paintName(g.model,g.paint,m.tier),x+gap,y,w-gap,13.5,white,720)
 }
 paintStudioButton(g,x,y,w,h){
  if(g.paint===special){
   this.box(x,y,w,h,'#172631ea',5)
   this.txt('限定涂装',x+w/2,y+h/2,12.4,pale,680,'center')
   return
  }
  const selected=!!g.customPaint
  this.box(x,y,w,h,selected?sun:this.hover==='paintStudio'?'#425665':'#172631ea',5)
  this.txt(selected?'编辑自定义涂装':'自定义涂装',x+w/2,y+h/2,13,selected?ink:white,750,'center')
  this.hit('paintStudio',x,y,w,h)
 }
 garage(g){
  const m=g.race.me.spec,progress=g.records.progress[g.model]
  this.backdrop()
  this.slash(32,29,16,15,sun,.36);this.slash(50,29,10,15,white,.36)
  this.bold('G A R A G E',72,37,13,white)
  this.fit('选择座驾',29,78,185,30,white,860)
  const visible=g.records.visibleModels
  const spacing=Math.min(41,(362-109)/visible.length)
  this.bold('0'+(visible.indexOf(g.model)+1)+' / 0'+visible.length,276,80,14,sun,'right')
  for(const [row,i] of visible.entries()){
   const spec=variant(i,g.records.progress[i].tier),y=109+row*spacing,on=i===g.model,key='model'+i
   const unlocked=g.records.canDrive(i)
   this.box(29,y,251,spacing-4,on?sun:unlocked&&this.hover===key?'#354757':unlocked?'#1d2932ea':'#131e27',5)
   this.bold(String(row+1).padStart(2,'0'),42,y+(unlocked?spacing/2-1.7:spacing/2-6),11.7,on?'#493713':unlocked?'#a1b5bc':'#758b96')
   this.fit(garageName(spec.name),72,y+(unlocked?spacing/2-1.7:spacing/2-7),unlocked?177:142,unlocked?14.5:13.4,on?ink:unlocked?white:'#c5d2d9',on?810:unlocked?640:600)
   if(!unlocked)this.txt('常规赛道夺冠 '+g.records.miniUnlockWins+'/3',72,y+spacing/2+8,10.7,sun,680)
   const center=y+spacing/2-2
   if(on)this.line([[255,center],[259,center+4],[267,center-4]],ink,2.2)
   if(unlocked)this.hit(key,29,y-2,251,spacing)
  }
  this.primary(27,370,255,'确认选择','garage')
  this.box(335,331,357,91,'#0c131aef',8)
  this.box(335,11,320,31,'#0e181feb',6)
  this.audioIcon(g.sound,680,27)
  this.fit(garageName(m.name),347,27,215,14.2,white,790)
  this.txt(m.body,643,27,12.4,pale,660,'right')
  const choices=tierChoices(progress),golf=g.model===golfIndex,civic=g.model===civicIndex
  this.box(335,47,357,90,'#0c161ff0',8)
  this.garageDrive(m,347,61)
  this.fit(progress.finishes+' 场 · '+progress.wins+' 胜',680,61,145,12.3,pale,660,'right')
  this.txt(reference(g.model,m.tier),347,82,12.1,pale,660)
  this.txt(gearboxLabel(m,g.race.manual),680,82,12.1,pale,660,'right')
  for(let tier=0;tier<3;tier++){
   const key='tier'+tier,x=342+tier*115,selected=tier===progress.tier
   const available=choices.includes(tier)
   const color=selected?ink:available?white:'#bdc8d0'
   this.box(x,94,111,37,selected?sun:available&&this.hover===key?'#425665':'#22313d',5)
   this.fit((golf?'Golf ':'')+garageName(variant(g.model,tier).mark),x+55.5,104,105,13.2,color,780,'center')
   const label=selected?'使用中':available?'切换':civic&&tier===2?'高手双冠 '+regularIds.filter(i=>g.records.expertWins[i]===2).length+'/'+regularIds.length:g.model===focusIndex?'标准夺冠 '+(g.records.focusWins[tier-1]?.size||0)+'/5':golf?difficulties[tier]+' '+g.records.golfWins(tier)+'/'+paintCourses.length:milestones[tier]+' 胜解锁'
   this.fit(label,x+55.5,121,104,10.9,selected?'#493713':available?cyan:'#a2b3bc',620,'center')
   if(available)this.hit(key,x,92,111,41)
  }
  this.paintStudioButton(g,545,294,147,29)
  this.garagePaint(g,m,348,351,106)
  const locked=!g.records.hasPaint(g.model)
  const active=!g.customPaint&&g.paint===special
  this.box(343,389,341,27,active?sun:this.hover==='paint'+special?'#384652':'#23313d',4)
  this.trophy(359,402,.71,active?ink:locked?pale:sun)
  this.fit(m.edition,375,403,140,12.9,active?ink:white,730)
  const requirement=g.model===focusIndex?'Focus 系完赛   '+Math.min(10,g.records.focusFinishes)+' / 10':civic?'Type R 高手夺冠  '+g.records.civicPaintWins+' / '+regularCourses.length:golf?'Golf R 完赛   '+g.records.rFinishes+' / 10':'指定赛道夺冠   '+g.records.paintWins+' / '+paintCourses.length
  this.fit(locked?requirement:active?'已装备':'装备限定涂装',672,403,151,12.1,active?ink:locked?pale:sun,650,'right')
  if(!locked)this.hit('paint'+special,343,389,341,27)
  this.fit('恢复默认',675,351,69,12.6,this.hover==='restore'?white:sun,680,'right');this.hit('restore',598,335,92,27)
  const state=g.records.colorProgress(g.model,m.tier)
  this.fit(state.unlocked===state.total?'普通车漆已集齐':'车漆 '+state.unlocked+'/'+state.total+'  ·  每场解锁 2 色',530,351,146,11.5,cyan,670,'center')
  const swatches=state.colors,spacingX=306.45/(swatches.length-1)
  for(const [j,i] of swatches.entries()){
   const x=360+j*spacingX,key='paint'+i
   const col='#'+paintColor(g.model,i,m.tier).toString(16).padStart(6,'0')
   this.dot(x,373,10.2,col,'#ffffff70',1.15)
   const accent=i===factory&&factoryFor(g.model,m.tier)[2]
   if(accent){
    const c=this.c;c.save();c.beginPath();c.arc(x,373,9.65,0,Math.PI*2);c.clip()
    this.line([[x-11,373],[x+11,367],[x+11,361],[x-11,361]],'#'+accent.toString(16).padStart(6,'0'),0,true);c.restore()
   }
   if(!state.available.includes(i)){
    this.dot(x,373,10.7,'#06131c99','#8295a2',.9)
    this.lock(x,373,.97)
    continue
   }
   const selected=!g.customPaint&&g.paint===i
   if(selected||this.hover===key)this.dot(x,373,12.7,'#00000000',selected?sun:white,selected?2.1:1.13)
   this.hit(key,x-spacingX/2,360,spacingX,28)
  }
  this.box(0,432,720,48,'#0b1117f5')
  this.fit('↑ ↓  选车     ← →  车漆     Q  换车型     C  自定义涂装     ↵  确认',30,456,395,12.7,white,640)
  const detail=civic?(m.manualOnly?'仅手动 · ':'')+'三段氮气 · +2%':g.model===focusIndex?'四段氮气 · 漂移小喷 · +1%':golf?'整喷 3.5 秒 · +1%':m.brand===2?'三段氮气':traits[m.brand]
  const mode=g.race.manual?'手动换挡':m.gearType==='MT'?'自动换挡辅助':'自动换挡'
  this.fit(m.manualOnly?detail:mode+'  ·  '+detail,690,456,250,12.4,sun,670,'right')
 }
 speed(r){
  const m=r.me,active=m.nitro>0,ready=nitroReady(m)
  const red=r.manual&&m.rpm>7200&&m.gear>0&&m.gear<m.spec.gearCount
  desktopFace(this,r)
  if(red&&!r.track.practice){
   this.slash(580,286,101,22,'#e95337')
   this.txt('D  升挡',630,297,13.5,white,780,'center')
  }
  if(r.track.practice)return
  this.slash(519,441,182,23,'#0a151de6')
  const segments=nitroSegments(m),cells=segments===4?20:18,per=cells/segments,pitch=(127-(segments-1)*4)/cells
  const val=m.charge+(active?m.nitro/fullBoostTime(m):0)
  this.txt(active?'喷射':ready?(segments>=3?'W ×'+ready:'W'):'氮气',542,453,11.7,ready||active?cyan:white,720,'center',.055)
  for(let k=0;k<cells;k++){
   const on=k<val*cells-.3
   const x=562+k*pitch+4*Math.floor(k/per)
   this.slash(x,448,pitch-.4,9,on?(k<ready*per||active?cyan:'#8abcc8'):'#39434d',.23)
  }
  if(m.driftBoost>0&&!m.finish)this.txt('漂移小喷',608,429,13,sun,810,'center')
  if(m.chase>.002&&!m.finish){
   this.slash(424,441,86,23,'#0a151dcf')
   this.txt('追赶 +'+(m.chase*223.2).toFixed(1),467,453,11.9,sun,700,'center',.078)
  }
 }
 onRoad(g){
  const r=g.race,c=this.c,t=r.track,m=r.me
  this.box(0,0,720,114,this.grad(0,0,0,114,[[0,'#07101a83'],[1,'#07101a00']]))
  this.box(0,306,720,174,this.grad(0,317,0,480,[[0,'#090e1500'],[1,'#040a129c']]))
  if(m.nitro>0){
   for(const side of [0,720]){
    const x=side?577:143
    this.box(side?x:0,0,143,480,this.grad(side,0,x,0,[[0,'#26d9ffc6'],[.14,'#18bcf54d'],[1,'#31c0f000']]))
    for(let j=0;j<15;j++){
     const q=((j*.618+r.time*1.53)%1),v=(j*19%17-8)*31
     const X=side+(side?-1:1)*(1-q)*115
     this.line([[X,224+v*(.8+q*.36)],[X+(side?-1:1)*(29+q*48),224+v*(.73+q*.24)]],'#a8faff69',.55+.64*q)
    }
   }
  }
  this.slash(-11,17,178,50,'#0b141de6');this.slash(161,17,14,50,sun)
  if(t.solo||t.practice){
   this.txt(t.practice?'换挡练习':'单人计时',16,31,12.1,pale,660)
   this.bold(Math.floor(clamp(m.s/r.total,0,1)*100)+'%',15,51,18.4,sun)
  }else{
   this.txt('排名',16,31,11.8,pale,610)
   this.bold(String(r.rank),15,51.3,23.8,sun)
   this.bold('/ '+r.cars.length,r.rank>9?51:36,53,13.5,white)
  }
  this.line([[91,26],[84,57]],'#ffffff4d',1.1)
  this.txt(t.practice?'挡位':'圈数',101,31,11.8,pale,610)
  this.bold(t.practice?'M'+m.gear:String(r.lap),99,51.3,23.8,white)
  if(!t.practice)this.bold('/ '+t.laps,122,53,14,white)
  this.slash(523,17,214,50,'#0b141de6')
  this.txt('用时',546,32,11.7,pale,620);this.bold(r.time>.001?lapsTime(r.time):'00:00.00',662,32,15.6,white,'right',.09)
  this.txt(t.laps===1?'剩余':'单圈',542,52.7,11.5,pale,620)
  const info=t.laps===1?Math.ceil(Math.max(0,t.len-m.s))+' m':r.time-r.last>.001?lapsTime(r.time-r.last):'00:00.00'
  this.bold(info,658,52.7,14,sun,'right',.09)
  this.line([[674,28],[668,57]],'#e5efff46',1)
  for(const x of [685,692])this.box(x,35,3.8,14,white,1.2)
  this.hit('pause',673,14,47,56)
  if(t.practice)trainingHUD(this,g);else navigatorMap(this,r,14,333,164,131,g.fullMap)
  this.speed(r)
  this.ghostHUD(g,14,76)
  if(g.phase==='count'||r.time<.74&&g.phase==='running'){
   const txt=g.phase==='count'?String(Math.max(1,Math.ceil(g.count/.78))):'GO'
   c.save();c.shadowColor=ink;c.shadowBlur=16;c.shadowOffsetY=5
   this.bold(txt,360,133,txt==='GO'?62:76,txt==='GO'?sun:white,'center');c.restore()
  }else if(r.wrong>.75)this.banner('逆向行驶    R 复位','#ff805d')
  else if(r.flash>0)this.banner((r.lap===t.laps?'最后一圈':'第 '+r.lap+' 圈')+'    '+lapsTime(r.splits.at(-1)),sun)
  if(this.junctionCue(g,360,115))return
  if(r.hintUntil>r.time&&g.phase==='running')this.banner(r.hintText,sun,147)
  if(r.boostAlert>0&&!m.nitro&&g.toast<=0)this.banner(nitroSegments(m)>=3?'W 短喷   ·   可用 '+nitroReady(m)+' 次':m.charge>=.99999?'氮气已满    W 喷射':'氮气半槽    W 短喷',cyan,100)
  if(g.toast>0)this.banner(g.msg,white,102)
 }
 runout(g){
  const {race:r,finishElapsed:t}=g,solo=r.track.solo
  const ease=x=>1-(1-clamp(x,0,1))**3
  const slide=ease((t-.035)/.43),show=ease((t-.17)/.42)
  const w=this.w,h=this.h,x=w/2,y=15-23*(1-slide),c=this.c
  const caption=solo?'计时完成':r.rank===1?'冠军冲线':'第 '+r.rank+' 名'
  // Leave the road and car unobscured. The flag and timing strip enter
  // together, followed by the smaller course caption and skip control.
  c.save()
  this.box(-w,0,3*w,127,this.grad(0,0,0,127,[[0,'#030b13bc'],[1,'#030b1300']]))
  this.box(-w,h-89,3*w,89,this.grad(0,h-89,0,h,[[0,'#030b1300'],[1,'#030b13a8']]))
  c.globalAlpha=slide
  c.save();c.translate(x,y)
  this.slash(-179,0,358,58,'#07131fee',.23)
  this.slash(-178,0,158,58,sun,.23)
  c.save();c.transform(1,0,-.19,1,-159,13)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2===0)this.box(i*7.5,j*8,7.6,8.1,ink)
  c.restore()
  this.fit(caption,-78,30,103,20.8,ink,870,'center')
  this.bold(lapsTime(r.me.finish),68,30,30,white,'center',.12)
  this.slash(172,0,12,58,white,.23)
  this.slash(190,0,7,58,sun,.23)
  c.globalAlpha=show
  this.box(-114,64,228,25,'#07131ecc',4)
  this.fit(courseName(r.track)+'   /   '+(solo?'单人计时':l(difficulties[r.level])+l('竞速',' race'))+'   ·   '+courseFormat(r.track),0,77,217,12.2,white,690,'center')
  c.restore()
  c.globalAlpha=ease((t-.26)/.32)
  const wait=(g.skipShot||t>=2.59)&&!g.fieldReady
  this.box(w-162,h-59,145,38,this.hover==='skipFinish'?'#354955f2':'#081725cc',6)
  if(!this.mobile&&!wait)this.keycap('↵',w-153,h-50,23,20)
  this.fit(wait?'正在确认全场用时':'跳过动画  ››',w-(this.mobile||wait?90:79),h-39,125,13.8,white,730,'center')
  if(!wait&&t>.24)this.hit('skipFinish',w-170,h-66,160,55)
  c.restore()
 }
 junctionCue(g,x,y){
  const r=g.race
  if(g.phase!=='running'||r.track.practice)return false
  const wrong=r.needsReset||r.penaltyLeft>0
  if(!wrong&&!straightAhead(r))return false
  const c=this.c
  c.save();c.translate(x,y)
  if(wrong){
   const timer=r.penaltyLeft>0?'  ·  '+Math.ceil(r.penaltyLeft)+' 秒':''
   const hint=r.resetQueued?'已确认复位':this.mobile?'点此复位':'按 R 复位'
   this.slash(-137,-21,274,42,'#291c16f5',.2)
   this.fit('走错路线  ·  '+hint+timer,0,1,255,15.5,'#ffbd82',790,'center')
   if(this.mobile)this.hit('reset',x-137,y-23,274,46)
  }else{
   this.slash(-92,-18,184,36,'#081921ee',.22)
   this.fit('请直行',0,1,101,18,white,830,'center')
   for(const sx of [-59,59]){
    this.line([[sx,9],[sx,-9]],sun,3.5)
    this.line([[sx-7,-2],[sx,-9],[sx+7,-2]],sun,3.5)
   }
  }
  c.restore()
  return true
 }
 banner(text,color,y=90){
  this.slash(248,y-15,224,32,'#09151fe0');this.txt(text,360,y+1,15,color,750,'center',.06)
 }
 resultName(a,y){
  this.fit(!a?.name||a.name==='车手'?l('车手'):a.name,470,y,119,15.8,white,760,'left',true)
  this.box(595,y-15,58,30,this.hover==='editName'?'#38586a':'#243e50',5)
  this.fit('改名',624,y,53,13.2,cyan,760,'center')
  this.hit('editName',589,y-19,70,38)
 }
 finish(g){
  const r=g.race,t=r.track,m=r.me,a=g.result,hasDraft=!!g.records.draft
  if(t.practice)return trainingFinish(this,g)
  if(!t.solo&&!g.resultDetails)return this.finishStandings(g)
  this.box(0,0,720,480,'#030a14a0');this.box(26,30,668,420,'#0d1721f7',13)
  this.slash(56,30,71,5,sun,.5);this.slash(132,30,14,5,white,.5)
  this.fit(courseName(t)+'    /    '+eventName(r),51,63,r.track.solo?360:257,13.3,pale,660)
  if(!t.solo){
   this.box(314,46,104,31,this.hover==='resultDetails'?'#345068':'#213744',5)
   this.txt('‹  全场成绩',366,62,13.1,cyan,740,'center')
   this.hit('resultDetails',309,40,113,41)
  }
  const headline=t.solo?'计时完成':r.rank===1?'夺得冠军！':'第 '+r.rank+' 名完赛'
  this.fit(headline,49,106,183,31.3,white,860)
  this.bold(lapsTime(r.time),413,107,30,sun,'right',.12)
  this.box(438,60,1,273,'#bfdce12c')
  this.fit(g.rankings?.finishStatus||'单人计时',462,74,162,14.2,pale,670)
  this.trophy(640,73,1.07,sun)
  this.bold(lapsTime(r.time),461,109,19.6,sun)
  this.txt('总用时',664,110,13,white,700,'right')
  {
   this.box(48,140,369,99,'#192732',7)
   const items=[t.laps>1?[t.laps===3?'三圈用时':'首圈  /  末圈',(t.laps===3?r.splits:[r.splits[0],r.splits.at(-1)]).map(lapsTime).join(t.laps===3?'  ·  ':'  /  ')]:['赛程',(t.len/1000).toFixed(2)+' 公里'],['最高车速',Math.round(r.peak)+' km/h'],['氮气  /  捷径',m.chargesUsed+' 次  /  '+m.taken+' 次']]
   for(const [i,[label,val]] of items.entries()){
    this.txt(label,65,159+i*30,13,pale,620)
    this.txt(val,400,159+i*30,t.laps===3&&!i?13.4:15.1,white,740,'right')
   }
   const progress=g.records.progress[m.model]
   const rewards=[]
   if(a?.promoted)rewards.push(variant(m.model,progress.tier).mark)
   if(a?.golfAward)rewards.push(a.golfAward)
   if(a?.civicAward)rewards.push(a.civicAward)
   if(a?.focusAward)rewards.unshift(a.focusAward)
   if(a?.focusWrap)rewards.push(rallyEdition)
   if(a?.miniUnlock)rewards.unshift('NIMI Choper C')
   const status=rewards.length?l('解锁')+' '+rewards.map(v=>l(v)).join(isEnglish()?', ':'、')+'!':garageName(m.spec.name)
   this.fit(status,51,260,235,14.2,a?.golfAward||a?.promoted||a?.civicAward||a?.focusAward||a?.focusWrap||a?.miniUnlock?sun:white,720)
   this.fit('车系 '+progress.finishes+' 场 · '+progress.wins+' 胜',412,260,116,12.6,cyan,720,'right')
   const racingR=m.model===golfIndex&&m.spec.tier===2&&g.records.rFinishes<=10
   const wrapStatus=a?.golfWrap?'Golf R 完赛 10 场  ·  '+golfPaintAward+'已解锁':golfPaintAward+'  ·  Golf R 完赛 '+g.records.rFinishes+' / 10'
   if(t.solo){
    if(t.source===14&&!g.records.focusUnlocked)this.txt('Focus目标 '+targetTime()+'  ·  还差 '+Math.max(0,r.time-focusLimit).toFixed(2)+' 秒',51,316,13,cyan,700)
    else if(r.model===focusIndex)this.txt(rallyEdition+'  ·  Focus 系完赛 '+Math.min(10,g.records.focusFinishes)+' / 10',51,316,13,cyan,700)
    else if(racingR)this.txt(wrapStatus,51,316,13,cyan,700)
   }else{
    const hasChallenge=paintCourses.some(course=>course.name===t.name)
    const wins=g.records.winsByLevel[r.level]
    const club=r.level<3&&hasChallenge&&!a?.bonus
    const total=club?g.records.golfWins(r.level):g.records.paintWins
    let label=a?.bonus?'限定涂装已解锁':a?.first?'这张图首次夺冠！':'指定赛道夺冠  ·  车型不限'
    if(club){
     const car=variant(golfIndex,r.level).name.slice(3)
     label=difficulties[r.level]+'冠军  ·  '+car+(a?.levelFirst?'   +1':'')
    }
    this.trophy(64,289,1.02)
    this.fit(label,86,289,248,13.6,sun,740)
    this.bold(total+' / '+paintCourses.length,408,289,14.2,white,'right')
    const expert=r.level===2&&r.rank===1
    if(t.source===14&&!g.records.focusUnlocked)this.txt('Focus目标 '+targetTime()+'  ·  还差 '+Math.max(0,r.time-focusLimit).toFixed(2)+' 秒',51,316,13,cyan,700)
    else if(r.model===focusIndex){
     const n=m.spec.tier||0,step=n===2?'RS 已解锁':(n===1?'RS':'ST')+' 挑战 '+g.records.focusWins[n].size+'/5'
     this.txt(step+'    ·    '+rallyEdition+' 完赛 '+Math.min(10,g.records.focusFinishes)+'/10',51,316,13,cyan,700)
    }else if(expert&&a?.civicStep){
     const at=civicCourses.findIndex(q=>q.name===t.name)
     const progressText=m.model===civicIndex&&m.spec.tier===2?'Type R 专属  ·  高手夺冠 '+g.records.civicPaintWins+' / '+regularCourses.length:'Type R  ·  本图高手夺冠 '+g.records.expertWins[at]+' / 2'
     this.fit(progressText+(racingR?'    R 完赛 '+g.records.rFinishes+'/10':''),51,316,360,13,cyan,700)
    }else if(racingR)this.txt(wrapStatus,51,316,13,cyan,700)
    else{
     const w=364/paintCourses.length
     paintCourses.forEach((course,i)=>{
      const on=club?wins.has(course.name):g.records.won(course)
      this.slash(50+i*w,312,w-4,5,on?sun:'#425568',.56)
     })
    }
   }
  }
  if(a?.newTitles?.length||a?.newColors?.length)this.drawRewards(g,a,m)
  if(!hasDraft){
   this.box(457,158,208,126,'#16262d',7)
   this.resultName(a,185)
   this.fit(a?.stored?(t.solo?'成绩已保存':'生涯进度已保存'):'仅本场有效',561,219,196,13.1,a?.stored?cyan:'#ffa07a',660,'center')
   this.fit(t.solo?'世界排名查看成绩':'本图本难度累计 '+g.records.mapWinCount(t,r.level)+' 胜',561,251,193,13.3,pale,630,'center')
  }else if(a?.stored===false)this.txt('仅本次运行有效',560,317,12.2,'#ff956f',650,'center')
  this.box(48,339,622,1,'#d5edfe27')

  this.primary(46,365,227,'再来一局','primary')
  for(const [x,key,title] of [[366,'world',t.solo?'世界排名':'胜场榜'],[566,'home','返回主菜单']]){
   this.box(x-77,369,154,41,this.hover===key?'#324858':'#1d2d39',6)
   this.txt(title,x,390,14.7,this.hover===key?sun:white,710,'center')
   this.hit(key,x-80,365,160,50)
  }
 }
 finishStandings(g){
  const r=g.race,a=g.result,rows=r.order,first=rows[0].finish,rank=r.rank
  const draft=!!g.records.draft
  this.box(0,0,720,480,'#030b15b5')
  this.box(17,14,686,452,'#0c1721fa',12)
  this.slash(42,14,69,4,sun,.5);this.slash(117,14,14,4,white,.5)
  this.txt(courseName(r.track)+'   /   '+l(difficulties[r.level])+l('竞速',' race')+'   ·   '+courseFormat(r.track),37,40,12.6,pale,670)
  this.txt('全场成绩',36,73,25.5,white,850,'left',.10)
  this.bold(lapsTime(r.me.finish),420,73,27,sun,'right',.13)
  this.box(438,34,1,341,'#2c3e4b')
  const heading=[['名次',57,'center'],['车手',83],['车型',188],['用时',347,'right'],['距榜首',421,'right']]
  for(const [title,x,align] of heading)this.txt(title,x,106,11.8,'#b0c3cd',640,align||'left')
  for(const [i,car] of rows.entries()){
   const own=car===r.me,y=132+i*25.2,col=own?sun:white
   const name=own?a?.name||'车手':'AI '+String(car.id).padStart(2,'0')
   const gap=(Math.floor(car.finish*100)-Math.floor(first*100))/100
   const paint='#'+car.color.toString(16).padStart(6,'0')
   this.box(34,y-11.6,394,23.3,own?'#304523':i%2?'#142430':'#192b38',3.5)
   if(own)this.box(34,y-11.6,3.4,23.3,sun,1.6)
   this.bold(String(i+1).padStart(2,'0'),56,y+.3,13.1,own?sun:['#ffd470','#d7e6f1','#e3a177'][i]||'#b0c2cf','center',.10)
   this.fit(name==='车手'?l('车手'):name,83,y,own?69:88,13,col,own?820:670,'left',true)
   if(own){this.box(154,y-8,20,16,sun,3);this.txt('你',164,y+.4,10.5,ink,830,'center')}
   this.box(188,y-6,4,12,paint,1.6)
   this.fit(car.spec.mark,198,y,72,12.2,own?white:'#d0dfe8',660)
   this.bold(lapsTime(car.finish),348,y,13.4,col,'right',.07)
   this.txt(i===0?'领先':'+'+gap.toFixed(2),421,y,12.1,own?sun:i===0?'#ffda79':'#adbfcb',650,'right')
  }
  this.trophy(472,49,1.05,rank===1?sun:cyan)
  this.txt(rank===1?'夺得冠军！':'第 '+rank+' 名完赛',493,50,21,white,820,'left',.06)
  this.fit(garageName(r.me.spec.name),461,82,201,13.8,pale,690)
  this.box(459,99,206,30,this.hover==='resultDetails'?'#315362':'#1c3541',5)
  this.txt('查看个人详情',this.mobile?561:544,114,13,cyan,750,'center')
  if(!this.mobile)this.keycap('T',626,105,19,18,cyan)
  this.hit('resultDetails',456,95,213,37)
  if(!draft){
   this.box(458,148,207,142,'#152832',7)
   this.resultName(a,175)
   this.txt(a?.stored?'生涯进度已保存':'仅本场有效',562,207,13.1,a?.stored?cyan:'#ffae86',700,'center')
   this.txt(difficulties[r.level]+' · 本图累计胜场',562,237,13.1,pale,650,'center')
   this.txt(g.records.mapWinCount(r.track,r.level)+' 胜',562,264,13.1,white,730,'center')
  }
  this.fit(draft&&a?.stored===false?'仅本次运行有效':g.rankings?.finishStatus||'',562,310,205,11.9,a?.stored===false?'#ffae86':cyan,660,'center')
  const awards=(a?.newTitles?.length||0)+(a?.newColors?.length||0)
  const carAward=a?.focusAward?(a.focusAward+(a.focusWrap?' + '+rallyEdition:'')):a?.focusWrap?rallyEdition+' 涂装':a?.promoted?variant(r.model,g.records.progress[r.model].tier).mark:a?.golfAward||a?.civicAward||(a?.bonus?'限定涂装':'')
  if(awards||carAward){
   this.box(458,325,208,44,this.hover==='rewards'?'#274756':'#19313c',6)
   this.trophy(476,347,.81,sun)
   this.fit(carAward?l('解锁')+' '+l(carAward):'新称号 ×'+a.newTitles.length+'  ·  车漆 ×'+a.newColors.length,493,347,150,12.7,sun,740)
   this.txt('›',652,347,19,cyan,760,'center')
   this.hit(awards?'rewards':'resultDetails',455,322,214,51)
  }
  this.box(34,383,650,1,'#32444e')
  this.primary(34,397,225,'再来一局','primary')
  for(const [x,key,label] of [[371,'world','胜场榜'],[586,'home','返回主菜单']]){
   this.box(x-91,400,182,43,this.hover===key?'#324858':'#1f3240',6)
   this.txt(label,x,422,14.5,this.hover===key?sun:white,710,'center')
   this.hit(key,x-94,397,188,49)
  }
 }
 drawRewards(g,a,m){
  const awards=[...a.newTitles.map(name=>({name})),...a.newColors.map(id=>({name:paintName(m.model,id,m.spec.tier),id}))]
  const page=g.rewardPage||0,pages=Math.ceil(awards.length/8)
  if(!page){
   this.box(46,276,376,56,'#0d1721',5)
   this.box(48,277,369,51,this.hover==='rewards'?'#24454e':'#16313c',6)
   this.trophy(64,292,.73,sun)
   const summary=[a.newTitles.length?'新称号 ×'+a.newTitles.length:'',a.newColors.length?'车漆 ×'+a.newColors.length:''].filter(Boolean).join('   ·   ')
   this.txt(summary,82,292,12.8,sun,740)
   this.fit(awards.map(v=>v.name).join('、'),61,313,287,12.4,white,665)
   this.txt('查看 ›',401,303,13.1,cyan,720,'right')
   this.hit('rewards',48,274,369,57)
   return
  }
  this.box(45,133,377,200,'#0d1721',7)
  this.box(48,135,369,191,'#132630',7)
  this.txt('本场解锁',61,155,15,sun,770)
  if(pages>1)this.txt(page+' / '+pages,151,155,12,pale,650)
  this.txt(page===pages?'收起  ×':'下一页  ›',403,155,13.1,cyan,730,'right')
  this.box(60,172,344,1,'#39505a')
  for(const [i,v] of awards.slice((page-1)*8,page*8).entries()){
   const x=62+(i%2)*177,y=194+Math.floor(i/2)*36
   if(v.id==null)this.trophy(x+6,y,.7,sun)
   else this.dot(x+6,y,6.5,'#'+paintColor(m.model,v.id,m.spec.tier).toString(16).padStart(6,'0'),'#afc2cd',1.2)
   this.fit(v.name,x+21,y,149,Math.min(13.1,149/Array.from(v.name).length),white,700)
  }
  this.hit('rewards',47,133,372,199)
 }
 dialog(g){
  const r=g.race,practice=r.track.practice
  this.box(0,0,720,480,'#030a14a3');this.box(165,55,390,365,'#0d161df7',13)
  this.slash(203,55,74,5,sun,.6);this.slash(281,55,13,5,white,.6)
  this.txt(courseName(r.track)+'    /    '+eventName(r),360,90,13,pale,630,'center')
  this.txt('比赛暂停',360,132,32,white,850,'center',.11)
  if(this.mobile){
   this.txt(g.touch.scheme?'双侧转向 · 松开刹车自动加速':'左手转向 · 松开刹车自动加速',360,180,14,white,680,'center')
   this.txt(practice?'看黄色转速区，点 + 升挡，点 − 降挡':'停稳后长按刹车倒车 · 点闪电键喷射氮气',360,211,13.4,white,650,'center')
   this.txt(r.manual?(g.touch.assist&&!practice?'＋ 升挡    − 降挡    ·    刹车降挡辅助已开':'＋ 升挡   − 降挡   刹车滑到 − 可同时降挡'):'自动挡',360,244,14,sun,760,'center')
  }else{
  this.txt('↑ 加速    S 或 ↓ 脚刹'+(practice?'':'    ↓ 倒车')+'    ← → 转向',360,180,13.4,white,630,'center')
  this.txt(practice?'空格 手刹      R 重新练习':'W 氮气      空格 手刹      R 复位',360,211,14.1,white,620,'center')
  this.txt(r.manual?'手动挡     A 降挡     D 升挡':'自动挡',360,242,13.8,sun,640,'center')
  this.txt('M '+l(g.sound?'静音':'开启声音')+'         P '+l('继续比赛'),360,269,12.6,pale,620,'center')
  }
  this.primary(226,293,268,'继续比赛','primary')
  this.txt('重新发车',287,377,14,this.hover==='restart'?sun:white,660,'center');this.hit('restart',230,357,118,40)
  this.line([[360,369],[360,385]],'#7790a7',1)
  this.txt('返回主菜单',431,377,14,this.hover==='home'?sun:white,660,'center');this.hit('home',370,357,122,40)
  this.audioIcon(g.sound)
 }
 draw(g){
  const wide=this.mobile&&!g.achievements&&['menu','garage','count','running','runout'].includes(g.phase)
  const c=this.c
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.el.width,this.el.height)
  this.layout(wide);this.hits=[]
  if(g.paintStudio?.opened)return
  if(g.phase==='runout')return this.runout(g)
  if(wide){
   if(g.phase==='menu')return mobileMenu(this,g)
   if(g.phase==='garage')return mobileGarage(this,g)
   return mobileRace(this,g)
  }
  if(this.mobile&&g.phase==='practice')this.box(-750,-200,2250,900,'#050c1466')
  if(g.achievements)showAchievements(this,g)
  else if(g.phase==='menu')this.menu(g)
  else if(g.phase==='garage')this.garage(g)
  else if(g.phase==='practice')trainingMenu(this,g)
  else if(g.phase==='finish')this.finish(g)
  else if(g.phase==='pause')this.dialog(g)
  else this.onRoad(g)
 }
}
