import {localize,t} from './locale.js'
import {garageName} from './names.js'
import {read,save} from './records.js'
import {special} from './fleet.js'

const styles=['双条纹','斜切撞色','侧裙撞色']
const labels=['车身主色','撞色','线条色']
const toHex=color=>'#'+color.toString(16).padStart(6,'0')
const storageKey=(model,tier)=>'custom-paint-'+model+'-'+tier
const validColor=color=>Number.isInteger(color)&&color>=0&&color<=0xffffff

export class PaintStudio{
 constructor(game,resetKeys){
  this.game=game;this.resetKeys=resetKeys
  const el=this.el=document.getElementById('paint-studio')
  el.innerHTML=`<form role="dialog" aria-modal="true" aria-labelledby="paint-title" tabindex="-1">
   <header><div><h2 id="paint-title">自定义涂装</h2><p class="paint-model"></p></div>
    <button type="button" data-paint-close aria-label="关闭涂装编辑">×</button></header>
   <fieldset><legend>涂装样式</legend><div class="paint-options">
    ${styles.map((name,i)=>`<button type="button" data-paint-style="${i}" aria-pressed="false">${name}</button>`).join('')}
   </div></fieldset>
   <fieldset><legend>喷漆颜色</legend><div class="paint-options">
    <button type="button" data-paint-count="2" aria-pressed="false">两色</button>
    <button type="button" data-paint-count="3" aria-pressed="false">三色</button>
   </div><div class="paint-swatches">
    ${labels.map((name,i)=>`<label><span>${name}</span><input id="paint-color-${i}" type="color" aria-label="${name}"><output></output></label>`).join('')}
   </div></fieldset>
   <p class="paint-status" role="status" hidden></p>
   <footer><button type="button" data-paint-close>取消</button><button type="submit">保存并装备</button></footer>
  </form>`
  this.form=el.querySelector('form');this.colors=[...el.querySelectorAll('input[type=color]')]
  this.status=el.querySelector('.paint-status')
  el.addEventListener('click',e=>{
   const button=e.target.closest('button');if(!button)return
   if(button.hasAttribute('data-paint-close'))return this.close()
   if(button.dataset.paintStyle!==undefined)this.style=Number(button.dataset.paintStyle)
   else if(button.dataset.paintCount!==undefined)this.count=Number(button.dataset.paintCount)
   else return
   this.preview()
  })
  el.addEventListener('input',()=>this.preview())
  el.addEventListener('change',()=>this.preview())
  this.form.addEventListener('submit',e=>{
   e.preventDefault()
   if(!save(this.key(),{...this.design(),equipped:true})){
    this.status.textContent=t('本机无法保存涂装，请检查浏览器的存储设置。');this.status.hidden=false;return
   }
   this.close()
  })
 }
 get opened(){return !this.el.hidden}
 key(){
  const {model,records}=this.game
  return storageKey(model,records.progress[model].tier)
 }
 stored(){
  const value=read(this.key(),null)
  if(!value||!Number.isInteger(value.style)||!styles[value.style]||!Array.isArray(value.colors)||![2,3].includes(value.colors.length)||!value.colors.every(validColor))return null
  return value
 }
 unequip(){
  const design=this.stored()
  return !design?.equipped||save(this.key(),{...design,equipped:false})
 }
 design(){return {style:this.style,colors:this.colors.slice(0,this.count).map(input=>Number.parseInt(input.value.slice(1),16))}}
 open(){
  if(this.opened||this.game.phase!=='garage'||this.game.paint===special)return
  this.resetKeys();this.game.audio.cue('ui')
  const stored=this.stored(),base=this.game.race.me.color
  const contrast=(base>>16)*.2126+((base>>8)&255)*.7152+(base&255)*.0722>145?0x172433:0xf1f4f5
  const colors=stored?.colors??[base,contrast]
  this.count=colors.length;this.style=stored?.style??0
  this.colors.forEach((input,i)=>input.value=toHex(colors[i]??0xf9b72e))
  localize(this.el)
  this.el.querySelector('.paint-model').textContent=garageName(this.game.currentSpec().name)
  this.status.hidden=true
  this.el.hidden=false;this.preview();this.form.focus({preventScroll:true})
 }
 close(){
  if(!this.opened)return
  this.el.hidden=true;this.resetKeys();this.game.syncPaint();this.game.previewPaint(this.game.customPaint)
 }
 preview(){
  this.el.querySelectorAll('[data-paint-style]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.paintStyle)===this.style)))
  this.el.querySelectorAll('[data-paint-count]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.paintCount)===this.count)))
  this.colors.forEach((input,i)=>{
   input.parentElement.hidden=i>=this.count
   input.nextElementSibling.value=input.value.toUpperCase()
  })
  this.game.previewPaint(this.design())
 }
 keydown(e){
  if(e.key==='Escape'){e.preventDefault();this.close();return}
  if(e.key!=='Tab')return
  const controls=[...this.form.querySelectorAll('button,input')].filter(el=>el.getClientRects().length)
  const active=document.activeElement
  if(e.shiftKey&&(active===controls[0]||active===this.form)){
   e.preventDefault();controls.at(-1).focus()
  }else if(!e.shiftKey&&active===controls.at(-1)){
   e.preventDefault();controls[0].focus()
  }
 }
}
