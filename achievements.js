import {courseName,garageName} from './names.js'
import {titleCategories,titleLayout} from './career-titles.js'
import {courses,regularCourses,regularIds} from './track.js'
import {paintCourses} from './records.js'
import {variant,milestones,focusLimit,focusSources} from './progression.js'
import {models,upgradeModels,civicIndex,golfIndex,focusIndex,miniIndex,difficulties,golfPaintAward,rallyEdition} from './fleet.js'

const lime='#ffd23c',white='#f6faf9',muted='#acbdca',dark='#0b151e',cyan='#6ce8dd'
const levelColors=[lime,cyan,'#ffb86b']
const golfNames=[0,1,2].map(i=>variant(golfIndex,i).name.slice(3))

// Completion counts describe actual finishes, even when all cars are available.
export function achievementSummary(records){
 const upgrades=upgradeModels.reduce((n,i)=>n+milestones.slice(1).filter(wins=>records.progress[i].wins>=wins).length,0)
 const cars=records.winsByLevel.filter((_,i)=>records.golfWins(i)===paintCourses.length).length
 const wraps=Number(records.paintWins===paintCourses.length)+Number(records.rFinishes>=10)
 const civic=Number(records.progress[civicIndex].wins>=10)+Number(records.civicUnlocked)+Number(records.civicPaint)
 const focus=records.focusTier+1+Number(records.focusPaint)
 return {upgrades,cars,wraps,civic,focus,earned:upgrades+cars+wraps+civic+focus,total:upgradeModels.length*2+12}
}

