import {cloudEndpoint,cloudAlternate} from './cloud-config.js'
// The private code is randomly generated, never chosen from a name or PIN.
// Independent keys protect API access, device pairing and the public label.
const alpha='0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
const bytes=text=>encoder.encode(text)
const random=n=>crypto.getRandomValues(new Uint8Array(n))
function base64url(x){
 const b=new Uint8Array(x)
 let str=''
 for(let i=0;i<b.length;i+=8192)str+=String.fromCharCode(...b.subarray(i,i+8192))
 return btoa(str).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
function unbase64(s){
 const str=atob(s.replaceAll('-','+').replaceAll('_','/'))
 return Uint8Array.from(str,ch=>ch.charCodeAt(0))
}
const encodeChars=arr=>Array.from(arr,b=>alpha[b&31]).join('')
export const newDevice=()=>encodeChars(random(24))
export const newCode=()=>formatCode(encodeChars(random(28)))
export function formatCode(input){
 let s=String(input).normalize('NFKC').toUpperCase().replace(/[\s\-‐‑–—]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1')
 if(s.length===30&&s.startsWith('GP'))s=s.slice(2)
 if(s.length!==28||[...s].some(c=>!alpha.includes(c)))throw Error('code')
 return 'GP-'+s.match(/.{4}/g).join('-')
}
export async function credentials(input){
 if(!globalThis.crypto?.subtle)throw Error('crypto')
 const code=formatCode(input)
 const root=await crypto.subtle.importKey('raw',bytes(code),'HKDF',false,['deriveBits','deriveKey'])
 const params=purpose=>({name:'HKDF',hash:'SHA-256',salt:bytes('hot-hatch/keys/1'),info:bytes(purpose)})
 const [auth,label,key]=await Promise.all([
  crypto.subtle.deriveBits(params('authorization'),root,256),
  crypto.subtle.deriveBits(params('display'),root,80),
  crypto.subtle.deriveKey(params('saves'),root,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 ])
 const id='GP-'+encodeChars(new Uint8Array(label)).match(/.{5}/g).join('-')
 const cipher=(iv,revision)=>({name:'AES-GCM',iv,additionalData:bytes('hot-hatch/save/1/'+id+'/'+revision),tagLength:128})
 return {id,token:base64url(auth),
  async seal(snapshot,revision){
   const iv=random(12),plain=bytes(JSON.stringify(snapshot))
   const ciphertext=await crypto.subtle.encrypt(cipher(iv,revision),key,plain)
   const payload='v1.'+base64url(iv)+'.'+base64url(ciphertext)
   if(payload.length>512*1024)throw Error('size')
   return payload
  },
  async open(blob,revision){
   try{
    if(typeof blob!=='string'||blob.length>512*1024||!/^v1\.[\w-]{16}\.[\w-]+$/.test(blob))throw Error()
    const [,iv,body]=blob.split('.')
    const plain=await crypto.subtle.decrypt(cipher(unbase64(iv),revision),key,unbase64(body))
    return JSON.parse(decoder.decode(plain))
   }catch{throw Error('invalid')}
  }
 }
}
export class SaveAPI{
 constructor(endpoint,fetcher=globalThis.fetch.bind(globalThis)){
  this.endpoint=endpoint
  this.fetcher=fetcher
 }
 async send(keys,method='GET',revision,body){
  if(!this.endpoint)throw Error('setup')
  // Both origins forward to the same D1 table. Reuse the same revision
  // and ciphertext if a response is lost. Do not retry an auth rejection.
  const routes=this.endpoint===cloudEndpoint?[cloudEndpoint,cloudAlternate]:[this.endpoint]
  if(this.preferred===cloudAlternate&&routes.length>1)routes.reverse()
  for(const [i,address] of routes.entries()){
   try{
    const data=await this.request(address,keys,method,revision,body)
    this.preferred=address
    return data
   }catch(e){
    if(i+1===routes.length||!['TypeError','AbortError','TimeoutError'].includes(e.name)&&!['server','offline'].includes(e.message))throw e
   }
  }
 }
 async request(address,keys,method,revision,body){
  const url=new URL(address)
  if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('setup')
  const headers={Authorization:'Bearer '+keys.token}
  if(revision!==undefined)headers['If-Match']=String(revision)
  if(body!==undefined)headers['Content-Type']='text/plain'
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),7500)
  try{
   const response=await this.fetcher(url.href,{method,headers,body,signal:abort.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'})
   if(!response.ok)throw Error(({404:'missing',409:'conflict',413:'size',429:'limit',401:'auth',403:'auth'})[response.status]||'server')
   const data=await response.json()
   if(method==='DELETE'){if(!data?.deleted)throw Error('server');return data}
   if(!Number.isSafeInteger(data?.revision)||data.revision<=0||!Number.isFinite(data.updated))throw Error('invalid')
   if(method==='PUT'&&data.revision!==revision+1)throw Error('invalid')
   return data
  }finally{clearTimeout(timer)}
 }
 async pull(keys){
  const {blob,revision,updated}=await this.send(keys)
  return {snapshot:await keys.open(blob,revision),revision,updated}
 }
 async push(keys,snapshot,revision){
  const body=await keys.seal(snapshot,revision+1)
  return this.send(keys,'PUT',revision,body)
 }
 async remove(keys,revision){return this.send(keys,'DELETE',revision)}
}
