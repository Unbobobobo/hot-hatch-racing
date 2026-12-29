import {countyScene} from './eifel.js'
import * as T from 'three'
import {clamp,lerp} from './track.js'
import {makeProps} from './props.js'
import {landmarks,streetLandmarks} from './landmarks.js'
import {drawLane} from './lanes.js'
import {oceanScene,oceanDepth} from './ocean.js'
import {kowloonScene} from './kowloon.js'
import {spaceport} from './spaceport.js'
import {embankments} from './embankments.js'
import {riverDam} from './dam.js'
import {plant,clearanceIndex,trainingStrip,aegean,toolkit,meadowFalls,templeTerraces} from './site.js'
const {sin,cos,PI,abs,floor}=Math
const C=x=>new T.Color(x)
function texture(w,h,paint){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;paint(cv.getContext('2d'),w,h)
 const m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;m.wrapS=m.wrapT=T.RepeatWrapping;return m
}
class Batch{
 constructor(span=0,uv=span===0){
  this.p=[];this.c=[];this.uv=uv?[]:null;this.ix=[]
  if(span){this.span=span;this.cells=new Map()}
 }
 quad(a,b,c,d,color,u=0,v=0,U=1,V=1){
  // Sort opaque track furniture into cells at build time. The renderer can
  // then reject an entire bend behind the camera with one bounds check.
  if(this.cells){
   const key=floor(a[0]/this.span)*8192+floor(a[2]/this.span)
   let cell=this.cells.get(key)
   if(!cell){cell=new Batch(0,!!this.uv);this.cells.set(key,cell)}
   cell.quad(a,b,c,d,color,u,v,U,V);return
  }
  const n=this.p.length/3;this.p.push(...a,...b,...c,...d)
  const col=color.isColor?color:C(color)
  for(let i=0;i<4;i++)this.c.push(col.r,col.g,col.b)
  this.ix.push(n,n+1,n+2,n,n+2,n+3);this.uv?.push(u,v,U,v,U,V,u,V)
 }
 flush(scene,opts={},shared=null){
  if(this.cells){
   if(!this.cells.size)return
   const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...opts})
   let result
   for(const cell of this.cells.values())result=cell.flush(scene,opts,material)
   this.cells.clear()
   return result
  }
  if(!this.p.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  // Opaque scenery uses linear vertex colours. Normalized 16-bit channels
  // preserve dark gradients; keep Float32 for batches with HDR highlights.
  const packed=new Uint16Array(this.c.length)
  let hdr=false
  for(let i=0;i<this.c.length;i++){
   const c=this.c[i]
   if(c<0||c>1){hdr=true;break}
   packed[i]=Math.round(65535*c)
  }
  g.setAttribute('color',hdr?new T.Float32BufferAttribute(this.c,3):new T.BufferAttribute(packed,3,true))
  if(opts.map){
   if(!this.uv)throw Error('Missing texture coordinates')
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  }
  g.setIndex(this.ix)
  const m=new T.Mesh(g,shared||new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...opts}))
  // The batch coordinates are already in world space.
  m.matrixAutoUpdate=false
  if(shared)this.p=this.c=this.uv=this.ix=null
  scene.add(m);return m
 }
}
import {atmosphere} from './air.js'
import {startPos} from './fleet.js'
import {wrap} from './track.js'
const {min,max,sqrt}=Math
const palettes={
 gp:[0x86b061,0xccbd90,0x515957,0x73787d,0x475e49,0x806c49,0xdbe3de],
 nord:[0x789751,0x998361,0x515457,0x5f676e,0x264736,0x655737,0xb8c4ca],
 ocean:[0x176373,0x48838f,0x334854,0x78828c,0x306571,0x1a3743,0x9cc4c7],
 kowloon:[0x777d80,0x817a72,0x515762,0x666d78,0x5e696d,0x555b63,0xb4bccc],
 space:[0x86aa67,0x8dad68,0x6e796c,0x787f83,0x719154,0xa39674,0xcbd8d9],
 dam:[0x789570,0xb7b3a3,0x657572,0x777d7b,0x355747,0x788375,0xf2ad39],
 falls:[0x93b552,0xb2b968,0x887d6c,0x74787e,0x547a41,0xb59b68,0xd6e0c8],
 factory:[0x354454,0x3b5264,0x223142,0x697382,0x1c3744,0x213344,0x55758a],
 runway:[0x87975d,0x888765,0x666872,0x84898d,0x527453,0x70684d,0xc0ccd4],
 santorini:[0xb8ad79,0xead3a2,0xaa8165,0x868381,0x908256,0x9b7159,0xfff7eb],
 mine: [0x826248,0xb28b61,0x654c42,0x716d70,0x6c5243,0xa77152,0xd9c0a2],
 gold: [0x9c995b,0xe4b86f,0xa57b4e,0x89857b,0x456541,0xad875b,0xedce94],
 storm:[0x596955,0x6a706b,0x4e5757,0x474e56,0x283837,0x60666b,0x9fa9ac],
 cliff:[0x7d8757,0xa99c80,0x7e7468,0x777b7c,0x324b42,0x93866d,0xbec6c0],
 wind: [0x9caa70,0xb5ad88,0x878c82,0x888885,0x4d7666,0xa09677,0xd4ded9],
 sun:  [0x91ac65,0xd3bb86,0xaf936c,0x929291,0x538661,0xaaa483,0xcfd4d1],
 dusk: [0x9a8554,0xc6996c,0x956651,0x8b7474,0x574a43,0xa06e61,0xefc0a0]
}
export function makeWorld(scene,t,mobile=false){
 let state=12302+t.id*4214
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const ocean=t.theme==='ocean',gp=t.theme==='gp',nord=t.theme==='nord',ring=gp||nord
 const mine=t.theme==='mine',gold=t.theme==='gold',dusk=t.theme==='dusk'||mine,cliff=t.theme==='cliff',wind=t.theme==='wind',storm=t.theme==='storm',sunny=t.theme==='sun'
 const factory=t.theme==='factory',greece=t.theme==='santorini',falls=t.theme==='falls'
 const drawnCrossings=!!t.crossings?.some(c=>c.upper!=='flat')&&!factory&&!greece
 const dam=t.theme==='dam',space=t.theme==='space',city=t.theme==='kowloon'
 const raised=ocean||factory||greece||drawnCrossings||dam
 const clearVolume=clearanceIndex(t)
 const air=atmosphere(scene,t,rand),{updateSky}=air
 const [grass,sand,rockCol,roadColor,forest,earth,railColor]=palettes[t.theme]||palettes.wind
 const inland=cliff?-1:1
 const lightBase=nord?2.27:gp?2.65:ocean?1.84:city?2.03:factory?1.68:storm?1.19:dusk?2.3:2.5
 const sun=new T.DirectionalLight(ocean?0x9de6fd:city?0xffd7ae:factory?0xb2d6ff:storm?0xe4eef6:dusk?0xffd19e:0xffefd6,lightBase)
 sun.position.copy(air.light).multiplyScalar(110);scene.add(sun,new T.HemisphereLight(ocean?0xd4f2ff:city?0xb9def9:factory?0xa7b9ff:storm?0xd7e8f4:dusk?0xffe3ec:0xedf7ff,ocean?0x5b939e:city?0xac807a:factory?0x9d778d:storm?0x96a6ab:dusk?0xc1998a:0xc5c0b2,city?1.97:factory?1.48:storm?2.22:2.0))
 const props=makeProps(scene,5121+t.id*255,t.theme,mobile)
 const road=new Batch(),paint=new Batch(city?175:mobile?225:384),land=new Batch(city?135:mobile?210:346),metal=new Batch(city?98:mobile?158:223),sign=new Batch(),shade=new Batch(),logos=new Batch(),slips=new Batch(),guides=new Batch()
 const asphalt=texture(768,768,(ctx,w,h)=>{
  const pix=ctx.createImageData(w,h)
  const hue=new T.Color(roadColor).convertLinearToSRGB().multiplyScalar(219)
  const bars=Array.from({length:w},(_,x)=>{
   let v=-5+1.4*sin(x*.73)+1.3*cos(x/3.33)+1.4*cos(x/22)+2*sin(x/51)+1.2*sin(x/14)+(rand()-.5)*2.6
   for(const pos of [.15,.29,.43,.57,.71,.85])v-=8.7*Math.exp(-(((x/w-pos)/.033)**2))
   return v
  })
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4
   const z=rand(),v=bars[x]+(z-.5)*24+(rand()-.5)*13+1.25*cos(x*.12+sin(y*.024))
   pix.data[i]=hue.r+v;pix.data[i+1]=hue.g+v;pix.data[i+2]=hue.b+v;pix.data[i+3]=255
  }
  ctx.putImageData(pix,0,0)
  for(let i=0;i<12500;i++){
   ctx.fillStyle=rand()<.5?'#0a101f24':'#fbf4e524';ctx.fillRect(rand()*w,rand()*h,rand()*1.35,rand()*2.4)
  }
  for(let i=0;i<64;i++){
   let x=rand()*w,y=rand()*h
   ctx.beginPath();ctx.moveTo(x,y)
   for(let j=0;j<11;j++){x+=(rand()-.5)*6;y+=rand()*6;ctx.lineTo(x,y)}
   ctx.lineWidth=rand()*1.4;ctx.strokeStyle='#0e13201f';ctx.stroke()
  }
 })
 const stripeTex=texture(1024,128,(ctx,w,h)=>{
  ctx.fillStyle='#10161b';ctx.fillRect(0,0,w,h)
  for(let j=0;j<2;j++)for(let x=0;x<6;x++)for(let y=0;y<5;y++){
   if((x+y)%2===0){ctx.fillStyle='#eff1ed';ctx.fillRect((j?871:0)+x*26,y*26,26,26)}
  }
  ctx.save();ctx.transform(1,0,-.17,1,12,0)
  ctx.font='900 76px "PingFang SC",sans-serif';ctx.textAlign='center'
  ctx.fillStyle='#f5f6f3';ctx.fillText('竞速',389,91,165)
  ctx.fillStyle='#ffd23c';ctx.fillText('小钢炮',589,91,246)
  for(let i=0;i<3;i++){ctx.fillRect(225+19*i,33,11,62);ctx.fillStyle='#f6f8f3'}
  ctx.restore()
 })
 const finishTex=t.open?texture(1024,128,(ctx,w,h)=>{
  ctx.fillStyle='#0b1720';ctx.fillRect(0,0,w,h)
  ctx.font='900 italic 76px Arial, "PingFang SC",sans-serif';ctx.textAlign='center'
  ctx.fillStyle='#ffd23c';ctx.fillText('终点',371,91)
  ctx.fillStyle='#ffffff';ctx.fillText('FINISH',626,91)
  for(const start of [0,868])for(let i=0;i<6;i++)for(let j=0;j<5;j++)if((i+j)%2===0)ctx.fillRect(start+i*26,j*26,26,26)
 }):null
 const finishLogos=new Batch()
 const w=t.customWidth?7.15:t.w,d=t.ds,n=t.n
 function laneOffset(p,x){
  if(p.roadHalf==null||x===0)return x
  const half=p.roadHalf,ax=abs(x)
  return Math.sign(x)*(ax>=7.15?half+ax-7.15:ax*half/7.15)
 }
 function vec(p,x,height=0){x=laneOffset(p,x);return [p.x+x*p.rx,p.y+p.bank*x+height,p.z+x*p.rz]}
 const wp=(s,x,h=0)=>vec(t.at(s),x,h)
 const edge=(p,x,h=0)=>{x=laneOffset(p,x);return [p.x+p.rx*x,p.y+p.bank*clamp(x,-(p.roadHalf==null?10:p.roadHalf+2.85),p.roadHalf==null?10:p.roadHalf+2.85)+h,p.z+x*p.rz]}
 function strip(batch,p,q,left,right,h1,h2,col){
  batch.quad(vec(p,left,h1),vec(p,right,h2),vec(q,right,h2),vec(q,left,h1),col)
 }
 function mark(s1,s2,a,b,col,h=.027){strip(paint,t.at(s1),t.at(s2),a,b,h,h,col)}
 function box(s,x,y,width,height,depth,col,rot=0){
  if(t.customWidth)x=laneOffset(t.at(s),x)
  const p=t.at(s,x),yaw=p.yaw+rot,rx=cos(yaw),rz=sin(yaw)
  const at=(i,j,k)=>[p.x+rx*i*width+rz*k*depth,p.y+y+height*j,p.z+rz*i*width-rx*k*depth]
  const a=at(-.5,-.5,-.5),b=at(.5,-.5,-.5),c=at(.5,.5,-.5),e=at(-.5,.5,-.5),A=at(-.5,-.5,.5),B=at(.5,-.5,.5),D=at(.5,.5,.5),E=at(-.5,.5,.5)
  metal.quad(a,b,c,e,col);metal.quad(A,B,D,E,col);metal.quad(e,c,D,E,C(col).multiplyScalar(1.2));metal.quad(a,e,E,A,C(col).multiplyScalar(.75));metal.quad(b,c,D,B,C(col).multiplyScalar(.67))
 }
 if(t.practice)return trainingStrip({t,scene,air,road,metal,paint,sign,shade,land,texture,Batch,asphalt,box,mark,wp,stripeTex,finishTex,logos,finishLogos})
 const tunnels=ocean||drawnCrossings?[]:mine?[[260,440],[750,1110],[2180,2440],[2650,3060],[4380,4650]]:t.open?[]:dusk?[[1250,1490]]:cliff?[[1010,1220],[3360,3540]]:[]
 const under=s=>tunnels.some(([a,b])=>s>=a-7&&s<=b+7)
 const tunnelLight=s=>tunnels.reduce((a,[l,r])=>max(a,clamp(min(s-l+4,r-s+4)/9,0,1)*.29+clamp(min(s-l-55,r-s-58)/15,0,1)*.34),0)
 const exists=s=>t.open?s:wrap(s,t.len)
 // The upper route is a viaduct. Do not extrude its embankment through
 // the lower carriageway or place pillars and roadside props in its path.
 const upper=s=>raised||gold&&s<3280
 const nearJump=s=>t.jumps.some(j=>s>=j.from-27&&s<=j.to+26)
 const bridge=s=>upper(s)||nearJump(s)||mine&&((s>1690&&s<1960)||(s>5330&&s<5640)||(s>6200&&s<6570))||wind&&((s>74&&s<510)||(s>1760&&s<2150))||cliff&&s>1870&&s<2180||storm&&s>2510&&s<2780
 const isSlip=(s,side)=>t.cuts.some(c=>(c.side===side||c.exitSide===side)&&s>c.from-6&&s<c.to+6)
 const shades=[0x666e70,0xa1abad,0x6f777b,0xbcc6c9,0x596166]
 const soil=(p,s,side)=>{
  const landSide=space||side===inland,isBridge=bridge(s)
  const z1=(landSide?21:13.32)+(landSide?1.85:1.04)*sin(s/21)+1.14*cos(s/9)
  const near=edge(p,9.79*side,-.055)
  const distance=isBridge?10.21:min(z1,abs(p.k)>.027?17:25)
  const x=distance*side
  const alt=isBridge?-.08:(landSide?.11+.24*sin(s/13):-.29+sin(s/6)*.22)
  const shoulder=edge(p,x,alt)
  const base=edge(p,(distance+(isBridge?.11:landSide?4:2.15))*side,upper(s)?-1.47:-p.y-2.4)
  if(isSlip(s,side)){
   if(t.inCut(near[0],near[2],1.3))near[1]-=1.2
   // A raised deck only needs to tuck under the adjoining lane. Dropping
   // the edge to sea level here would leave a curtain below the viaduct.
   if(t.inCut(shoulder[0],shoulder[2],2.4))shoulder[1]-=isBridge?1.21:max(1,p.y+1.5)
  }
  return [near,shoulder,base]
 }
 const lower=gold?t.pts.slice(Math.floor(3450/t.ds)).filter((_,i)=>i%4===0):[]
 if(gold)for(let i=0;i<130;i+=5)lower.push(t.at(t.len+i))
 const lowerClear=(p,r=16)=>!gold||lower.every(q=>(q.x-p.x)**2+(q.z-p.z)**2>r*r)
 const edgePaint=ocean?0xe8ebde:city?0xefcf71:factory?0xabe3ec:dusk?0xf8e3c5:0xe5e6dc
 function asphaltTint(s,slope){
  const shadeV=clamp(.998-slope*.98,.85,1.13)*(factory?.71+.31*Math.pow(.5+.5*cos((s+4)*PI/16),3):1)*(1-tunnelLight(s))*(gold&&s>3550?1-.28*[4518,5588,5999,6176,6335,6458,6615].reduce((v,a)=>max(v,clamp(1.75-abs(s-a)*.091,0,1)),0):1)
  return (factory?C(0xc7e8ff).lerp(C(0xffdfc8),.5-.5*cos((s-22)*PI/96)):C(dusk?0xffe0da:0xffffff)).multiplyScalar(shadeV)
 }
 // All asphalt and shoulders, including branches, use the same material,
 // kerb palette and texture scale. A fork is a single paved junction.
 const shoulderTone=nord?0x747a7d:gp?0x758680:ocean?0x516f7d:city?0x707178:factory?0x344052:greece?0xdac4a5:storm?0x5d6469:cliff?0x90897d:wind?0x939388:space?0x949b95:0x998c74
 const inset=s=>.21+.39*(.5+.5*sin(s*(2*PI*18/t.len)))*(.52+.48*cos(s*(2*PI*7/t.len)))
 const roadEdge=({p,q,side,x,extent,i,open,paintBatch=paint,lift=0,shade=1,fork=false})=>{
  if(nord){
   // Vary the paved margin inside the continuous, fixed safety envelope.
   // Keep the same centreline, banking and physical clearance for old ghosts.
   const a=x-side*inset(i*d),b=x-side*inset((i+1)*d)
   paintBatch.quad(vec(p,a,.017),vec(p,a+side*.147,.017),vec(q,b+side*.147,.017),vec(q,b,.017),0xf0b44e)
   strip(paintBatch,p,q,x,x+side*.23,.011,.022,0x9ea4a4)
  }else if(!open){
   const curb=ring?abs(p.k)>.0029&&(p.k*side>0||abs(p.k)>.012):abs(p.k)>.0093&&p.k*side>0
   const kerb=curb?((i>>1)%2?(greece?0x1265c0:factory?0xf98033:gp?0xd59c51:0xc93934):0xe1e1d6):0x8f969a
   strip(paintBatch,p,q,x-side*.224,x-side*.078,lift+.016,lift+.016,edgePaint)
   strip(paintBatch,p,q,x,x+side*(curb?.71:.19),lift+.013,lift+.028,kerb)
  }
  if(open){
   // Use the very same vertices and texture coordinates as the main deck.
   // A recessed inner lip, even by 9 mm, exposes the background at grazing angles.
   const outer=side*extent
   road.quad(vec(p,x,lift),vec(p,outer,-.022),vec(q,outer,-.022),vec(q,x,lift),
    asphaltTint(i*d,p.slope),.5+laneOffset(p,x)/14.3,i*d/14.3,.5+laneOffset(p,outer)/14.3,(i+1)*d/14.3)
   if(p.roadHalf!==q.roadHalf){
    road.uv[road.uv.length-4]=.5+laneOffset(q,outer)/14.3
    road.uv[road.uv.length-2]=.5+laneOffset(q,x)/14.3
   }
  }else{
   strip(land,p,q,x,side*extent,fork?lift:lift-.012,fork?-.022:lift-.051,C(shoulderTone).multiplyScalar(shade))
   strip(land,p,q,side*(extent-.66),side*(extent-.11),lift-.001,lift+.006,0x626968)
   if(i%3===0)strip(land,p,q,side*(extent-.96),side*(extent-.7),lift+.008,lift+.011,0x4c5456)
  }
 }
 const roadPalette={grass,sand,rockCol,forest,earth,railColor,shoulderTone,inland}
 const first=t.open?-Math.ceil(72/d):0,last=t.open?n+Math.ceil(110/d):n
 const roadPoint=i=>t.open?t.at(i*d):t.pts[wrap(i,n)]
 for(let i=first;i<last;i++){
  const p=roadPoint(i),q=roadPoint(i+1),s=d*i
  if(t.jumpAt(s+d*.5))continue
  const cross=t.atCrossing(s+d*.5)
  if(upper(s)){
   strip(metal,p,q,-10.22,10.22,-1.46,-1.46,city?0x3a424b:factory?0x1d273d:greece?0xaa917d:0x6e5948)
   for(const side of [-1,1]){
    strip(metal,p,q,side*10.24,side*10.24,-1.62,-.13,city?0x747479:factory?0x34475a:greece?0xf3ead8:0xb68b56)
    strip(metal,p,q,side*10.255,side*10.255,-1.3,-.91,city?0x3e545c:factory?0x263147:greece?0x245e9a:0x207169)
    strip(metal,p,q,side*10.26,side*10.26,-.89,-.8,city?0xffb04d:factory?0x56e4e9:greece?0xf4faf6:0xf4c85d)
   }
  }
  const lift=cross?.arm==='b'?.008:0
  const left=(p.roadHalf??w)/14.3,right=(q.roadHalf??w)/14.3
  road.quad(vec(p,-w,lift),vec(p,w,lift),vec(q,w,lift),vec(q,-w,lift),asphaltTint(s,p.slope),.5-left,s/14.3,.5+left,(s+d)/14.3)
  if(left!==right){const uv=road.uv;uv[uv.length-4]=.5+right;uv[uv.length-2]=.5-right}
  for(const side of [-1,1]){
   const x=w*side,alt=(i>>1)%2
   // At the ocean fork the two full-width shoulders overlap beyond
   // the centreline merge. Keep the rail and each support out of that
   // shared strip, and carry asphalt to the open edge of the fork.
   const clear=t.clearRoad(s+d/2,side)||ocean&&t.mainForks.some(b=>
    side===b.side&&s>=b.from&&s<=b.mouthA+8||side===b.exitSide&&s>=b.mouthB-8&&s<=b.to)
   const a=s>7&&s<t.len-50
   const isMain=s<44||s>t.len-48
   const atFork=isSlip(s,side)||isSlip(s+d,side)
   roadEdge({p,q,side,x,extent:9.9,i,open:clear,shade:.95+rand()*.062,lift,fork:atFork})
   // The terrain can drop below a fork or an elevated road. Cap the
   // small lip between the painted shoulder and its retaining face.
   if(upper(s)||atFork){
    // Continue the open asphalt to the shoulder cap. Match the inside
    // height and UV exactly so a tan stripe cannot cross the fork.
    if(clear&&atFork){
     road.quad(vec(p,9.9*side,-.022),vec(p,10.32*side,-.089),vec(q,10.32*side,-.089),vec(q,9.9*side,-.022),
      asphaltTint(s,p.slope),.5+laneOffset(p,9.9*side)/14.3,s/14.3,.5+laneOffset(p,10.32*side)/14.3,(s+d)/14.3)
     if(p.roadHalf!==q.roadHalf){
      road.uv[road.uv.length-4]=.5+laneOffset(q,10.32*side)/14.3
      road.uv[road.uv.length-2]=.5+laneOffset(q,9.9*side)/14.3
     }
    }else if(atFork)strip(land,p,q,9.9*side,10.32*side,-.022,-.089,shoulderTone)
    else strip(land,p,q,9.76*side,10.32*side,-.061,-.089,shoulderTone)
    strip(metal,p,q,10.32*side,10.32*side,-.089,-.49,rockCol)
   }
   if(!clear){
    const rail=side*9.55,stone=nord||bridge(s)||under(s)||isMain||abs(p.k)>.022&&p.k*side<0
    if(stone){
     const shade=nord?0x879194:ocean?0x385364:city?0x717980:factory?0x27364b:greece?0xfaf7ec:under(s)?0x737377:storm?0x838a8b:0x9c9d95
     strip(metal,p,q,rail,rail,-.08,.737,shade)
     strip(metal,p,q,rail,rail+side*.42,.737,.751,railColor)
     strip(metal,p,q,rail-.016*side,rail-.016*side,.03,.146,0x454b4e)
     if(nord){
      if(i%7===0)strip(metal,p,q,rail-.018*side,rail-.018*side,.415,.551,0xf1c16d)
     }else if(factory){
      strip(metal,p,q,rail-.018*side,rail-.018*side,.519,.618,side===-1?0x68eff9:0xffcc74)
      if(i%3!==0)strip(metal,p,q,rail-.018*side,rail-.018*side,.245,.412,p.k*side<-.011?0xff7149:0x366989)
     }else if(isMain||p.k*side<-.01){
      const c=alt?0xeeeeeb:greece?0x286bb8:isMain?0x2a3541:gp?0xb48b52:0xb23127
      strip(metal,p,q,rail-.013*side,rail-.013*side,.355,.682,c)
     }
     if(bridge(s)){
      strip(metal,p,q,rail,rail,.94,1.056,factory?0x4c627d:greece?0x2772bb:0xa8b2b4)
      if(city){
       if(i%3===0)strip(metal,p,t.at(s+.16),rail,rail,.68,1.03,0x5f6d78)
      }else if(i%2===0)box(s,rail,.823,.112,.47,.13,0x5f6d78)
     }
    }else{
     for(let j=0;j<5;j++){
      const a=.305+j*.079,b=a+.079,r=rail-(j%2?.062:0)*side,r2=rail-(j%2?0:.062)*side
      strip(metal,p,q,r,r2,a,b,shades[j])
     }
     strip(metal,p,q,rail,rail+.15*side,.696,.72,railColor)
     if(i%3===0)box(s,rail+side*.127,.362,.152,.768,.217,0x58646a)
    }
    if(i%(ring?16:city?12:6)===0){
     box(s,rail,.774,.138,.182,.127,0x26333d)
     box(s-.076,rail,.802,.102,.076,.031,side>0?0xffac4e:0xfff7dc)
    }
   }
   if(ring||cross&&t.atCrossing(s+d/2,side))continue
   const [l,m,b]=soil(p,s,side),[L,M,B]=soil(q,s+d,side)
   const tone=bridge(s)?0x737a7e:side===inland?grass:sand
   land.quad(l,m,M,L,C(tone).multiplyScalar(.92+.045*sin(s/16)+rand()*.07))
   land.quad(m,b,B,M,C(bridge(s)?0x495158:rockCol).multiplyScalar(.72+rand()*.19))
   if(!raised&&upper(s)&&i%62===0){
    const x=side*6.75
    if(lowerClear(t.at(s,x),20)&&!t.inCut(p.x,p.z,13)){
     box(s,x,-p.y*.5-1,2.16,p.y+.1,2.55,0x95734e)
     box(s,x,-2.12,4.51,1.56,4.25,0xba8c53)
     box(s,x,-3.19,3.68,.67,3.46,0x215852)
    }
   }else if(bridge(s)&&!upper(s)&&i%38===0&&!space)box(s,side*7.66,-p.y*.5-1,1.3,p.y+1.64,1.5,0x717a80)
  }
  if(nord&&s>8&&s<t.len-49&&i%8<3){
   for(const side of [-1,1])strip(paint,p,q,2.32*side,2.49*side,.019,.019,0xdaded7)
  }
  if(!ring&&!cross&&i%8>=0&&i%8<3&&s>6&&s<t.len-46)strip(paint,p,q,-.072,.072,.018,.018,0xe2e2d9)
  if(!cross&&abs(p.k)>.008){
   const apex=clamp(p.k*116,-3,3)
   for(const r of [-.77,.77])strip(shade,p,q,apex+r-.114,apex+r+.114,.021,.021,0x1f232b)
  }
 }
 for(const j of t.jumps){
  const leave=Math.round(j.from/d)*d,landAt=Math.round(j.to/d)*d
  const tip=t.at(leave),landing=t.at(landAt)
  for(const [p,rim] of [[tip,0xffb64c],[landing,0x5eeedc]]){
   metal.quad(vec(p,-9.9,-1.7),vec(p,9.9,-1.7),vec(p,9.9,0),vec(p,-9.9,0),0x38424a)
   for(let i=-9;i<9;i++)metal.quad(vec(p,i,-.61),vec(p,i+1,-.61),vec(p,i+1,0),vec(p,i,0),i%2?rim:0x263337)
  }
  for(const side of [-1,1]){
   for(const [s,col] of [[leave-1.6,0xffb64c],[landAt+1.6,0x5eeedc]]){
    box(s,side*9.59,1.56,.33,3.24,.4,0x24343d)
    for(let k=0;k<4;k++)box(s,side*9.59,1.12+k*.587,.36,.31,.43,col)
   }
   for(let i=0;i<6;i++){
    const s=leave-3.5*i-1.1
    mark(s-.93,s,side*5.92,side*6.73,0xffcc5c)
   }
  }
  mark(leave-.54,leave-.08,-w,w,0xffc051,.037)
  mark(landAt+.08,landAt+.51,-w,w,0x6fe5d8,.037)
 }
 // Keep the roofs and service courts along the side streets free of
 // unrelated random houses, smokestacks and vegetation.
 const streets=[]
 const reserve=(p,r)=>streets.push({x:p.x,z:p.z,r})
 const clearSite=(x,z,r,low,high)=>clearVolume(x,z,r,low,high)&&
   !streets.some(p=>(x-p.x)**2+(z-p.z)**2<(p.r+r)**2)
 const streetTools=toolkit(metal)
 for(const [k,b] of t.cuts.entries()){
  drawLane({t,b,k,asphaltTint,edgePaint,roadEdge,roadPalette,bridge,metal,land,slips,guides,shade,vec,strip,clear:clearVolume,props,tools:streetTools,reserve})
 }
 const streetMarkers=streetLandmarks({t,tools:streetTools,props,air,clear:clearSite,reserve})
 // Distance field around the roads. Preserve the coast side as sea and
 // lower every triangle that approaches a slip road or the grid extensions.
 const {minX,maxX,minZ,maxZ}=t.bounds,grid=[]
 const sample=[]
 for(let i=first;i<=last;i+=4)sample.push(roadPoint(i))
 const near=(X,Z)=>{
  let best=1e11,nearest
  for(const p of sample){const v=(p.x-X)**2+(p.z-Z)**2;if(v<best){nearest=p;best=v}}
  const side=(X-nearest.x)*nearest.rx+(Z-nearest.z)*nearest.rz
  return {dist:sqrt(best),side,p:nearest}
 }
 const step=10.5,margin=space?240:25
 if(!ring&&!raised)for(let z=minZ-margin;z<maxZ+margin+14;z+=step){
  const row=[]
  for(let x=minX-margin;x<maxX+margin+14;x+=step){
   const X=x+rand()*2.7,Z=z+rand()*2.7
   const {dist,side,p}=near(X,Z)
   let h=-5
   if((space||falls||side*inland>0||mine&&p.y>26)&&dist>10.65&&!t.inCut(X,Z,8)&&(!gold||lowerClear({x:X,z:Z},27)||p.y<31)){
    const height=clamp((dist-20)/55,0,1)
    h=p.y-3.6+(dist-20)*(wind?.15:cliff?.65:storm?.4:.44)+height*((sin(X/26)+cos(Z/28)+sin((X+Z)/18))*5+(rand()-.5)*7)
    if(mine&&p.y>26)h+=clamp((dist-23)*.9,0,48)*(side*inland>0?.8:.24)
    if(gold)h=min(h,(p.y>31?6:2)+(dist-31)*.059+2.18*sin(Z/31))
    if(mine&&p.y>27)h=min(h,p.y+max(0,dist-18)*.64)
    if(dist<24)h=min(p.y-2.6,h)
    if(falls)h=p.y-4.3+min(1,max(0,(dist-23)/86))*(10+7*sin(X/26)+9*cos(Z/57))
   }
   if(space){
    h=lerp(p.y-3.05,11.6+1.35*sin(X/38)+1.1*cos(Z/51),clamp((dist-25)/128,0,1))
    for(const cut of t.cuts)for(let j=0;j<cut.pts.length;j+=5){
     const a=cut.pts[j]
     if((X-a.x)**2+(Z-a.z)**2<26*26)h=min(h,a.y-3.2)
    }
    if(dist<29)h=min(h,p.y-3.4)
   }
   if(mine){
    // Keep a continuous foundation under the mountain road. Limit heights
    // around both the main carriageway and the cut, including grid diagonals.
    if(dist<25&&p.y>26)h=min(p.y-3.9,p.y-4.5+(dist-17)*.36)
    if(dist<27)h=min(h,p.y-3.8)
    for(const cut of t.cuts){
     for(let u=0;u<cut.pts.length;u+=4){
      const slip=cut.pts[u]
      if(abs(X-slip.x)<21&&abs(Z-slip.z)<21)h=min(h,slip.y-4.5)
     }
    }
   }
   row.push([X,h,Z])
  }
  grid.push(row)
 }
 if(mine&&grid.length){
  // At the harbour two distant parts of the stroke can be neighbours in
  // plan. A slope-limited distance transform blends the hills into the quay.
  // Every pass only cuts rock, never filling space above a road or slip.
  const nz=grid.length,nx=grid[0].length
  for(const dir of [1,-1,1,-1]){
   for(let j=dir>0?0:nz-1;j>=0&&j<nz;j+=dir){
    const row=grid[j],before=grid[j-dir]
    for(let i=dir>0?0:nx-1;i>=0&&i<nx;i+=dir){
     const p=row[i],other=row[i-dir],rise=step*(.67+.085*sin(p[0]/43+p[2]/69))
     if(other)p[1]=min(p[1],other[1]+rise)
     if(before){
      p[1]=min(p[1],before[i][1]+rise)
      for(const k of [-1,1])if(before[i+k])p[1]=min(p[1],before[i+k][1]+rise*1.414)
     }
    }
   }
  }
  for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){
   const p=grid[j][i],avg=(grid[j-1][i][1]+grid[j+1][i][1]+grid[j][i-1][1]+grid[j][i+1][1])*.25
   p[1]=min(p[1],lerp(p[1],avg,.71))
  }
 }
 for(let j=1;j<grid.length;j++)for(let k=1;k<grid[j].length;k++){
  const a=grid[j-1][k-1],b=grid[j-1][k],c=grid[j][k],e=grid[j][k-1]
  if(max(a[1],b[1],c[1],e[1])<=0)continue
  const hi=(a[1]+b[1]+c[1]+e[1])/4,grade=max(...[a,b,c,e].map(v=>abs(v[1]-hi)))
  const col=C(grade>9?rockCol:forest).lerp(C(grass),.17+.16*sin(a[0]/26))
  if(mine)col.lerp(C(earth),(.26+.14*cos(hi*.28))*(.84+.16*cos(a[0]/32))).multiplyScalar(1+.09*sin(hi*.35+a[0]*.023))
  const bright=clamp(1+(a[1]-c[1])*.026+(mine?(a[1]-b[1])*.033:0),.66,1.22)
  land.quad(a,b,c,e,col.multiplyScalar(bright*(.9+.124*rand())))
  if(cliff&&hi>32&&grade<6&&rand()<.28)props.put('pine',a[0],a[1]-.8,a[2],rand()*PI,.73+.47*rand())
 }
 // Gate panels are placed relative to the tangent of the original drawn line.
 for(const gate of (t.open?[0,t.len]:[0])){
  const liney=t.at(gate).y,gateExtra=2*(t.widthAt(gate)-7.15)
  for(let i=0;i<28;i++)for(let j=0;j<3;j++)mark(gate-.7+j*.5,gate-.2+j*.5,(i-14)*.5,(i-13)*.5,(i+j)%2?0x21242a:0xf8f8e9,.038)
  for(const side of [-1,1]){
   const x=side*9.72
   box(gate,x,3.6,.63,8.35,.76,0x18202b)
   box(gate-.1,x,1.11,.8,2.37,.98,0xefb823)
   for(let j=0;j<3;j++)box(gate-.1,x,2.81+j*.23,.69,.116,.82,j<2?0xf3f7fb:0xb3d42a)
   for(let j=0;j<13;j++){
    const s=gate-54+j*8.6
    if(abs(s-gate)<4||t.clearRoad(exists(s),side))continue
    const X=side*10.56,col=j%3===0?0xafc92a:0x202a32
    box(s,X,2.16,.064,4.6,.064,0x6d7379)
    sign.quad(wp(s,X,1.52),wp(s-1.11,X,1.92),wp(s-1.11,X,4.48),wp(s,X,4.48),col)
    for(let k=0;k<3;k++)sign.quad(wp(s,X-side*.016,2.17+k*.39),wp(s-1.11,X-side*.016,2.59+k*.39),wp(s-1.11,X-side*.016,2.81+k*.39),wp(s,X-side*.016,2.39+k*.39),0xf0f5eb)
   }
  }
  box(gate,0,6.86,19.99+gateExtra,2.18,.75,0x151d23);box(gate,0,8.02,20.04+gateExtra,.12,.82,0xc4e831)
  const gp=(x,h)=>{const p=t.at(gate);x=laneOffset(p,x);return [p.x+p.rx*x-p.rz*.418,liney+h,p.z+p.rz*x+p.rx*.418]}
  ;(gate>0?finishLogos:logos).quad(gp(-9.77,5.815),gp(9.77,5.815),gp(9.77,7.895),gp(-9.77,7.895),0xffffff)
  for(let i=0;i<5;i++){box(gate-.05,(i-2)*.71,5.41,.69,.73,.57,0x15181d);box(gate-.359,(i-2)*.71,5.41,.356,.351,.041,0xe3f049)}
  shade.quad(wp(gate-3.67,-7,.056),wp(gate-3.67,9.4,.056),wp(gate-1.8,9.4,.056),wp(gate-1.8,-7,.056),0x15243e)
 }
 for(let i=0;i<10;i++){
  const {d,s}=startPos(i)
  mark(s+2.44,s+2.59,d-1.42,d+1.42,0xe8eddf)
  for(const x of [-1.42,1.29])mark(s+.76,s+2.54,d+x,d+x+.133,0xe8eddf)
 }
 for(let s=12;s<t.len-55;s+=10.5){
  const p=t.at(s),side=p.k>0?-1:1
  if(ring||ocean&&oceanDepth(t,s)>.01||t.jumpAt(s)||abs(p.k)<.0112||t.clearRoad(s,side)||under(s))continue
  const x=side*10.23
  box(s,x,1.28,.099,2.45,.111,0x4a5254)
  const pt=(u,y,off=0)=>wp(s+side*u*.48-off,x+u,y)
  sign.quad(pt(-1.06,1.12),pt(1.06,1.12),pt(1.06,2.52),pt(-1.06,2.52),0x1f292f)
  for(const k of [-.49,.4])for(const v of [-1,1]){
   const a=k-side*.39,b=k+side*.032
   sign.quad(pt(a,1.83,.05),pt(b,1.83,.05),pt(b+side*.449,1.83+v*.55,.05),pt(a+side*.449,1.83+v*.55,.05),0xffda3d)
  }
 }
 const fronds=new Batch()
 const palmTexture=texture(256,256,(ctx)=>{
  ctx.fillStyle='#ffffff';ctx.translate(128,128)
  for(let i=0;i<13;i++){
   ctx.rotate(2.39996);const L=82+30*sin(i*3.3+.9),W=11+6*cos(i*7.1)
   ctx.beginPath();ctx.moveTo(0,0)
   ctx.bezierCurveTo(.35*L,-W,.8*L,-W,L,13)
   ctx.quadraticCurveTo(.73*L,4,.45*L,W)
   ctx.quadraticCurveTo(9,W,0,0);ctx.fill()
   ctx.save();ctx.globalCompositeOperation='destination-out';ctx.lineWidth=1.3
   for(let k=4;k<9;k++){
    ctx.beginPath();ctx.moveTo(L*k/10,4);ctx.lineTo(L*k/10+8,W+4);ctx.stroke()
   }
   ctx.restore()
  }
 })
 function palmShadow(s,x,scale){
  const p=t.at(s), dx=scale*(dusk?8.8:6.5),dz=scale*(dusk?6.15:4.95)
  const a=s+dx*p.rz-dz*p.rx, b=x+dx*p.rx+dz*p.rz,rad=scale*4.7
  const l=Math.max(-10.02,b-rad),r=Math.min(10.02,b+rad)
  if(r<=l||Math.abs(b)>Math.abs(x))return
  const U=u=>(u-b+rad)/(2*rad),V=v=>(v-a+rad)/(2*rad)
  const lo=a-rad,hi=a+rad
  for(let v=lo;v<hi;v+=1.55){
   const w=Math.min(v+1.55,hi), p1=t.at(v),p2=t.at(w)
   fronds.quad(vec(p1,l,.056),vec(p1,r,.056),vec(p2,r,.056),vec(p2,l,.056),0x15263c,U(l),V(v),U(r),V(w))
  }
  if(Math.abs(b)<9.6){
   const start=9.6*Math.sign(x),a0=s+(a-s)*(start-x)/(b-x)
   shade.quad(wp(a0-.18,start,.05),wp(a0+.18,start,.05),wp(a+.12,b,.05),wp(a-.12,b,.05),0x14233a)
  }
 }
 function place(kind,s,x,sc=1,y=0,dir=0,v=0){
  if(t.jumpAt(s)||t.atCrossing(s,Math.sign(x)))return
  if(gold&&kind==='palm'&&s>5009&&s<5047)x+=1.65*Math.sign(x)
  const pos=edge(t.at(s),x,y)
  const radius=({pine:1.34,rock:3.17,bush:1.68,palm:1.52,hotel:9.2,house:7,grass:.33,mast:.31,umbrella:2.3}[kind]??1.04)*sc
  if(t.inCut(pos[0],pos[2],radius+.35)||streets.some(p=>(p.x-pos[0])**2+(p.z-pos[2])**2<(radius+p.r)**2))return
  if(gold&&s<3380&&!lowerClear({x:pos[0],z:pos[2]},radius+16))return
  if(radius>1.78&&near(pos[0],pos[2]).dist<9.18+radius)return
  props.put(kind,...pos,-t.at(s).yaw+dir,sc,v)
  if(kind==='palm'&&!storm)palmShadow(s,x,sc)
 }
 if(!ring)for(let s=-55;s<t.len-(t.open?0:55);s+=8.25+rand()*6.1){
  const f=exists(s)
  if(under(f)||bridge(f)||t.jumpAt(f))continue
  const dense=sin(s/49)+.56*sin(s/19)>.16
  const left=inland
  if(space){
   for(const side of [-1,1]){
    const x=(13.4+rand()*4)*side,p=t.at(s,x)
    if(!clearVolume(p.x,p.z,1.62))continue
    if(dense&&rand()<.42)place('palm',s,x,.72+rand()*.4,-.36,rand()*PI)
    else if(rand()<.57)place('bush',s,x,.77+rand()*.48,-.34,rand()*PI)
   }
  }else if(falls){
   for(const side of [-1,1]){
    const x=(13.5+rand()*5)*side,p=t.at(s,x)
    if(!clearVolume(p.x,p.z,1.45))continue
    place(rand()<.53?'pine':'bush',s,x,.77+rand()*.52,-.25,rand()*PI)
   }
  }else if(mine){
   if(s<5140){
    place('rock',s,19.8,2.8+rand()*1.74,-1.31,rand()*PI)
    if(rand()<.81){
     const size=1.12+rand()*1.01,rot=rand()*PI
     if(![42,1182,2591,3160].some(pos=>abs(pos-s)<23))place('rock',s,-15.5,size,-1.05,rot)
    }
    if(rand()<.42)place('bush',s+3,12.65,.96,-.33,rand()*PI)
    if(!dense&&rand()<.38)place('pine',s+2.37,16.1,1.13,-.37,rand()*PI)
   }else{
    if(dense){
     place('container',s,14.38,1,-.12,0,floor(rand()*5))
     if(rand()<.55)place('container',s,14.38,1,2.59,0,floor(rand()*5))
    }else if(rand()<.67)place('bush',s+1.11,14,.86,-.26,rand()*PI)
    if(rand()<.37)place('rock',s,-12,.79,-.87,rand()*PI)
   }
  }else if(gold){
   if(dense)place('palm',s,13.07,.88+rand()*.41,-.38,rand()*PI)
   if(rand()<.61)place('bush',s+2,11.74,1.45,-.39,rand()*PI)
   if(rand()<.4)place('rock',s,-12.5,.8,-.86,rand()*PI)
   if(rand()<.37)place('palm',s,-12.8,1.32,-.39,rand()*PI)
   if(dense&&rand()<.43)place('rock',s,19.5,1.97,-.9,rand()*PI)
  }else if(storm){
   place('rock',s,19.6,1.81+rand()*1.3,-1.13,rand()*PI)
   if(dense||rand()<.25)place('pine',s+1.1,15.4,.79+rand()*.65,-.36,rand()*PI)
   if(rand()<.63)place('bush',s+2,12.42,1.24,-.12,rand()*PI)
   if(rand()<.7)place('rock',s-.74,-12.76,.56+rand()*.49,-.94,rand()*PI)
   if( (s>70&&s<455||s>1860&&s<2230) &&rand()<.65)place('house',s,21.51,.86,-.65,-PI/2,4)
  }else if(cliff){
   if(dense||rand()<.44)place('rock',s,left*19.34,2.15+rand()*1.16,-1.04,rand()*PI)
   place('pine',s+1.1,left*14.06,1.24+rand()*.75,-.39,rand()*PI)
   if(rand()<.79)place('pine',s-3,left*18.58,.95+rand()*.86,-.73,rand()*PI)
   if(rand()<.6)place('pine',s+3.85,left*12.98,.87+rand()*.58,-.25,rand()*PI)
   if(rand()<.54)place('bush',s,12.1*left,1.15,-.26,rand()*PI)
   if(rand()<.32)place('rock',s,-12.38*left,.45+rand()*.51,-.81,rand()*PI)
  }else if(wind){
   if(dense&&rand()<.51)place('house',s,19.51,.72+rand()*.26,-.65,-PI/2,1)
   if(rand()<.31)place('pine',s,15.1,.93+rand()*.43,-.23,rand()*PI)
   if(rand()<.68)place('bush',s+2.2,13.3,1.44,-.48)
   if(rand()<.42)place('rock',s,-12.5,.64,-.65,rand()*PI)
  }else{
   if(dense||s<95){
    const kind=rand()<.16?'hotel':'house'
    place(kind,s,kind==='hotel'?22.4:20.8,.76+rand()*.27,-.82,-PI/2+rand()*.16,floor(rand()*5))
   }else{
    place('rock',s,19.8,1.66+rand()*1.74,-.72,rand()*PI)
    place('pine',s,15.3,.81+rand()*.65,-.3)
   }
   if(rand()<.65)place('bush',s+1.9,12.8,1+rand()*.74,-.25)
   if(rand()<.72)place('palm',s,13.5,.75+rand()*.49,-.24,rand()*PI)
   if(rand()<.49)place('palm',s,-11.97,.78+rand()*.44,-.27,rand()*PI)
   else if(rand()<.41)place('rock',s,-11.82,.65,-.63,rand()*PI)
   if(rand()<.14)place('umbrella',s+2,-13,.64,-.34,1.8)
  }
  if(rand()<.67)for(let j=0;j<3;j++)place('grass',s+rand()*8.6,(10.55+rand()*1.16)*inland,.7+rand()*.62,-.081,PI*rand())
 }
 if(!ring&&!raised&&!gold&&!falls&&!space)for(let s=-45;s<t.len-46;s+=storm?53:81){
  if(under(exists(s)))continue
  const side=inland
  if(!isSlip(exists(s),side))place('mast',s,side*10.23,.95,-.13,side<0?0:PI)
 }
 const cascade=dam?riverDam({t,metal,land,shade,scene,texture,Batch,clear:clearSite,props,tools:streetTools,wp,box,rand}):falls?meadowFalls({t,metal,land,props,rand,clear:clearSite,scene,texture,Batch}):null
 const town=city?kowloonScene({t,land,clear:clearVolume,scene,texture,Batch,mobile,rand}):undefined
 if(space)spaceport({t,metal,land,sign,clear:clearSite,tools:streetTools})
 if(!ocean&&(raised||gold||t.jumps.length||wind||cliff||mine))embankments({t,land,metal,tools:streetTools,props,palette:roadPalette,bridge,clear:clearSite})
 if(factory)plant({t,metal,paint,land,sign,shade,box,wp,rand,clear:clearSite,scene,texture,Batch})
 if(greece)aegean({t,metal,land,box,wp,rand,clear:clearSite,props})
 if(drawnCrossings&&!city&&!ocean){
  const base=Math.min(-1.3,...t.pts.map(p=>p.y-5.3))
  if(gold)templeTerraces({t,land,metal,props,clear:clearVolume,rand})
  else if(!dam&&!space)for(let s=10;s<t.len;s+=22.5){
   const f=rand()>.5?1:-1,p=t.at(s,f*(31+rand()*21))
   if(!clearVolume(p.x,p.z,12))continue
   const h=Math.max(3,p.y-base-1.32+rand()*3.6)
   const col=cliff||storm||mine?rockCol:sand
   const g=new T.CylinderGeometry(7.6,10.8,h,9)
   const island=new T.Mesh(g,new T.MeshLambertMaterial({color:col,flatShading:true}))
   island.position.set(p.x,base+h*.5,p.z);scene.add(island)
   if(cliff||storm||mine)props.put('pine',p.x,base+h-.2,p.z,rand()*PI,1.38)
   else if(rand()<.4)props.put('house',p.x,base+h-.18,p.z,-p.yaw,1.05)
   else props.put('palm',p.x,base+h-.27,p.z,rand()*PI,1.21)
  }
 }
 if(gold||mine&&!drawnCrossings)landmarks({t,wp,box,metal,sign,shade,place,props,near,rand,under,bridge,upper,lowerClear,isSlip,edge})
 if(!mine)for(const [begin,end] of tunnels){
  const wall=(s,e,x0,h0,x1,h1,col)=>metal.quad(wp(s,x0,h0),wp(s,x1,h1),wp(e,x1,h1),wp(e,x0,h0),col)
  const portal=(s,side)=>{
   for(const f of [-1,1]){
    const x=f*10.21
    box(s,x,4.26,1.12,8.82,1.45,0x687074)
    box(s-.73*side,x,3.73,.55,7.85,.12,0x4b424c)
    box(s-.81*side,x,1.84,.6,2.88,.1,0xffbc45)
    for(let k=0;k<3;k++)box(s-.88*side,x,1.1+k*.82,.62,.35,.07,0x302d3d)
    for(let j=0;j<3;j++)box(s-.18*side,(9.91-j*.54)*f,6.8+j*.53,1.46,1.24,1.17,0x737e81)
   }
   box(s,0,8.41,21.56,1.81,1.91,0x606b70)
   box(s,0,9.55,22.1,.54,2.14,0x969fa1)
   box(s-1*side,0,8.31,20.6,.84,.13,0x573b44)
   for(let x=-8;x<=8;x+=2)box(s-1.1*side,x,8.3,1.45,.1,.09,0xffdd70)
   for(const x of [-5,5]){
    box(s-1.22*side,x,7.72,1.85,1.18,.25,0x242637)
    for(const f of [-1,1])sign.quad(wp(s-1.38*side,x,7.32),wp(s-1.38*side,x+f*.56,7.87),wp(s-1.38*side,x+f*.56,8.1),wp(s-1.38*side,x,7.56),0x58ffc3)
   }
  }
  portal(begin,1);portal(end,-1)
  for(let i=0;i<(end-begin)/10;i++){
   const a=begin+i*10,b=a+10,closed=i>=6&&b<end-50
   const slab=closed?0x383a50:0x64586a
   wall(a,b,-10.56,8.25,10.72,8.25,slab)
   wall(a,b,-10.56,9.23,12.3,9.23,0x727574)
   wall(a,b,10.1,-.4,10.1,6.3,closed?0x454952:0x727a7a)
   wall(a,b,10.1,6.3,7.95,8.25,closed?0x454055:0x64676d)
   wall(a,b,-10.35,6.3,-8.4,8.25,0x856369)
   wall(a,b,-10.32,6.29,-10.32,9.23,0x7c8180)
   wall(a,b,-10.4,9.15,-10.4,9.53,0x999c96)
   if(closed)wall(a,b,-10.18,-.5,-10.18,6.6,0x454952)
   for(const f of [-1,1]){
    wall(a,b,9.91*f,.79,9.91*f,1.18,0xe2984e)
    wall(a,b,9.91*f,1.19,9.91*f,1.31,0xffda7e)
    wall(a,b,9.91*f,.1,9.91*f,.78,0x39354a)
    wall(a,b,5.21*f,8.16,5.73*f,8.16,0x252a40)
    wall(a+.65,a+7.62,5.26*f,8.12,5.68*f,8.12,0xffdd98)
    wall(a,b,9.7*f,6.36,9.54*f,6.55,0xffbc6e)
    box(a+4,f*9.78,1.42,.17,.23,.53,0xffec9e)
   }
   box(a,10.04,3.81,.44,7.5,.54,closed?0x41405b:0x775e6c)
   box(a,-10.13,3.8,.94,7.8,1.57,closed?0x4e4559:0x838b8d)
   box(a,-10.16,6.22,1.2,.73,2.26,0x676c6f)
   box(a,-10.16,.84,1.16,1.7,1.88,0x985b52)
   box(a,0,8.13,16.61,.22,.47,closed?0x342f45:0x544b5e)
   if(!closed){
    shade.quad(wp(a-.37,-9.54,.057),wp(a+1.1,-9.54,.057),wp(a+5.3,-2.55,.057),wp(a+3.8,-2.55,.057),0x222038)
   }
   if(i%2===0){
    place('rock',a+3,24.6,3.88,.1,.24*i)
    place('pine',a+2,16.5,1.44,6.8)
   }
  }
 }
 if(wind)for(let j=0;j<31;j++){
  const s=(j+.58)/31*t.len,sc=.88+rand()*.62
  const p=t.at(s,-54-rand()*88)
  const test=near(p.x,p.z)
  if(test.dist<35||test.side>0||t.inCut(p.x,p.z,16))continue
  air.turbine(p.x,p.z,-.5,sc,.58+.13*sin(j*.6))
 }
 if(storm||sunny||dusk)for(const f of (storm?[.026,.16,.346,.524,.711,.868]:[.04,.46,.887])){
  const p=t.at(t.len*f),a=edge(p,-37,0)
  if(near(a[0],a[2]).dist<29||t.inCut(a[0],a[2],18))continue
  const bottom=new T.CylinderGeometry(10,15,7.4,13)
  const isle=new T.Mesh(bottom,new T.MeshLambertMaterial({color:rockCol,flatShading:true}));isle.position.set(a[0],.31,a[2]);scene.add(isle)
  props.put('lighthouse',a[0],4,a[2],-p.yaw,storm?1.29:.96)
  if(!storm)props.put('palm',a[0]+5,4,a[2]+2,1,.84)
  for(let j=0;j<13;j++)props.put('rock',a[0]+11*sin(j*2.41),1.05,a[2]+11*cos(j*2.41),rand()*PI,1.83+rand())
 }
 if(!ring&&!raised&&!mine&&!gold&&!falls)for(let i=0;i<(storm?8:26);i++){
  const s=i*t.len/26+rand()*31,p=t.at(s,-inland*(53+rand()*94))
  const q=near(p.x,p.z)
  if(q.dist>33&&q.side*inland<0&&!t.inCut(p.x,p.z,18))props.put('sailboat',p.x,-.48,p.z,rand()*PI,.85+rand()*1.1)
 }
 if(sunny)for(const [s,x,h,sc] of [[125,-86,34,1.4],[431,98,77,1.76],[t.len*.6,-96,54,1.84]]){
  const p=t.at(s,x);props.put('balloon',p.x,h,p.z,.15,sc)
 }
 const county=ring?countyScene({scene,t,land,shade,road,light:air.light,texture,Batch,rand,clear:clearVolume,tools:streetTools,mobile}):null
 const tide=ocean?oceanScene({scene,t,metal,land,paint,texture,Batch,rand,clear:clearVolume,tools:streetTools,mobile}):null
 const surface=road.flush(scene,{map:asphalt}),earthmesh=land.flush(scene)
 const cutMesh=slips.flush(scene,{map:asphalt,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const terrain=(mesh,wet=false)=>{
  if(!mesh)return
  const mat=mesh.material
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:air.noise}
    if(city&&mat.map){
     shader.uniforms.streetLight={value:town.field.map}
     shader.uniforms.streetExtent={value:town.field.extent}
     shader.fragmentShader='uniform sampler2D streetLight;uniform vec4 streetExtent;\n'+shader.fragmentShader
    }
    shader.vertexShader='varying vec3 surfacePoint;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n surfacePoint=position;')
    shader.fragmentShader='varying vec3 surfacePoint;uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uvG=surfacePoint.xz+surfacePoint.y*.3;
      vec4 fl=texture2D(grain,uvG*.0131);
      vec4 fr=texture2D(grain,uvG*.236);
      float variation=fl.g*.36+fl.r*.64;
      outgoingLight*=.89+.14*variation+.08*fr.b;
      ${!mesh.material.map?'outgoingLight*=.69+variation*.37+fr.r*.24+.12*texture2D(grain,uvG*.00134).b;':''}
      ${ocean&&mat.map?`
       // Diffuse light refracted through the pressure shell. The same
       // material and projection cover forks and the main carriageway.
       vec2 q=surfacePoint.xz*vec2(.62,.49);
       float weave=sin(q.x+.56*sin(q.y))+sin(q.y*.93+cos(q.x*.48))+cos(dot(q,vec2(.74,.51)));
       float glint=pow(max(0.,1.-abs(weave)*.55),5.);
       outgoingLight*=vec3(.72,.89,.99)*(.84+.12*sin(q.x*.24+q.y*.2)+.18*glint);
       outgoingLight+=vec3(.01,.03,.041)*glint;
      `:''}
      ${city&&mat.map?`
       vec4 lightField=texture2D(streetLight,(surfacePoint.xz-streetExtent.xy)/streetExtent.zw);
       vec3 eye=normalize(cameraPosition-surfacePoint);
       float underpass=smoothstep(3.0,8.0,127.5*lightField.a-16.-surfacePoint.y);
       float grime=smoothstep(.3,.72,mix(variation,fr.b,.22));
       float shadow=sin(dot(surfacePoint.xz,vec2(.097,.053))) + .42*sin(dot(surfacePoint.xz,vec2(-.127,.193)));
       float sunlit=smoothstep(.62,.87,shadow)*(1.-underpass);
       float grazing=pow(1.-abs(eye.y),2.);
       outgoingLight*=vec3(.79,.83,.96)+vec3(.36,.25,.16)*sunlit-.31*underpass;
       outgoingLight+=grazing*vec3(.028,.035,.044)*(.3+grime);
       outgoingLight+=pow(lightField.rgb,vec3(2.1))*(.037+.105*grime)*(.65+.35*grazing);
      `:''}
      ${wet?`
       vec3 v=normalize(cameraPosition-surfacePoint);
       float side=1.-abs(v.y);
       float gleam=smoothstep(.22,.82,variation*.53+fl.b*.22+texture2D(grain,uvG*.00311).b*.36);
       outgoingLight+=vec3(.158,.195,.24)*(.32+.74*gleam)*pow(side,3.8)*(.73+.27*fr.r);
      `:''}
      #include <opaque_fragment>
    `)
  }
 }
 terrain(surface,storm);terrain(earthmesh);terrain(cutMesh,storm)
 paint.flush(scene);metal.flush(scene);sign.flush(scene);guides.flush(scene,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1});logos.flush(scene,{map:stripeTex});if(finishTex)finishLogos.flush(scene,{map:finishTex})
 shade.flush(scene,{transparent:true,opacity:storm?.125:.215,depthWrite:false})
 fronds.flush(scene,{map:palmTexture,transparent:true,opacity:.225,depthWrite:false})
 if(!fronds.p.length)palmTexture.dispose()
 const scenery=props.finish()
 scenery?.traverse(o=>{o.matrixAutoUpdate=false})
 // At 99% fog opacity even backlit facades have converged to the sky.
 // Cull distant static cells, especially when the long island straight
 // points directly at the rest of its coast.
 const horizon=nord?(mobile?415:565):gp?(mobile?595:795):ocean?(mobile?230:315):city?(mobile?282:338):mobile?(space?600:factory?390:storm?384:515):space?875:factory?555:greece?965:dam?865:0
 const districts=[]
 if(horizon)scene.traverse(o=>{
  if(!o.isMesh||o.name.startsWith('Ocean ')||o.material.isShaderMaterial||o.material.transparent&&!o.name.startsWith('Scenery ')||o.position.lengthSq()>.001)return
  const g=o.geometry
  if(!g.boundingSphere)g.computeBoundingSphere()
  const b=g.boundingSphere
  // Deck supports and tiny fixtures are fully occluded behind the first
  // block on this track. Cull them earlier than the textured skyline.
  const far=nord&&o.name==='Roadside street lamps'?(mobile?235:310):ring&&o.name==='Roadside tree shade'?(mobile?155:205):city&&o.name==='Kowloon details'?(mobile?135:176):
    city&&!o.name&&!o.material.map?(mobile?188:235):horizon
  if(b.radius<356)districts.push([o,b.center,(far+b.radius)**2])
 })
 const advance=(camera,...args)=>{
  updateSky(camera,...args)
  if(tide)tide.update(args[0],args[2],camera)
  if(cascade)cascade.offset.y=args[1]*.74
  for(const [mesh,pos,far] of districts)mesh.visible=camera.position.distanceToSquared(pos)<far
 }
 return {updateSky:advance,county,oceanPaint:tide?.arrowStations,cityStats:town?.stats,cityLight:town?.field.map,noise:air.noise,surface,earthmesh,cutMesh,scenery,streetMarkers,light:s=>{sun.intensity=lightBase*(1-1.35*tunnelLight(exists(s)))}}
}
