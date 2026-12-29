import {toWire,fromWire} from './cloud-compat.js'
import {credentials,newDevice,formatCode,SaveAPI} from './cloud-crypto.js'
import {canonical,reconcile,checkpoint,same,timeTrialSave,loadBinding,saveBinding,install,backupOf} from './cloud-data.js'

const messages={
 code:'识别码格式不对。请粘贴原设备上完整的私密识别码。',
 missing:'没有找到这份存档。请核对识别码，或确认原设备已同步。',
 limit:'操作太频繁，请稍后再试。进度仍保存在本机。',
 size:'存档超过容量限制。本机进度已保留，请稍后再试。',
 storage:'本机空间不足，未能保存变更，请先释放空间。',
 local:'本机存档暂时无法读取或写入，已暂停同步。',
 invalid:'未能验证云端存档，已停止同步。本机进度未改动。',
 version:'两边的存档版本不同，请先更新游戏。',
 conflict:'另一台设备刚更新了存档，请再同步一次。',
 changed:'云端或本机进度已变化，请重新核对后再继续。',
 crypto:'当前环境不支持安全加密，请使用最新版应用或 HTTPS 页面。',
 setup:'还没有连接存档服务。当前进度会保存在本机。',
 auth:'没有访问权限，请核对存档服务和识别码。',
 draft:'请先保存本场成绩，再同步。',
 stale:'已检测到另一窗口更换了车手，请重新打开游戏。',
 busy:'正在处理上一项操作，请稍候。',
 server:'存档服务暂时不可用，稍后重试。',
 offline:'暂时连不上存档服务。本机进度已保留。'
}
export const reason=e=>messages[e?.message]||messages.offline
const time=()=>Date.now()
const localSame=(a,b)=>same(a.career,b.career)&&same(a.prefs,b.prefs)&&same(a.scores,b.scores)
export class CloudSync {
 constructor({endpoint,storage,api,read,apply,ready,notify}){
  this.storage=storage
  this.api=api||new SaveAPI(endpoint)
  this.read=read;this.apply=apply;this.ready=ready;this.notify=notify||(()=>{})
  this.configured=!!(endpoint||api)
  this.busy=false;this.dirty=false;this.failure=null;this.timer=0
  this.binding=null;this.lastTry=0;this.retry=0;this.pending=false
  try{
   this.binding=loadBinding(storage)
   if(this.binding)this.pending=true
  }catch{this.failure=Error('local')}
 }
 get status(){
  if(this.busy)return '同步中'
  if(!this.binding)return '云存档'
  if(this.failure)return '待重试'
  return this.dirty||this.pending?'待同步':'已同步'
 }
 check(){
  const saved=loadBinding(this.storage)
  if(!same(saved,this.binding))throw Error('stale')
 }
 changed(){
  if(!this.binding)return
  this.dirty=true;this.schedule(900)
 }
 schedule(delay=500,force=false){
  if(!this.binding||!this.configured)return
  if(this.busy){this.pending=true;return}
  if(!force&&!this.dirty&&!this.pending&&time()-this.lastTry<10000)return
  clearTimeout(this.timer)
  this.timer=setTimeout(()=>this.sync().catch(()=>{}),delay)
 }
 stop(){clearTimeout(this.timer);this.pending=false}
 async action(fn){
  if(this.busy)throw Error('busy')
  this.busy=true;this.failure=null;this.notify()
  try{
   if(!this.configured)throw Error('setup')
   this.check()
   const result=await fn()
   this.retry=0
   return result
  }catch(e){this.failure=e;throw e}
  finally{
   this.busy=false
   if(this.binding){
    if(this.failure){
     this.retry=Math.min(240,Math.max(12,this.retry*2))
     if(!['invalid','missing','size','stale','version','local','storage','auth','crypto','setup'].includes(this.failure.message))
      this.schedule(this.retry*1000,true)
    }else if(this.pending&&this.ready())this.schedule(300,true)
   }
   this.notify()
  }
 }
 store(code,id,keys,local,doc,result,backup=false){
  this.check()
  const state={code,writer:id,label:keys.id,base:checkpoint(doc,id),rev:result.revision,synced:time()}
  const update=!localSame(local,doc)
  if(update||backup)install(doc,state,backup?local:null,this.storage)
  else saveBinding(state,this.storage)
  this.binding=state;this.dirty=false;this.pending=false;this.failure=null
  if(update)this.apply()
 }
 async create(input){
  return this.action(async()=>{
   if(this.binding)throw Error('stale')
   const code=formatCode(input),keys=await credentials(code),writer=newDevice(),local=this.read(),doc=timeTrialSave(local)
   // A retry after a lost creation response can only adopt an identical save.
   let result
   try{result=await this.api.push(keys,toWire(doc),0)}catch(e){
    if(e.message!=='conflict')throw e
    result=await this.api.pull(keys)
    if(!same(canonical(fromWire(result.snapshot)),doc))throw Error('changed')
   }
   if(!same(this.read(),local))throw Error('changed')
   this.store(code,writer,keys,local,doc,result)
   return keys.id
  })
 }
 async inspect(input){
  return this.action(async()=>{
   if(this.binding)throw Error('stale')
   const code=formatCode(input),keys=await credentials(code)
   const {snapshot,revision,updated}=await this.api.pull(keys)
   return {code,label:keys.id,doc:canonical(fromWire(snapshot)),revision,updated,local:this.read()}
  })
 }
 async join(preview,merge){
  return this.action(async()=>{
   if(this.binding||!preview)throw Error('changed')
   const keys=await credentials(preview.code),writer=newDevice()
   const remote=await this.api.pull(keys),doc=canonical(fromWire(remote.snapshot)),local=this.read()
   if(remote.revision!==preview.revision||!same(preview.doc,doc)||!same(preview.local,local))throw Error('changed')
   const next=timeTrialSave(merge?reconcile(doc,local,writer):doc)
   const result=same(next,doc)?remote:await this.api.push(keys,toWire(next),remote.revision)
   if(!same(local,this.read()))throw Error('changed')
   this.store(preview.code,writer,keys,local,next,result,true)
   return keys.id
  })
 }
 async sync(){
  if(!this.binding)return false
  if(this.busy||!this.ready()){this.pending=true;return false}
  clearTimeout(this.timer);this.pending=false;this.lastTry=time()
  return this.action(async()=>{
   const {code,writer,base,rev,label}=this.binding,keys=await credentials(code)
   if(keys.id!==label||!base||!Number.isSafeInteger(rev)||rev<=0||!/^[0-9A-HJKMNP-TV-Z]{24}$/.test(writer))throw Error('invalid')
   for(let i=0;i<4;i++){
    const remote=await this.api.pull(keys)
    if(remote.revision<rev)throw Error('invalid')
    if(!this.ready()){this.pending=true;return false}
    this.check()
    const local=this.read(),doc=canonical(fromWire(remote.snapshot))
    const merged=timeTrialSave(reconcile(doc,local,writer,base))
    let result=remote
    try{
     if(!same(merged,doc))result=await this.api.push(keys,toWire(merged),remote.revision)
    }catch(e){if(e.message==='conflict')continue;throw e}
    if(!this.ready()||!same(local,this.read())){this.pending=true;return false}
    this.store(code,writer,keys,local,merged,result)
    return true
   }
   throw Error('conflict')
  })
 }
 backup(){return backupOf(this.storage)}
 restore(){
  if(this.binding||this.busy)throw Error('busy')
  this.check()
  const prior=this.backup()
  if(!prior)throw Error('missing')
  const current=this.read()
  install(timeTrialSave(prior.doc),null,current,this.storage)
  this.apply();this.failure=null;this.notify()
 }
 detach(){
  if(this.busy)throw Error('busy')
  this.check()
  this.stop();saveBinding(null,this.storage);this.binding=null;this.dirty=false;this.failure=null;this.notify()
 }
 async remove(){
  return this.action(async()=>{
   const state=this.binding
   if(!state)throw Error('missing')
   const keys=await credentials(state.code)
   try{await this.api.remove(keys,state.rev)}catch(e){
    if(e.message!=='conflict'&&e.message!=='missing')throw e
    try{await this.api.pull(keys);throw Error('changed')}catch(check){if(check.message!=='missing')throw check}
   }
   this.check()
   this.stop();saveBinding(null,this.storage);this.binding=null;this.dirty=false
  })
 }
}
