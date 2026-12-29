import {isEnglish,localize,t} from './locale.js'
import {courseFormat,courseName,garageName,vehicleLabel} from './names.js'
import carExhibits from './memorial-art.json'
import trackPhotos from './memorial-tracks.json'
import {Track,courses,retiredCourses} from './track.js'

const trackExhibits=retiredCourses.map(course=>({
 id:'course-'+course.source,group:'退役赛道',name:course.name,course,
 version:'V11.4',view:trackPhotos[course.source]
}))
const exhibits=[...carExhibits,...trackExhibits]

const groupName=group=>isEnglish()?t(group):vehicleLabel(group)
const exhibitName=exhibit=>exhibit.course?courseName(exhibit.course):garageName(exhibit.name)
function description(exhibit){
 const internal=/^(?:8[XY]|(?:[CFGVWZ]\d{2,3})|GB)(?:\s+(?:改款|限量版))?$/
 return exhibit.description.split(' · ').map(part=>part.replace(/^B200 W24[67]$/,''))
  .filter(part=>part&&!internal.test(part)).map(part=>vehicleLabel(t(part)).replace(/AMG /g,'')).join(' · ')
}

function routeMap(canvas,t){
 const c=canvas.getContext('2d'),{width:w,height:h}=canvas
 const {minX,maxX,minZ,maxZ}=t.bounds
 const scale=Math.min((w-54)/(maxX-minX||1),(h-44)/(maxZ-minZ||1))
 const point=p=>[w/2+(p.x-(minX+maxX)/2)*scale,h/2+(p.z-(minZ+maxZ)/2)*scale]
 c.fillStyle='#0b1823';c.fillRect(0,0,w,h)
 const line=(pts,color,width,closed=false)=>{
  c.beginPath()
  for(const [i,p] of pts.entries())c[i?'lineTo':'moveTo'](...point(p))
  if(closed)c.closePath()
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()
 }
 c.setLineDash([6,6])
 for(const b of t.cuts)line(b.pts,'#8ba9b8',2.6)
 c.setLineDash([])
 line(t.pts,'#1f4356',10,!t.open)
 line(t.pts,'#dce8ee',4.5,!t.open)
 if(t.open){
  const [x,y]=point(t.pts.at(-1))
  c.fillStyle='#dce8ee';c.fillRect(x-4,y-4,8,8)
 }
 const [x,y]=point(t.pts[0])
 c.beginPath();c.arc(x,y,5.9,0,2*Math.PI);c.fillStyle='#ffd23c';c.fill()
}

