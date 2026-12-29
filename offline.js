// Local-only adapters. No backend, telemetry or update client is bundled.
export const desktopPlatform=()=>null
export const recoverCloud=()=>true
export class DesktopUpdate { opened=false }
export class CloudPanel {
 opened=false
 sync={binding:null,schedule(){}}
 open(){}
}
export class Ghosts {
 entry=null
 source='off'
 select(){}
 set(){}
}
export class Rankings {
 opened=false
 finishStatus=''
 syncWins(){}
 rename(){}
 clearFinish(){this.finishStatus=''}
 finish(){}
 open(){}
}
