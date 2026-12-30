import {localize,t as l} from './locale.js'
import {courseFormat,courseName,garageName} from './names.js'
import {courses,playableCourses,playableIds} from './track.js'
import {winBoardKey} from './src/track/identity.ts'
import {difficulties} from './fleet.js'
import {RankingAPI} from './ranking-api.js'

const pad=n=>String(n).padStart(2,'0')
const clock=ms=>pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60)+'.'+String(ms%1000).padStart(3,'0')
const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+path+'</svg>'
const arrow=icon('<path d="m9 5 7 7-7 7"/>')
const globe=icon('<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/><path d="M3 9h18M3 15h18"/>')
const close=icon('<path d="m6 6 12 12M6 18 18 6"/>')
const update=icon('<path d="M21 11a9 9 0 1 0-2 7M21 4v7h-7"/>')
const chase=icon('<path d="m6 5 7 7-7 7m8-14 7 7-7 7"/>')
const labels={solo:'单人计时',wins:'对战胜场'}
const boards=Object.entries(labels).map(([mode,title])=>
 '<div class="rank-division" data-mode="'+mode+'">'+
  '<div class="rank-caption"><h3>'+title+'</h3><span class="rank-total"></span>'+
  '<button type="button" data-rank="mine" hidden></button>'+
  (mode==='solo'?'<button type="button" data-rank="ghost" disabled hidden>'+chase+'跟跑世界第一</button>'+
   '<span class="rank-unavailable" hidden>榜首暂无影子</span>':
   '<select data-rank-level aria-label="胜场难度"><option value="all">全部难度</option>'+
    difficulties.map((label,i)=>'<option value="'+i+'">'+label+'</option>').join('')+'</select>')+'</div>'+
  '<div class="rank-content" tabindex="0" role="region" aria-label="'+title+'世界排名"></div>'+
 '</div>').join('')
const layout='<section class="rank-window" role="dialog" aria-modal="true" aria-label="世界排名" tabindex="-1">'+
 '<header><h2>'+globe+'世界排名</h2>'+
 '<div class="rank-course"><button data-rank="prev" aria-label="上一条赛道">'+arrow+'</button>'+
 '<div class="rank-course-info"><small></small><strong></strong><span></span></div>'+
 '<svg class="rank-route" viewBox="0 0 114 44" aria-hidden="true"><path/><circle r="2.7"/></svg>'+
 '<button data-rank="next" aria-label="下一条赛道">'+arrow+'</button></div>'+
 '<button data-rank="reload" aria-label="刷新排名">'+update+'</button>'+
 '<button data-rank="close" aria-label="关闭世界排名">'+close+'</button></header>'+
 '<div class="rank-split">'+boards+'</div>'+
 '<footer><span>单人计时按最快成绩排，对战按累计夺冠次数排</span><span class="rank-keys">← → 切换赛道　Esc 返回</span></footer></section>'

