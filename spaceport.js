// 航天基地：发射工位、总装机库、指挥中心、低温储罐、测控雷达与通信设施。
// 所有构件只写入现有的 metal/land/sign 合批，不创建纹理、灯光或独立材质。
import * as T from 'three'

const {sin,cos,PI,abs,min,max,hypot,sqrt,floor}=Math
const tint=(c,f)=>new T.Color(c).multiplyScalar(f)

const C={
 white:0xf1f3ee,white2:0xdadfdb,off:0xc9cfcc,grey:0x99a2a4,grey2:0x737e82,
 concrete:0xb3b6ad,concrete2:0x8f958e,concreteD:0x626a68,
 steel:0x46515b,dark:0x232a31,dark2:0x303840,
 red:0xb44a2f,redD:0x8b3624,ochre:0xbf5a36,cream:0xe6dfcf,
 yellow:0xd9ae3d,silver:0xb8c3c6,blue:0x2e6f86,blue2:0x4d8fa5,
 glass:0x21465b,glass2:0x2f6379,glass3:0x183747,glass4:0x397086,
 roof:0x778286,roof2:0x899498,pad:0xaeb2a8
}

export function spaceport({t,metal,land,sign,clear,tools}){
 const {block,drum,beam,face}=tools
 const used=[]

 const corner=(x,y,z,w,h,l,col,yaw)=>{
  const s=sin(yaw),c=cos(yaw)
  const p=(i,j,k)=>[x+i*w*c-k*l*s,y+j*h,z+i*w*s+k*l*c]
  const a=p(-.5,0,.5),b=p(.5,0,.5),d=p(-.5,1,.5),e=p(.5,1,.5)
  const A=p(-.5,0,-.5),B=p(.5,0,-.5),D=p(-.5,1,-.5),E=p(.5,1,-.5)
  land.quad(a,b,e,d,col)
  land.quad(A,B,E,D,tint(col,.79))
  land.quad(d,e,E,D,tint(col,1.32))
  land.quad(a,A,D,d,tint(col,.68))
  land.quad(b,B,E,e,tint(col,.83))
 }

 function site(s,side,lat,radius,height,forward=0){
  if(!Number.isFinite(s)||!Number.isFinite(lat))return null
  const road=t.at(s,0),p=t.at(s,side*lat)
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isFinite(road.y))return null
  if(forward){p.x+=forward*p.rz;p.z-=forward*p.rx}
  const ground=forward?Math.max(road.y,18.2):road.y-1.2
  if(!clear(p.x,p.z,radius,ground-4.2,ground+height+8))return null
  if(used.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<(q.r+radius+4)**2))return null
  const rx=p.rx,rz=p.rz,tx=p.rz,tz=-p.rx,yaw=p.yaw
  const wp=(u,v,h=0)=>[p.x+rx*u+tx*v,ground+h,p.z+rz*u+tz*v]
  const loc=()=>{
   const P=(u,v,h=0)=>wp(u,v,h)
   const bx=(u,v,h,w,hh,l,col,rot=0)=>{
    const q=wp(u,v,h)
    block(q[0],q[1],q[2],w,hh,l,col,yaw+rot)
   }
   const dr=(u,v,h,r,hh,col,n=12,top=r)=>{
    const q=wp(u,v,h)
    drum(q[0],q[1],q[2],r,hh,col,n,top)
   }
   const bm=(a,b,r,col)=>beam(wp(...a),wp(...b),r,col)
   const fc=(a,b,c,d,col)=>face(wp(...a),wp(...b),wp(...c),wp(...d),col)
   const sq=(a,b,c,d,col)=>sign.quad(wp(...a),wp(...b),wp(...c),wp(...d),col)
   const lq=(a,b,c,d,col)=>land.quad(wp(...a),wp(...b),wp(...c),wp(...d),col)
   const lb=(u,v,h,w,hh,l,col)=>{
    const q=wp(u,v,h)
    corner(q[0],q[1],q[2],w,hh,l,col,yaw)
   }
   return {P,bx,dr,bm,fc,sq,lq,lb}
  }
  return {s,side,lat,radius,p,ground,out:-side,rx,rz,tx,tz,yaw,wp,loc}
 }

 function place(fractions,sides,radius,height,build){
  for(const f of fractions){
   const s=t.len*f
   for(const side of sides){
    for(const extra of [20,30]){
     const S=site(s,side,radius+extra,radius,height)
     if(!S)continue
     build(S)
     used.push({x:S.p.x,z:S.p.z,r:radius})
     return S
    }
   }
  }
  return null
 }

 function local(S){return S.loc()}

 // A parabolic dish with backing ribs, rim ring, feed tripod and pedestal.
 function dish(S,o){
  const {bx,dr,bm,fc}=local(S)
  const cu=o.u||0,cv=o.v||0,cy=o.y||10,R=o.R||7
  const seg=o.seg||24,rings=o.rings||4,focus=o.focus||5
  const nrm=(v)=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]}
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const axis=nrm(o.axis||[0,.15,1])
  let b1=cross(axis,[0,0,1])
  if(hypot(...b1)<.01)b1=cross(axis,[1,0,0])
  b1=nrm(b1)
  const b2=nrm(cross(axis,b1))
  const front=o.front||C.white,rim=o.rim||C.red,back=o.back||C.grey2
  const localPoint=(r,a,off=0)=>{
   const c=cos(a),s=sin(a),z=r*r/(4*focus)+off
   return [cu+b1[0]*r*c+b2[0]*r*s+axis[0]*z,cv+b1[1]*r*c+b2[1]*r*s+axis[1]*z,cy+b1[2]*r*c+b2[2]*r*s+axis[2]*z]
  }
  const radii=[],inner=R*.09
  for(let i=0;i<=rings;i++)radii.push(inner+(R-inner)*i/rings)
  for(let i=0;i<rings;i++){
   const r0=radii[i],r1=radii[i+1]
   for(let j=0;j<seg;j++){
    const a0=j/seg*PI*2,a1=(j+1)/seg*PI*2
    const shade=.88+.12*Math.cos(a0+1.1)+i*.02
    fc(localPoint(r0,a0),localPoint(r1,a0),localPoint(r1,a1),localPoint(r0,a1),tint(front,shade))
   }
  }
  // Rim ring and radial back ribs.
  const rimN=Math.min(seg,18),rimPts=[]
  for(let j=0;j<rimN;j++)rimPts.push(localPoint(R,j/rimN*PI*2))
  for(let j=0;j<rimN;j++)bm(rimPts[j],rimPts[(j+1)%rimN],max(.035,R*.014),rim)
  const ribs=Math.min(12,seg/2)
  for(let j=0;j<ribs;j++){
   const a=j/ribs*PI*2
   bm(localPoint(inner*.4,a,-.11),localPoint(R*.98,a,-.13),max(.032,R*.013),back)
  }
  const ringPts=[]
  for(let j=0;j<rimN;j++)ringPts.push(localPoint(R*.58,j/rimN*PI*2,-.11))
  for(let j=0;j<rimN;j+=2)bm(ringPts[j],ringPts[(j+2)%rimN],max(.026,R*.009),back)
  // Feed horn and tripod.
  const fu=cu+axis[0]*focus,fv=cv+axis[1]*focus,fh=cy+axis[2]*focus
  dr(fu,fv,fh-.42,.36,.62,C.dark,8,.12)
  bx(fu,fv,fh+.16,.5,.22,.5,C.red)
  for(const a of [PI*.25,PI*.75,PI*1.25,PI*1.75]){
   bm(localPoint(R*.78,a,.04),[fu,fv,fh-.12],max(.028,R*.009),C.steel)
  }
  dr(cu,cv,cy-.55,R*.24,.9,C.dark2,10,R*.17)
 }

 function commTower(S,u,v,height,scale=1){
  const {bx,dr,bm,sq}=local(S)
  const out=S.out
  bx(u,v,-2.8,3.2*scale,3.4*scale,3.2*scale,C.concrete2)
  const y0=.55*scale,segs=8,r0=.62*scale,r1=.28*scale
  for(let i=0;i<segs;i++){
   const a=i/segs,b=(i+1)/segs
   dr(u,v,y0+i*(height/segs),r0+(r1-r0)*a,height/segs,i%2?C.red:C.white,8,r0+(r1-r0)*b)
  }
  dr(u,v,y0+height,r1*1.1,.36*scale,C.dark,8,r1*.5)
  bm([u,v,y0+height+.36],[u,v,y0+height+1.8*scale],.065,C.steel)
  bx(u,v,y0+height+1.55*scale,.26,.34,.26,C.red)
  for(const f of [.33,.61,.84]){
   const y=y0+height*f,rr=r0+(r1-r0)*f
   dr(u,v,y,rr*2.55,.14*scale,C.dark,8,rr*2.55)
   for(const a of [0,PI*.5,PI,PI*1.5]){
    const du=cos(a)*rr*2.35,dv=sin(a)*rr*2.35
    bm([u+du,v+dv,y+.14],[u+du,v+dv,y+.82*scale],.05*scale,C.steel)
    bm([u-du,v-dv,y+.14],[u+du,v+dv,y+.14],.04*scale,C.grey2)
   }
  }
  for(let k=0;k<3;k++){
   const a=k*PI*2/3+PI/6,gu=u+cos(a)*4.35*scale,gv=v+sin(a)*4.35*scale
   bm([gu,gv,-.05],[u,v,y0+height*.57],.035*scale,C.dark)
   bx(gu,gv,-1.9,1.05*scale,2.25,1.05*scale,C.concrete2)
  }
  for(const a of [0,PI*2/3,PI*4/3]){
   const du=cos(a)*.9*scale,dv=sin(a)*.9*scale
   bx(u+du,v+dv,y0+height*.8,.2*scale,.85*scale,.52*scale,C.white)
  }
  dr(u+out*.85*scale,v,y0+height*.63,.36*scale,.78*scale,C.white,8,.22*scale)
  bx(u+out*.56*scale,v,.55*scale,.12,height*.8,.28,C.steel)
  return {y0,top:y0+height+1.8*scale}
 }

 function heroLaunch(S){
  const {bx,dr,bm,fc,sq,lb}=local(S)
  const {out}=S
  // Bury the circular hardstand into the roadside grade.
  dr(0,0,-2.85,13.6,3.2,C.concrete,24,13.2)
  dr(0,0,.35,6.4,.8,C.concrete2,20,6.1)
  // Steel launch table on four buried piers.
  for(const [u,v] of [[-3.55,-3.55],[3.55,-3.55],[-3.55,3.55],[3.55,3.55]]){
   bx(u,v,.35,1.55,2.1,1.55,C.concrete2)
   bx(u,v,2.3,1.15,1.05,1.15,C.steel)
  }
  dr(0,0,2.4,5.9,.65,C.steel,20,5.55)
  dr(0,0,3.03,4.5,.2,C.dark,20,4.1)
  // Dark flame opening and deflector edges.
  dr(0,0,1.15,3.4,.28,C.dark,20,3.1)
  for(const f of [-1,1])bx(0,f*7.4,.35,5.4,.52,2.6,C.concreteD)
  // Main three-stage rocket.
  const rY=5.0
  for(const [du,dv,rb,rt] of [[0,0,.92,.44],[1.28,0,.7,.36],[-1.28,0,.7,.36],[0,1.28,.7,.36],[0,-1.28,.7,.36]])
   dr(du,dv,3.02,rb,1.96,C.dark,10,rt)
  dr(0,0,rY,2.25,.9,C.dark2,16,2.25)
  dr(0,0,5.9,2.25,21.7,C.white,16,2.25)
  dr(0,0,6.0,2.28,.46,C.red,16,2.28)
  dr(0,0,27.6,2.15,.8,C.dark2,16,2.05)
  dr(0,0,28.4,2.0,10.6,C.white,16,1.98)
  dr(0,0,29.0,2.03,.22,C.red,16,2.03)
  dr(0,0,39.0,1.85,.6,C.dark2,16,1.68)
  dr(0,0,39.6,1.62,5.6,C.white2,16,1.62)
  dr(0,0,44.4,1.63,.36,C.red,16,1.63)
  dr(0,0,45.2,1.62,.72,C.grey2,16,2.04)
  dr(0,0,45.92,2.04,2.0,C.white,16,2.04)
  dr(0,0,47.0,2.06,.3,C.red,16,2.06)
  dr(0,0,47.92,2.04,3.6,C.white,16,1.55)
  dr(0,0,51.52,1.55,3.0,C.white,16,.78)
  dr(0,0,54.52,.78,2.2,C.white,16,.2)
  dr(0,0,56.72,.2,1.4,C.red,12,.03)
  bm([out*2.28,0,6.3],[out*2.28,0,45.0],.12,C.grey2)
  // Four strap-on boosters with dark bells and ochre noses.
  for(const a of [PI*.25,PI*.75,PI*1.25,PI*1.75]){
   const bu=cos(a)*3.25,bv=sin(a)*3.25
   dr(bu,bv,3.02,.62,1.96,C.dark,10,.35)
   dr(bu,bv,4.9,.78,.55,C.steel,12,.95)
   dr(bu,bv,5.45,.95,10.5,C.white,12,.95)
   dr(bu,bv,9.6,.97,.38,C.red,12,.97)
   dr(bu,bv,15.95,.97,.54,C.dark2,12,.95)
   dr(bu,bv,16.49,.95,2.55,C.ochre,12,.5)
   dr(bu,bv,19.04,.5,1.34,C.redD,12,.12)
   for(const y of [8.2,14.2])bm([cos(a)*2.18,sin(a)*2.18,y],[bu,bv,y],.15,C.dark2)
  }
  // Ochre-red and white truss launch tower.
  const tU=0,tV=9.5,topY=50.0,base=.8
  for(const [du,dv] of [[-2.7,-2.7],[2.7,-2.7],[-2.7,2.7],[2.7,2.7]])
   bx(tU+du,tV+dv,-2.8,1.7,3.75,1.7,C.concrete2)
  bx(tU,tV,base,1.15,topY-base,1.15,C.off)
  bx(tU+out*.62,tV,base+.4,.14,topY-base-1.2,.34,C.red)
  const cs=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const hw=y=>2.75-1.05*(y-base)/(topY-base)
  for(const c of cs)bm([tU+c[0]*2.75,tV+c[1]*2.75,base],[tU+c[0]*1.55,tV+c[1]*1.55,topY],.34,C.red)
  const bays=12
  for(let k=0;k<=bays;k++){
   const y=base+(topY-base)*k/bays,w=hw(y)
   for(let s=0;s<4;s++){
    const a=cs[s],b=cs[(s+1)%4]
    bm([tU+a[0]*w,tV+a[1]*w,y],[tU+b[0]*w,tV+b[1]*w,y],k===0||k===bays?.27:.19,k%3===0?C.red:C.white)
   }
   if(k<bays){
    const y2=base+(topY-base)*(k+1)/bays,w2=hw(y2)
    for(let s=0;s<4;s++){
     const a=cs[s],b=cs[(s+1)%4]
     bm([tU+a[0]*w,tV+a[1]*w,y],[tU+b[0]*w2,tV+b[1]*w2,y2],.125,(s+k)%2?C.white:C.red)
     bm([tU+b[0]*w,tV+b[1]*w,y],[tU+a[0]*w2,tV+a[1]*w2,y2],.105,(s+k)%2?C.red:C.white)
    }
   }
  }
  for(const y of [12,23,34,43.5]){
   const w=hw(y)+1.15
   bx(tU,tV,y,2*w,.26,2*w,C.white2)
   for(let s=0;s<4;s++){
    const a=cs[s],b=cs[(s+1)%4],yy=y+1.0
    bm([tU+a[0]*w,tV+a[1]*w,yy],[tU+b[0]*w,tV+b[1]*w,yy],.055,C.steel)
    bm([tU+a[0]*w,tV+a[1]*w,y+.26],[tU+a[0]*w,tV+a[1]*w,yy],.05,C.steel)
   }
  }
  // Umbilical service arms reaching toward the vehicle.
  for(const y of [13.5,24.5,35.5,45.5]){
   const v0=tV-hw(y)-.2,v1=2.72
   for(const u of [-.56,.56])bm([u,v0,y],[u,v1,y],.14,C.white)
   bm([-.56,v1,y],[.56,v1,y],.12,C.steel)
   bm([-.56,(v0+v1)*.5,y],[.56,(v0+v1)*.5,y],.09,C.steel)
   bx(0,v1-.2,y-.48,1.25,.96,.5,C.ochre)
   bm([0,v1-.4,y-.1],[0,2.28,y-.85],.075,C.dark)
  }
  bx(tU,tV,topY+.28,5.2,.28,5.2,C.white2)
  for(const [du,dv] of [[-2.25,-2.25],[2.25,-2.25],[-2.25,2.25],[2.25,2.25]])
   bx(tU+du,tV+dv,topY+.56,.2,.36,.2,C.red)
  let my=topY+.56
  for(let k=0;k<4;k++){
   dr(tU,tV,my,.3-k*.055,1.0,k%2?C.red:C.white,8,.24-k*.055)
   my+=1.0
  }
  bm([tU,tV,my],[tU,tV,my+3.0],.075,C.steel)
  bx(tU,tV,my+2.85,.24,.34,.24,C.red)
  // Truss trestle and service house.
  const dv0=12.2,dv1=23.0,deckTop=5.35
  for(const v of [13.2,17.3,21.4]){
   for(const u of [-1.55,1.55]){
    bx(u,v,-2.8,1.15,3.3,1.15,C.concrete2)
    bm([u,v,.5],[u,v,3.78],.27,C.red)
   }
   bm([-1.55,v,3.62],[1.55,v,3.62],.21,C.white)
   bm([-1.55,v,.85],[1.55,v,3.5],.12,C.white)
   bm([1.55,v,.85],[-1.55,v,3.5],.12,C.red)
  }
  for(const u of [-1.62,1.62]){
   bm([u,dv0,deckTop],[u,dv1,deckTop],.2,C.red)
   bm([u,dv0,3.85],[u,dv1,3.85],.18,C.white)
   for(let k=0;k<=6;k++){
    const v=dv0+(dv1-dv0)*k/6
    bm([u,v,3.85],[u,v,deckTop],.085,C.white)
    if(k<6){
     const v2=dv0+(dv1-dv0)*(k+1)/6
     bm([u,v,3.85],[u,v2,deckTop],.075,C.ochre)
    }
    bm([u,v,deckTop],[u,v,6.36],.05,C.steel)
   }
   bm([u,dv0,6.36],[u,dv1,6.36],.06,C.steel)
  }
  for(let k=0;k<4;k++){
   const v=dv0+(dv1-dv0)*(k+.5)/4
   bx(0,v,5.05,3.04,.2,(dv1-dv0)/4-.08,C.grey2)
  }
  bm([-.55,dv0,5.86],[-.55,dv1,5.86],.17,C.silver)
  bm([.45,dv0,5.72],[.45,dv1,5.72],.2,C.blue)
  for(const v of [15,18,21])bx(0,v,5.6,1.95,.12,.24,C.dark2)
  lb(0,23.75,-2.55,5.4,2.95,4.0,C.concrete)
  bx(0,23.75,.4,4.2,3.0,2.8,C.off)
  bx(0,23.75,.4,4.32,1.0,2.92,C.grey2)
  bx(0,23.75,3.4,4.55,.3,3.15,C.grey2)
  bx(out*2.13,23.75,.45,.16,2.05,.95,C.steel)
  bx(out*2.13,23.75,2.7,.16,.6,2.4,C.glass)
  dr(1.05,23.95,3.7,.34,.85,C.silver,8,.27)
  bx(-1.1,23.7,3.7,.9,.5,1.0,C.grey)
  bx(0,23.75,3.7,3.0,.35,.24,C.red)
  // Pad floodlight masts and perimeter guide lights.
  for(const [u,v,h] of [[-9.4,-9.4,15],[9.4,-9.4,15],[-9.4,9.4,13],[9.4,9.4,13]]){
   bx(u,v,.35,1.1,.5,1.1,C.concrete2)
   bm([u,v,.85],[u,v,h],.16,C.steel)
   bx(u,v,h-.2,.52,.36,2.15,C.dark2)
   bx(u+out*.3,v,h-.13,.16,.24,1.7,C.cream)
   bx(u,v,h+.16,.22,.16,.22,C.red)
  }
  for(let i=0;i<8;i++){
   const a=i*PI/4+PI/8,u=cos(a)*12.35,v=sin(a)*12.35
   bx(u,v,.35,.42,.16,.42,C.grey2)
   bx(u,v,.51,.25,.42,.25,C.yellow)
   bx(u,v,.93,.32,.12,.32,C.dark)
  }
 }

 function hangar(S,o){
  const {bx,dr,bm,fc,sq,lb}=local(S)
  const {out}=S
  const W=o.W,L=o.L,H=o.H,base=.35,top=base+H
  const wall=o.wall,trim=o.trim,accent=o.accent
  lb(0,0,-2.6,W+8,2.95,L+8,C.concrete)
  bx(0,0,base,W+.22,1.45,L+.22,C.grey2)
  bx(0,0,base+1.45,W,H-1.45,L,wall)
  const fu=out*(W/2)
  const doorW=min(o.doorW||16,L*.58)
  const doorH=min(o.doorH||8,H-3.0)
  const doorTop=.75+doorH
  // Big sliding door with slats, seam, hazard base and frame.
  bx(fu+out*.1,0,.75,.22,doorH,doorW,C.dark2)
  for(let y=.75+1.05;y<doorTop-.35;y+=1.05)bx(fu+out*.23,0,y,.15,.13,doorW-.5,C.grey)
  bx(fu+out*.25,0,.75,.17,doorH,.16,C.steel)
  const haz=max(6,floor(doorW/1.05))
  for(let k=0;k<haz;k++){
   const v=-doorW/2+.55+(doorW-1.1)*k/(haz-1)
   bx(fu+out*.26,v,.82,.1,.55,.5,k%2?C.yellow:C.dark2)
  }
  for(const v of [-doorW/2-.36,doorW/2+.36])bx(fu+out*.14,v,.5,.44,doorH+.9,.58,trim)
  bx(fu+out*.15,0,doorTop+.35,.46,.58,doorW+1.3,trim)
  bx(fu+out*.16,-doorW/2-.5,.55,.2,doorH+.7,.16,C.ochre)
  bx(fu+out*.16, doorW/2+.5,.55,.2,doorH+.7,.16,C.ochre)
  // Wall ribs and upper accent bands.
  const ribCount=Math.max(4,floor(L/4.8))
  for(let k=0;k<=ribCount;k++){
   const v=-L/2+1.2+(L-2.4)*k/ribCount
   if(abs(v)<doorW/2+.9)continue
   bx(fu+out*.09,v,base+1.45,.2,H-1.45,.42,trim)
  }
  bx(fu+out*.1,0,top-.62,.16,.32,L*.82,accent)
  bx(fu+out*.1,0,top-.91,.16,.16,L*.82,trim)
  // Side wall ribbon windows, plus an abstract facility sign above the door.
  const glassCols=[C.glass,C.glass2,C.glass3,C.glass4]
  const paneRow=(y,h,v0,v1,n,u)=>{
   const step=(v1-v0)/n
   for(let i=0;i<n;i++){
    const a=v0+i*step+.07,b=v0+(i+1)*step-.07
    sq([u,a,y],[u,b,y],[u,b,y+h],[u,a,y+h],glassCols[i%4])
   }
   bx(u+out*.03,(v0+v1)/2,y+h,.14,.1,v1-v0+.16,trim)
   bx(u+out*.03,(v0+v1)/2,y-.1,.14,.1,v1-v0+.16,trim)
  }
  const sideSpan=Math.max(0,Math.min(5.2,(L-doorW)/2-1.9))
  if(sideSpan>1.8){
   paneRow(top-3.0,.85,-L/2+1.8,-L/2+1.8+sideSpan,3,fu+out*.06)
   paneRow(top-3.0,.85,L/2-1.8-sideSpan,L/2-1.8,3,fu+out*.06)
  }
  const panelH=min(.85,top-1.05-doorTop)
  if(panelH>.34){
   const py=doorTop+.34,pw=min(doorW*.52,7.2),u=fu+out*.12
   sq([u,-pw/2,py],[u,pw/2,py],[u,pw/2,py+panelH],[u,-pw/2,py+panelH],C.dark2)
   for(let k=0;k<3;k++){
    const c=k===0?C.ochre:k===1?C.white:C.cream
    sq([u+out*.02,-pw*.36+k*pw*.24,py+.12],[u+out*.02,-pw*.36+k*pw*.24+pw*.16,py+.12],
       [u+out*.02,-pw*.36+k*pw*.24+pw*.16,py+panelH-.12],[u+out*.02,-pw*.36+k*pw*.24,py+panelH-.12],c)
   }
  }
  // End-wall strip windows.
  for(const sgn of [-1,1]){
   const v=sgn*(L/2+.06)
   for(let i=0;i<3;i++){
    const u0=-W*.31+i*W*.21,u1=u0+W*.15
    sq([u0,v,top-3.15],[u1,v,top-3.15],[u1,v,top-2.25],[u0,v,top-2.25],glassCols[(i+2)%4])
   }
  }
  // Roof treatment.
  const roofCol=o.roofCol||C.roof
  if(o.roof==='gable'){
   const O=1.0,rise=o.rise||2.3,eave=top
   fc([-W/2-O,-L/2-O,eave],[0,-L/2-O,eave+rise],[0,L/2+O,eave+rise],[-W/2-O,L/2+O,eave],tint(roofCol,1.02))
   fc([W/2+O,-L/2-O,eave],[0,-L/2-O,eave+rise],[0,L/2+O,eave+rise],[W/2+O,L/2+O,eave],tint(roofCol,.9))
   for(const u of [-(W/2+O),(W/2+O)])bx(u,0,eave-.22,.22,.34,L+2*O+ .16,C.grey2)
   bm([0,-L/2-O,eave+rise+.07],[0,L/2+O,eave+rise+.07],.17,trim)
   for(let k=0;k<=7;k++){
    const v=-L/2+1.9+(L-3.8)*k/7
    bm([-W/2-O,v,eave+.07],[0,v,eave+rise+.07],.075,C.steel)
    bm([W/2+O,v,eave+.07],[0,v,eave+rise+.07],.075,C.steel)
   }
   for(const v of [-L*.25,0,L*.25]){
    bx(0,v,eave+rise-.28,1.15,.7,1.9,C.grey)
    bx(0,v,eave+rise+.42,1.32,.16,2.08,C.dark2)
   }
  }else if(o.roof==='arch'){
   const O=1.1,rise=o.rise||3.0,eave=top,segs=6,half=W/2+O
   const ay=u=>eave+rise*sqrt(max(0,1-(u/half)**2))
   for(let k=0;k<segs;k++){
    const u0=-half+2*half*k/segs,u1=-half+2*half*(k+1)/segs
    fc([u0,-L/2-O,ay(u0)],[u1,-L/2-O,ay(u1)],[u1,L/2+O,ay(u1)],[u0,L/2+O,ay(u0)],tint(roofCol,k%2?.92:1.02))
    for(const vv of [-(L/2),L/2]){
     fc([u0,vv,eave],[u1,vv,eave],[u1,vv,ay(u1)],[u0,vv,ay(u0)],wall)
    }
   }
   for(let k=0;k<=5;k++){
    const v=-L/2+1.6+(L-3.2)*k/5
    for(let j=0;j<segs;j++){
     const u0=-half+2*half*j/segs,u1=-half+2*half*(j+1)/segs
     bm([u0,v,ay(u0)+.07],[u1,v,ay(u1)+.07],.085,C.steel)
    }
   }
   for(const u of [-half,half])bx(u,0,eave-.2,.2,.32,L+2*O,C.grey2)
   for(const v of [-L*.25,L*.25])dr(0,v,eave+rise*.78,.6,.95,C.silver,10,.42)
  }else{
   const O=.85,eave=top
   bx(0,0,eave,W+2*O,.36,L+2*O,C.grey2)
   for(const v of [-(L/2+O),(L/2+O)])bx(0,v,eave+.36,W+2*O,.58,.27,trim)
   for(const u of [-(W/2+O),(W/2+O)])bx(u,0,eave+.36,.27,.58,L+2*O,trim)
   for(let i=0;i<5;i++){
    const v=-L*.3+i*L*.15,a=v-.7,b=v+.7
    sq([-.95,a,eave+.4],[.95,a,eave+.4],[.95,b,eave+.4],[-.95,b,eave+.4],glassCols[i%4])
   }
   bx(0,-L*.27,eave+.4,2.1,.14,2.8,C.dark2)
   bx(0,L*.25,eave+.4,2.4,.9,2.6,C.grey)
   bx(0,L*.25,eave+1.3,2.56,.16,2.76,C.dark2)
   dr(2.4,L*.18,eave+.4,.55,1.3,C.silver,8,.35)
   // External high-bay portal frame on the road side.
   for(const v of [-L*.33,0,L*.33]){
    bx(out*(W/2+.65),v,base,.8,H+1.1,.8,C.steel)
   }
   bx(out*(W/2+.65),0,top+.35,.55,.72,L*.82,accent)
   bx(out*(W/2+.96),0,top+.1,1.1,.42,.8,C.dark2)
  }
  // Side annex with its own roof, door and vent.
  if(o.annex){
   const av=L/2+2.45,aw=W*.44
   bx(0,av,base,aw,4.0,4.9,C.off)
   bx(0,av,base+4.0,aw+.35,.3,5.25,C.grey2)
   bx(out*(aw/2+.08),av,.55,.15,2.05,.95,C.steel)
   const u=out*(aw/2+.07)
   for(let i=0;i<3;i++){
    const a=av-1.65+i*1.1,b=a+.82
    sq([u,a,2.35],[u,b,2.35],[u,b,3.12],[u,a,3.12],glassCols[i%4])
   }
   bx(out*(aw/2+.12),av,3.16,.13,.12,3.5,trim)
   bx(out*(aw/2+.12),av,2.2,.13,.12,3.5,trim)
   dr(.8,av+1.0,base+4.3,.36,.92,C.silver,8,.28)
   bx(-aw*.25,av,base+4.3,1.0,.45,.9,C.grey)
  }
  // Downpipes, utility boxes and apron corner lights.
  for(const v of [-L/2+.7,L/2-.7])bx(fu+out*.18,v,base,.2,H-.35,.2,C.grey2)
  bx(fu+out*.32,-doorW/2-1.55,.4,.55,1.35,1.25,C.steel)
  bx(fu+out*.42,-doorW/2-1.55,1.75,.15,.2,.8,C.ochre)
  bx(fu+out*.32,doorW/2+1.55,.4,.65,1.1,.9,C.grey)
  for(const [u,v] of [[-W/2-2.8,-L/2-2.8],[W/2+2.8,-L/2-2.8],[-W/2-2.8,L/2+2.8],[W/2+2.8,L/2+2.8]]){
   bx(u,v,.35,.36,.14,.36,C.grey2)
   bx(u,v,.49,.24,.34,.24,C.yellow)
   bx(u,v,.83,.32,.11,.32,C.dark)
  }
 }

 function controlCenter(S){
  const {bx,dr,bm,fc,sq,lb}=local(S)
  const {out}=S
  const W=13,L=24,H=7.2,base=.4,top=base+H
  lb(0,0,-2.6,22,3.0,32,C.concrete)
  bx(0,0,base,W+.18,1.3,L+.18,C.grey2)
  bx(0,0,base+1.3,W,H-1.3,L,C.white2)
  const glassCols=[C.glass,C.glass2,C.glass3,C.glass4,C.glass]
  const ribbon=(uFace,y0,h,vSpan,panes,uSpan=null)=>{
   const v0=uSpan?uSpan[0]:-vSpan/2,v1=uSpan?uSpan[1]:vSpan/2
   const step=(v1-v0)/panes,u=uFace+out*.07
   for(let i=0;i<panes;i++){
    const a=v0+i*step+.06,b=v0+(i+1)*step-.06
    sq([u,a,y0],[u,b,y0],[u,b,y0+h],[u,a,y0+h],glassCols[i%5])
   }
   for(const yy of [y0-.14,y0+h])bx(uFace+out*.12,(v0+v1)/2,yy,.16,.14,v1-v0+.28,C.white)
   for(let i=0;i<=panes;i++){
    const v=v0+i*step
    bx(uFace+out*.13,v,y0-.05,.18,h+.1,.12,C.white)
   }
  }
  const endRibbon=(vFace,y0,h,uSpan,panes)=>{
   const u0=-uSpan/2,u1=uSpan/2,step=(u1-u0)/panes,v=vFace
   for(let i=0;i<panes;i++){
    const a=u0+i*step+.06,b=u0+(i+1)*step-.06
    sq([a,v,y0],[b,v,y0],[b,v,y0+h],[a,v,y0+h],glassCols[(i+1)%5])
   }
   for(const yy of [y0-.14,y0+h])bx((u0+u1)/2,v,yy,uSpan+.28,.14,.16,C.white)
   for(let i=0;i<=panes;i++)bx(u0+i*step,v,y0-.05,.12,h+.1,.18,C.white)
  }
  // Two long ribbon-window floors on the road-facing facade and both ends.
  ribbon(out*(W/2),2.15,1.55,L*.82,10)
  ribbon(out*(W/2),4.7,1.4,L*.82,10)
  for(const sgn of [-1,1])endRibbon(sgn*(L/2+.06),2.15,1.55,W*.62,5)
  for(const sgn of [-1,1])endRibbon(sgn*(L/2+.06),4.7,1.4,W*.62,5)
  // Upper control room setback.
  const uC=-out*1.15,wU=W*.72,lU=L*.62,yU=top
  bx(uC,0,yU,wU,3.4,lU,C.off)
  const uFace=uC+out*(wU/2)
  ribbon(uFace,yU+.75,1.45,lU*.86,8)
  endRibbon(lU/2+.06,yU+.75,1.45,wU*.68,4)
  endRibbon(-lU/2-.06,yU+.75,1.45,wU*.68,4)
  bx(uC,0,yU+3.4,wU+1.8,.42,lU+1.8,C.grey2)
  bx(uC,0,yU-.18,wU+.28,.2,lU+.28,C.ochre)
  // Entrance canopy and glass doors.
  const canopyU=out*(W/2+1.45)
  bx(canopyU,0,2.18,3.1,.24,7.2,C.white2)
  bx(canopyU+out*.12,0,2.02,.15,.15,7.35,C.ochre)
  for(const v of [-3.0,3.0]){
   bx(out*(W/2+2.72),v,base,.36,1.85,.36,C.white)
   bx(out*(W/2+2.72),v,base+1.48,.4,.36,.4,C.ochre)
  }
  bx(out*(W/2+.12),0,base,.2,2.15,3.4,C.glass)
  bx(out*(W/2+.2),0,base,.16,2.15,.16,C.white)
  bx(out*(W/2+.22),0,base+.15,.13,2.0,3.15,C.glass2)
  for(const v of [-1.7,1.7])bx(out*(W/2+.16),v,base,.28,2.2,.28,C.steel)
  bx(out*(W/2+.16),0,base+2.16,.3,.25,3.9,C.white)
  // Roof equipment, antenna mast and beacon.
  const roofY=yU+3.82
  bx(uC+out*2.2,7.0,roofY,2.0,1.05,2.4,C.grey)
  bx(uC+out*2.2,7.0,roofY+1.05,2.16,.14,2.56,C.dark2)
  bx(uC-out*2.3,-6.8,roofY,1.5,.85,1.8,C.grey)
  dr(uC+1.0,-6.6,roofY,.38,1.35,C.silver,8,.28)
  bm([uC-3.2,-6.0,roofY],[uC-3.2,-6.0,roofY+4.6],.09,C.steel)
  bx(uC-3.2,-6.0,roofY+4.6,.26,.32,.26,C.red)
  bm([uC-2.8,6.4,roofY],[uC-2.8,6.4,roofY+2.8],.12,C.steel)
  dish(S,{u:uC-2.8,v:6.4,y:roofY+2.7,R:1.45,seg:12,rings:2,focus:1.25,axis:[out*.25,.1,.96],front:C.white2,rim:C.ochre,back:C.grey2})
  // Exterior vents and service lights.
  for(const v of [-L*.36,L*.36]){
   bx(out*(W/2+.09),v,top-.35,.2,.22,1.2,C.dark2)
   bx(out*(W/2+.24),v,top-.16,.14,.14,1.0,C.cream)
  }
  bx(out*(W/2+.1),-L*.36,base,.18,.5,1.3,C.steel)
  bx(out*(W/2+.1), L*.36,base,.18,.5,.85,C.grey2)
  // Red-white communications tower on the back corner of the compound.
  commTower(S,-out*7.0,-10.4,26,1)
  for(const [u,v] of [[-9.2,-13.0],[9.2,-13.0],[-9.2,13.0],[9.2,13.0]]){
   bx(u,v,.4,.36,.14,.36,C.grey2)
   bx(u,v,.54,.24,.34,.24,C.yellow)
   bx(u,v,.88,.32,.11,.32,C.dark)
  }
 }

 function cryoFarm(S){
  const {bx,dr,bm,fc,sq,lb}=local(S)
  const {out}=S
  const glassColsCryo=[C.glass,C.glass2,C.glass3]
  lb(0,0,-2.6,17,3.0,28,C.concrete)
  const verticalTank=(u,v,r,h)=>{
   dr(u,v,-2.8,r+.95,3.35,C.concrete2,16,r+.68)
   dr(u,v,.55,r+.32,.72,C.grey2,14,r+.26)
   dr(u,v,1.27,r,h,C.white,14,r)
   dr(u,v,1.27+h*.18,r+.045,.36,C.blue,14,r+.045)
   dr(u,v,1.27+h*.72,r+.045,.3,C.ochre,14,r+.045)
   dr(u,v,1.27+h,r,h*.16,C.white,14,r*.72)
   dr(u,v,1.27+h+h*.16,r*.72,h*.11,C.white,14,r*.26)
   dr(u,v,1.27+h+h*.27,r*.26,.34,C.grey,14,r*.11)
   bm([u,v,1.27+h+h*.27+.34],[u,v,1.27+h+h*.27+1.35],.15,C.silver)
   // Ladder and rails on the road-facing side.
   const lu=u+out*(r+.18)
   for(const dv of [-.34,.34])bm([lu,v+dv,1.4],[lu,v+dv,1.27+h],.055,C.steel)
   for(let k=0;k<8;k++)bm([lu,v-.34,1.65+k*(h-1.0)/8],[lu,v+.34,1.65+k*(h-1.0)/8],.04,C.grey2)
   // Nozzle/pipe at the tank base.
   bm([u+out*r*.55,v,1.9],[u+out*(r+.8),v,1.9],.17,C.silver)
   bx(u+out*(r+.55),v,1.65,.4,.52,.46,C.red)
  }
  verticalTank(-out*1.2,-7.4,3.1,11.2)
  verticalTank(-out*1.4,-.2,2.65,13.0)
  // Spherical cryogenic tank on four legs.
  const su=-out*.8,sv=7.1,R=3.9,y0=2.55
  dr(su,sv,-2.8,R+.9,3.35,C.concrete2,16,R+.55)
  for(const [du,dv] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const lu=su+du*R*.52,lv=sv+dv*R*.52
   bm([lu,lv,.5],[lu,lv,y0],.3,C.steel)
   bx(lu,lv,.45,.75,.35,.75,C.grey2)
  }
  const rr=[.5,.85,1,.85,.5],rt=[.85,1,.85,.5,.15]
  for(let i=0;i<5;i++){
   dr(su,sv,y0+i*R*.4,rr[i]*R,R*.4,C.white,16,rt[i]*R)
  }
  dr(su,sv,y0+R*.62,R+.07,R*.14,C.blue,16,R+.02)
  dr(su,sv,y0+R*2-.05,R*.15,.35,C.grey,10,R*.08)
  bm([su,sv,y0+R*2+.3],[su,sv,y0+R*2+1.5],.16,C.silver)
  bx(su+out*R*.55,sv,y0+R*.4,.35,.8,.65,C.red)
  // Cryogenic pipe rack along the road-facing side of the apron.
  const rackU=out*5.1,rv0=-11.6,rv1=11.7
  for(const v of [-9,-4.5,0,4.5,9]){
   for(const du of [-.78,.78]){
    bx(rackU+du,v,-1.5,.62,2.5,.62,C.concrete2)
    bm([rackU+du,v,.9],[rackU+du,v,4.05],.19,C.steel)
   }
   bm([rackU-.9,v,3.88],[rackU+.9,v,3.88],.18,C.steel)
   bm([rackU-.78,v,.95],[rackU+.78,v,3.5],.09,C.grey2)
  }
  bm([rackU-.5,rv0,2.72],[rackU-.5,rv1,2.72],.18,C.silver)
  bm([rackU,rv0,3.28],[rackU,rv1,3.28],.21,C.blue)
  bm([rackU+.5,rv0,3.78],[rackU+.5,rv1,3.78],.16,C.white)
  for(const v of [-9,-4.5,0,4.5,9]){
   bx(rackU,v,2.8,1.85,.15,.35,C.dark2)
   bx(rackU,v,3.15,.4,.4,.32,C.ochre)
  }
  // Branch pipes from tanks into the rack.
  for(const [u,v] of [[-out*1.2,-7.4],[-out*1.4,-.2],[su,sv]]){
   bm([u+out*2.2,v,2.72],[rackU-.5,v,2.72],.16,C.silver)
   bx((u+out*2.2+rackU-.5)/2,v,2.48,.42,.5,.42,C.red)
  }
  // Pump/control house at the end of the rack.
  const hv=12.0,hu=-out*.7
  bx(hu,hv,.4,4.4,2.9,2.7,C.off)
  bx(hu,hv,3.3,4.8,.25,3.1,C.grey2)
  bx(hu+out*2.25,hv,.55,.14,2.05,.9,C.steel)
  const huFace=hu+out*2.26
  for(let i=0;i<3;i++){
   const a=hv-1.05+i*.72,b=a+.52
   sq([huFace,a,1.85],[huFace,b,1.85],[huFace,b,2.52],[huFace,a,2.52],glassColsCryo[i%3])
  }
  dr(hu-.9,hv+.7,3.55,.38,.85,C.silver,8,.28)
  bx(hu+.9,hv-.6,3.55,.9,.55,.8,C.grey)
  // Vent stack.
  const vu=-out*4.6,vv=-10.9
  bx(vu,vv,-1.5,1.4,2.0,1.4,C.concrete2)
  dr(vu,vv,.5,.48,6.2,C.white,10,.34)
  dr(vu,vv,3.0,.52,.34,C.red,10,.5)
  dr(vu,vv,6.7,.38,.6,C.grey2,10,.55)
  // Small pump skid beside the manifold.
  bx(rackU-1.8,11.4,.4,1.3,.9,1.6,C.grey)
  dr(rackU-1.8,11.4,1.02,.38,.75,C.dark2,8,.28)
  bm([rackU-1.8,11.4,1.25],[rackU-1.1,11.4,1.25],.13,C.red)
  // Apron edge lights.
  for(const [u,v] of [[-7.6,-12.8],[7.6,-12.8],[-7.6,12.8],[7.6,12.8]]){
   bx(u,v,.4,.36,.14,.36,C.grey2)
   bx(u,v,.54,.24,.34,.24,C.yellow)
   bx(u,v,.88,.32,.11,.32,C.dark)
  }
 }

 function radarSite(S){
  const {bx,dr,bm,fc,sq,lb}=local(S)
  const {out}=S
  lb(0,0,-2.7,18,3.05,18,C.concrete)
  bx(0,0,.35,10.5,1.15,10.5,C.concrete2)
  // Lattice pedestal.
  const cs=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(const c of cs)bm([c[0]*1.85,c[1]*1.85,.35],[c[0]*1.12,c[1]*1.12,7.35],.25,C.steel)
  for(const y of [2.4,4.5,6.3]){
   const w=1.85-(1.85-1.12)*(y-.35)/7.0
   for(let s=0;s<4;s++){
    const a=cs[s],b=cs[(s+1)%4]
    bm([a[0]*w,a[1]*w,y],[b[0]*w,b[1]*w,y],.13,C.grey2)
    bm([a[0]*w,a[1]*w,y],[b[0]*w,b[1]*w,Math.min(7.2,y+2.0)],.08,C.steel)
   }
  }
  dr(0,0,7.35,2.15,.65,C.steel,12,1.95)
  bx(0,0,8.0,1.3,.75,2.6,C.dark2)
  // Equipment shelter and a small secondary dish.
  const shU=-out*3.2,shV=5.7
  bx(shU,shV,.35,4.4,3.5,5.4,C.off)
  bx(shU,shV,3.85,4.75,.3,5.75,C.grey2)
  bx(shU,shV,.35,4.5,.8,5.5,C.grey2)
  bx(shU+out*2.25,shV,.55,.14,2.2,1.0,C.steel)
  const sf=shU+out*2.26
  for(let i=0;i<3;i++){
   const a=shV-1.55+i*.95,b=a+.72
   sq([sf,a,2.15],[sf,b,2.15],[sf,b,2.92],[sf,a,2.92],[C.glass,C.glass2,C.glass3][i])
  }
  bx(shU+out*2.28,shV,2.98,.14,.12,3.2,C.white)
  bx(shU+out*2.28,shV,2.02,.14,.12,3.2,C.white)
  dr(shU-.8,shV+1.1,4.15,.42,.9,C.silver,8,.28)
  bx(shU+.8,shV-1.1,4.15,1.1,.5,.9,C.grey)
  bm([shU-1.4,shV-1.8,4.15],[shU-1.4,shV-1.8,7.4],.08,C.steel)
  bx(shU-1.4,shV-1.8,7.4,.22,.3,.22,C.red)
  dish(S,{u:shU-1.4,v:shV-1.8,y:6.4,R:.95,seg:10,rings:2,focus:.8,axis:[out*.4,.1,.95],front:C.white2,rim:C.ochre,back:C.grey2})
  // Main dish.
  dish(S,{u:0,v:0,y:10.3,R:7.4,seg:24,rings:4,focus:5.1,axis:[out*.42,.12,.9],front:C.white,rim:C.ochre,back:C.grey})
  bm([0,0,8.6],[0,0,11.2],.28,C.steel)
  // Ladder and beacon on pedestal.
  for(const du of [-.35,.35])bm([1.4+du,0,.35],[1.4+du,0,7.6],.055,C.steel)
  for(let k=0;k<8;k++)bm([1.05,0,1.0+k*.78],[1.75,0,1.0+k*.78],.04,C.grey2)
  bx(1.55,0,7.6,.26,.28,.26,C.red)
  for(const [u,v] of [[-8.0,-8.0],[8.0,-8.0],[-8.0,8.0],[8.0,8.0]]){
   bx(u,v,.35,.36,.14,.36,C.grey2)
   bx(u,v,.49,.24,.34,.24,C.yellow)
   bx(u,v,.83,.32,.11,.32,C.dark)
  }
 }

 function towerSite(S){
  const {bx,dr,bm,sq,lb}=local(S)
  const {out}=S
  lb(0,0,-2.6,10.5,3.0,13.0,C.concrete)
  commTower(S,0,0,28,1)
  const hv=5.15,hu=0
  bx(hu,hv,.4,4.3,3.0,3.4,C.off)
  bx(hu,hv,.4,4.55,.95,3.65,C.grey2)
  bx(hu,hv,3.4,4.7,.3,3.8,C.grey2)
  bx(out*2.17,hv,.55,.15,2.15,1.0,C.steel)
  const f=out*2.18
  for(let i=0;i<3;i++){
   const a=hv-1.3+i*.82,b=a+.62
   sq([f,a,2.24],[f,b,2.24],[f,b,2.95],[f,a,2.95],[C.glass,C.glass2,C.glass3][i])
  }
  bx(out*2.2,hv,3.0,.14,.12,3.0,C.white)
  bx(out*2.2,hv,2.1,.14,.12,3.0,C.white)
  dr(.8,hv+.8,3.7,.38,.85,C.silver,8,.27)
  bx(-.8,hv-.8,3.7,.95,.45,.85,C.grey)
  for(const [u,v] of [[-4.2,-5.4],[4.2,-5.4],[-4.2,5.4],[4.2,5.4]]){
   bx(u,v,.4,.36,.14,.36,C.grey2)
   bx(u,v,.54,.24,.34,.24,C.yellow)
   bx(u,v,.88,.32,.11,.32,C.dark)
  }
 }

 // Place large facilities at relative stations with broad fallback windows.
 const heroFr=[.045,.06,.032,.078,.10]
 const heroSite=place(heroFr,[1,-1],28,66,heroLaunch)
 const primarySide=heroSite?heroSite.side:1
 const altSide=-primarySide
 place([.175,.20,.15,.225,.125], [altSide,primarySide],27,18, S=>hangar(S,{
  W:20,L:30,H:11.2,wall:C.white2,trim:C.white,accent:C.ochre,roof:'gable',rise:2.3,
  doorW:16.8,doorH:8.2,annex:true,roofCol:C.roof
 }))
 place([.30,.335,.275,.365,.395], [primarySide,altSide],25,42, S=>controlCenter(S))
 place([.43,.465,.405,.495,.525], [altSide,primarySide],20,21, S=>cryoFarm(S))
 place([.565,.60,.535,.625,.655], [primarySide,altSide],17,22, S=>radarSite(S))
 place([.69,.725,.66,.755,.785], [altSide,primarySide],28,23, S=>hangar(S,{
  W:25,L:27,H:16.2,wall:C.off,trim:C.grey,accent:C.red,roof:'flat',
  doorW:15.2,doorH:11.6,annex:true,roofCol:C.roof2
 }))
 place([.825,.86,.80,.895,.915], [primarySide,altSide],24,17, S=>hangar(S,{
  W:17,L:26,H:9.6,wall:C.white,trim:C.cream,accent:C.blue,roof:'arch',rise:2.8,
  doorW:12.4,doorH:6.8,annex:true,roofCol:C.roof2
 }))
 place([.925,.95,.905], [altSide,primarySide],9,34, S=>towerSite(S))

 // A second launch complex across the field is visible in full from the
 // starting grid. The first launch pad then passes close on the right.
 for(const [s,dist,lat] of [[-42,242,41],[0,260,62]]){
  const S=site(s,-1,lat,32,66,dist)
  if(!S)continue
  used.push({x:S.p.x,z:S.p.z,r:32})
  const {dr,bx}=S.loc()
  dr(0,0,-S.ground-3,37,S.ground+3,C.concrete2,20,32)
  bx(0,0,-.21,44,.25,53,C.concrete)
  heroLaunch(S)
 }
 // A mix of flight operations buildings, tank farms, telemetry dishes
 // and low solar arrays fills the stretches between the main complexes.
 for(let j=0,s=21;s<t.len;s+=49+5*sin(j*19),j++){
  const f=j%5===1||j%5===4?-1:1
  const S=site(s,f,33+7*(j%4),16,20)
  if(!S)continue
  used.push({x:S.p.x,z:S.p.z,r:16})
  const {bx,dr,bm,fc}=S.loc(),out=S.out
  const kind=(j*11+3)%8
  bx(0,0,-8.35,16.2,8.64,22.2,C.concrete2)
  bx(0,0,.25,16.3,.26,22.25,C.concrete)
  if(kind<3){
   const h=6.8+(j%3)*2.78
   bx(0,0,.51,13,h,19.5,C.white2)
   bx(0,0,h+.48,13.6,.54,20.2,C.steel)
   bx(0,0,1,13.2,1.04,19.64,C.grey)
   for(let k=0;k<=j%3;k++){
    const y=h-1.88-2.77*k
    bx(0,0,y,13.25,1.59,19.74,C.glass)
    for(let z=-9;z<=9;z+=3)bx(6.66*out,z,y,.16,1.58,.19,C.off)
   }
   bx(out*6.8,-7.6,.54,.26,h,1.53,j%2?C.blue:C.red)
   bx(out*6.8,2,2.87,1.9,.21,4,C.steel)
   bx(out*6.6,2,.51,.26,2.37,3,C.glass2)
   for(const z of [-6,-3,5])bx(1,z,h+1.01,2,1.16,2,C.grey)
   if(j%4===0)dr(-3,6,h+1.02,.081,6.97,C.red,6)
  }else if(kind===3||kind===7){
   for(const v of [-6,0,6]){
    const h=6.8+1.4*(j%3)
    dr(-1,v,.48,2.6,h,C.white,14)
    dr(-1,v,h+.48,2.61,.78,C.off,14,1.9)
    dr(-1,v,h+1.26,1.9,.41,C.white,14,.36)
    dr(-1,v,h-1.4,2.62,.55,j%2?C.red:C.blue,14)
    bm([2.1,v,.75],[2.1,v,h+.04],.135,C.steel)
   }
   bm([2.1,-8,1],[2.1,8,1],.26,C.grey2)
  }else if(kind===4){
   dr(0,0,.38,3.8,1.24,C.off)
   dr(0,0,1.62,1.5,6.65,C.steel,10,.94)
   dish(S,{R:6.84,y:9.33,axis:[out*.72,-.53,.48],seg:15,rings:3})
  }else{
   for(const u of [-5,0,5])for(const v of [-7,-2,3,8]){
    bx(u,v,.45,.24,1.86,.34,C.steel)
    fc([u-2.22,v-2.35,1.51],[u+2.22,v-2.35,1.51],[u+2.22,v+2.35,2.91],[u-2.22,v+2.35,2.91],C.glass2)
    bm([u-2.23,v-2.35,1.54],[u+2.23,v-2.35,1.54],.067,C.silver)
   }
  }
 }
 // Roadside guide bollards, kept outside the carriageway and checked one by one.
 const guideFractions=[.025,.075,.12,.155,.245,.285,.375,.42,.475,.515,.635,.68,.765,.805,.87,.975]
 for(const [k,f] of guideFractions.entries()){
  const s=t.len*f,pref=k%2?1:-1
  for(const side of [pref,-pref]){
   const road=t.at(s,0),p=t.at(s,side*13.3)
   if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isFinite(road.y))continue
   const ground=road.y-1.2
   if(!clear(p.x,p.z,.55,ground-1.2,ground+2.2))continue
   block(p.x,ground-.9,p.z,.34,1.3,.34,C.steel,p.yaw)
   block(p.x,ground+.4,p.z,.26,.34,.26,C.yellow,p.yaw)
   block(p.x,ground+.74,p.z,.34,.14,.34,C.dark,p.yaw)
   break
  }
 }
}
