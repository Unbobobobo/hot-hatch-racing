import {localize,t} from './locale.js'
import {cleanName,validName,charCount} from './records.js'

// A profile preference. Results are committed immediately and never depend on this form.
export class DriverForm {
 constructor(game,reset){
  this.game=game;this.reset=reset
  const $=id=>document.getElementById(id)
  this.root=$('driver');this.input=$('nickname');this.tip=$('tip');this.count=$('counter')
  this.confirm=$('continue')
  const dialog=this.dialog=$('edit-driver')
  $('discard-name').addEventListener('click',()=>this.closeEditor())
  dialog.addEventListener('cancel',e=>{e.preventDefault();this.closeEditor()})
  dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX&&e.clientY){
   const b=dialog.getBoundingClientRect()
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)this.closeEditor()
  }})
  const input=this.input
  input.addEventListener('compositionstart',()=>{this.composing=true})
  input.addEventListener('compositionend',()=>{this.composing=false;this.refresh()})
  input.addEventListener('input',()=>{if(!this.composing)this.refresh()})
  $('driverForm').addEventListener('submit',e=>{e.preventDefault();this.accept()})
 }
 get active(){return !this.root.hidden&&this.root.contains(document.activeElement)}
 editFinish(){
  if(this.dialog.open||!this.game.result||this.game.race.track.practice)return
  this.reset();this.dialog.append(this.root);this.show()
  this.dialog.showModal()
  this.input.focus({preventScroll:true});this.input.select()
 }
 closeEditor(){
  if(!this.dialog.open)return
  this.dialog.close();this.hide()
  this.game.settings.profile.append(this.root)
  this.reset();this.game.ui.hover='';this.game.ui.draw(this.game)
  this.game.cloud.sync.schedule()
 }
 show(){
  this.composing=false
  const name=validName(this.game.records.name)
  this.input.value=name==='车手'?'':name
  this.root.hidden=false;this.refresh();localize(this.root);localize(this.dialog)
 }
 refresh(){
  const name=cleanName(this.input.value),n=charCount(name)
  const error=n>12||name.length>144
  this.count.textContent=n+' / 12'
  this.tip.textContent=t(error?'最多输入 12 个字符':'绑定后昵称会显示在世界榜，留空用「车手」。请勿填写车手码。')
  this.tip.classList.toggle('error',error)
  this.input.setAttribute('aria-invalid',String(error))
  return !error
 }
 hide(){this.root.hidden=true;this.input.blur();this.confirm.blur();this.composing=false}
 accept(){
  if(this.composing||!this.refresh())return
  const g=this.game,r=g.records,name=validName(this.input.value)||'车手'
  if(this.dialog.open){
   r.renameFinish(g.finishedEntry,name)
   g.result.name=name
   if(!r.persisted)g.result.stored=false
   g.rankings.rename(g.finishedEntry,name)
   this.closeEditor()
   return
  }
  r.setName(name)
  if(r.persisted)g.rankings.syncWins()
  this.input.blur();this.reset()
  this.game.settings.notice(r.persisted?'昵称已保存，下场比赛生效':'存储不可用，仅本次生效')
 }
}