export function showAchievements(ui,g){
 const {page}=g.achievements,records=g.records
 const stats=achievementSummary(records),rows=records.titleRows(),earned=rows.filter(r=>r.unlocked).length
 ui.box(0,0,720,480,'#050c14ce')
 ui.box(20,15,680,450,'#0c171ffb',12)
 ui.slash(48,15,65,4,lime,.5)
 ui.slash(119,15,13,4,white,.5)
 ui.trophy(55,49,1.38)
 ui.fit('成就',80,49,65,23,white,820)
 ui.fit('车库',151,50,33,12.5,muted,680)
 ui.bold(stats.earned+' / '+stats.total,187,50,14,lime)
 ui.box(268,38,1,22,'#394a56')
 ui.txt('称号',284,50,12.5,muted,680)
 ui.bold(earned+' / '+rows.length,321,50,14,cyan)
 const featured=rows.find(row=>row.equipped)
 if(featured){
  ui.box(398,33,180,31,ui.hover==='removeTitle'?'#32505a':'#16373e',5)
  ui.fit(featured.name,408,49,144,11.6,cyan,760)
  ui.txt('×',564,49,17,cyan,660,'center')
  ui.hit('removeTitle',398,32,180,33)
 }
 ui.box(590,33,88,31,ui.hover==='close'?'#394a58':'#20303c',5)
 ui.txt('返回',ui.mobile?634:601,49,13,white,700,ui.mobile?'center':'left')
 if(!ui.mobile)ui.keycap('Esc',637,39,29,19)
 ui.hit('close',583,25,107,46)
 const tabs=['Golf','车型升级','专属涂装','Civic','车手称号','专家挑战','Focus']
 tabs.forEach((title,i)=>{
  const x=42+i*91.5,on=page===i,key='tab'+i
  ui.box(x,79,86.5,36,on?lime:ui.hover===key?'#394c5b':'#1e2d39',5)
  ui.fit(title,x+43.25,98,80,12.6,on?dark:i===4?cyan:white,770,'center')
  ui.hit(key,x,76,86.5,42)
 })
 if(page===0)drawGolf(ui,records)
 if(page===1)drawUpgrades(ui,records)
 if(page===2)drawPaint(ui,records)
 if(page===3)drawCivic(ui,records)
 if(page===4)return drawTitles(ui,g.achievements,rows)
 if(page===5)return drawExpert(ui,g)
 if(page===6)return drawFocus(ui,g)
 ui.box(42,419,636,1,'#30414c')
 ui.txt(ui.mobile?'点上方标签切换分类':'←  →   切换分类',44,441,12,muted,640)
 ui.txt(['点选赛道格，前往对应难度的比赛','同一车系累计胜场，切换已解锁车型也可继续','指定赛道可混用车型和难度，计时赛也可累计 R 完赛','点击赛道，前往高手难度八人赛'][page],676,441,12.3,muted,620,'right')
}
function drawGolf(ui,records){
 ui.txt('在同一难度赢齐 '+paintCourses.length+' 条指定赛道，解锁对应车型。',44,139,13.7,white,650)
 const left=208,w=462/paintCourses.length
 for(const [i,course] of paintCourses.entries()){
  const x=left+(i+.5)*w
  ui.bold(String(i+1).padStart(2,'0'),x,165,11.5,muted,'center')
  ui.fit(courseName(course),x,182,w-6,10.6,white,670,'center')
 }
 for(const [level,set] of records.winsByLevel.entries()){
  const y=198+level*61,col=levelColors[level],count=records.golfWins(level),done=count===paintCourses.length
  ui.box(42,y,634,54,'#172630',6)
  ui.box(42,y+7,3,40,col,2)
  ui.fit(golfNames[level],55,y+17,143,15.2,white,780)
  ui.txt(difficulties[level]+'  ·  '+(done?'已达成':count+' / '+paintCourses.length),55,y+38,12,col,690)
  for(const [i,course] of paintCourses.entries()){
   const x=left+i*w,key='challenge-'+level+'-'+courses.indexOf(course),hit=ui.hover===key,won=set.has(course.name)
   ui.box(x+3,y+6,w-6,42,hit?'#455867':won?col+'2e':'#22343f',5)
   if(won)ui.trophy(x+w/2,y+27,.92,col)
   else if(hit)ui.txt('前往',x+w/2,y+27,12,white,780,'center')
   else ui.dot(x+w/2,y+27,2.4,'#657c89')
   ui.hit(key,x,y+1,w,52)
  }
 }
 ui.txt('每个难度独立记录，同一张图重复夺冠只亮一格。',44,397,12.1,muted,620)
}
function drawUpgrades(ui,records){
 ui.txt('起始车型',55,139,12.4,muted,680)
 ui.txt('累计胜场',189,139,12.4,muted,680,'center')
 ui.txt(milestones[1]+' 胜解锁',266,139,12.4,muted,680)
 ui.txt(milestones[2]+' 胜解锁',476,139,12.4,muted,680)
 for(const [row,i] of upgradeModels.entries()){
  const y=155+row*53,p=records.progress[i]
  const mini=i===miniIndex,miniLocked=mini&&!records.canDrive(miniIndex)
  ui.box(42,y,635,45,row%2?'#15232d':'#1c2c37',4)
  ui.fit(garageName(models[i].name),55,y+(mini?9:18),116,mini?12.6:13.2,white,690)
  if(mini)ui.txt(miniLocked?'常规赛道夺冠 '+records.miniUnlockWins+'/3':'Choper C 已解锁',55,y+29,10.4,miniLocked?lime:muted,650)
  ui.bold(String(p.wins),190,y+18,14,lime,'center')
  for(const tier of [1,2]){
   const x=tier===1?255:464,limit=milestones[tier],on=p.wins>=limit
   const color=on?lime:muted
   if(on)ui.trophy(x+12,y+17,.74,color)
   else ui.dot(x+12,y+17,4.2,'#12222e','#69808e',1.3)
   const label=variant(i,tier).mark
   ui.fit(label,x+26,y+15,168,13.5,on?white:muted,690)
   ui.box(x+26,y+28,154,2.6,'#455561',1)
   if(p.wins)ui.box(x+26,y+28,154*Math.min(1,p.wins/limit),2.6,color,1)
  }
 }
}
function drawPaint(ui,records){
 const cards=[
  {title:'四车系限定涂装',desc:paintCourses.length+' 条指定赛道各夺冠一次 · 奥迪、宝马、奔驰、NIMI',n:records.paintWins,goal:paintCourses.length,color:lime},
  {title:golfPaintAward,desc:'驾驶Golf R 在竞速或计时中完赛 10 次',n:Math.min(10,records.rFinishes),goal:10,color:cyan}
 ]
 for(const [j,entry] of cards.entries()){
  const y=134+j*139,{title,desc,n,goal,color}=entry
  ui.box(42,y,636,126,'#182733',8)
  ui.trophy(66,y+26,1.03,n===goal?color:'#6a8495')
  ui.txt(title,88,y+25,17.5,white,790)
  ui.txt(desc,60,y+53,13.1,muted,630)
  ui.bold(n+' / '+goal,657,y+27,18,color,'right')
  if(j===0){
   for(const [i,course] of paintCourses.entries()){
    const x=59+i*75.7,on=records.won(course)
    ui.box(x,y+74,70,34,on?color+'30':'#243743',4)
    ui.fit(courseName(course),x+35,y+91,66,10.5,on?color:muted,700,'center')
   }
  }else{
   for(let i=0;i<10;i++)ui.slash(62+i*60.2,y+75,56,9,i<n?color:'#395061',.3)
   ui.txt(n===10?'已达成 · R-Line、GTI 和 R 均可装备':'R-Line、GTI 和 R 共用这套涂装',60,y+103,12.6,color,640)
  }
 }
}

