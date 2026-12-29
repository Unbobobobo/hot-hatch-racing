// Roadside cross-sections use the same survey as the driving surface. Test
// every footprint against the other decks before putting a wall beside it.
import * as THREE from 'three'
import {clamp} from './track.js'
const {abs,cos,floor,min,PI,sin}=Math
const tint=(c,v)=>new THREE.Color(c).multiplyScalar(v)

const finishes={
 wind:[0xfff9dc,0xd2b285,0x437873],
 mine:[0xf3c179,0x694635,0x47382f],
 factory:[0x66e4e9,0x394a60,0xf4a845],
 santorini:[0xf6f3df,0xf2eadb,0x2067a3],
 falls:[0xf6d694,0x8e6741,0x583921],
 dam:[0xf9dc89,0x889392,0x16797a],
 space:[0xf2f3ee,0x9ba8a8,0xb74631],
 gold:[0xffdf8e,0xad7e52,0x176259]
}
export function drawLane({t,b,k,asphaltTint,edgePaint,roadEdge,roadPalette,bridge,metal,land,slips,guides,shade,vec,strip,clear,props,tools,reserve}){
 const {block,beam,drum,face}=tools
 const theme=t.theme,style=finishes[theme]||finishes.wind
 const [edge,base,trim]=style
 const urban=theme==='santorini'||theme==='wind'
 const launch=theme==='space',works=theme==='factory'||theme==='dam'||launch
 const farm=theme==='falls',mine=theme==='mine'
 const point=(u,x,h=0)=>vec(b.at(clamp(u,0,b.len)),x,h)
 const safe=(u,x,rad=.33,lo=-1,hi=14)=>{
  const [X,Y,Z]=point(u,x)
  return clear(X,Z,rad,lo===-1?-2:Y+lo,Y+hi)
 }
 const quad=(a,z,x,X,y,Y,col,batch=metal)=>batch.quad(point(a,x,y),point(a,X,Y),point(z,X,Y),point(z,x,y),col)
 const plane=(a,z,x,y,Y,col)=>quad(a,z,x,x,y,Y,col)
 const beamAcross=(u,x,X,y,Y,w,col)=>beam(point(u,x,y),point(u,X,Y),w,col)
 const shadow=(a,z,x,X)=>quad(a,z,x,X,.061,.061,0x18212a,shade)
 // Both paths share the asphalt, edge paint, and lighting of this course.
 const outer=(p,f)=>f===(p.d<b.len*.5?b.side:b.exitSide)
 const mainLimit=s=>t.limitAt?.(s)??t.limit
 const widthAt=u=>b.widthAt?.(u)??b.width
 const limitAt=u=>b.limitAt?.(u)??b.limit
 const laneWidth=u=>widthAt(u)-(b.parallel?0:.53)
 const city=theme==='kowloon'
 // Each segment shares its end coordinates and texture coordinates with
 // the next one, including when the two ends have different widths.
 function pavement(a,z,A,Z,col,u,v,x,X,y,Y){
  slips.quad(a,z,A,Z,col,.5+x/14.3,(b.from+u)/14.3,.5+X/14.3,(b.from+v)/14.3)
  if(slips.uv&&(x!==y||X!==Y)){
   const n=slips.uv.length
   slips.uv[n-4]=.5+Y/14.3
   slips.uv[n-2]=.5+y/14.3
  }
 }
 // Keep the same grain size and wear direction through an intersection.
 // Conform the overlapping edge to the bank of the first/last carriageway.
 const vertex=(pt,x)=>{
  const a=vec(pt,x,.019)
  if(pt.shared&&!pt.bridge){
   const hit=t.project(a[0],a[2],pt.nearest)
   const d=abs(hit.d)
   const reach=mainLimit(hit.s)+.98
   if(d<reach&&abs(hit.s-pt.nearest)<12){
    const main=hit.p.y+hit.p.bank*hit.d+.024
    const w=clamp((reach-d)/2.5,0,1)
    const dy=(main-a[1])*w
    // Wide parallel carriageways can meet at a steep angle. Blend
    // toward the receiving deck without lifting the entire inner lane.
    a[1]+=clamp(dy,-.27,.27)
   }
  }
  return a
 }
 // Evaluate a rim once per cross-section, not per tile. The two adjoining
 // quads can be different materials, but must share the same two corners.
 function rim(pt,f){
  const limit=limitAt(pt.d)
  const shared=b.compact||!pt.bridge&&(outer(pt,f)?pt.gap<5.05:pt.gap<mainLimit(pt.nearest)+limit+.88)
  const result=vertex(pt,f*(limit+.43))
  result[1]-=shared?.022:.093
  return result
 }
 // Use the kerb projection for the wedge between two roads. On an
 // oblique split the difference is several metres. Stitch the inside edge
 // to the correct road deck, not to the next bend on a lower street.
 const stitched=new Set()
 function stitchMouth(exit){
  const side=exit?b.exitSide:b.side
  const near=exit?b.exitStart:b.entryEnd
  let last=null
  for(let i=exit?b.n:0;i>=0&&i<=b.n;i+=exit?-1:1){
   const pt=b.pts[i]
   if((exit?near-pt.d:pt.d-near)>42||pt.bridge)break
   if(b.unfenced&&b.canDrop?.(pt.d+(exit?.5:-.5)*b.ds,-side))break
   const a=rim(pt,-side)
   const hit=t.project(a[0],a[2],pt.nearest)
   const align=hit.p.rx*pt.rx+hit.p.rz*pt.rz
   const gap=side*hit.d-(mainLimit(hit.s)+.89)
   if(gap< -1.65){last=null;continue}
   if(gap>9.8||align<.39||abs(hit.s-pt.nearest)>12)break
   // Meet the outer edge of the 10.32 m main cap, with a second lip
   // tucked underneath it. The projected curve and the asphalt mesh use
   // different station spacing, so a single shared line is insufficient.
   const m=vec(hit.p,side*10.31,-.094)
   if(abs(m[1]-a[1])>2.92||last&&abs(last.s-hit.s)>6)break
   // The overlaps sit a little below the two rims. Start the strip inside
   // the existing shoulder and cover the small wedge tip as a triangle.
   const outer=gap>0?m:a
   const lip=gap>0?vec(hit.p,side*10.05,-.12):a
   if(last)stitched.add(exit?i:i-1)
   if(last&&(last.outer!==last.a||outer!==a)){
    land.quad(last.a,last.outer,outer,a,roadPalette.shoulderTone)
    land.quad(last.outer,last.lip,lip,outer,roadPalette.shoulderTone)
   }
   last={a,outer,lip,s:hit.s}
  }
  if(last&&last.a!==last.outer){
   const down=([x,y,z])=>[x,y-.62,z]
   metal.quad(last.a,last.outer,down(last.outer),down(last.a),0x637178)
  }
 }
 // Ordinary cuts need the same edge-to-edge closure as stacked streets.
 // A compact infield line never leaves the main pavement.
 if(!b.compact){stitchMouth(false);stitchMouth(true)}
 // Seal the end grain of the deck along the actual banked section. A
 // horizontal underlay cannot hide a vertical slit in an oblique view.
 // Use three sections to meet the two kerbs and the asphalt bit-for-bit.
 const soffit=city?-.64:-.9
 const cap=pt=>{
  const w=laneWidth(pt.d),r=limitAt(pt.d)+.43
  const xs=[-r,-w,w,r]
  const surface=[rim(pt,-1),vertex(pt,-w),vertex(pt,w),rim(pt,1)]
  for(let j=0;j<3;j++)metal.quad(surface[j],surface[j+1],
   vec(pt,xs[j+1],soffit),vec(pt,xs[j],soffit),0x586268)
 }
 let wasElevated=false
 for(let i=0;i<b.n;i++){
  const p=b.pts[i],q=b.pts[i+1],u=p.d,v=q.d
  const station=p.shared?p.nearest:b.progress(u)
  const col=asphaltTint(station,p.shared?t.at(p.nearest).slope:p.slope)
  const size=laneWidth(u),nextSize=laneWidth(v),limit=limitAt(u),nextLimit=limitAt(v)
  pavement(vertex(p,-size),vertex(p,size),vertex(q,nextSize),vertex(q,-nextSize),col,u,v,-size,size,-nextSize,nextSize)
  const span=b.overpass&&(p.bridge||q.bridge||abs(p.y-t.at(p.nearest,p.signedGap).y)>1.3)
  const elevated=!!(city||span)
  // A bridge may have several separate spans. Seal each transition, not
  // just the start and end of the whole road, without bridging a drop.
  if(!i||elevated!==wasElevated)cap(p)
  if(i===b.n-1)cap(q)
  wasElevated=elevated
  if(city){
   const width=limit+.43,next=nextLimit+.43
   metal.quad(vec(p,-width,-.64),vec(p,width,-.64),vec(q,next,-.64),vec(q,-next,-.64),0x3d454c)
  }else if(span)metal.quad(vec(p,-limit-.43,-.9),vec(p,limit+.43,-.9),vec(q,nextLimit+.43,-.9),vec(q,-nextLimit-.43,-.9),0x626968)
  if((b.parallel||!p.shared&&!q.shared)&&i%8<3)strip(guides,p,q,-.072,.072,.042,.042,0xe2e2d9)
  for(const f of [-1,1]){
   const x=limit*f,external=outer(p,f),gap=min(p.gap,q.gap)
   const open=!span&&(external?gap<5.05:gap<mainLimit(p.nearest)+min(limit,nextLimit)+.88)
   const drop=b.unfenced&&b.canDrop?.((u+v)*.5,f)
   const paved=b.compact||open
   const a=vertex(p,f*size),z=vertex(q,f*nextSize)
   const rimA=rim(p,f),rimZ=rim(q,f)
   // Close the sides of elevated decks even under an open guardrail.
   // This skirt goes down only: no surface spans a permitted drop.
   if(elevated||p.shared||q.shared){
    metal.quad(vec(p,f*(limit+.43),soffit),rimA,rimZ,vec(q,f*(nextLimit+.43),soffit),0x637178)
   }
   if(paved){
    pavement(a,rimA,rimZ,z,col,u,v,f*size,f*(limit+.43),f*nextSize,f*(nextLimit+.43))
   }else{
    // Match the tarmac edge bit-for-bit. A separate 19 mm vertical offset
    // uncovered the sky along the full length of elevated shortcut kerbs.
    land.quad(a,rimA,rimZ,z,roadPalette.shoulderTone)
   }
   if(!city&&!external&&!span&&!b.compact&&!stitched.has(i)&&gap>12.7&&Math.max(p.gap,q.gap)<23&&
      abs(q.nearest-p.nearest)<7&&p.signedGap*q.signedGap>0){
    const median=pt=>{
     const side=Math.sign(pt.signedGap)
     const near=t.at(pt.nearest)
     const outer=vec(near,side*9.86,-.108)
     const limit=limitAt(pt.d)
     const inner=vec(pt,f*(limit+.14),-.098)
     if(pt.gap<limit+mainLimit(pt.nearest)+.56)return [inner,inner]
     return [inner,outer]
    }
    const [l,h]=median(p),[L,H]=median(q)
    if(abs(l[1]-h[1])<2.1&&abs(L[1]-H[1])<2.1){
     land.quad(l,h,H,L,roadPalette.shoulderTone)
    }
   }
   if(paved||drop)continue
   if(!span&&!safe((u+v)/2,x+.91*f,.13,0,1.5)&&!external)continue
   const edgeX=limit+.35
   const shift=delta=>delta?{...q,x:q.x+delta*q.rx,y:q.y+delta*q.bank,z:q.z+delta*q.rz}:q
   const end=shift(f*(nextLimit-limit))
   const edgeEnd=nextSize-size===nextLimit-limit?end:shift(f*(nextSize-size))
   roadEdge({p,q:edgeEnd,side:f,x:f*size,extent:edgeX,i:i+Math.round(b.from/b.ds),open:false,paintBatch:guides,lift:.019,shade:.981+.023*sin(u*.47)})
   const stone=bridge(station)||span||abs(p.k)>.022&&p.k*f<0
   if(stone){
    const base=theme==='kowloon'?0x717980:theme==='factory'?0x27364b:theme==='santorini'?0xfaf7ec:theme==='storm'?0x838a8b:0x9c9d95
    strip(metal,p,end,x,x,-.08,.737,base)
    strip(metal,p,end,x,x+f*.42,.737,.751,roadPalette.railColor)
    strip(metal,p,end,x-.016*f,x-.016*f,.03,.146,0x454b4e)
    if(theme==='factory')strip(metal,p,end,x-.018*f,x-.018*f,.519,.618,f===-1?0x68eff9:0xffcc74)
    if(bridge(station)||span){
     strip(metal,p,end,x,x,.94,1.056,theme==='factory'?0x4c627d:theme==='santorini'?0x2772bb:0xa8b2b4)
     if(i%2===0)beamAcross(u,x,x,.71,1.01,.057,0x5f6d78)
    }
   }else{
    const bands=[0x666e70,0xa1abad,0x6f777b,0xbcc6c9,0x596166]
    for(let j=0;j<5;j++)strip(metal,p,end,x-(j%2?.062:0)*f,x-(j%2?0:.062)*f,.305+j*.079,.384+j*.079,bands[j])
    strip(metal,p,end,x,x+.15*f,.696,.72,roadPalette.railColor)
    if(i%3===0)beamAcross(u,x+.127*f,x+.127*f,-.04,.72,.087,0x58646a)
   }
   if(span){
    strip(metal,p,end,x,x,-.92,-.08,0x687477)
    continue
   }
   const space=external?8:clamp(gap-limit-mainLimit(p.nearest)-1,0,8)
   const extent=f*(edgeX+space*.91)
   const soil=bridge(station)?0x737a7e:f===roadPalette.inland?roadPalette.grass:roadPalette.sand
   if(space>.25)strip(land,p,end,f*edgeX,extent,-.049,-.23,tint(soil,.965+.04*sin(station/16)))
   if(space>.25&&safe((u+v)/2,extent,.16,-1,2)){
    const foot=([X,Y,Z])=>[X,min(-2,Y-2),Z]
    const a=vec(p,extent,-.23),z=vec(end,extent,-.23)
    land.quad(a,z,foot(z),foot(a),tint(roadPalette.rockCol,.78))
   }
  }
 }
 // The old city supplies continuous frontages on both sides of each route.
 if(city||theme==='ocean')return
 // A compact racing line shares all of its surface with a turn on the main
 // road. Its workshop awning and strip lights stand outside the main wall.
 if(b.compact){
  for(const f of [b.side]){
   for(let j=-1;j<=1;j++){
    const u=b.len*(.5+j*.32),x=f*(widthAt(u)+3.6)
    if(!safe(u,x,1.1))continue
    const [X,Y,Z]=point(u,x)
    block(X,-2,Z,1.36,Y+10,1.45,0x384a5e,b.at(u).yaw)
    beamAcross(u,x,x-4*f,7.81,7.81,.26,0xf3a63c)
    beamAcross(u,x-1.2*f,x-3.8*f,7.46,7.46,.12,0xc9ffff)
   }
  }
  return
 }
 function maxLimit(a,z){
  let peak=limitAt(z)
  for(let u=a;u<z;u+=b.ds)peak=Math.max(peak,limitAt(u))
  return peak
 }
 function footprint(a,z,f,depth,high){
  const L=maxLimit(a,z),xs=[L+1.35,L+1.35+depth*.5,L+1.35+depth]
  for(let u=a;u<=z+.01;u+=min(2,z+2-u)){
   if(xs.some(x=>!safe(u,f*x,.68,-1,high)))return false
  }
  return xs.every(x=>safe(z,x*f,.68,-1,high))
 }
 // A row of attached facades bends with the street. Closed projecting
 // surfaces provide a solid silhouette even on the outside of a hairpin.
 function frontage(a,z,f,index){
  const direction=f*(maxLimit(a,z)+1.72),width=z-a
  const high=urban?5.9+1.18*(index%4):works?10+1.65*(index%3):6.5
  const depth=urban?6.1:works?8.2:5
  if(!footprint(a,z,f,depth,high+3))return
  const front=direction,back=front+f*depth
  const midpoint=(a+z)*.5
  const greece=theme==='santorini'
  const wall=urban?(greece?[0xfffbed,0xe7eee9,0xf4e8d5,0xfffaf1]:[0xf6dfb9,0xf3bc86,0xf7eee1,0xffd7a2])[index%4]:
   works?(launch?0xd6dedc:theme==='dam'?0xb6b6aa:0x364759):0x8a5232
  const accent=urban?(greece?[0x215da5,0x187ba8,0x2557ac]:[0x176a70,0xa83b2c,0x397886])[index%3]:trim
  const eave=urban?0xf7f2dd:0x202d37
  const panel=(left,right,x,y,H,col)=>plane(a+width*left,a+width*right,front-f*x,y,y+H,col)
  for(let u=a;u<z-.001;u+=2){
   const v=min(z,u+2)
   const foot=Math.min(-2,-b.at(u).y-2)
   plane(u,v,front,foot,high,wall)
   plane(u,v,back,foot,high,wall)
   quad(u,v,front,back,high,high,eave)
   quad(u,v,front-.4*f,back+.32*f,high+.1,high+.1,eave)
   if(!greece&&urban){
    const crest=(front+back)*.5
    quad(u,v,front-.45*f,crest,high+.14,high+1.65,0xb85335)
    quad(u,v,crest,back+.45*f,high+1.65,high+.14,0xe17c48)
   }
   quad(u,v,front,front-f*1.54,.2,.2,urban?0xd1bf9f:0x65707a)
   plane(u,v,front-.08*f,.13,.58,urban?0xc6aa84:0x202e35)
   if(urban&&f<0)shadow(u,v,widthAt(u)*f,f*(widthAt(u)-2.3))
  }
  for(const end of [a,z]){
   const foot=-b.at(end).y-2
   face(point(end,front,foot),point(end,back,foot),point(end,back,high+.15),point(end,front,high+.15),tint(wall,.78))
   if(urban&&!greece)face(point(end,front,high),point(end,back,high),point(end,(front+back)*.5,high+1.65),point(end,front,high),wall)
  }
  if(urban){
   panel(.34,.65,.09,.16,3.12,accent)
   panel(.37,.61,.12,.26,2.76,0x244756)
   panel(.39,.59,.15,1.63,1.17,0x6399a0)
   for(let floorY=1.1;floorY<high-1.8;floorY+=2.68){
    for(const centre of (floorY<2?[.16,.83]:[.17,.5,.83])){
     panel(centre-.105,centre+.105,.11,floorY-.06,1.77,eave)
     panel(centre-.086,centre+.086,.15,floorY,1.56,0x1d495b)
     panel(centre-.081,centre+.081,.17,floorY+.57,.9,0x5e919e)
     for(const side of [-1,1])panel(centre+side*.112-.026,centre+side*.112+.026,.2,floorY-.05,1.64,accent)
     panel(centre-.006,centre+.006,.21,floorY,1.56,0xe5e0d1)
     panel(centre-.13,centre+.13,.26,floorY-.17,.15,accent)
    }
   }
   if(index%3!==2){
    for(let j=0;j<10;j++){
     const left=a+width*(.265+.047*j),right=left+width*.0475
     const color=j%2?eave:accent
     quad(left,right,front,front-f*1.35,3.5,2.84,color)
     plane(left,right,front-f*1.35,2.63,2.84,color)
    }
   }
   if(greece&&index%3===1){
    const [x,y,z]=point(midpoint,front+f*2.9,high+.1)
    drum(x,y,z,2.12,1.21,0xf8faf5,14)
    for(let i=0;i<6;i++)drum(x,y+1.19+2.19*sin(i*PI/12),z,2.19*cos(i*PI/12),2.19*(sin((i+1)*PI/12)-sin(i*PI/12)),tint(0x1764ac,1.05-i*.05),14,2.19*cos((i+1)*PI/12))
   }
   for(let j=0;j<3;j++){
    const [x,y,z]=point(a+width*(.16+.034*j),front-f*.65,.31)
    drum(x,y,z,.41,.5,0xb67652,7,.48)
    drum(x,y+.48,z,.58,.57,0x4c7947,7,.36)
    drum(x,y+.89,z,.43,.39,greece?0xd33777:0xf5ac4a,6,.28)
   }
  }else{
   panel(.07,.93,.04,.24,5.21,0x233442)
   panel(.12,.88,.08,.24,4.84,theme==='dam'?0x558181:0x526579)
   for(let j=0;j<11;j++)panel(.12,.88,.12,.57+j*.4,.047,0x1c3040)
   panel(.06,.94,.21,5.35,.24,edge)
   for(let j=0;j<5;j++)panel(.05+.19*j,.195+.19*j,.09,high-3.27,1.67,j%2?0xf9b354:0x90d7dc)
   for(const side of [.03,.97]){
    panel(side-.02,side+.02,.21,.15,high+.2,0x212f3b)
    for(let j=0;j<5;j++)panel(side-.02,side+.02,.26,.37+j*.42,.2,0xffb546)
   }
   const [X,Y,Z]=point(midpoint,front+f*4,high)
   drum(X,Y,Z,1.14,2.46,0x506171,12)
   drum(X,Y+2.43,Z,1.32,.35,edge,12)
  }
  for(let u=a;u<z;u+=6){const p=b.at(u,front+f*depth*.5);reserve(p,depth*.7)}
 }
 if(urban||works){
  for(const f of [-1,1]){
   let u=5+(f===1?2:0),j=k*5+(f===1?3:0)
   while(u<b.len-8){
    const length=urban?8.6+1.11*(j%4):9.6+(j%3)*1.16
    const end=min(b.len-3,u+length)
    if(end-u>=6.5)frontage(u,end,f,j)
    u=end+(j%5===4?5.3:.38);j++
   }
  }
 }
 // Place features on the side facing away from the main line even on the
 // short infield cuts, where a second row of buildings would block traffic.
 if(mine||farm){
  for(const f of [-1,1])for(let u=7,j=0;u<b.len-5;u+=farm?6.7:5.25,j++){
   const x=f*(widthAt(u)+(farm?4.1:5.32))
   if(!safe(u,x,farm?2.35:3.65))continue
   const p=b.at(u,x),a=p.y
   if(farm){
    if(j%4===1){
     drum(p.x,a-.5,p.z,1.48,1.63,0xdaac4d,12)
     drum(p.x,a+.34,p.z,1.49,.082,0x9e6d30,12)
     drum(p.x,a+1.08,p.z,1.5,.12,0xf9d378,12)
    }else{
     drum(p.x,a-.61,p.z,.21,2.9,0x704529,7,.135)
     drum(p.x,a+1.45,p.z,1.46,1.5,0x659337,9,1.94)
     drum(p.x,a+2.94,p.z,1.94,1.88,j%2?0x91ad40:0x76a247,9,.21)
     for(let n=0;n<6;n++)drum(p.x+1.78*sin(n*2.4),a+2.6+sin(n)*.34,p.z+1.78*cos(n*2.4),.16,.33,0xe27529,6,.12)
    }
    drum(p.x,-1,p.z,4.32,a+.76,0x83944f,8,3.73)
   }else{
    const h=4.1+3.71*(.51+.49*sin(j*4.18))
    drum(p.x,-1,p.z,4.01,a+1.55,0x6d4934,7,3.97)
    drum(p.x,a+.42,p.z,4.09,h,0x865e45,7,2.9)
    drum(p.x,a+h+.29,p.z,3.02,1.26,0xb08360,7,1.17)
    if(j%5===0)props.put('rock',p.x,a+h+.62,p.z,j,.94)
   }
  }
 }
 // Conduit bridges, mine shoring, and market bunting span only the
 // unshared part of each lane, leaving the entry and merge unobstructed.
 for(let j=0,u=mine?12:17;u<b.len-10&&!b.parallel&&!launch;u+=mine?8:works?24:29,j++){
  const p=b.at(u),r=widthAt(u)
  if(p.gap<15.9||b.overpass)continue
  if(![-1,1].every(f=>safe(u,f*(r+1.18),.54,0,10)))continue
  for(const f of [-1,1]){
   const x=(r+.69)*f
   beamAcross(u,x,x,.05,6.81,mine?.24:.111,mine?0x533925:base)
   if(mine||works){
    beamAcross(u,x,x-f*2.27,4.96,6.76,.17,mine?0x8b6140:0x586e83)
    beamAcross(u,x,x,.43,1.62,.162,0xffb644)
   }
  }
  const w=r+.77
  if(mine){
   beamAcross(u,-w,w,6.91,6.91,.31,0x714630)
   beamAcross(u,-w,w,6.59,6.59,.13,0x49342c)
   for(const f of [-1,1])beamAcross(u,f*2.13,f*3.91,6.34,6.34,.11,0xffdd90)
   if(p.gap>23&&u+8<b.len&&b.at(u+8).gap>23){
    quad(u,u+8.1,-w,w,7.2,7.2,0x614935)
    for(const f of [-1,1]){
     plane(u,u+8.1,w*f,2.8,7.2,0x43342c)
     for(let i=0;i<4;i++)plane(u,u+8.05,w*f-f*.091,3.12+i,3.28+i,0x9a6947)
    }
    shadow(u,u+8,-r,r)
   }
  }else if(works){
   for(let i=0;i<3;i++){
    beamAcross(u+i*.73,-w,w,6.74,6.74,.292,i===1?0xebb153:0x688898)
    for(const f of [-1,1])beamAcross(u+i*.73,3.4*f,3.69*f,6.74,6.74,.369,0x364b54)
   }
   beamAcross(u,-2,2,6.27,6.27,.101,0xd7faf5)
   shadow(u,u+2.17,-r,r)
  }else if(urban){
   const low=5.95,high=6.78
   for(let n=0;n<12;n++){
    const x=(n/6-1)*w,z=((n+1)/6-1)*w
    const y=low+(high-low)*(x/w)**2,Y=low+(high-low)*(z/w)**2
    beamAcross(u,x,z,y,Y,.025,0x514f44)
    const top=point(u,(x+z)*.5,(y+Y)*.5-.66)
    face(point(u,x+.13,y),point(u,z-.13,Y),top,top,[0xf6c54c,0xeef1de,0x2197aa,0xd75e39][(j+n)%4])
   }
  }
 }
}
