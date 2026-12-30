import xy from './route-xy.json' with {type:'json'}
import height from './route-height.json' with {type:'json'}
import {isEnglish,localize,setLanguage,t} from './locale.js'
import {save} from './records.js'
import {frameRates} from './src/rendering/frame-clock.ts'
import {isFullscreen,toggleFullscreen} from './screen.js'
import {canCoast} from './controls.js'
import release from './release-notes.json'
const pictogram=(type)=>{
 const parts={
  sound:'<path d="M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14"/>',
  music:'<path d="M9 17V6l11-2v11 M9 9l11-2"/><ellipse cx="6" cy="17.8" rx="3.1" ry="2.3"/><ellipse cx="17" cy="15.8" rx="3.1" ry="2.3"/>',
  cloud:'<path d="M7 18H5a4.5 4.5 0 0 1-.4-9A7 7 0 0 1 18 8a5 5 0 0 1 .8 10H17 M12 21V11m-4 4 4-4 4 4"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m5 12 4.5 4.5L19 7"/>',
  log:'<path d="M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  car:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3 11l7 1m4 0 7-1m-9 3v7"/>'
 }
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+parts[type]+'</svg>'
}
const preview=(i,manual=false)=>{
 const pad=(x,y,label,color='#9db5c7')=>'<rect x="'+x+'" y="'+y+'" width="25" height="21" rx="6" fill="'+color+'" opacity=".21"/><text x="'+(x+12.5)+'" y="'+(y+15)+'" text-anchor="middle" font-weight="800" font-size="12" fill="'+color+'">'+label+'</text>'
 const nitro=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="9" fill="#1e6267"/><path transform="translate('+x+' '+y+')" d="M1 -6 -4 1 -1 1 -2 6 5 -2 1 -2 Z" fill="#6ffff1"/>'
 return '<svg class="layout-pic" viewBox="0 0 248 65" aria-hidden="true"><rect x="1.5" y="1.5" width="245" height="62" rx="12" fill="#0d1a24" stroke="#547080"/><path d="M77 61 114 9M171 61 134 9" stroke="#263945" stroke-width="2"/><path d="M108 49a16 16 0 0 1 32 0" stroke="#ffd23c" stroke-width="3" fill="none"/><path d="M112 54h24" stroke="#5ee3db" stroke-width="3"/>'+
 (i===0?pad(10,33,'‹')+pad(39,33,'›')+pad(183,33,'手')+pad(212,33,'刹','#ffb28d')+nitro(225,18):
 (manual?'<g transform="translate(0 4) scale(1 .78)">'+pad(10,0,'＋','#e0ebef')+pad(40,0,'−','#e0ebef')+pad(183,0,'−','#e0ebef')+pad(213,0,'＋','#e0ebef')+'<g transform="translate(0 18)">':'')+
 pad(10,33,'‹')+pad(213,33,'›')+pad(40,33,'刹','#ffb28d')+pad(183,33,'刹','#ffb28d')+nitro(23,18)+nitro(225,18)+pad(40,8,'手')+pad(183,8,'手')+(manual?'</g></g>':''))+'</svg>'
}
export class Settings{
 constructor(game,reset){
  this.g=game;this.reset=reset
  const option=(type,value,text)=>'<button type="button" data-setting="'+type+'" data-value="'+value+'" aria-pressed="false">'+text+'</button>'
  const el=this.el=document.getElementById('settings')
  el.innerHTML='<section class="set-window" role="dialog" aria-modal="true" aria-label="设置" tabindex="-1">'+
   '<header><div><i></i>设置</div>'+
   '<button class="view-tab" data-setting="display" aria-pressed="false">画面与操作</button>'+
   '<button data-setting="fullscreen" aria-label="切换全屏"></button>'+
   '<button data-setting="close"  aria-label="关闭设置">'+pictogram('close')+'</button></header>'+
   '<div class="set-general"><div class="set-columns"><div class="set-left">'+
   '<button data-setting="sound" role="switch" aria-label="声音">'+pictogram('sound')+'<span>声音</span><b class="switch"></b></button>'+
   '<button data-setting="music" role="switch" aria-label="音乐，未实装" aria-checked="false">'+pictogram('music')+'<span>音乐</span><b class="switch"></b></button>'+
   '<button data-setting="driver">'+pictogram('cloud')+'<span>车手码<small id="set-cloud"></small></span>'+pictogram('chevron')+'</button></div>'+
   '<div class="set-profile"><div class="set-language"><h3>语言</h3>'+option('language','zh','中文')+option('language','en','English')+'</div></div></div></div>'+
   '<div class="set-display" hidden>'+
   '<div class="view-row"><h3>画质</h3>'+[['auto','自动'],['low','流畅'],['medium','均衡'],['high','高清']].map(([v,n])=>option('quality',v,n)).join('')+'</div>'+
   '<div class="view-row"><h3>帧率上限</h3>'+frameRates(game.mobile).map(v=>option('fps',v,v+' 帧')).join('')+'</div>'+
   '<p id="set-performance"></p>'+
   '<div class="set-layouts"><h3>'+pictogram('car')+'触屏操控 · 自动油门</h3>'+
   ['左手转向','双侧转向'].map((title,i)=>'<button data-setting="scheme'+i+'" aria-pressed="false">'+preview(i)+'<span>'+title+'</span><b>'+pictogram('check')+'</b></button>').join('')+'</div>'+
   (game.mobile?'<button role="switch" aria-checked="true" data-setting="assist"><span>刹车降挡辅助<small>手动挡比赛生效 · 升挡由你控制</small></span><b class="switch"></b></button>':'')+
   '</div>'+
   '<article class="set-about" hidden aria-labelledby="about-title"><h3 id="about-title">关于与隐私</h3>'+
   '<p>本游戏为独立创作，车辆和场景经过艺术化改编。游戏与现实中的汽车厂商、赛事及赛道运营方无隶属、赞助或背书关系。游戏参数仅供娱乐。</p>'+
   '<p>连接车手码后，联网时会自动提交昵称、单人计时成绩和累计胜场。榜单公开昵称、车型、挡位、用时或分难度胜场。计时榜首的行驶轨迹会作为影子供其他车手跟跑。</p>'+
   '<p>游戏使用设备或车手码生成的标识区分车手。云存档由你开启，进度加密后同步。删除云存档只移除云端存档副本，公开榜单单独保存。请勿将车手码或联系方式用作昵称。</p>'+
   '<p>游戏使用 Three.js。路线数据可在此下载。</p>'+
   '<p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL 1.0</a></p>'+
   '<p>DGM1 ©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de [Daten bearbeitet]<br><a href="https://registry.gdi-de.org/id/de.rp.vermkv/ab69aa3d-e786-41f8-95dc-7b34abb06c41" target="_blank" rel="noopener noreferrer">DGM1</a> · <a href="https://www.govdata.de/dl-de/by-2-0" target="_blank" rel="noopener noreferrer">Datenlizenz Deutschland 2.0</a></p>'+
   '<p>平面路线经拼接、平滑和缩放。地形高程经插值、桥面修补和滤波。</p>'+
   '<p><a data-layer="xy" download="route-xy.json">下载平面数据</a>　<a data-layer="height" download="route-height.json">下载高程数据</a></p></article>'+
   '<footer><span></span><button type="button" data-setting="about" aria-expanded="false">关于与隐私</button><button type="button" data-setting="news" id="news-view" aria-haspopup="dialog">'+pictogram('log')+'更新日志</button><button type="button" id="version-check" hidden>检查更新</button><strong>V'+release.version.replace(/\.0$/,'')+'</strong></footer><div id="set-toast" role="status" hidden></div></section>'
  this.about=el.querySelector('.set-about')
  for(const [key,layer] of Object.entries({xy,height})){
   const a=this.about.querySelector('[data-layer='+key+']')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(layer)+'\n'],{type:'application/json'}))
  }
  this.display=el.querySelector('.set-display')
  this.profile=el.querySelector('.set-profile')
  this.profile.append(game.driver.root)
  for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,()=>this.screenLabel())
  // Only close on a press that starts on the backdrop. A touch opening
  // the dialog can leave a delayed synthetic click over the new layer.
  el.addEventListener('pointerdown',e=>{if(e.target===el){e.preventDefault();this.close()}})
  el.addEventListener('click',e=>{
   const key=e.target.closest('[data-setting]')?.dataset.setting
   if(key==='close')return this.close()
   if(!key)return
   if(key==='fullscreen')return this.fullscreen()
   if(key==='about')return this.useDisplay(false,this.about.hidden)
   if(key==='display')return this.useDisplay(this.display.hidden)
   if(key==='language'){
    const value=e.target.closest('button').dataset.value
    setLanguage(value);save('language',value);game.updateLanguage()
   }
   if(key==='quality'){
    const mode=e.target.closest('button').dataset.value
    game.view.setQuality(mode);save('web-quality',game.view.qualityMode)
    game.redraw()
   }
   if(key==='fps'){
    game.fps=Number(e.target.closest('button').dataset.value);save('web-fps',game.fps)
    game.view.resetTiming()
   }
   if(key==='news'){game.news.open();return}
   if(key==='driver'){game.cloud.open(true);return}
   if(key==='music'){
    this.notice('还未实装');return
   }
   if(key==='sound')game.soundToggle()
   if(key==='assist')game.touch.setAssist(!game.touch.assist)
   if(key.startsWith('scheme'))game.touch.choose(Number(key.slice(-1)))
   this.update()
  })
  el.addEventListener('keydown',e=>{
   if(e.key!=='Tab')return
   const list=[...el.querySelectorAll('button:not(:disabled),input')].filter(b=>b.getClientRects().length)
   if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list[list.length-1].focus()}
   else if(!e.shiftKey&&document.activeElement===list[list.length-1]){e.preventDefault();list[0].focus()}
  })
 }
 useDisplay(on,about=false){
  const b=this.el.querySelector('[data-setting=display]')
  this.display.hidden=!on
  this.about.hidden=!about
  this.el.querySelector('.set-general').hidden=on||about
  const aboutButton=this.el.querySelector('[data-setting=about]')
  aboutButton.textContent=about?'返回设置':'关于与隐私'
  aboutButton.setAttribute('aria-expanded',String(about))
  b.textContent=on?'返回设置':'画面与操作'
  b.setAttribute('aria-pressed',String(on))
  if(on||about)this.g.driver.hide()
  else this.g.driver.show()
  this.el.querySelector('section').scrollTop=0
  this.update()
 }
 screenLabel(){
  this.el.querySelector('[data-setting=fullscreen]').textContent=t(isFullscreen()?'退出全屏':this.g.mobile?'全屏':'全屏 · F')
 }
 async fullscreen(){
  try{await toggleFullscreen();this.screenLabel()}
  catch{
   const msg=this.g.mobile?'浏览器不支持全屏，可添加到主屏幕后打开':'浏览器未允许全屏，请用浏览器的全屏菜单'
   if(this.opened)this.notice(msg)
   else if(this.g.phase==='menu'){this.open();this.notice(msg)}
   else{this.g.msg=msg;this.g.toast=2.5}
  }
 }
 notice(text){
  const msg=this.el.querySelector('#set-toast')
  msg.textContent=t(text);msg.hidden=false
  clearTimeout(this.timer);this.timer=setTimeout(()=>msg.hidden=true,1950)
 }
 get opened(){return !this.el.hidden}
 open(visit=true){
  if(this.opened||this.g.news?.opened||this.g.updates?.opened||this.g.phase!=='menu'||this.g.rankings?.opened||this.g.achievements||this.g.cloud.opened)return
  this.reset();this.el.hidden=false;this.useDisplay(false)
  this.el.querySelector('section').focus({preventScroll:true})
  if(visit){
   const earned=this.g.records.visitSettings()
   if(earned.length)this.notice('新称号 · '+earned.join('、'))
  }
 }
 update(){
  const g=this.g
  for(const b of this.profile.querySelectorAll('[data-setting=language]')){
   b.setAttribute('aria-pressed',String(b.dataset.value===(isEnglish()?'en':'zh')))
  }
  this.screenLabel()
  for(const b of this.display.querySelectorAll('[data-value]')){
   const value=b.dataset.setting==='quality'?g.view.qualityMode:String(g.fps)
   b.setAttribute('aria-pressed',String(b.dataset.value===value))
  }
  const quality=t(g.view.qualityMode==='auto'?'自动画质会随帧率调整清晰度。':'当前画质固定。')
  const frameHint=t(g.mobile?'发热或卡顿时可选 30 帧。':'实际帧率取决于设备和屏幕刷新率。')
  this.el.querySelector('#set-performance').textContent=quality+(isEnglish()?' ':'')+frameHint
  this.el.querySelector('[data-setting=assist]')?.setAttribute('aria-checked',String(g.touch.assist))
  this.el.querySelector('[data-setting=sound]').setAttribute('aria-checked',String(g.sound))
  for(const i of [0,1])this.el.querySelector('[data-setting=scheme'+i+']').setAttribute('aria-pressed',String(g.touch.scheme===i))
  this.el.querySelector('#set-cloud').textContent=g.cloud.sync.binding?g.cloud.status:'连接或创建云存档'
  const manual=!!g.race.manual
  if(this.previewManual!==manual){
   this.el.querySelector('[data-setting=scheme1] .layout-pic').outerHTML=preview(1,manual)
   this.previewManual=manual
  }
  const touchHint=manual?'按住「收油」保挡滑行':canCoast(g.race)?'按住「收油」调整入弯':g.touch.scheme?'两侧都有手刹、脚刹和氮气':'左手转向，右手控制刹车'
  this.el.querySelector('footer span').textContent=!this.about.hidden?'':!this.display.hidden?'画面设置仅在此设备生效':g.touch.enabled?touchHint:'电脑按键不受触屏布局影响'
  localize(this.el)
 }
 close(schedule=true){
  this.g.driver.hide();this.el.hidden=true;clearTimeout(this.timer);this.el.querySelector('#set-toast').hidden=true
  this.reset();this.g.ui.hover='';this.g.redraw()
  if(schedule)this.g.cloud.sync.schedule()
 }
}
