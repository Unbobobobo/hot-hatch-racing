import * as T from 'three'
import {finishCustomPaint} from './liveries.js'
import {driftFlameTime} from './src/driving/drift-boost.ts'
import {miniFascia,miniRoofTexture} from './mini-fascia.js'

const sides=[-1,1]
const {abs,cos,exp,max,min,PI,sin,sqrt}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>max(0,min(1,x))
const steps=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
const range=values=>values.slice().sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>1e-7)

function profile(points){
 const slopes=points.slice(1).map(([x,y],i)=>(y-points[i][1])/(x-points[i][0]))
 const tangents=points.map((_,i)=>{
  if(i===0)return slopes[0]
  if(i===points.length-1)return slopes.at(-1)
  const a=slopes[i-1],b=slopes[i]
  return a*b>0?2*a*b/(a+b):0
 })
 return x=>{
  if(x<=points[0][0])return points[0][1]
  for(let i=1;i<points.length;i++){
   const [b,y]=points[i]
   if(x>b)continue
   const [a,z]=points[i-1],d=b-a,t=(x-a)/d,s=1-t
   return mix(z,y,t*t*(3-2*t))+d*t*s*(tangents[i-1]*s-tangents[i]*t)
  }
  return points.at(-1)[1]
 }
}

// F66 three-door shell. The side, nose and hatch share their edge vertices.
// The lens artwork uses the same surface as the painted bumper underneath.
export function buildMini({spec,tier,color,special,rival,customPaint,cache,sheet,surface,wheel}){
 const group=new T.Group()
 const W=spec.wide/2,H=spec.tall,L=spec.long/2
 const front=-L+spec.front,rear=front+spec.base,F=-L+.224,R=L-.174
 const hub=.327,arch=tier===2?.366:.361
 const paint=surface(color,false),panels=sheet(),trim=sheet(),roof=sheet(),windows=sheet()
 const roofColor=special?0xbc1828:tier?0x14191f:0xe9e7de
 const black=0x12171c,rubber=0x151a20,plastic=0x252b31,gloss=0x1a222a
 const belt=profile([[F,.825],[-1.51,.865],[-1.14,.889],[-.67,.903],
  [.50,.925],[1.30,.942],[R,.918]])
 const plan=profile([[F,-.025],[front,.005],[-.49,-.021],[.50,-.019],
  [rear,.008],[R,-.019]])
 const keep=profile([[F,.216],[front-.38,.193],[rear+.37,.193],[R,.211]])
 const frontDepth=profile([[0,.133],[.15,.205],[.32,.224],[.55,.204],[.73,.175],[1,.114]])
 const rearDepth=profile([[0,.115],[.19,.176],[.36,.173],[.53,.159],[.68,.174],[.81,.164],[1,.105]])
 const cross=profile([[.19,-.048],[.24,-.024],[.32,-.010],[.48,-.018],[.64,-.005],
  [.76,.006],[.85,.003],[.932,-.009],[.976,-.027],[1,-.061],[1.09,-.099]])
 const samples=(n,a=0,b=1)=>steps(rival?max(5,Math.round(n*.67)):n,a,b)
 const fade=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
 const width=(z,y)=>W+plan(z)+cross(y/belt(z))+
  (tier===2?.011:.005)*max(exp(-((z-front)**2)/.12),exp(-((z-rear)**2)/.12))
 const side=(sign,z,y,x=0)=>[sign*(width(z,y)+x),y,z]
 const floor=z=>{
  const d=min(abs(z-front),abs(z-rear))
  if(d<arch)return hub+sqrt(max(0,arch*arch-d*d))
  return mix(hub,keep(z),clamp((d-arch)/.009))
 }
 const face=(back,u,v,offset=0)=>{
  const z=back?R:F,dir=back?1:-1,s=(u*2-1)*dir,a=abs(s),edge=back?.72:.68
  const turn=clamp((a-edge)/(1-edge))*PI/2
  const x=(a<=edge?a:edge+(1-edge)*sin(turn))*Math.sign(s)
  const round=cos(turn)*(1-.06*a*a)
  const y=mix(keep(z),belt(z),v)+(back?.024:.046)*(1-x**4)*v*v
  const inset=back?.031*(1-fade(.53,.71,a))*fade(.40,.49,v)*(1-fade(.69,.79,v)):0
  const depth=round*((back?rearDepth(v):frontDepth(v))-inset)
  return [x*width(z,y)+x*offset*sin(turn),y,z+dir*(depth+offset*cos(turn))]
 }
 const cowl=-.843,heel=R-.035
 const stations=range([...samples(46,F,R),cowl,heel,...[-1.51,-1.14,-.67,.50,1.30],
  ...[front,rear].flatMap(axle=>[...samples(28,0,PI).map(a=>axle+arch*cos(a)),
   axle-arch-.009,axle+arch+.009].filter(z=>z>F&&z<R))])
 const levels=[0,.04,.11,.21,.33,.46,.58,.69,.78,.85,.91,.95,.976,.99,1]
 for(const sign of sides){
  const zs=sign===1?stations.slice().reverse():stations
  panels.add(zs,levels,(z,v)=>side(sign,z,mix(floor(z),belt(z),v)))
  trim.add(zs,[0,1],(z,v)=>{
   const [x,y]=side(sign,z,floor(z))
   return [mix(x,sign*(W-.26),v),y-.012*v,z]
  },black)
 }

 const across=range([...samples(40),...[-.72,-.68,.68,.72].map(x=>(1+x)/2)])
 const rows=range([...samples(25),.19,.36,.53,.68,.81,.89,.94,.98])
 for(const back of [false,true])panels.add(across,rows,(u,v)=>face(back,u,v))

 // A dark, continuous glasshouse under a slightly crowned floating roof.
 const baseZ=s=>mix(cowl,heel,s),topZ=s=>mix(-.412,R-.347,s)
 const rail=profile([[0,H-.102],[.09,H-.066],[.27,H-.046],[.62,H-.045],[.85,H-.057],[1,H-.078]])
 const railWidth=profile([[0,.646],[.17,.684],[.63,.686],[.85,.672],[1,.633]])
 const sideGlass=(sign,s,v)=>{
  const low=baseZ(s),high=topZ(s),y=belt(low)
  const x=mix(width(low,y)-.033,railWidth(s),v)+.018*sin(PI*v)
  return [sign*x,mix(y+.012,rail(s),v),mix(low,high,v)]
 }
 const glassEnd=(back,u,v)=>{
  const s=back?1:0,q=1-u*u
  const [x,y,z]=sideGlass(1,s,v)
  return [x*u,y+q*mix(back?.021:.034,.044,v),
   z+(back?1:-1)*q*(mix(back?.043:.096,back?.048:.085,v)+.021*sin(v*PI))]
 }
 const roofPoint=(s,u)=>{
  const [x,y,z]=sideGlass(1,s,1)
  return [x*u,y+.044*(1-u*u),z+(1-u*u)*mix(-.085,.048,s)]
 }
 const sidesOfRoof=samples(22)
 const inset=v=>.949-.023*((v-.50)/.5)**4
 const paneCross=samples(26,-1,1)
 const acrossRoof=range([-1,...paneCross.map(x=>x*inset(1)),1]).map(x=>(x+1)/2)
 const lo=.059,hi=.926,endLevels=range([0,.023,lo,...samples(12,lo,hi),hi,.971,1])
 const shoulderStations=stations.filter(z=>z>=cowl&&z<=heel).map(z=>(z-cowl)/(heel-cowl))
 const roofPanel=customPaint?panels:roof
 roofPanel.add(sidesOfRoof,acrossRoof,(s,t)=>roofPoint(s,2*t-1),special||customPaint?0xffffff:roofColor)

 for(const back of [false,true]){
  const coat=(s,u)=>{
   const outer=face(back,(1+(back?u:-u))/2,1)
   const inner=glassEnd(back,u,0)
   if(s===0)return outer
   if(s===1)return inner
   const edge=back?R:F,join=back?heel:cowl
   const edgeZ=mix(edge,join,s),q=1-u*u
   const naturalX=u*width(edgeZ,belt(edgeZ))
   const edgeX=u*width(edge,belt(edge)),innerEdge=u*width(join,belt(join))
   return [naturalX+(outer[0]-edgeX)*(1-s)**4+(inner[0]-innerEdge)*s**7,
    belt(edgeZ)+(outer[1]-belt(edge))*(1-s)+(inner[1]-belt(join))*s**7+
     sin(s*PI)*(.018*q+.010*q*exp(-((abs(u)-.62)**2)/.016)),mix(outer[2],inner[2],s)]
  }
  const edge=back?R:F,join=back?heel:cowl
  const run=range([0,...stations.filter(z=>back?z>=join:z<=join).map(z=>(z-edge)/(join-edge)),1])
  const uValues=across.map(t=>2*t-1)
  const deckStations=back?run.slice().reverse():run
  panels.add(deckStations,uValues,coat)
  for(const sign of sides){
   const edgeStations=sign===1?deckStations.slice().reverse():deckStations
   panels.add(edgeStations,[0,.25,.63,1],(s,t)=>{
    const [x,y,z]=coat(s,sign),h=belt(z)
    return [mix(sign*width(z,h),x,t),mix(h,y,t),z]
   })
  }
  if(!back)trim.add(uValues,[.946,.957],(u,s)=>{
   const [x,y,z]=coat(s,u*.994)
   return [x,y+.004,z]
  },rubber)

  const point=(u,v)=>glassEnd(back,back?u:-u,v)
  // Ceramic borders share the pane's edges, including the rounded corners.
  const pane=(u,v)=>point(u*inset(v),v)
  windows.add(paneCross,endLevels.filter(v=>v>=lo&&v<=hi),pane)
  trim.add(paneCross,endLevels.filter(v=>v<=lo),pane,black)
  trim.add(paneCross,endLevels.filter(v=>v>=hi),pane,black)
  for(const sign of sides)trim.add(sign===1?[0,1]:[1,0],endLevels,
   (t,v)=>point(sign*mix(inset(v),1,t),v),black)
  if(back){
   for(const v of [.22,.35,.48,.61,.74])trim.add(samples(21,-.9,.9),[v,v+.0024],(u,t)=>{
    const [x,y,z]=point(u,t)
    return [x,y,z+.003]
   },0x34383a)
  }
  // Low-profile spindle and blade, following the glass instead of a box
  // across the tailgate. Front wipers sit tucked just above the cowl.
  for(const side of back?[1]:sides)trim.add(samples(14,.08,.68),[-.012,.012],(t,d)=>{
   const [x,y,z]=point(side*t,.143+.065*t+d)
   return [x,y+.005,z+(back?.010:-.010)]
  },rubber)
 }

 for(const sign of sides){
  const sweep=sign===1?sidesOfRoof.slice().reverse():sidesOfRoof
  const shoulder=sign===1?shoulderStations.slice().reverse():shoulderStations
  panels.add(shoulder,[0,.25,.63,1],(s,t)=>{
   const low=baseZ(s),[x,y]=sideGlass(sign,s,0)
   return [mix(sign*width(low,belt(low)),x,t),mix(belt(low),y,t),low]
  })
  const bands=[
   v=>.024+.018*v*v,
   v=>.554+.008*v,
   v=>.585+.006*v,
   v=>.953-.010*(1-v)**2
  ]
  const sideLo=.045,sideHi=.927
  for(const v of [[0,sideLo],[sideHi,1]])trim.add(sweep,steps(3,...v),(s,k)=>sideGlass(sign,s,k),black)
  for(const [i,start] of [()=>0,...bands].entries()){
   const finish=bands[i]??(()=>1),batch=i%2?windows:trim
   batch.add(samples(i%2?21:8,sign===1?1:0,sign===1?0:1),samples(9,sideLo,sideHi),
    (t,v)=>sideGlass(sign,mix(start(v),finish(v),t),v),i%2?0xffffff:black)
  }

  // Chamfered arch lips continue down to the skirt at both ends of each arch.
  for(const axle of [front,rear]){
   trim.add(samples(28,0,PI),[0,.21,.73,1],(a,t)=>{
    const r=arch-.004+t*(tier===2?.049:.043)
    return side(sign,axle+cos(a)*r,hub+sin(a)*r,.004+.013*sin(t*PI))
   },tier===2?gloss:plastic)
   for(const end of sides)trim.add([0,.25,.76,1],[0,1],(s,v)=>{
    const z=axle+end*(arch-.004+s*(tier===2?.049:.043))
    return side(sign,z,mix(keep(z)+.013,hub,v),.005+.012*sin(s*PI))
   },tier===2?gloss:plastic)
  }
  const sillRun=samples(25,front+arch+.042,rear-arch-.042)
  trim.add(sillRun,[0,.2,.65,1],(z,t)=>side(sign,z,mix(.184,tier?.284:.256,t),.005+.020*sin(t*PI)),
   tier===2?gloss:plastic)
  if(special)trim.add(sillRun,[.29,.38],(z,t)=>side(sign,z,mix(.184,tier?.284:.256,t),.008+.020*sin(t*PI)),0xbb1729)

  // A single long door on each side, with rounded corners at the sill.
  const doorFront=t=>mix(-.715,-.724,t)+.020*(1-t)**4
  const doorBack=t=>mix(.548,.644,t)+.057*sin(t*PI)
  for(const edge of [doorFront,doorBack]){
   trim.add(samples(24),[-.0033,.0033],(t,d)=>{
    const z=edge(t)+d
    return side(sign,z,mix(.279,belt(z)-.025,t),.004)
   },0x263039)
  }
  trim.add(samples(24,doorFront(0),doorBack(0)),[.275,.281],(z,y)=>side(sign,z,y,.0028),0x263039)

  const handle=(t,v,offset)=>{
   const z=mix(.295,.503,t)+.008*sin(t*PI)*(v-.5)
   const crown=.012*sin(PI*t)**.5
   const y=belt(z)-.105+.004*t+mix(-crown,crown,v)
   return side(sign,z,y,offset)
  }
  trim.add(samples(12),[0,1],(t,v)=>handle(t,v,.004),black)
  panels.add(samples(12,.07,.94),[.27,.5,.84],(t,v)=>handle(t,v,.007+.008*sin(v*PI)),0xd5dbe1)
  if(tier)trim.add(samples(9,front+.322,front+.538),[0,.5,1],(z,t)=>
   side(sign,z,belt(z)-.126+.038*t,.008+.005*sin(t*PI)),tier===2?0xa41923:gloss)
 }

 const bright=(hex,shine=72)=>new T.MeshPhongMaterial({color:hex,shininess:shine,specular:0x525c66})
 const blackMat=bright(0x12181f),mirrorMat=bright(tier||special?roofColor:0xe9e7df)
 const mirrorGlass=bright(0x7b9daf,110)
 const ellipsoid=(mat,x,y,z,a,b,c)=>{
  const mesh=new T.Mesh(new T.SphereGeometry(1,rival?12:20,10),mat)
  mesh.position.set(x,y,z);mesh.scale.set(a,b,c);group.add(mesh)
  return mesh
 }
 for(const sign of sides){
  const z=-.612,y=belt(z)-.010,x=width(z,y)
  const stalk=ellipsoid(blackMat,sign*(x+.023),y+.008,z,.094,.033,.056)
  stalk.rotation.z=sign*.26
  const mirror=ellipsoid(mirrorMat,sign*(x+.123),y+.061,z-.025,.113,.068,.094)
  mirror.rotation.y=sign*.14
  const glass=ellipsoid(mirrorGlass,sign*(x+.135),y+.063,z+.044,.093,.047,.021)
  glass.rotation.y=sign*.18
 }
 ellipsoid(blackMat,0,roofPoint(.89,0)[1]+.012,roofPoint(.89,0)[2],.026,.032,.074)

 const wingDepth=[.091,.118,.159][tier]
 const spoiler=(u,t,up=0)=>{
  const [x,y,z]=roofPoint(1,u*.972)
  return [x,y+.004+.018*sin(PI*t)+.006*t+up,z-.031+wingDepth*t*(1-.16*u*u)]
 }
 const wing=samples(23,-1,1)
 const wingPaint=tier?gloss:roofColor
 for(const height of [0,-.020])trim.add(wing,[0,.25,.66,1],(u,t)=>spoiler(u,t,height),wingPaint)
 trim.add(wing,[-.020,0],(u,h)=>spoiler(u,1,h),wingPaint)
 if(tier===2)for(const sign of sides){
  const blade=(u,t,lower=0)=>spoiler(sign*mix(.09,.90,u),t,.007+.048*sin(PI*u)**.72-lower)
  const bladeU=samples(16)
  for(const h of [0,.013])trim.add(bladeU,[.50,.72,.96],(u,t)=>blade(u,t,h),gloss)
  for(const t of [.50,.96])trim.add(bladeU,[0,.013],(u,h)=>blade(u,t,h),gloss)
 }
 const stopMat=new T.MeshBasicMaterial({color:0xff3144})
 const stop=new T.Mesh(new T.BoxGeometry(.257,.012,.016),stopMat)
 stop.position.set(0,spoiler(0,1,-.015)[1],spoiler(0,1)[2]-.006)
 stop.name='Brake lamp';group.add(stop)

 if(customPaint){
  group.userData.setCustomPaint=finishCustomPaint(paint,[W,H,L])
  group.userData.setCustomPaint(customPaint)
 }
 if(!customPaint){
  const material=surface(0xffffff,false)
  if(special){
   if(!cache.has('mini-checkered-roof'))cache.set('mini-checkered-roof',miniRoofTexture())
   material.map=cache.get('mini-checkered-roof')
  }
  group.add(roof.mesh(material,true))
 }
 group.add(panels.mesh(paint,true),trim.mesh(surface(0xffffff,false),true),
  windows.mesh(surface(0x10202c,true,topZ(1),baseZ(1)+.06),true))

 for(const back of [false,true]){
  const texture=brake=>{
   const size=rival?512:1024,key=`mini-f66-${tier}-${back}-${brake}-${size}`
   if(!cache.has(key))cache.set(key,miniFascia(spec,tier,back,brake,size))
   return cache.get(key)
  }
  const details=sheet()
  details.add(across,rows,(u,v)=>face(back,u,v,.0038))
  const material=new T.MeshBasicMaterial({map:texture(false),transparent:true,depthWrite:false,
   side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const mesh=details.mesh(material,true)
  mesh.renderOrder=2
  group.add(mesh)
  if(back){
   group.userData.rear=material
   group.userData.stops=[material.map,texture(true)]
  }
 }

 const wheels=[]
 for(const sign of sides){
  const base=wheel(sign)
  for(const z of [front,rear]){
   const m=base.clone(),r=[.952,.969,.981][tier]
   m.position.set(sign*(W-.138),hub,z);m.scale.set(.905,r,r);m.rotation.order='YXZ'
   group.add(m);wheels.push(m)
  }
 }

 // Only the JCW has a visible outlet. C and S emit below the valance.
 const outletX=tier===2?0:-.31,outletY=tier===2?.215:.184,outletZ=tier===2?L+.005:L-.018
 if(tier===2){
  const tip=new T.Mesh(new T.CylinderGeometry(.056,.056,.138,24,1,true),bright(0x7e8990,110))
  tip.rotation.x=PI/2;tip.position.set(0,outletY,outletZ-.075);group.add(tip)
  const pipe=new T.Mesh(new T.CircleGeometry(.052,24),blackMat)
  pipe.position.set(0,outletY,outletZ-.027);group.add(pipe)
 }

 const fireMat=new T.MeshBasicMaterial({color:0x147cff,transparent:true,opacity:.82,
  depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 const flame=new T.Mesh(new T.ConeGeometry(.050,.85,10,1,true),fireMat)
 flame.name='Exhaust flames';flame.rotation.x=PI/2;group.add(flame)
 group.userData.update=(roll,steer,brake,nitro=0,miniBoost=0)=>{
  for(const w of wheels){w.rotation.x=-roll;w.rotation.y=w.position.z<0?-steer:0}
  stop.visible=!!brake
  group.userData.rear.map=group.userData.stops[brake?1:0]
  const drift=nitro<=0&&miniBoost>0
  flame.visible=nitro>0||drift
  if(flame.visible){
   const length=drift?.26*min(1,miniBoost/driftFlameTime):min(.88,nitro*2.7)*(.94+.06*sin(nitro*110))
   fireMat.color.setHex(drift?0xff3110:0x147cff)
   flame.position.set(outletX,outletY,outletZ+.41*length)
   flame.scale.set(1,length,1)
  }
 }
 group.userData.update(0,0,false)
 return group
}