function drawCivic(ui,b){
 const count=b.civicMedals
 ui.txt('Civic Type R',44,141,19,white,820)
 ui.txt(b.civicUnlocked?'已解锁  ·  常规赛道高手各夺冠 2 次':'常规赛道高手各夺冠 2 次，车型不限',189,141,13.2,muted,680)
 ui.bold(count+' / '+2*regularCourses.length,674,141,16,lime,'right')
 const cols=Math.ceil(regularCourses.length/2),step=639/cols
 for(const [i,course] of regularCourses.entries()){
  const x=43+i%cols*step,y=164+Math.floor(i/cols)*65,key='challenge-2-'+regularIds[i]
  ui.box(x,y,step-5,59,ui.hover===key?'#354c57':'#1b2d3a',6)
  ui.fit(shortName(course),x+6,y+17,step-41,10.1,white,720)
  ui.bold(String(i+1).padStart(2,'0'),x+step-14,y+17,11.7,muted,'right')
  for(const j of [0,1])ui.trophy(x+22+28*j,y+41,.98,b.expertWins[regularIds[i]]>j?lime:'#597080')
  ui.dot(x+step-25,y+41,5.3,b.civicWins.has(course.name)?cyan:'#233742',b.civicWins.has(course.name)?cyan:'#657d8c',1.4)
  ui.hit(key,x,y,step-3,61)
 }
 ui.txt('Civic TCR 涂装',44,318,17.4,white,815)
 ui.txt(b.civicPaint?'已解锁  ·  Type R 高手常规赛道各夺冠 1 次':'Type R 在常规赛道高手各夺冠 1 次',200,318,13,muted,650)
 ui.bold(b.civicPaintWins+' / '+regularCourses.length,674,318,16,cyan,'right')
 ui.box(43,344,633,52,'#162933',7)
 ui.trophy(61,370,1,lime)
 ui.txt('高手冠军',80,370,13,white,680)
 ui.dot(191,370,5.3,cyan)
 ui.fit('Type R 冠军',206,370,108,13,white,680)
 ui.fit('Sport 初始可用  ·  Si 本田 '+Math.min(10,b.progress[civicIndex].wins)+'/10 胜  ·  Type R 仅手动',660,370,336,13,muted,650,'right')
}

