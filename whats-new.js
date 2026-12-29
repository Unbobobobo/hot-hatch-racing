import {vehicleLabel} from './names.js'
import {isEnglish,localize,t} from './locale.js'
import english from './release-english.json'
import details from './release-details.json'
import archive from './history-notes.json'
import release from './release-notes.json'
import {read,save} from './records.js'
const icons=[
 '<path d="M6 3h12v5a6 6 0 0 1-12 0zM6 5H3v2a5 5 0 0 0 5 5m10-7h3v2a5 5 0 0 1-5 5M12 14v6m-4 1h8"/>',
 '<path d="M3 13h18v6H3zm1 0 2-6h12l2 6M2 11h2m16 0h2M6 16h2m8 0h2M5 19v2m14-2v2M10 3h4"/>',
 '<path d="M5 22V3c4-4 10 4 15 0v10c-5 4-11-4-15 0M5 8c4-4 10 4 15 0M10 2.8v10m5-8.6v10"/>',
 '<path d="M3 8c0-3 3-4 7-4l3 3v10l-3 3c-4 0-7-1-7-4zm14-1 4-2m-4 7h5m-5 5 4 2M8 8v8"/>'
]
const editions=[release,...archive]
const display=v=>v==='初版'?v:'V'+v.replace(/^(\d+\.\d+)\.0$/,'$1')
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'
export class WhatsNew{
 constructor(g,reset){
  this.g=g;this.reset=reset
  const root=this.root=document.getElementById('whats-new')
  root.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="news-title" tabindex="-1">'+
   '<header><span>HOT HATCH</span><i></i><small>竞速小钢炮</small><button aria-label="关闭更新日志" data-news="close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header>'+
   '<div class="news-bar"><h2 id="news-title"></h2><nav aria-label="切换版本" hidden>'+
   '<button data-news="newer" aria-label="较新版本">'+arrow+'</button>'+
   '<select aria-label="选择版本"></select>'+
   '<button data-news="older" aria-label="较早版本">'+arrow+'</button></nav></div>'+
   '<ul aria-live="polite" tabindex="0"></ul><footer><button data-news="more" aria-expanded="false">查看详情</button><button data-news="ok">进入游戏 <span>››</span></button></footer></section>'
  this.panel=root.querySelector('section')
  this.nav=root.querySelector('nav')
  this.select=root.querySelector('select')
  for(const [i,entry] of editions.entries())this.select.add(new Option(display(entry.version)+(i===0?'  ·  当前':''),String(i)))
  this.select.addEventListener('change',()=>this.render(this.select.selectedIndex))
  root.addEventListener('click',e=>{
   const action=e.target.closest('[data-news]')?.dataset.news
   if(action==='more')this.render(this.index,!this.detail)
   else if(action==='newer'||action==='older')this.render(this.index+(action==='older'?1:-1))
   else if(action==='close'||action==='ok')this.close()
  })
  if(read('connected-news-seen','')!==release.version)this.open(false)
 }
 get opened(){return !this.root.hidden}
 render(index,expanded=false){
  this.index=Math.max(0,Math.min(editions.length-1,index))
  const entry=editions[this.index],root=this.root
  this.select.selectedIndex=this.index
  root.querySelector('[data-news=newer]').disabled=this.index===0
  root.querySelector('[data-news=older]').disabled=this.index===editions.length-1
  const h=root.querySelector('h2'),badge=document.createElement('b')
  badge.textContent=display(entry.version)
  if(this.returnSettings)h.textContent='更新日志'
  else h.replaceChildren(badge,' 更新说明')
  const list=root.querySelector('ul')
  const lines=(isEnglish()?english.details:details)[entry.version],more=root.querySelector('[data-news=more]')
  this.detail=!!lines&&expanded
  more.hidden=!lines
  more.setAttribute('aria-expanded',String(this.detail))
  more.textContent=this.detail?'返回摘要':'查看详情'
  list.classList.toggle('expanded',this.detail)
  list.tabIndex=this.detail?0:-1
  list.replaceChildren()
  list.scrollTop=0
  const summary=isEnglish()?english.summaries[entry.version]??entry.notes:entry.notes
  for(const [i,text] of (this.detail?lines:summary).entries()){
   const s=vehicleLabel(text)
   const line=document.createElement('li')
   line.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[i%icons.length]+'</svg><p></p>'
   const [lead,...detail]=s.split('。'),tail=detail.join('。').trim()
   const p=line.querySelector('p'),strong=document.createElement('strong')
   if(tail){strong.textContent=lead+'。';p.append(strong,tail)}
   else p.textContent=s
   list.append(line)
  }
  localize(root)
  this.panel.scrollTop=0
 }
 open(fromSettings=true){
  if(this.g.phase!=='menu'||this.g.cloud.opened||this.g.rankings?.opened||this.g.achievements||this.g.updates?.opened)return
  this.returnSettings=fromSettings&&this.g.settings.opened
  if(this.returnSettings)this.g.settings.close(false)
  this.reset();this.root.hidden=false;this.nav.hidden=!this.returnSettings
  this.render(0)
  this.root.querySelector('[data-news=ok]').firstChild.nodeValue=t(this.returnSettings?'返回设置':'进入游戏')+' '
  this.panel.focus({preventScroll:true})
 }
 close(){
  if(!this.opened)return
  if(!this.returnSettings)save('connected-news-seen',release.version)
  this.root.hidden=true;this.reset()
  if(this.returnSettings){
   this.g.settings.open(false)
   document.getElementById('news-view').focus({preventScroll:true})
  }else{this.g.ui.hover='';this.g.ui.draw(this.g);this.g.cloud.sync.schedule()}
 }
 key(e){
  if(!this.opened)return
  const target=document.activeElement
  if(e.key==='Tab'){
   const controls=[...this.panel.querySelectorAll('button:not(:disabled),select,ul.expanded')].filter(el=>el.offsetWidth>0)
   const i=controls.indexOf(target)
   e.preventDefault()
   controls[i<0?(e.shiftKey?controls.length-1:0):(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus()
  }else if(e.key==='Escape'||e.code==='Escape'){
   e.preventDefault();if(!e.repeat)this.close()
  }else if(target===this.select)return
  else if(this.returnSettings&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();if(!e.repeat)this.render(this.index+(e.key==='ArrowRight'?1:-1))
  }else if(target?.tagName!=='BUTTON'&&(['Enter','NumpadEnter','Space'].includes(e.code)||['Enter',' '].includes(e.key))){
   e.preventDefault();if(!e.repeat)this.close()
  }
 }
}
