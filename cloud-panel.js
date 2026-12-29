import {localize,t} from './locale.js'
import {summary,snapshot,recoverJournal,timeTrialSave} from './cloud-data.js'
import {newCode} from './cloud-crypto.js'
import {CloudSync,reason} from './cloud-sync.js'
import {cloudEndpoint} from './cloud-config.js'

const timeLabel=ms=>new Date(ms).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
const svg=(d,sz=22)=>'<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const icon={
 cloud:svg('M7 18H5a4.5 4.5 0 0 1-.4-8.98A7 7 0 0 1 18 8a5 5 0 0 1 .8 10H17 M12 21V11m-4 4 4-4 4 4',28),
 up:svg('M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5'),
 down:svg('M12 3v13m-5-5 5 5 5-5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5'),
 check:svg('M20 6 9 17 4 12'),
 sync:svg('M20 10A8 8 0 0 0 6 6L3 9m0-6v6h6M4 14a8 8 0 0 0 14 4l3-3m0 6v-6h-6'),
 key:svg('M11 14a5 5 0 1 1-2-2L19 2l3 3-2 2-1-1-2 2 1 1-2 2-1-1-4 4Z M5 18h.2'),
 copy:svg('M8 8h12v13H8z M16 5V3H4v13h1'),
 back:svg('M20 12H4m6-6-6 6 6 6')
}
function button(id,label,kind='',symbol=''){
 return '<button type="button" data-act="'+id+'" class="'+kind+'">'+(icon[symbol]||'')+'<span>'+label+'</span></button>'
}
function esc(text){
 return String(text).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
}
function card(doc,title){
 const s=summary(timeTrialSave(doc))
 return '<div class="cloud-card"><div class="cloud-driver"><small>'+esc(title)+'</small><strong data-literal>'+esc(s.name==='车手'?t('车手'):s.name)+'</strong></div>'+
 [['完赛',s.finishes],['夺冠',s.wins],['赛道奖杯',s.cups],['计时记录',s.records]].map(([label,num])=>'<div><small>'+label+'</small><b>'+num+'</b></div>').join('')+'</div>'
}
const hint=text=>'<p class="cloud-hint">'+esc(text)+'</p>'
const actions=(...buttons)=>'<div class="cloud-actions">'+buttons.join('')+'</div>'
const row=(...buttons)=>'<div class="cloud-row">'+buttons.join('')+'</div>'
export function recoverCloud(){
 try{recoverJournal()}catch{return false}
 return true
}
export class CloudPanel{
 constructor(game,reset){
  this.g=game;this.reset=reset;this.page='main'
  this.root=document.getElementById('cloud')
  this.root.addEventListener('click',e=>{
   const b=e.target.closest('[data-act]')
   if(b&&!b.disabled)this.act(b.dataset.act)
  })
  this.root.addEventListener('submit',e=>{e.preventDefault();this.act('inspect')})
  this.root.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!e.isComposing){e.preventDefault();e.stopPropagation();this.back()}
   if(e.key==='Tab'){
    const items=[...this.root.querySelectorAll('input:not([disabled]),button:not([disabled])')]
    const first=items[0],last=items[items.length-1]
    if(first&&e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(last&&!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
   }
  })
  this.sync=new CloudSync({
   endpoint:cloudEndpoint,read:()=>snapshot(game.records),apply:()=>game.reloadCareer(),
   ready:()=>!game.driver.dialog.open&&!game.nordSelect&&game.cloudOK&&!game.news?.opened&&!game.updates?.opened&&!game.settings?.opened&&!game.memorial?.opened&&!document.hidden&&!game.records.draft&&!game.rankings?.opened&&!game.achievements&&
    (game.phase==='menu'||game.phase==='finish')&&(!this.opened||this.page==='main'),
   notify:()=>{
    if(this.opened&&this.page==='main')this.draw()
    if(game.settings?.opened)game.settings.update()
    if(game.phase==='menu'&&!game.live)game.ui.draw(game)
    const profile=this.sync.binding?.writer
    if(!this.sync.busy&&profile!==this.rankProfile){
     this.rankProfile=profile;game.rankings.syncWins()
    }
   }
  })
  window.addEventListener('savechanged',()=>this.sync.changed())
  const wake=()=>this.sync.schedule(280,true)
  window.addEventListener('online',wake)
  window.addEventListener('focus',()=>this.sync.schedule(450))
  window.addEventListener('gamevisibility',e=>{
   if(e.detail.hidden&&this.opened&&this.page==='secret')this.back()
   if(!e.detail.hidden)wake()
  })
  document.addEventListener('visibilitychange',()=>{
   if(!document.hidden)wake()
   else if(this.opened&&this.page==='secret')this.back()
  })
  setInterval(()=>{if(!document.hidden&&game.phase==='menu'&&!this.opened&&!this.sync.failure)this.sync.schedule(1000)},90000)
  if(game.cloudOK)this.sync.schedule(500,true)
 }
 get opened(){return !this.root.hidden}
 get status(){return this.sync.status}
 open(fromSettings=false){
  if(this.g.news?.opened||this.g.phase!=='menu'||this.g.rankings?.opened||this.g.achievements)return
  this.returnSettings=fromSettings&&this.g.settings.opened
  if(this.returnSettings)this.g.settings.close(false)
  this.reset();this.root.hidden=false;this.go('main')
  if(this.sync.pending&&!this.sync.busy)this.sync.schedule(150,true)
 }
 close(){
  if(this.sync.busy&&this.page!=='main')return
  this.root.hidden=true;this.root.replaceChildren()
  this.page='main';this.preview=null;this.code=null;this.msg='';this.reset()
  this.g.ui.hover='';this.g.redraw();this.sync.schedule()
  if(this.returnSettings){this.returnSettings=false;this.g.settings.open(false)}
 }
 back(){
  if(this.page==='main')return this.close()
  if(this.sync.busy)return
  this.go(this.page==='delete'||this.page==='detach'?'manage':'main')
 }
 go(page,note=''){
  this.page=page;this.msg=note;this.error=false
  if(page==='main'){this.preview=null;this.code=null}
  this.draw()
  if(page==='link')this.root.querySelector('input')?.focus()
  else this.root.querySelector('.cloud-window')?.focus({preventScroll:true})
 }
 show(message,isError=false){
  this.msg=message;this.error=isError
  const el=this.root.querySelector('.cloud-note')
  if(el){el.textContent=t(message);el.classList.toggle('bad',isError)}
 }
 async copyCode(){
  const box=this.root.querySelector('#gp-code')
  if(!box)return
  try{
   if(!navigator.clipboard?.writeText)throw Error()
   await navigator.clipboard.writeText(box.value)
   this.show('识别码已复制，请保存在自己的安全位置。')
  }catch{
   box.focus();box.select()
   if(document.execCommand?.('copy'))this.show('识别码已复制，请保存在自己的安全位置。')
   else this.show(this.g.mobile?'车手码已选中，长按可复制。':'识别码已选中，按 ⌘C 或 Ctrl+C 复制。')
  }
 }
 async act(action){
  const s=this.sync
  if(action==='close'){this.close();return}
  if(action==='back'){this.back();return}
  if(s.busy)return
  this.show('')
  try{
   if(action==='copy')return await this.copyCode()
   if(action==='new'){
    if(!globalThis.crypto?.subtle)throw Error('crypto')
    this.code=newCode();return this.go('new')
   }
   if(['link','secret','manage','detach','delete','backup'].includes(action))return this.go(action)
   if(action==='upload'){
    await this.wait('正在加密并创建云存档…',()=>s.create(this.code))
    this.go('main','云存档已开启。可在这里查看私密车手码。')
   }else if(action==='inspect'){
    const code=this.root.querySelector('#gp-code').value
    this.preview=await this.wait('正在核对云端进度…',()=>s.inspect(code))
    this.go('preview')
   }else if(action==='merge'||action==='replace'){
    await this.wait('正在备份本机进度并连接…',()=>s.join(this.preview,action==='merge'))
    this.go('main',action==='merge'?'两边的进度已合并。':'已恢复云端进度。原本机进度已备份。')
   }else if(action==='sync'){
    const result=await s.sync()
    if(this.opened)this.show(result?'进度已同步。':'稍后将在主菜单同步。')
   }else if(action==='unlink'){
    s.detach();this.go('main','已断开同步。本机和云端进度均已保留。')
   }else if(action==='erase'){
    await this.wait('正在删除云端副本…',()=>s.remove())
    this.go('main','云端副本已删除。本机进度已保留。')
   }else if(action==='recover'){
    s.restore();this.go('main','已恢复本机备份，当前进度已另存为备份。')
   }
  }catch(e){
   if(e.message==='changed'&&this.page==='preview')this.go('link')
   this.show(reason(e),true)
  }
 }
 async wait(note,op){
  this.show(note)
  const items=[...this.root.querySelectorAll('button,input')].filter(b=>!b.disabled)
  for(const e of items)e.disabled=true
  try{return await op()}finally{for(const e of items)e.disabled=false}
 }
 draw(){
  if(!this.opened)return
  const s=this.sync,b=s.binding,p=this.page
  let local,backup,content='',title='车手中心',message=this.msg||'',error=this.error
  try{
   if(!this.g.cloudOK)throw Error('local')
   local=s.read()
   try{backup=s.backup()}catch{}
  }catch(e){message=reason(e);error=true}
  const back=button('back','返回','secondary','back')
  if(!local){
   content=hint('请保留现有存档，检查本机存储后再试。')
  }else if(p==='main'){
   content=card(local,b?'当前车手':'本机车手')
   if(!b){
    content+='<div class="cloud-caption">跨设备继续比赛</div>'+
     hint('已有车手码可直接连接。首次使用请在进度最多的设备创建。连接后会同步进度，并公开昵称、联网计时与胜场。')+
     actions(button('new','创建云存档','primary','up'),button('link','已有车手码','secondary','down'))+
     row('<small>无需手机号 · 未开启前仅保存在本机</small>',backup?button('backup','恢复本机备份','quiet'):'')
   }else{
    content+='<div class="cloud-line"><div><small>车手编号</small><strong>'+esc(b.label)+'</strong></div><div><small>上次成功同步</small><strong>'+esc(timeLabel(b.synced))+'</strong></div></div>'+
     actions(button('sync',s.busy?'同步中…':'立即同步','primary','sync'),button('secret','查看车手码','secondary','key'))+
     row('<small>离线也能玩，联网后自动同步</small>',button('manage','管理存档','quiet'))
   }
   if(!s.configured){message=reason(Error('setup'));error=true}
   if(b&&s.failure&&!s.busy){message=reason(s.failure);error=true}
  }else if(p==='new'||p==='secret'){
   title='私密车手码'
   const code=p==='new'?this.code:b.code
   content='<div class="cloud-caption">'+(p==='new'?'先保存车手码，再开启同步':'在其他设备输入这串识别码')+'</div>'+
    hint('识别码相当于钥匙，任何拿到它的人都能读取和修改进度。请妥善保存，不要发到群里。')+
    '<div class="cloud-code"><input id="gp-code" readonly autocomplete="off" aria-label="私密车手码" value="'+esc(code)+'">'+button('copy','复制','secondary','copy')+'</div>'+
    hint(p==='new'?'开启后会加密上传本机生涯、车漆和分项成绩（含昵称）。以后自动同步。':'如果所有设备都丢失了识别码，就无法找回云端存档。')+
    actions(back,p==='new'?button('upload','已保存，开启同步','primary','check'):'')
  }else if(p==='link'){
   title='连接已有存档'
   content='<form autocomplete="off"><label for="gp-code" class="cloud-caption">输入私密车手码</label>'+
    hint('在原设备打开「车手中心 → 查看车手码」，复制完整的一串。车手编号和昵称不能用来恢复存档。')+
    '<div class="cloud-code"><input id="gp-code" maxlength="90" type="text" placeholder="GP-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" spellcheck="false" autocorrect="off" autocapitalize="characters" autocomplete="off"></div>'+
    hint('先查看两边进度，确认前不会改动本机存档。')+
    actions(back,'<button class="primary" type="submit">核对进度　→</button>')+'</form>'
  }else if(p==='preview'){
   title='核对存档'
   const v=this.preview
   content=card(v.local,'本机进度')+card(v.doc,'云端进度')+
    hint('首次合并取较高的累计数，奖杯合并，个人计时按赛道保留最快一条。昵称和车漆沿用云端。仅恢复会替换本机进度。')+
    actions(button('back','取消','quiet'),button('replace','仅恢复云端','secondary'),button('merge','合并并同步','primary','sync'))
   message=message||'两种方式都会先备份本机存档。'
  }else if(p==='manage'){
   title='管理存档'
   content=card(local,'当前车手')+hint('断开后可连接其他车手。请先确认私密车手码已保存在安全位置。')+
    actions(button('detach','断开此设备','secondary'),button('delete','删除云端副本','danger'))+
    row(back,'')
  }else if(p==='backup'){
   title='恢复本机备份'
   content=card(backup.doc,'备份 · '+timeLabel(backup.date))+hint('将恢复连接其他存档之前的本机进度。当前进度会成为新的备份，此操作不会上传数据。')+
    actions(back,button('recover','确认恢复','primary'))
  }else if(p==='delete'||p==='detach'){
   const del=p==='delete'
   title=del?'删除云端副本？':'断开此设备？'
   content=card(local,'车手编号 · '+b.label)+hint(del?'云端副本一旦删除无法找回，其他设备将停止同步。所有设备上的本地存档会保留。':'本机存档会保留。以后需要原识别码才能重新同步。尚未同步的场次将只留在本机。')+
    actions(back,button(del?'erase':'unlink',del?'确认删除云端副本':'确认断开',del?'danger':'primary'))
  }
  const state=s.busy?'同步中':b?s.status:'仅本机'
  this.root.innerHTML='<section class="cloud-window" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="cloud-title">'+
   '<header>'+icon.cloud+'<h2 id="cloud-title">'+title+'</h2><em>'+state+'</em>'+button('close',this.g.mobile?'返回':'返回　Esc','cloud-close')+'</header>'+
   '<div class="cloud-body">'+content+'</div><div class="cloud-note'+(error?' bad':'')+'" role="status" aria-live="polite">'+esc(message)+'</div></section>'
  localize(this.root)
  if(s.busy||!local||!s.configured)for(const elem of this.root.querySelectorAll('button:not(.cloud-close)'))elem.disabled=true
 }
}