function drawTitles(ui,a,rows){
 const {groups,pages,perPage}=titleLayout(rows,a.category)
 const sheet=Math.min(a.sheet,pages-1)
 for(const [i,name] of titleCategories.entries()){
  const key='category'+i,x=43+i*102,selected=i===a.category
  const list=rows.filter(r=>r.category===name),count=list.filter(r=>r.unlocked).length
  ui.box(x,124,97,33,selected?'#1b4249':ui.hover===key?'#334955':'#172731',5)
  ui.fit(name,x+6,141,50,12.1,selected?cyan:white,740)
  ui.txt(count+'/'+list.length,x+92,141,10.8,selected?cyan:muted,680,'right')
  if(selected)ui.box(x+12,154,73,2.5,cyan,1.25)
  ui.hit(key,x,121,97,39)
 }
 ui.txt('点亮后可佩戴，再点一次卸下',675,141,12.2,muted,630,'right')
 const visible=groups.slice(sheet*perPage,(sheet+1)*perPage)
 for(const [i,stages] of visible.entries()){
  const {description,value,group}=stages[0],y=167+i*61
  const goal=stages.find(row=>!row.unlocked)?.target||stages.at(-1).target
  const done=stages.every(r=>r.unlocked),long=['settings','finishes'].includes(group)
  const start=long?243:stages.length===3?289:stages.length===2?348:456
  const unit=group.startsWith('paint')?' 款':group==='king'?' 格':['once','twice'].includes(group)?' 图':group==='finishes'||group.startsWith('brand')?' 场':' 次'
  ui.box(43,y,634,55,'#182934',6)
  ui.box(43,y+9,3,37,done?lime:value?cyan:'#435966',1.5)
  const label=group==='partial'?'只短喷，单局至少 4 次，三段车 6 次':description
  ui.fit(label,56,y+18,start-64,12.6,white,675)
  ui.txt(Math.min(value,goal)+' / '+goal+unit,56,y+38,11.6,done?lime:muted,660)
  const width=start-162
  ui.box(138,y+36,width,4,'#344751',2)
  if(value)ui.box(138,y+36,Math.max(2,width*Math.min(1,value/goal)),4,done?lime:cyan,2)
  const widths=long?[109,109,208]:stages.map(()=> (670-start)/stages.length)
  let x=start
  for(const [j,r] of stages.entries()){
   const key='wear-'+r.id,w=widths[j]-5,on=r.equipped,unlocked=r.unlocked
   ui.box(x,y+6,w,43,on?lime:unlocked?(ui.hover===key?'#306164':'#1d484c'):'#21333f',5)
   ui.fit(r.name,x+w/2,y+21,w-6,12.8,on?dark:unlocked?white:'#adc0cb',740,'center')
   ui.txt(on?'佩戴中':unlocked?'可佩戴':r.target+unit,x+w/2,y+37,10.7,on?'#493713':unlocked?cyan:'#91a7b4',650,'center')
   if(unlocked)ui.hit(key,x,y+3,w,49)
   x+=widths[j]
  }
 }
 ui.box(42,418,636,1,'#30414c')
 ui.txt(ui.mobile?'同一场比赛可以同时拿到多个称号':'← → 切换分类    ↑ ↓ 翻页    一场可以拿多个称号',44,441,12.1,muted,620)
 if(pages>1){
  for(const [key,label,x] of [['backSheet','上一页',478],['nextSheet','下一页',609]]){
   ui.box(x,426,68,30,ui.hover===key?'#395260':'#213541',5)
   ui.txt(label,x+34,441,12.6,white,700,'center')
   ui.hit(key,x-2,421,72,40)
  }
  ui.bold((sheet+1)+' / '+pages,577,442,13.1,cyan,'center')
 }
}
function drawExpert(ui,g){
 const b=g.records,{won,total}=b.expertProgress,earned=won===total||b.retained.includes('king')
 ui.trophy(56,141,1.04,earned?lime:'#8297a3')
 ui.txt('王者之姿',76,141,16.2,white,790)
 ui.txt(earned?'王者之姿已获得 · 专家车队全员满改':regularCourses.length+' 条常规赛道各赢下新手、标准、高手',169,141,13,earned?lime:muted,670)
 ui.bold(won+' / '+total,670,141,17,lime,'right')
 const lines=Math.ceil(regularCourses.length/2),pitch=222/lines
 for(const col of [0,1]){
  const left=43+col*322
  ui.txt('赛道',left+12,173,12,muted,660)
  for(let j=0;j<3;j++)ui.txt(difficulties[j],left+135+j*70,173,12.7,levelColors[j],700,'center')
  for(const [i,t] of regularCourses.slice(col*lines,(col+1)*lines).entries()){
   const id=regularIds[col*lines+i],y=186+i*pitch,cy=y+pitch/2
   ui.box(left,y+1,313,pitch-2,'#192a36',5)
   ui.bold(String(col*lines+i+1).padStart(2,'0'),left+9,cy,11.2,muted)
   ui.fit(shortName(t),left+30,cy,69,10.4,white,690)
   for(let j=0;j<3;j++){
    const key='challenge-'+j+'-'+id,x=left+103+70*j,pass=b.mapWinCount(t,j)>0
    ui.box(x,y+3,64,pitch-6,ui.hover===key?'#405360':pass?levelColors[j]+'2d':'#253946',4)
    if(pass)ui.trophy(x+32,cy,.87,levelColors[j])
    else if(ui.hover===key)ui.txt('前往',x+32,cy,12.3,white,690,'center')
    else ui.dot(x+32,cy,2.4,'#748c99')
    ui.hit(key,x,y,64,pitch-1)
   }
  }
 }
 ui.box(42,418,636,1,'#30414c')
 ui.txt('点任意赛道格，切换到对应比赛。',44,441,12.5,muted,630)
 {
  const key='challenge-3-'+g.selected
  ui.box(471,425,206,32,ui.hover===key?'#ffe88c':lime,5)
  ui.fit('挑战专家  ·  '+courseName(courses[g.selected]),574,442,194,13.3,dark,770,'center')
  ui.hit(key,471,422,206,38)
 }
}

