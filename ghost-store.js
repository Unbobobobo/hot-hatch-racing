// One public leader per layout, lap count and mode. No replay data goes to
// localStorage, IndexedDB or the private cloud save. Only the on/off choice persists.
import {read,save} from './records.js'
import {trackKey} from './src/track/identity.ts'
export class Ghosts{
 constructor(g){
  this.g=g;this.epoch=0;this.status='关闭';this.source='off';this.entry=null
 }
 preference(track){
  if(!track?.solo||track.practice)return 'off'
  return read('ghost-source-solo','off')==='world'?'world':'off'
 }
 set(track,source){
  if(!track.solo||track.practice||!['off','world'].includes(source))return
  save('ghost-source-solo',source)
  this.select(track,source)
 }
 invalidate(track){
  if(this.track!==track||this.source!=='world')return
  if(this.g.phase==='menu'||this.g.phase==='count')this.select(track,'world')
  else if(!this.g.live)this.entry=null
 }
 async select(track,source=this.preference(track)){
  const epoch=++this.epoch,g=this.g
  this.entry=null;this.track=track
  this.source=source==='world'&&track?.solo&&trackKey(track)?'world':'off'
  this.status='关闭'
  if(this.source==='off')return
  if(globalThis.navigator?.onLine===false){this.status='离线';return}
  this.status='读取榜首…'
  let entry=null,status='榜首暂无轨迹'
  try{
   const row=await g.rankings.api.champion(track,null)
   if(row?.source==='world'&&row.mode==='solo'&&row.trace){
    entry=row;status='世界第一'
   }
  }catch{status='未连接，点击重试'}
  if(this.epoch!==epoch||g.race.track!==track)return
  this.status=status;this.entry=entry
  if(g.phase==='menu'||g.phase==='garage')g.ui.draw(g)
  // Network delays never block a start. Playback follows the current clock.
  if(g.phase==='count'||g.phase==='running'&&entry&&!g.view.ghost)g.view.setGhost(entry)
 }
}
