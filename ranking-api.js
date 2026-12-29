import {cloudEndpoint,cloudAlternate} from './cloud-config.js'
import {formatCode,newDevice} from './cloud-crypto.js'
import {courseKey,winBoardKey,prefix,validName} from './records.js'
import {models,civicIndex,standardName} from './fleet.js'
import {decodeShadow} from './shadow.js'

const origins=[cloudEndpoint,cloudAlternate].map(url=>url.replace(/\/v1\/save$/,'/v1/rank/'))
const deviceKey=prefix+'rank-device-v1'
const bytes=text=>new TextEncoder().encode(text)
const encode=data=>btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const tokenFormat=/^[A-Za-z0-9_-]{43}$/
const attempts=new WeakMap()
const eligible=new WeakSet()

// Use the same private code on linked devices, with a separate HKDF purpose.
// Neither the save API's authorization nor a recovery code is sent to the board.
async function cloudIdentity(code){
 if(!globalThis.crypto?.subtle)throw Error('crypto')
 const key=await crypto.subtle.importKey('raw',bytes(formatCode(code)),'HKDF',false,['deriveBits'])
 const data=await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:bytes('hot-hatch/keys/1'),
  info:bytes('world-ranking/v1')},key,256)
 return encode(data)
}
export function trackKey(track){
 if(!track||track.practice||!Array.isArray(track.points)||track.points.length<2)return null
 const base=courseKey(track)
 return /^times-[a-z0-9]+(?:-one|-laps[3-9])?$/.test(base)?base+(track.solo?'-solo':'-race'):null
}
function validFields(r){
 return r&&Number.isSafeInteger(r.ms)&&r.ms>0&&['solo','race'].includes(r.mode)&&typeof r.manual==='boolean'&&
  Number.isInteger(r.model)&&!!models[r.model]&&Number.isInteger(r.tier)&&r.tier>=0&&r.tier<=2&&
  typeof r.carName==='string'&&r.carName.length<=60&&!!r.carName.trim()&&typeof r.name==='string'&&!!validName(r.name)
}
function parseBoard(data,expectedMode){
 if(!Array.isArray(data?.rows))throw Error('invalid')
 let mine=null,last=0
 const rows=data.rows.map((r,i)=>{
  if(!validFields(r)||r.mode!==expectedMode||r.rank!==i+1||r.ms<last||typeof r.mine!=='boolean'||(r.mine&&mine!==null))throw Error('invalid')
  if(r.mine)mine=r.rank
  last=r.ms
  const {rank,name,ms,mode,manual,model,tier}=r,carName=standardName(r.carName)
  return {rank,name:validName(name),ms,mode,manual,model,tier,carName,mine:r.mine,...(r.hasShadow===true?{hasShadow:true}:{})}
 })
 if(data.rank!==mine)throw Error('invalid')
 return {rows:displayNames(rows),rank:mine}
}
function displayNames(rows){
 const counts=new Map(),seen=new Map()
 for(const row of rows)counts.set(row.name,(counts.get(row.name)||0)+1)
 return rows.map(row=>{
  if((counts.get(row.name)||0)<2)return row
  const n=(seen.get(row.name)||0)+1;seen.set(row.name,n)
  return {...row,displayName:`${row.name}（${n}）`}
 })
}
const winsKey='times-wins'
const countsValid=values=>Array.isArray(values)&&values.length===5&&
 values.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2e9)