const shortName=courseName
export const targetTime=()=>String(Math.floor(focusLimit/60)).padStart(2,'0')+':'+String(focusLimit%60).padStart(2,'0')
function drawFocus(ui,g){
 const b=g.records,levels=b.focusWins,tier=b.focusTier
 const mark=(name,x,y,w,h,enabled,active=false)=>{
  ui.box(x,y,w,h,active?'#244636':enabled&&ui.hover===name?'#3b5561':enabled?'#254250':'#1b2d39',6)
  if(enabled)ui.hit(name,x,y-1,w,h+2)
 }
 ui.box(42,129,636,71,'#172d3b',7)
 ui.box(42,136,3,57,cyan,2)
 ui.txt('Focus',57,150,18.5,white,820)
 ui.txt('纽博格林北环  ·  完整 1 圈  ·  比赛或计时',57,179,13.1,muted,660)
 ui.bold(targetTime(),474,154,24,lime,'right')
 ui.txt('目标用时以内',474,180,12.3,muted,640,'right')
 mark('focus-time',501,143,160,44,true)
 ui.txt(b.focusUnlocked?'已解锁  ·  再挑战':'前往纽北计时  ›',581,165,14,cyan,760,'center')
 ui.txt('标准难度  ·  在以下五张图各夺冠一次',44,221,13.2,white,720)
 ui.txt('点选赛道可直接切换车型和比赛',676,221,11.8,muted,620,'right')
 for(const n of [0,1]){
  const y=239+n*59,enabled=b.canDrive(focusIndex)&&tierChoicesFor(b,n)
  const wins=levels[n],done=tier>n
  ui.fit(n?'ST  →  RS':'Focus  →  ST',46,y+13,130,14.1,done?lime:white,750)
  ui.txt(done?'已解锁':enabled?'已夺冠 '+wins.size+' / 5':'需先解锁'+(n?' ST':'Focus'),46,y+36,11.9,done?lime:muted,640)
  for(const [j,source] of focusSources.entries()){
   const t=courses.find(c=>c.source===source)
   if(!t)continue
   const x=178+j*101,won=wins.has(source),key='focus-'+n+'-'+source
   mark(key,x,y,95,49,enabled,won)
   ui.fit(shortName(t),x+47.5,y+15,91,12.5,enabled?white:muted,700,'center')
   if(won)ui.trophy(x+47.5,y+34,.78,lime)
   else if(!enabled)ui.lock(x+47.5,y+34,.85,'#78909f')
   else ui.txt('前往  ›',x+47.5,y+35,11.9,cyan,690,'center')
  }
 }
 ui.box(42,361,636,46,'#172a36',6)
 ui.trophy(64,384,.96,b.focusPaint?lime:muted)
 ui.fit(rallyEdition,82,384,82,15,white,770)
 ui.fit('Focus全系合计完赛 10 场，比赛和计时都算',169,384,413,13,muted,630)
 ui.bold(Math.min(10,b.focusFinishes)+' / 10',659,384,17.3,b.focusPaint?lime:cyan,'right')
 ui.box(42,418,636,1,'#30414c')
 ui.txt('同一张图重复夺冠只亮一格',44,441,12.5,muted,640)
 ui.txt('氮光蓝  /  FOCUS  ·  ST  ·  RS',675,441,12.4,cyan,720,'right')
}
function tierChoicesFor(b,n){return b.progress[focusIndex].maxed||b.focusTier>=n}
