import * as T from 'three'
import {widthProfile,shortcutWidth} from './src/track/widths.ts'
import {clamp,angle,wrap,lerp} from './track.js'
const {sin,cos,abs,min,max,hypot}=Math
const mainLimit=(t,s)=>t.limitAt?.(s)??t.limit
// Blend the user-drawn branch into the road tangents at each end. Moving a
// single endpoint would introduce a kink into the first metre of tarmac.
function manualCurve(path,a,b,bridgeSide=0,fair=false,roundEntry=false,flare=null){
 const points=path.map(([x,z,y])=>new T.Vector3(x,y,z))
 const distance=[0]
 for(let i=1;i<points.length;i++)distance.push(distance[i-1]+points[i].distanceTo(points[i-1]))
 const length=distance.at(-1),span=roundEntry?Math.min(108,length*.35):Math.min(92,length*.3)
 const start=points[0],end=points.at(-1)
 const first=points[1].clone().sub(start).normalize(),last=end.clone().sub(points.at(-2)).normalize()
 const entry=new T.Vector3(sin(a.yaw),a.slope,-cos(a.yaw)).normalize().sub(first)
 const exit=new T.Vector3(sin(b.yaw),b.slope,-cos(b.yaw)).normalize().sub(last)
 const startOffset=new T.Vector3(a.x,a.y,a.z).sub(start),endOffset=new T.Vector3(b.x,b.y,b.z).sub(end)
 const adjusted=points.map((point,i)=>{
  const s=distance[i],u=clamp(s/span,0,1),v=clamp((length-s)/span,0,1)
  const adjustedPoint=point.clone().addScaledVector(startOffset,1-u*u*(3-2*u)).addScaledVector(entry,s*(1-u)**2)
   .addScaledVector(endOffset,1-v*v*(3-2*v)).addScaledVector(exit,-(length-s)*(1-v)**2)
  if(bridgeSide){
   // Flare the ramps out past the shoulder before either deck changes height.
   const reach=Math.min(95,length*.68)
   const bend=(d,span)=>d<span?Math.sin(Math.PI*d/span)**2:0
   const [inWidth,inSpan,outWidth,outSpan]=flare||[13.1,reach,7,reach]
   const offset=bridgeSide*(inWidth*bend(s,inSpan)-outWidth*bend(length-s,outSpan))
   adjustedPoint.x-=offset*(end.z-start.z)/length
   adjustedPoint.z+=offset*(end.x-start.x)/length
  }
  return adjustedPoint
 })
 const spline=new T.CatmullRomCurve3(adjusted,false,'catmullrom',.5)
 if(!fair||bridgeSide)return spline
 const test=spline.getSpacedPoints(Math.ceil(length/3))
 if(test.every((p,i)=>{
  if(!i||i===test.length-1)return true
  const a=test[i-1],b=test[i+1]
  return Math.abs(angle(Math.atan2(b.x-p.x,p.z-b.z)-Math.atan2(p.x-a.x,a.z-p.z)))<p.distanceTo(a)/20
 }))return spline
 // Round the sharp corners of joined straight-tool strokes. The end rays
 // hold the authored merge direction, and long straight sections stay flat.
 const n=Math.ceil(spline.getLength()/1.7),ds=spline.getLength()/n
 let pts=spline.getSpacedPoints(n)
 const firstRay=new T.Vector3(a.rz,a.slope,-a.rx),lastRay=new T.Vector3(b.rz,b.slope,-b.rx)
 const get=i=>i<0?pts[0].clone().addScaledVector(firstRay,i*ds):i>n?pts[n].clone().addScaledVector(lastRay,(i-n)*ds):pts[i]
 for(let pass=0;pass<6;pass++){
  pts=pts.map((p,i)=>{
   if(!i||i===n)return p
   const avg=new T.Vector3()
   let sum=0
   for(let j=-12;j<=12;j++){
    const k=Math.exp(-j*j/37)
    avg.addScaledVector(get(i+j),k);sum+=k
   }
   return p.clone().lerp(avg.divideScalar(sum),min(1,(i/32)**3.2,((n-i)/32)**3.2))
  })
 }
 return new T.CatmullRomCurve3(pts,false,'centripetal')
}
// A straight shortcut through a hairpin joins two tangent arcs. This keeps
// its middle straight, with the same entry and exit direction as the road.
function tangentLink(a,b,[head,tail]){
 const p=(q,d)=>new T.Vector3(q.x+d*q.rz,q.y+d*q.slope,q.z-d*q.rx)
 return new T.CubicBezierCurve3(p(a,0),p(a,head),p(b,-tail),p(b,0))
}
function straightLink(a,b,side){
 const R=clamp(hypot(b.x-a.x,b.z-a.z)*.25,16.5,22)
 const centre=p=>[p.x+side*R*p.rx,p.z+side*R*p.rz]
 const A=centre(a),B=centre(b),dx=B[0]-A[0],dz=B[1]-A[1],dir=Math.atan2(dx,-dz)
 const entry=angle(dir-a.yaw)*side*R,exit=angle(b.yaw-dir)*side*R
 const line=hypot(dx,dz),len=entry+line+exit
 if(entry<0||exit<0||len<35){
  const chord=hypot(a.x-b.x,a.z-b.z)
  const changingBend=exit<0&&entry>0&&chord>60
  const p=(q,d)=>new T.Vector3(q.x+d*q.rz,q.y+d*q.slope,q.z-d*q.rx)
  return new T.CubicBezierCurve3(p(a,0),p(a,chord*(changingBend?.4:1/3)),p(b,-chord*(changingBend?.17:1/3)),p(b,0))
 }
 const n=Math.ceil(len),points=[]
 for(let i=0;i<=n;i++){
  const d=len*i/n,f=clamp((d-entry)/line,0,1)
  const yaw=dir+side*(d<entry?d-entry:max(0,d-entry-line))/R
  points.push(new T.Vector3(A[0]+f*dx-side*R*cos(yaw),lerp(a.y,b.y,i/n),A[1]+f*dz-side*R*sin(yaw)))
 }
 return new T.CatmullRomCurve3(points,false,'centripetal')
}
export class SlipRoad{
 constructor(t,from,to,side,shape=.276,turnIn=.16,path=null,options={}){
  this.track=t;this.from=from;this.to=to;this.side=side
  // Half widths are measured from the running line to the wall. A shorter
  // offset keeps both widened mouths just inside the far shoulder.
  this.parallel=!!options.parallel
  // Legacy city decks have a known receiving road. A new drawing must
  // explicitly allow an exposed edge; a check below still requires a deck.
  this.unfenced=options.unfenced??(t.theme==='kowloon'&&t.source===11)
  this.width=clamp(options.width??(this.parallel?t.w:5.15),2.5,15)
  const shoulder=this.parallel?t.limit-t.w:0
  this.limit=this.width+shoulder
  // Preserve the old 4.22 m offset exactly, including its sub-centimetre
  // difference from 5.15 * .82. Entry and exit use the same legacy anchors.
  const offsetAt=(s,w)=>min(mainLimit(t,s)-1.1,this.parallel?3.35:w===5.15?4.22:clamp(w*.82,3.2,7.5))
  this.offset=offsetAt(from,options.widthStops?.[0]?.[1]??this.width)*side
  const a=t.at(from,this.offset),exit=t.at(to)
  const approach=path?.[Math.max(0,path.length-6)]
  const lateral=approach?(approach[0]-exit.x)*exit.rx+(approach[1]-exit.z)*exit.rz:0
  this.compact=!!options.straight&&to-from<40
  this.outsideEntry=!!options.fair&&side*a.k<-.017
  this.exitSide=this.compact||options.straight?side:abs(lateral)>2?Math.sign(lateral):side
  this.exitOffset=this.exitSide*offsetAt(to,options.widthStops?.at(-1)?.[1]??this.width)
  this.overpass=this.exitSide!==side
  const b=t.at(to,this.exitOffset)
  const amp=(to-from)*shape,A=a.yaw+side*turnIn,B=b.yaw-side*turnIn
  const fan=options.tangent
  const u=fan?tangentLink(a,b,fan):options.straight&&!this.overpass?straightLink(a,b,side):path?manualCurve(path,a,b,this.overpass?side:0,options.fair,t.theme==='space',options.flare):new T.CubicBezierCurve3(new T.Vector3(a.x,a.y,a.z),
   new T.Vector3(a.x+sin(A)*amp,a.y+a.slope*amp,a.z-cos(A)*amp),
   new T.Vector3(b.x-sin(B)*amp,b.y-b.slope*amp,b.z+cos(B)*amp),new T.Vector3(b.x,b.y,b.z))
  this.len=u.getLength();this.ratio=(to-from)/this.len
  this.widthAt=widthProfile(options.widthStops,this.len,false,this.width)
  this.limitAt=d=>this.widthAt(d)+shoulder
  this.n=Math.ceil(this.len/1.4);this.ds=this.len/this.n
  const pts=u.getSpacedPoints(this.n)
  this.pts=pts.map((p,i)=>{
   const x=pts[max(0,i-1)],y=pts[min(this.n,i+1)],yaw=Math.atan2(y.x-x.x,x.z-y.z),d=i*this.ds
   let nearest=1e5,other=1e5,best=from
   for(let j=0;j<t.n;j+=2){
    const w=t.pts[j],local=j*t.ds,s=to>t.len&&local<from-50?local+t.len:local,l=(p.x-w.x)**2+(p.z-w.z)**2
    if(s>from-18&&s<to+18){
     if(l<nearest){nearest=l;best=s}
    }else if(s<from-50||s>to+50)other=min(other,l)
   }
   // Project a nearby section precisely. Quantising this to sampled road
   // vertices caused steps in the surface and barriers at shallow merges.
   const projected=nearest<24*24?t.project(p.x,p.z,best):null
   if(projected&&abs(projected.s-best)<6)best=projected.s
   const main=t.at(best)
   const gap=hypot(p.x-main.x,p.z-main.z)
   const signedGap=(p.x-main.x)*main.rx+(p.z-main.z)*main.rz
   const dy=main.y+main.bank*signedGap
   const f=clamp((gap-12.8)/10.5,0,1),ease=f*f*(3-2*f)
   let height=lerp(dy+.026,p.y,ease)
   return {x:p.x,y:height,z:p.z,yaw,rx:cos(yaw),rz:sin(yaw),d,gap,signedGap,other:Math.sqrt(other),nearest:best,bank:lerp(main.bank,0,ease)}
  })
  if(this.overpass){
   // A drawn spur that changes sides needs a bridge over the running line.
   const crossing=this.pts.find(p=>p.signedGap*side<=0)?.d??this.len/2
   const deck=t.at(this.from+crossing*this.ratio).y+9.5
   for(const p of this.pts){
    const u=p.d<crossing?p.d/crossing:(this.len-p.d)/(this.len-crossing)
    const f=clamp((u-.38)/.49,0,1)
    const blend=f*f*(3-2*f)
    p.y=lerp(p.y,deck,blend)
    p.bank*=1-blend
    p.bridge=blend>.72
   }
  }
  const y0=this.pts.map(p=>p.y)
  for(let i=0;i<=this.n;i++){
   const p=this.pts[i],q=this.pts[max(0,i-2)],r=this.pts[min(this.n,i+2)]
   let h=0
   for(let j=-3;j<=3;j++)h+=y0[clamp(i+j,0,this.n)]*(4-abs(j))
   p.y=h/16;p.k=angle(r.yaw-q.yaw)/max(.1,r.d-q.d)
  }
  for(let i=0;i<=this.n;i++)this.pts[i].slope=(this.pts[min(i+1,this.n)].y-this.pts[max(i-1,0)].y)/((i===0||i===this.n?1:2)*this.ds)
  this.depth=max(...this.pts.map(p=>p.gap));this.clear=min(...this.pts.map(p=>p.other))
  this.radius=1/max(...this.pts.map(p=>abs(p.k)))
  // Only the continuous pieces of pavement touching the two ends are
  // junctions. A bridge over the same road must keep its own barriers.
  const junction=(index,step)=>{
   const end=index===0?from:to
   let station=end,last=index
   for(let i=index;i>=0&&i<=this.n;i+=step){
    const point=this.pts[i]
    const road=t.at(point.nearest,point.signedGap)
    if(point.gap>mainLimit(t,point.nearest)+this.limitAt(point.d)+1.2||abs(point.y-road.y)>1.05||
       abs(point.nearest-station)>9||point.bridge)break
    station=point.nearest
    last=i
    point.shared=true
   }
   return {station,u:last*this.ds}
  }
  const entry=junction(0,1),leave=junction(this.n,-1)
  this.entryEnd=min(entry.u,this.len*.5)
  this.exitStart=max(leave.u,this.len*.5)
  this.joinA=max(from,entry.station)
  this.joinB=min(to,leave.station)
  this.mouthA=this.joinA;this.mouthB=this.joinB
  // Keep the old steering/AI decision interval. Rendering uses the local
  // mouth below, rather than deleting the entire wall under a long ramp.
  if(this.overpass){
   this.joinA=max(this.joinA,this.pts.find(p=>p.bridge)?.nearest??from)
   this.joinB=min(this.joinB,this.pts.findLast(p=>p.bridge)?.nearest??to)
  }
  if(t.streetFlow&&!this.compact&&options.width==null&&!options.widthStops?.length)
   this.widthAt=shortcutWidth(this,this.widthAt,shoulder)
  // Rail decisions belong to the rendered intervals, not individual frames.
  // Both the mesh and the collision resolver consult the same mask.
  if(this.unfenced){
   this.dropEdges=new Uint8Array(this.n)
   for(let i=0;i<this.n;i++){
    const s=(i+.5)*this.ds
    if(this.junctionAt(s))continue
    for(const f of [-1,1]){
     // Test both ends and the middle, so a panel never appears open
     // if a driver could meet an invisible wall halfway along it.
     const clear=[i*this.ds,s,(i+1)*this.ds].every(u=>
      this.lowerRoad(u,this.at(u,f*(this.limitAt(u)+.25)))&&
      this.lowerRoad(u,this.at(u,f*this.limitAt(u))))
     if(clear)this.dropEdges[i]|=f<0?1:2
    }
   }
  }
 }
 canDrop(u,side){
  if(!this.unfenced||!this.dropEdges||!side||u<0||u>=this.len)return false
  return !!(this.dropEdges[Math.floor(u/this.ds)]&(side<0?1:2))
 }
 lowerRoad(u,pos,base=0){
  const t=this.track
  const hit=this.mainProjection(pos.x,pos.z,u,base)
  // The road must belong to this fork. A second, unrelated stacked street
  // cannot lend us its station (and potentially skip kilometres of racing).
  if(!hit||hit.s<base+this.from||hit.s>base+this.to||
     abs(hit.d)>mainLimit(t,hit.s)-1.98||t.jumpAt(hit.s))return null
  const ground=t.at(hit.s,hit.d)
  if(hypot(ground.x-pos.x,ground.z-pos.z)>.06||pos.y-ground.y<2.4)return null
  return {...hit,ground}
 }
 junctionAt(u){
  if(u>=this.exitStart)return 1
  if(u<=this.entryEnd)return -1
  return 0
 }
 mainProjection(x,z,u,base=0){
  const near=this.pts[clamp(Math.round(u/this.ds),0,this.n)].nearest
  const hit=this.track.project(x,z,base+near)
  // On a stacked hairpin only the adjoining deck can receive the car.
  if(abs(hit.s-(base+near))>14)return null
  return hit
 }
 local(s){return (s-this.from)/this.ratio}
 progress(u){return this.from+u*this.ratio}
 at(u,d=0){
  const idx=clamp(u/this.ds,0,this.n),i=min(this.n-1,Math.floor(idx)),f=idx-i
  const a=this.pts[i],b=this.pts[i+1],du=u-clamp(u,0,this.len)
  const rx=lerp(a.rx,b.rx,f),rz=lerp(a.rz,b.rz,f),bank=lerp(a.bank,b.bank,f)
  return {x:lerp(a.x,b.x,f)+rx*d+du*rz,z:lerp(a.z,b.z,f)+rz*d-du*rx,y:lerp(a.y,b.y,f)+bank*d,bank,rx,rz,yaw:Math.atan2(rz,rx),k:lerp(a.k,b.k,f),slope:lerp(a.slope,b.slope,f),gap:lerp(a.gap,b.gap,f)}
 }
 project(x,z,u){
  for(let i=0;i<3;i++){
   const p=this.at(u),ds=(x-p.x)*p.rz-(z-p.z)*p.rx,d=(x-p.x)*p.rx+(z-p.z)*p.rz
   if(abs(ds)<.0001)break
   u+=ds/clamp(1-p.k*d,.5,1.5)
  }
  const p=this.at(u)
  return {u,d:(x-p.x)*p.rx+(z-p.z)*p.rz,p}
 }
}
export function compileShortcuts(t){
 t.cuts=Array.isArray(t.manualCuts)?t.manualCuts.map(c=>new SlipRoad(t,c.from,c.to,c.side,.276,.16,c.points,c)):(t.shortcuts||[]).filter(([a,b])=>a>30&&b<t.len-12).map(a=>new SlipRoad(t,...a))
 t.cuts.sort((a,b)=>a.from-b.from)
 t.nextCut=s=>{
  if(!t.cuts.length)return null
  const loc=t.open?Math.max(0,s):wrap(s,t.len)
  const cut=t.cuts.find(x=>x.from>=loc)||(t.open?null:t.cuts[0])
  if(!cut)return null
  const dist=t.open?cut.from-loc:wrap(cut.from-loc,t.len)
  return dist>168?null:{cut,dist}
 }
 t.clearRoad=(s,side)=>{
  for(const c of t.cuts){
   if(c.compact)continue
   const loc=c.to>t.len&&s<c.from-80?s+t.len:s
   if(c.side===side&&loc>=c.from-5&&loc<=c.mouthA+5)return true
   if(c.exitSide===side&&loc>=c.mouthB-5&&loc<=c.to+5)return true
  }
  return false
 }
 t.inCut=(x,z,rad=0)=>{
  for(const c of t.cuts)for(let i=0;i<=c.n;i+=3){const p=c.pts[i];if((x-p.x)**2+(z-p.z)**2<(c.limitAt(p.d)+1.65+rad)**2)return true}
  return false
 }
}