function trace(svg,t){
 const elevation=t.source===13||t.source===14
 const points=elevation?t.points.map((p,i)=>[i,-p[2]]):t.points
 let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity
 for(const [x,z] of points){
  xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z)
 }
 const scale=Math.min(104/(xmax-xmin||1),36/(zmax-zmin||1))
 const xy=elevation?([x,z])=>[(5+104*x/xmax).toFixed(1),(40-36*(zmax-z)/(zmax-zmin||1)).toFixed(1)]:([x,z])=>[(57+(x-(xmin+xmax)/2)*scale).toFixed(1),(22+(z-(zmin+zmax)/2)*scale).toFixed(1)]
 const [x,z]=xy(points[0]),dot=svg.querySelector('circle')
 dot.setAttribute('cx',x);dot.setAttribute('cy',z)
 const step=Math.max(1,Math.floor(points.length/220))
 const line=points.filter((_,i)=>i%step===0||i===points.length-1).map(xy)
 svg.querySelector('path').setAttribute('d','M'+line.join('L')+(t.open||elevation?'':'Z'))
}
function table(rows,mode,level){
 const wins=mode==='wins'
 const el=document.createElement('table')
 el.className='rank-table'+(wins?' rank-wins':'');el.setAttribute('aria-label',labels[mode]+'排名')
 el.innerHTML=wins?'<thead><tr><th>名次</th><th>车手</th><th>难度</th><th>胜场</th></tr></thead>':
  '<thead><tr><th>名次</th><th>车手</th><th>车型</th><th>挡位</th><th>总用时</th></tr></thead>'
 const body=el.createTBody()
 for(const r of rows){
  const tr=body.insertRow()
  if(r.mine)tr.className='mine'
  if(r.rank<=3)tr.dataset.medal=r.rank
  const rank=document.createElement('b')
  rank.textContent=r.rank;tr.insertCell().append(rank)
  const detail=wins?[level==='all'?[...difficulties,'旧档'].map((d,i)=>r.counts[i]?l(d)+' '+r.counts[i]:'').filter(Boolean).join(' · '):difficulties[Number(level)],r.wins]:
   [garageName(r.carName),r.manual?l('手动','MT'):l('自动','AT'),clock(r.ms)]
  const driver=r.displayName??r.name
  const driverCell=tr.insertCell()
  driverCell.setAttribute('data-literal','');driverCell.textContent=driver==='车手'?l(driver):driver
  for(const val of detail)tr.insertCell().textContent=l(val)
 }
 localize(el.tHead)
 el.setAttribute('aria-label',l(el.getAttribute('aria-label')))
 return el
}
export class Rankings {
 constructor(game,reset){
  this.game=game;this.reset=reset;this.api=new RankingAPI()
  this.root=document.getElementById('rankings')
  this.root.innerHTML=layout;this.requestId=0;this.clearFinish()
  this.winLevel=this.root.querySelector('[data-rank-level]')
  this.winLevel.addEventListener('change',()=>{
   this.activeMode='wins'
   if(this.opened)this.loadMode(this.panels.wins,courses[this.trackId],this.requestId)
  })
  this.window=this.root.querySelector('section')
  this.panels={}
  for(const container of this.root.querySelectorAll('.rank-division')){
   const mode=container.dataset.mode
   const part=selector=>container.querySelector(selector)
   this.panels[mode]={mode,content:part('.rank-content'),mine:part('[data-rank=mine]'),
    ghost:part('[data-rank=ghost]'),total:part('.rank-total'),unavailable:part('.rank-unavailable')}
   const activate=()=>{this.activeMode=mode}
   for(const type of ['focusin','pointerdown','wheel'])container.addEventListener(type,activate,{passive:true})
  }
  this.root.addEventListener('pointerdown',e=>{
   if(e.target===this.root){e.preventDefault();this.close()}
  })
  this.root.addEventListener('click',e=>{
   const button=e.target.closest('[data-rank]'),action=button?.dataset.rank
   if(!this.opened||!action||button.disabled||button.hidden)return
   const panel=this.panels[button.closest('[data-mode]')?.dataset.mode]
   if(action==='close')this.close()
   else if(action==='prev'||action==='next')this.move(action==='prev'?-1:1)
   else if(action==='reload')this.load()
   else if(action==='retry'&&panel)this.loadMode(panel,courses[this.trackId],this.requestId)
   else if(action==='mine'&&panel){
    const row=panel.content.querySelector('tr.mine')
    row?.scrollIntoView({block:'center',inline:'nearest'})
   }else if(action==='ghost'&&panel&&panel.ready){
    const {trackId}=this
    this.close()
    this.game.chooseGhost(trackId,panel.mode,'world')
   }
  })
 }
 get opened(){return !this.root.hidden}
 get binding(){return this.game.cloud.sync.binding}
 syncWins(){
  const records=this.game.records,binding=this.binding,profile=binding?.writer
  if(!binding||!records.persisted||!this.api.online())return Promise.resolve(false)
  const rows=playableCourses.flatMap(track=>{
   const counts=records.winTotals(track)
   return counts.some(Boolean)?[[winBoardKey(track),counts]]:[]
  })
  if(!rows.length)return Promise.resolve(false)
  const payload={name:records.name,rows},signature=JSON.stringify(payload)
  if(this.winSent?.profile===profile&&this.winSent?.signature===signature)return Promise.resolve(true)
  const pending=this.winPending
  if(pending){
   if(pending.profile===profile&&pending.signature===signature)return pending.promise
   return pending.promise.then(()=>this.syncWins())
  }
  const promise=this.api.uploadWins(payload,binding).then(()=>{
   this.winSent={profile,signature}
   return true
  }).catch(()=>false).finally(()=>{this.winPending=null})
  this.winPending={profile,signature,promise}
  return promise
 }
 clearFinish(){this.round=null;this.finishStatus=''}
 // Only a fresh stage() calls this. Recovered drafts and old local scores
 // are never submitted. Freeze the original identity and result for this run.
 finish(){
  this.clearFinish()
  const g=this.game,records=g.records,draft=records.draft
  if(!draft||!g.result||!g.race.track.solo)return
  const binding=this.binding
  if(!binding){this.finishStatus='仅本机保存';return}
  let attempt
  try{attempt=this.api.finish(g.race.track,draft.rows[0],binding,g.finishedShadow)}catch{}
  if(!attempt){this.finishStatus=navigator.onLine===false?'离线 · 成绩未上传':'本次未上传';return}
  this.finishStatus='排名上传中'
  const track=g.race.track
  const round=this.round={attempt,records,draft,profile:binding?.writer,trackId:track.id}
  attempt.promise.then(board=>{
   if(!this.sameProfile(round))return
   if(board.rank===1)g.ghosts?.invalidate?.(track)
   const titles=records.recordWorldRank(board.rank)
   this.refreshOpenBoard(round)
   // A driver may start another race before the previous reply arrives.
   // The old unlock belongs to the career, never to the next result card.
   if(this.round!==round)return
   this.finishStatus='世界排名 #'+board.rank
   if(titles.length){
    const append=obj=>{obj.newTitles=[...new Set([...(obj.newTitles||[]),...titles])]}
    if(records.draft===draft)append(draft)
    if(g.result)append(g.result)
   }
   this.redrawFinish()
  }).catch(()=>{
   if(this.round!==round)return
   this.finishStatus='本次未上传';this.redrawFinish()
  })
 }
 // A just-opened board may have requested rows before this write landed.
 // Fetch again, invalidating the old read instead of trusting an older PUT.
 refreshOpenBoard(round){
  if(this.opened&&this.trackId===round.trackId&&this.sameProfile(round))this.load()
 }
 sameProfile(round){
  return this.game.records===round.records&&this.binding?.writer===round.profile
 }
 redrawFinish(){
  const g=this.game
  if(g.phase==='finish')g.ui.draw(g)
 }
 rename(draft,name){
  this.syncWins()
  const round=this.round
  if(!round||round.draft!==draft||!this.sameProfile(round)||round.attempt.name===name)return
  this.api.rename(round.attempt,name).then(()=>this.refreshOpenBoard(round)).catch(()=>{
   if(this.round===round&&this.sameProfile(round)&&this.finishStatus.startsWith('世界排名')){
    this.finishStatus='成绩已上传 · 昵称未更新';this.redrawFinish()
   }
  })
 }
 open(){
  const g=this.game
  if(this.opened||!['menu','finish'].includes(g.phase)||g.news?.opened||g.updates?.opened||g.settings.opened||
    g.cloud.opened||g.achievements||g.records.draft)return
  this.reset();g.audio.unlock();g.audio.cue('ui');g.ui.hover=''
  this.activeMode=g.phase==='finish'&&!g.race.track.solo?'wins':'solo'
  if(this.activeMode==='wins')this.winLevel.value=String(g.race.level)
  this.trackId=g.race.track.id;this.root.hidden=false
  localize(this.window)
  this.window.focus({preventScroll:true});this.load()
 }
 close(){
  if(!this.opened)return
  this.requestId++;this.root.hidden=true;this.reset()
  for(const panel of Object.values(this.panels)){panel.ready=false;panel.content.replaceChildren()}
  const g=this.game
  g.audio.cue('ui');g.ui.hover='';g.ui.draw(g);g.cloud.sync.schedule()
 }
 move(delta){
  if(!this.opened)return
  this.trackId=playableIds[(playableIds.indexOf(this.trackId)+delta+playableIds.length)%playableIds.length]
  this.game.audio.cue('ui');this.load()
 }
 key(e){
  if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
  const code=e.code||(/^[bBrR]$/.test(e.key)?'Key'+e.key.toUpperCase():e.key)
  if(code==='Tab'){
   const targets=Array.from(this.root.querySelectorAll('button:not([hidden]):not(:disabled),select,[tabindex="0"]'))
   const i=targets.indexOf(document.activeElement)
   e.preventDefault()
   targets[i<0?(e.shiftKey?targets.length-1:0):(i+(e.shiftKey?-1:1)+targets.length)%targets.length].focus({preventScroll:true})
   return
  }
  if(e.target===this.winLevel&&['ArrowUp','ArrowDown','Home','End','Space'].includes(code))return
  if(['Escape','KeyB','ArrowLeft','ArrowRight','KeyR'].includes(code)){
   e.preventDefault()
   if(e.repeat)return
   if(code==='Escape'||code==='KeyB')this.close()
   else if(code==='KeyR')this.load()
   else this.move(code==='ArrowLeft'?-1:1)
   return
  }
  const content=this.panels[this.activeMode].content,h=content.clientHeight
  const amount={ArrowDown:42,ArrowUp:-42,PageDown:h-36,PageUp:36-h,Home:-1e7,End:1e7}[code]
  if(amount!=null){e.preventDefault();content.scrollTop+=amount}
 }
 message(panel,label,retry=false){
  const box=document.createElement('div')
  box.className='rank-message';box.setAttribute('role','status')
  const text=document.createElement('span')
  text.textContent=l(label);box.append(text)
  if(retry){
   const button=document.createElement('button')
   button.type='button';button.dataset.rank='retry';button.textContent=l('重试');box.append(button)
  }
  panel.content.replaceChildren(box)
 }
 async load(){
  if(!this.opened)return
  const serial=++this.requestId,t=courses[this.trackId]
  const info=this.root.querySelector('.rank-course-info')
  info.querySelector('small').textContent=pad(playableIds.indexOf(this.trackId)+1)+' / '+pad(playableIds.length)
  info.querySelector('strong').textContent=courseName(t)
  info.querySelector('span').textContent=courseFormat(t)
  trace(this.root.querySelector('.rank-route'),t)
  await Promise.all(Object.values(this.panels).map(panel=>this.loadMode(panel,t,serial)))
 }
 async loadMode(panel,t,serial){
  const {mode,content,mine,total,ghost,unavailable}=panel
  const wins=mode==='wins',level=this.winLevel.value
  const token=panel.loading=Symbol()
  const current=()=>this.opened&&serial===this.requestId&&token===panel.loading
  content.scrollTop=0;mine.hidden=true;total.textContent=''
  panel.ready=false
  if(ghost){ghost.hidden=true;ghost.disabled=true;unavailable.hidden=true}
  content.setAttribute('aria-busy','true')
  this.message(panel,'正在读取排名…')
  try{
   if(wins)await this.syncWins()
   if(!current())return
   const {rows,rank}=wins?await this.api.readWins(t,level,this.binding):await this.api.read({...t,solo:true},this.binding)
   if(!current())return
   total.textContent=l(rows.length+' 位车手',rows.length===1?'1 driver':rows.length+' drivers')
   if(rank!==null){
    mine.textContent=l('我的排名  #'+rank,'My rank #'+rank);mine.hidden=false
    mine.setAttribute('aria-label',l(labels[mode])+' · '+l('我的排名，第 '+rank+' 名','My rank: '+rank))
   }
   if(rows.length){
    content.replaceChildren(table(rows,mode,level))
    if(ghost){
     panel.ready=rows[0].rank===1&&rows[0].hasShadow===true
     ghost.disabled=ghost.hidden=!panel.ready;unavailable.hidden=panel.ready
     ghost.setAttribute('aria-label',l(labels[mode])+' · '+l('跟跑世界第一')+' · '+(rows[0].displayName??rows[0].name))
    }
   }else this.message(panel,wins?'暂无胜场，夺冠后即可上榜。':'还没有成绩，联网完赛即可上榜。')
  }catch(error){
   if(!current())return
   this.message(panel,error.message==='limit'?'请求过于频繁，请稍后再试。':error.message==='offline'?'当前离线，联网后可查看世界排名。':'暂时无法读取排名。',true)
  }finally{
   if(current())content.setAttribute('aria-busy','false')
  }
 }
}