const winCount=(counts,level)=>level==='all'?counts.reduce((sum,n)=>sum+n,0):counts[Number(level)]
function parseWinBoard(data,level){
 if(!Array.isArray(data?.rows))throw Error('invalid')
 let mine=null,last=Infinity
 const rows=data.rows.map((r,i)=>{
  if(!countsValid(r.counts)||r.rank!==i+1||typeof r.mine!=='boolean'||(r.mine&&mine!==null)||!validName(r.name))throw Error('invalid')
  const wins=winCount(r.counts,level)
  if(wins<=0||wins>last||wins!==r.wins)throw Error('invalid')
  last=wins
  if(r.mine)mine=r.rank
  return {rank:r.rank,name:validName(r.name),counts:r.counts,mine:r.mine,wins}
 })
 if(data.rank!==mine)throw Error('invalid')
 return {rows:displayNames(rows),rank:mine}
}
// A 10.3 M140i champion still uses the F20 shell after the 1M takes
// over its tier. Board data and historic times keep the original identity.
function ghostTier(row){
 if(row.model===civicIndex&&/Type R/i.test(row.carName))return 2
 if(row.model===2&&/M140i/i.test(row.carName))return 1
 return row.tier
}
export class RankingAPI {
 constructor({fetcher=globalThis.fetch.bind(globalThis),storage,online=()=>globalThis.navigator?.onLine!==false}={}){
  this.fetcher=fetcher;this.online=online
  try{this.storage=storage??globalThis.localStorage}catch{}
 }
 async identity(binding){
  if(binding)return cloudIdentity(binding.code)
  if(this.guest)return this.guest
  let token
  try{token=this.storage?.getItem(deviceKey)}catch{}
  if(!tokenFormat.test(token)){
   token=encode(crypto.getRandomValues(new Uint8Array(32)))
   // In a private session with storage disabled, keep this session stable.
   try{this.storage?.setItem(deviceKey,token)}catch{}
  }
  this.guest=token
  return token
 }
 async request(key,identity,payload){
  if(!this.online())throw Error('offline')
  const headers={Authorization:'Bearer '+await identity,Accept:'application/json, application/vnd.hothatch.v10+json, application/vnd.hothatch.v11+json'}
  const body=payload?JSON.stringify(payload):undefined
  if(payload)headers['Content-Type']='text/plain'
  const routes=this.preferred===origins[1]?[...origins].reverse():origins
  for(const [i,origin] of routes.entries()){
   if(!this.online())throw Error('offline')
   const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6000)
   try{
    const response=await this.fetcher(origin+key,{method:payload?'PUT':'GET',headers,body,keepalive:!!payload,signal:abort.signal,
     cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'})
    if(!response.ok){
     if(response.status===429)throw Error('limit')
     if([401,403].includes(response.status))throw Error('auth')
     throw Error(response.status>=500?'server':'invalid')
    }
    const data=await response.json()
    if(key===winsKey){
     if(data?.ok!==true)throw Error('invalid')
     this.preferred=origin
     return data
    }
    const wins=/-wins-(all|[0-3])$/.exec(key)
    if(wins){
     const board=parseWinBoard(data,wins[1])
     this.preferred=origin
     return board
    }
    const mode=key.endsWith('-solo')||key.endsWith('-solo-ghost')?'solo':'race'
    if(key.endsWith('-ghost')){
     const row=data?.row
     if(row===null)return null
     if(!validFields(row)||row.rank!==1||row.mode!==mode)throw Error('invalid')
     const trace=decodeShadow(row.shadow,row.ms)
     return trace?{name:validName(row.name),model:row.model,tier:ghostTier(row),mode,manual:row.manual,
      carName:standardName(row.carName),time:row.ms/1000,trace,source:'world'}:null
    }
    const board=parseBoard(data,mode)
    if(payload&&data.acceptShadow===true&&board.rank===1&&board.rows[0]?.mine&&
      board.rows[0].ms===payload.ms&&!board.rows[0].hasShadow)eligible.add(board)
    if(payload&&board.rank===null)throw Error('invalid')
    this.preferred=origin
    return board
   }catch(error){
    if(!this.online())throw Error('offline')
    const retry=['TypeError','AbortError','TimeoutError'].includes(error?.name)||error?.message==='server'
    if(!retry)throw error
    if(i===routes.length-1)throw Error('server')
   }finally{clearTimeout(timer)}
  }
 }
 async read(track,binding){
  if(!track?.solo)throw Error('invalid')
  const key=trackKey(track)
  if(!key)throw Error('invalid')
  if(!this.online())throw Error('offline')
  return this.request(key,this.identity(binding))
 }
 async champion(track,binding){
  if(!track?.solo)throw Error('invalid')
  const key=trackKey(track)
  if(!key)throw Error('invalid')
  if(!this.online())throw Error('offline')
  return this.request(key+'-ghost',this.identity(binding))
 }
 readWins(track,level,binding){
  if(!trackKey(track)||!['all','0','1','2','3'].includes(level))throw Error('invalid')
  return this.request(winBoardKey(track)+'-wins-'+level,this.identity(binding))
 }
 uploadWins(payload,binding){
  return this.request(winsKey,this.identity(binding),payload)
 }
 finish(track,row,binding,shadow){
  // This is the only way to start a submission. No outbox, no read-back of
  // old PBs and no listener that could send a missed race on reconnection.
  if(!track?.solo||!this.online()||row?.kind!=='total'||!Number.isFinite(row.time))return null
  const key=trackKey(track)
  if(!key)return null
  const payload={name:validName(row.name)||'车手',ms:Math.round(row.time*1000),mode:row.mode,
   manual:row.manual,model:row.model,tier:row.tier??0,carName:row.carName}
  if(payload.mode!=='solo'||!validFields(payload)||!globalThis.crypto?.getRandomValues)return null
  payload.run=newDevice()
  const identity=this.identity(binding)
  const promise=this.request(key,identity,payload).then(async board=>{
   if(!eligible.has(board)||!shadow||!this.online())return board
   try{
    const code=typeof shadow==='function'?shadow():shadow
    if(!decodeShadow(code,payload.ms))return board
    return await this.request(key,identity,{...payload,shadow:code})
   }catch{
    // The time was already accepted. Losing a replay cannot lose the score.
    return board
   }
  })
  const attempt={promise,run:payload.run,name:payload.name}
  attempts.set(attempt,{key,identity,payload,tail:promise,version:0,client:this})
  return attempt
 }
 async rename(attempt,name){
  const state=attempts.get(attempt)
  if(state?.client!==this)throw Error('invalid')
  if(!this.online())throw Error('offline')
  const desired=validName(name)||'车手'
  if(attempt.name===desired)return state.tail
  attempt.name=desired
  const version=++state.version
  // Only a successful initial upload can be renamed. Serialize rapid edits
  // and skip superseded ones while the first round trip is still in flight.
  const earlier=state.tail
  state.tail=(async()=>{
   const original=await attempt.promise
   let board
   try{board=await earlier}catch{board=original}
   if(state.version!==version)return board
   if(!this.online())throw Error('offline')
   return this.request(state.key,state.identity,{...state.payload,name:desired})
  })()
  return state.tail
 }
}