export class Memorial{
 constructor(game,resetKeys){
  this.game=game;this.resetKeys=resetKeys;this.angle='rear';this.trackAngle='map';this.selected=exhibits[0]
  const root=this.root=document.getElementById('memorial')
  root.innerHTML=`<section role="dialog" aria-modal="true" aria-labelledby="memorial-title" tabindex="-1">
   <header><h2 id="memorial-title">纪念阁</h2><button type="button" data-memorial-close>返回</button></header>
   <div class="memorial-grid"><aside><label for="memorial-group">展区</label><select id="memorial-group"></select><div class="memorial-list"></div></aside>
   <article><figure><img alt="" decoding="async"><canvas width="620" height="340" role="img" hidden></canvas></figure><div class="memorial-car"><div><h3></h3><p></p></div>
   <div class="memorial-angles" data-car-angles><button type="button" data-angle="front">车头</button><button type="button" data-angle="rear">车尾</button></div>
   <div class="memorial-angles" data-track-angles hidden><button type="button" data-track-angle="map">路线</button><button type="button" data-track-angle="view">实景</button></div></div></article></div>
  </section>`
  this.window=root.querySelector('section');this.groups=root.querySelector('select')
  this.list=root.querySelector('.memorial-list');this.image=root.querySelector('img');this.canvas=root.querySelector('canvas')
  for(const group of new Set(exhibits.map(car=>car.group)))this.groups.add(new Option(group,group))
  this.groups.addEventListener('change',()=>this.showGroup())
  root.addEventListener('click',event=>{
   const button=event.target.closest('button')
   if(!button)return
   if(button.hasAttribute('data-memorial-close'))this.close()
   else if(button.dataset.angle){this.angle=button.dataset.angle;this.render()}
   else if(button.dataset.trackAngle){this.trackAngle=button.dataset.trackAngle;this.render()}
   else if(button.dataset.exhibit){this.selected=exhibits.find(car=>car.id===button.dataset.exhibit);this.render()}
  })
 }
 get opened(){return !this.root.hidden}
 open(){
  if(this.opened||this.game.phase!=='menu'||!exhibits.length)return
  this.resetKeys();this.game.ui.hover='';this.game.audio.cue('ui');this.root.hidden=false
  localize(this.window)
  for(const option of this.groups.options)option.textContent=groupName(option.value)
  this.showGroup();this.game.ui.draw(this.game);this.window.focus({preventScroll:true})
 }
 close(){
  if(!this.opened)return
  this.root.hidden=true;this.resetKeys();this.game.ui.draw(this.game)
  this.game.cloud.sync.schedule()
 }
 showGroup(){
  const group=exhibits.filter(car=>car.group===this.groups.value)
  if(!group.includes(this.selected))this.selected=group[0]
  this.list.replaceChildren(...group.map(car=>{
   const b=document.createElement('button');b.type='button';b.dataset.exhibit=car.id;b.textContent=exhibitName(car);return b
  }))
  this.list.scrollTop=0;this.render()
 }
 render(){
  const exhibit=this.selected,isTrack=!!exhibit.course
  const name=exhibitName(exhibit)
  this.root.querySelector('h3').textContent=name
  this.root.querySelector('[data-car-angles]').hidden=isTrack
  this.root.querySelector('[data-track-angles]').hidden=!isTrack
  this.canvas.hidden=!isTrack||this.trackAngle!=='map'
  this.image.hidden=!this.canvas.hidden
  if(isTrack){
   const track=new Track(courses.indexOf(exhibit.course))
   const distance=(track.len*track.laps/1000).toFixed(2)+' km'
   const shape=courseFormat(track)
   const wins=this.game.records.winTotals(track).reduce((sum,n)=>sum+n,0)
   this.root.querySelector('p').textContent=exhibit.version+' · '+shape+' · '+distance+' · '+t('生涯 '+wins+' 胜',wins+' career wins')
   this.canvas.setAttribute('aria-label',name+' · '+t('退役赛道路线'))
   if(!this.canvas.hidden)routeMap(this.canvas,track)
   else{this.image.alt=name+' · '+t('赛道实景');this.image.src=exhibit.view}
  }else{
   this.root.querySelector('p').textContent=[exhibit.version,description(exhibit)].filter(Boolean).join(' · ')
   this.image.alt=name+' · '+t(this.angle==='front'?'车头':'车尾')
   this.image.src=exhibit[this.angle]
  }
  for(const b of this.list.children)b.setAttribute('aria-pressed',String(b.dataset.exhibit===exhibit.id))
  for(const b of this.root.querySelectorAll('[data-angle]'))b.setAttribute('aria-pressed',String(b.dataset.angle===this.angle))
  for(const b of this.root.querySelectorAll('[data-track-angle]'))b.setAttribute('aria-pressed',String(b.dataset.trackAngle===this.trackAngle))
 }
 keydown(event){
  if(event.key==='Escape'){event.preventDefault();this.close();return}
  if(event.key!=='Tab')return
  const controls=[...this.window.querySelectorAll('button,select')].filter(el=>el.getClientRects().length),active=document.activeElement
  if(event.shiftKey&&(active===controls[0]||active===this.window)){event.preventDefault();controls.at(-1).focus()}
  else if(!event.shiftKey&&active===controls.at(-1)){event.preventDefault();controls[0].focus()}
 }
}
