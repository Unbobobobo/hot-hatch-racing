import * as THREE from 'three'

// All scenery is static. Bake the sun, ambient color and facet shading once so
// the GPU only has to fog the colored triangles in the visible map cells.
export function makeProps(scene, seed=47, theme="sun", mobile=false) {
  let state = seed >>> 0
  const rand = () => ((state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 4294967296)
  const rnd = (a,b) => a+(b-a)*rand()
  const pick = list => list[Math.floor(rand()*list.length)]
  const {sin,cos,PI,hypot} = Math, TAU = PI*2
  const palette = new Map(), cells = new Map()
  const rgb = hex => {
    if (typeof hex !== 'string') return hex
    let color=palette.get(hex)
    if(!color) { const c = new THREE.Color(hex); color=[c.r,c.g,c.b]; palette.set(hex,color) }
    return color
  }
  const tint = (c,t) => rgb(c).map(k=>k*t)
  const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t)
  const add = ([x,y,z],dx,dy,dz) => [x+dx,y+dy,z+dz]
  const newBuffer = () => ({p:[],c:[],i:[]})
  let geo,shadowGeo,originX,originY,originZ,C,S,sz,variant
  const loc = ([x,y,z])=>[originX+sz*(x*C+z*S),originY+sz*y,originZ+sz*(z*C-x*S)]
  function draw(out, color, points, lighting=1) {
    const p=out.p, b=p.length/3
    for(const v of points) p.push(...loc(v))
    if (color) {
      const k=b*3, ax=p[k+3]-p[k], ay=p[k+4]-p[k+1], az=p[k+5]-p[k+2]
      const bx=p[k+6]-p[k], by=p[k+7]-p[k+1], bz=p[k+8]-p[k+2]
      const nx=ay*bz-az*by, ny=az*bx-ax*bz,nz=ax*by-ay*bx
      const inv=1/(hypot(nx,ny,nz)||1)
      const light = Math.max(0, (-.48*nx+.8*ny-.36*nz)*inv)
      const sky = ny*inv
      const [r,g,blue]=rgb(color)
      const a = lighting*255, o = .64 + .54*light + .087*sky
      const rr = Math.min(255,Math.round(r*a*o))
      const gg = Math.min(255,Math.round(g*a*(o+.036-.065*light)))
      const bb = Math.min(255,Math.round(blue*a*(o+.13-.21*light)))
      for(let i=0;i<points.length;i++) out.c.push(rr,gg,bb)
    }
    for(let i=2;i<points.length;i++) out.i.push(b,b+i-1,b+i)
  }
  const f=(col,...points)=>draw(geo,col,points)
  function shadow(x,z,rx,rz,n=10,y=.045) {
    const pts=[]
    for(let i=0;i<n;i++) { const a=TAU*i/n; pts.push([x+rx*sin(a),y,z+rz*cos(a)]) }
    draw(shadowGeo,null,pts)
  }
  function cube(x,y,z,w,h,d,col) {
    const L=x-w/2,R=x+w/2,F=z+d/2,B=z-d/2,H=y+h/2,G=y-h/2
    const a=[L,G,F],b=[R,G,F],c=[R,H,F],e=[L,H,F],
          aa=[L,G,B],bb=[R,G,B],cc=[R,H,B],ee=[L,H,B]
    f(col,a,b,c,e); f(col,bb,aa,ee,cc)
    f(col,b,bb,cc,c); f(col,aa,a,e,ee)
    f(col,e,c,cc,ee); f(col,aa,bb,b,a)
  }
  // A vertical rectangular plane. dir = 0, 1, 2, 3 means +z, +x, -z, -x.
  function panel(x,y,z,w,h,col,dir=0) {
    const dx=([1,0,-1,0][dir])*w/2, dz=([0,-1,0,1][dir])*w/2
    f(col,[x-dx,y-h/2,z-dz],[x+dx,y-h/2,z+dz],[x+dx,y+h/2,z+dz],[x-dx,y+h/2,z-dz])
  }
  function ring(x,y,z,rx,rz,n=8,angle=0,jiggle=0) {
    const arr=[]
    for (let i=0;i<n;i++) {
      const a=angle+i*TAU/n, j=1+(jiggle?rnd(-jiggle,jiggle):0)
      arr.push([x+rx*sin(a)*j,y,z+rz*cos(a)*j])
    }
    return arr
  }
  function wall(lo,hi,col,rough=0) {
    for(let i=0;i<lo.length;i++) {
      const j=(i+1)%lo.length, c=typeof col==='function'?col(i):col
      draw(geo,c,[lo[i],lo[j],hi[j],hi[i]],rough?rnd(1-rough,1+rough):1)
    }
  }
  function cone(x,y,z,r1,r2,h,col,n=8,cap=true) {
    const bottom = ring(x,y,z,r1,r1,n), top = ring(x,y+h,z,r2,r2,n)
    wall(bottom,top,col)
    if(cap && r2>0) draw(geo,col,top)
  }
  function rod(a,b,r,col,n=5,rEnd=r) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2], len=hypot(dx,dy,dz)||1
    let h=hypot(dx,dz), xx=h?dz/h:1, xz=h?-dx/h:0
    const zx=-dy*xz/len, zy=(dx*xz-dz*xx)/len, zz=dy*xx/len
    const lo=[],hi=[]
    for(let i=0;i<n;i++) {
      const t=TAU*i/n, u=sin(t),v=cos(t), x=xx*u+zx*v,y=zy*v,z=xz*u+zz*v
      lo.push(add(a,x*r,y*r,z*r)); hi.push(add(b,x*rEnd,y*rEnd,z*rEnd))
    }
    wall(lo,hi,col)
  }
  function lump(x,y,z,w,h,d,col,n=7,rough=.18) {
    let r1=ring(x,y-h*.75,z,w*.56,d*.57,n,0,rough)
    let r2=ring(x,y-h*.11,z,w,d,n,.13,rough)
    let r3=ring(x+w*.08,y+h*.58,z,w*.76,d*.76,n,.23,rough)
    const top=[x+w*.19,y+h,z-d*.12]
    wall(r1,r2,tint(col,.74),.1); wall(r2,r3,col,.13)
    for(let k=0;k<n;k++) f(tint(col,rnd(1.06,1.22)),r3[k],r3[(k+1)%n],top)
    draw(geo,tint(col,.67),r1.reverse())
  }
  function palm() {
    const h=rnd(6.4,8.9), lean=rnd(.42,1.65), bend=rnd(-.65,.45)
    const stem=t=>[lean*(1-(1-t)**2)+bend*sin(t*PI),t*h,sin(PI*t*.84)*.34]
    let last=ring(0,-.54,0,.38,.38,7)
    for(let i=1;i<=11;i++){
      const t=i/11,[x,y,z]=stem(t)
      const r=.128+.135*(1-t)**2+(i===11?.1:0)
      const next=ring(x,y,z,r,r,7)
      wall(last,next,i<2?'#95654a':i===11?'#876442':i%2?'#c39164':'#d09d6c',.045)
      last=next
    }
    const head=stem(1)
    const phase=rnd(-.25,.25)
    for(let i=0;i<12;i++) {
      const high=i>=7, k=high?i-7:i
      const a=phase+TAU*(k+(high?.4:0))/(high?5:7)+rnd(-.14,.14)
      const length=high?rnd(2.4,3.65):rnd(3.15,4.25)
      const rise=high?rnd(1.5,2.5):rnd(.84,1.35)
      const fall=high?rnd(-.1,.9):rnd(-2.15,-.86)
      const spread=rnd(.49,.735),twist=rnd(-.4,.4)
      const dx=sin(a),dz=cos(a), leaf=high?pick(['#99ad54','#7e944d','#919f49']):pick(['#4e733d','#397457','#75933d','#4c7543'])
      const q=(t,side=0,amt=1)=>{
        const width=spread*side*amt*(Math.max(0,sin(PI*t))**.68)
        const along=length*t, off=width+twist*t*t
        return add(head,dx*along+dz*off,rise*4*t*(1-t)+fall*t-0.57*Math.abs(width),dz*along-dx*off)
      }
      for(let k=0;k<5;k++){
        const a=k/5,b=(k+1)/5
        for(const side of [-1,1]){
          const edgeStart=q(a,side,.61),edgeEnd=q(b,side,.61)
          const tip=q(a+.172,side,1.18)
          let pts=[q(a),q(b),edgeEnd,tip,edgeStart]
          if(side===-1)pts.reverse()
          draw(geo,leaf,pts,(side<0?.87:1.08)*(.97+.07*k))
        }
      }
    }
    for(let i=0;i<3;i++) {
      const [x,y,z]=add(head,.27*sin(i*2.1),-.17-i*.09,.27*cos(i*2.1))
      lump(x,y,z,.17,.22,.17,'#986338',4,.05)
    }
    shadow(.2,0,.9,.66); shadow(.06,.08,.42,.36)
  }
  function pine(){
    const h=rnd(6.4,11.4),r=rnd(1.1,1.88)
    const col=pick(theme==='storm'?['#254136','#384d42','#3c5344','#475445']:theme==='cliff'?['#334d39','#344b3f','#455942','#46573e','#2e4236']:['#436445','#577646','#46623f','#456248'])
    if(mobile){
      // Silhouette-preserving distant foliage without individual needles.
      cone(0,-.6,0,.16,.08,h*.53,'#675340',4,false)
      for(let i=0;i<4;i++){
       const y=h*(.16+i*.175),R=r*(1-i*.18)
       cone(.06*i,y,0,R,.09,h*(.41-i*.025),tint(col,.79+i*.084),6,false)
      }
      shadow(0,.1,r*1.23,r*.89,6)
      return
    }
    cone(0,-.6,0,.17,.079,h*.62,'#655546',6,false)
    const bend=rnd(-.31,.31)
    for(let i=0;i<7;i++){
      const t=i/7,y=h*(.15+.75*t),R=(1-t*.87)*r
      const r1=ring(bend*t,y,0,R,R*.95,9,i*.87,.25),r2=ring(bend*(t+.2),y+h*(.132-.042*t),0,R*.48,R*.51,9,i*.87+.17,.18)
      for(let j=0;j<9;j++){
       r1[j][1]+=rnd(-.24,.26)
       const a=r1[j],b=r1[(j+1)%9],c=r2[j],d=r2[(j+1)%9],p=add(mix(a,b,.5),0,h*.05,0)
       draw(geo,col,[a,p,c],rnd(.73,1.2));draw(geo,col,[b,d,c,p],rnd(.72,1.2))
       draw(geo,col,[c,d,[bend*(t+.22),y+(i===6?.21:.249)*h,0]],rnd(.8,1.26))
      }
    }
    shadow(0,.12,r*1.2,r*.87)
  }
  function grass(){
    for(let i=0;i<17;i++){
     const s=rnd(-.76,.76),z=rnd(-.75,.75),x=rnd(-.24,.24),h=rnd(.12,.64),v=pick(['#747849','#818450','#69784b','#a19f62','#afa572'])
     f(v,[s-.048,0,z],[s+.055,0,z+.054],[s+x,h,z+.21])
    }
  }
  function mast(){
    cone(0,0,0,.127,.071,8.7,'#747c81',7)
    rod([0,8,0],[1.8,8.67,0],.075,'#666f73',5)
    rod([0,8.6,0],[2.37,8.67,0],.071,'#858b91',5)
    cube(2.48,8.64,0,1.2,.135,.44,'#51595c');cube(2.48,8.565,0,1.01,.065,.39,'#f5edd4')
  }
  function bush(){
    const c=pick(theme==='storm'?['#415344','#4d5841','#506348']:['#708346','#627641','#78914c','#405e3a','#627743'])
    lump(0,.46,0,1.04,.69,.78,c,7)
    lump(.79,.29,.08,.73,.53,.62,tint(c,.89),6)
    lump(-.7,.26,.14,.57,.46,.65,tint(c,1.15),6)
    shadow(.12,0,1.56,.85)
  }
  function rock(){
    const w=rnd(1.12,2.8),h=rnd(1.08,2.93),d=w*rnd(.56,.89),n=7
    const c=pick(theme==='mine'?['#735443','#87604a','#645149','#754b3b','#483935']:theme==='gold'?['#d2a465','#b38a56','#ddac74','#ae754e']:theme==='storm'?['#555f61','#687173','#515a62','#404c50']:theme==='cliff'?['#766f63','#a79c87','#8c877c','#a79984']:['#a59989','#b9aa8c','#9c9181','#a78d79'])
    const bottom=ring(0,-.75,0,w,d,n,0,.18),belt=ring(.1,h*.38,0,w*.99,d*.94,n,.11,.2)
    const peak=ring(w*.03,h*.93,0,w*.67,d*.63,n,.15,.19)
    for(const p of belt)p[1]*=rnd(.62,1.43)
    for(const p of peak)p[1]+=p[0]*.12+p[2]*.07
    wall(bottom,belt,tint(c,.84),.12);wall(belt,peak,c,.14);draw(geo,tint(c,1.09),peak)
    shadow(0,.12,w*1.11,d*1.09)
  }
  function house(){
    const w=rnd(8.2,10.2),d=rnd(5.7,7.1),h=rand()<.25?8.35:5.97
    const count=h>7?3:2, story=h/count, v=variant%4
    const cream=pick(['#fff1ce','#fff7df','#ffe3ac','#fff7eb','#ffe7cc']), ledge='#fff8db'
    const trim=['#278f9c','#2a839b','#286bb0','#618c72'][v]||'#269093'
    const roof=pick(['#d56140','#e77849','#da5637','#cb5433'])
    const front=d/2
    cube(0,(h-.56)/2,0,w,h+.56,d,cream)
    cube(0,.17,0,w+.2,.35,d+.2,'#e9c9a6')
    cube(0,h-.14,0,w+.44,.29,d+.46,ledge)
    const l=-w/2-.41,r=w/2+.41,s=front+.41,hy=h+1.68
    f(cream,[w/2,h,s-.41],[w/2,h,-s+.41],[w/2,hy,0])
    f(cream,[-w/2,h,-s+.41],[-w/2,h,s-.41],[-w/2,hy,0])
    for(let k=0;k<5;k++){
      const fy=h+1.68*k/5,by=fy+.375,fz=s*(1-k/5),bz=fz-s/5
      const c=tint(roof,k%2?1.055:.96)
      f(c,[l,fy,fz],[r,fy,fz],[r,by,bz-.04],[l,by,bz-.04])
      f(c,[r,fy,-fz],[l,fy,-fz],[l,by,-bz+.04],[r,by,-bz+.04])
    }
    cube(0,hy,0,r-l+.1,.21,.22,tint(roof,.92))
    for(const z of [-s,s])cube(0,h,z,r-l,.18,.14,tint(roof,.68))
    cube(w*.31,hy-.1,-.79,.74,1.81,.62,cream)
    cube(w*.31,hy+.83,-.79,.95,.21,.84,roof)
    for(let j=0;j<count;j++){
      const y=j*story+story*.52
      for(let k=-1;k<=1;k++){
        const x=k*w*.317
        if(k===0&&j===0) {
          panel(x,1.22,front+.02,1.76,2.44,ledge)
          panel(x,1.18,front+.045,1.37,2.36,trim)
          panel(x,1.71,front+.065,1.05,.77,'#25475a')
          cube(.47,1.09,front+.11,.11,.12,.11,'#fbc369')
          cube(0,.1,front+.36,2.04,.2,.8,ledge)
          continue
        }
        panel(x,y,front+.02,1.52,1.89,ledge)
        panel(x,y,front+.044,1.26,1.62,'#234c65')
        panel(x,y+.35,front+.058,1.19,.79,'#3e8297')
        panel(x,y,front+.074,.072,1.67,ledge)
        for(const a of [-1,1])panel(x+a*.92,y,front+.043,.45,1.77,trim)
        cube(x,y-.91,front+.14,1.81,.125,.29,ledge)
      }
      for(const dir of [1,3]){
        const side=(dir===1?1:-1)
        for(const z of [-d*.22,d*.22]){
          panel((w/2+.018)*side,y,z,1.59,1.8,ledge,dir)
          panel((w/2+.034)*side,y,z,1.29,1.55,trim,dir)
          panel((w/2+.053)*side,y,z,.83,1.45,'#31586d',dir)
        }
      }
      for(let k=-1;k<=1;k++)panel(k*w*.31,y,-d/2-.03,1.21,1.59,'#3d7990',2)
      if(j===0)continue
      const py=j*story, width=w*.75, z=front+1.1
      cube(0,py,front+.55,width+.2,.23,1.28,ledge)
      cube(0,py+.93,z,width,.09,.09,trim)
      for(let i=0;i<13;i++)cube(width*(i/12-.5),py+.5,z,.052,.82,.055,trim)
      for(const sign of [-1,1]){
        cube(sign*width/2,py+.94,front+.55,.093,.1,1.14,trim)
        cube(sign*width*.325,py+.36,z-.18,1.26,.47,.42,roof)
        for(let i=-1;i<=1;i++)lump(sign*width*.325+i*.36,py+.61,z-.13,.32,.28,.27,i?'#579448':'#fd6680',5)
      }
    }
    if(rand()>.3){
      const left=-w*.45,step=w*.276/6
      for(let i=0;i<6;i++){
        const x=left+i*step,col=i%2?ledge:trim
        f(col,[x,2.26,front+.93],[x+step,2.26,front+.93],[x+step,2.63,front],[x,2.63,front])
        panel(x+step*.5,2.17,front+.93,step,.19,col)
      }
    }
    shadow(.2,.24,w*.66,d*.75,8)
  }
  function hotel() {
    const w=rnd(13.4,16.4),d=9.5,h=16.55, floors=5
    const cream=pick(['#fff0ca','#ffedda','#fff7e5']),blue=pick(['#208caa','#3e9faf','#267e9b'])
    cube(0,(h-.6)/2,0,w,h+.6,d,cream)
    cube(0,h+.13,0,w+1.2,.4,d+1.15,'#f9e7c9')
    cube(w*.21,h+1.01,-1.23,w*.36,1.64,4.16,'#f7ead2')
    cube(w*.21,h+1.86,-1.23,w*.38,.22,4.3,blue)
    for(let j=0;j<floors;j++){
      const cy=j*3.28+1.71
      for(let k=0;k<5;k++){
        const x=w*((k+.5)/5-.5)
        panel(x,cy,d/2+.03,w/5-.5,2.53,'#1d5169')
        panel(x,cy-.13,d/2+.054,w/5-.65,2.08,blue)
        panel(x,cy,d/2+.069,.08,2.45,cream)
        panel(x,cy,-d/2-.028,w/5-.88,1.93,blue,2)
        if(k>0)cube(x-w/10,cy,d/2+.45,.18,3.27,1.03,cream)
      }
      cube(0,j*3.28+.12,d/2+.74,w+.48,.32,1.66,cream)
      cube(0,j*3.28+.66,d/2+1.51,w+.28,.9,.12,j===0?cream:'#8dcac2')
      cube(0,j*3.28+1.12,d/2+1.54,w+.34,.11,.16,cream)
      for(const sign of [-1,1]){
        const dir=sign===1?1:3
        panel(sign*(w/2+.02),cy,0,d-.91,2.17,blue,dir)
        for(let k=-1;k<=1;k++)panel(sign*(w/2+.04),cy,k*2.2,.24,2.3,cream,dir)
        cube(sign*(w/2+.14),cy-1.21,0,.5,.21,d+.2,cream)
      }
    }
    cube(0,2.84,d/2+1.48,6.6,.41,3.1,'#f79356')
    cube(0,1.32,d/2+1.64,4.4,2.64,.14,'#286279')
    for(const x of [-2.8,2.8])cube(x,1.37,d/2+2.69,.29,2.78,.29,cream)
    shadow(.36,.24,w*.68,d*.71)
  }
  function lighthouse(){
    const white='#fff8e7',red='#f14e3e',dark='#294158'
    cone(0,-.43,0,3.8,3.6,1.21,'#d8c4a6',12)
    cone(0,.76,0,3.17,2.9,.9,white,12)
    for(let i=0;i<5;i++){
      const r=2.89-i*.23,y=1.64+i*3.23
      cone(0,y,0,r,r-.23,3.23,i%2?red:white,14,false)
      if(i>0){
        for(const dir of [0,1,2,3]){
          const a=dir*PI/2
          const fromCenter=r-(dir%2?.072:.014)
          panel(fromCenter*sin(a),y+1.5,fromCenter*cos(a),.54,1.21,dark,dir)
          panel((fromCenter+.012)*sin(a),y+1.53,(fromCenter+.012)*cos(a),.37,.71,'#486b7c',dir)
          cube(fromCenter*sin(a),y+.86,fromCenter*cos(a),dir%2?.33:.67,.09,dir%2?.67:.33,i%2?white:'#e8cead')
        }
      }
    }
    cube(0,1.91,2.99,1.32,2.54,.15,dark)
    cube(0,1.93,3.08,.95,2.19,.1,'#327f8e')
    cone(0,17.72,0,1.77,2.65,.89,white,16)
    cone(0,18.58,0,2.72,2.72,.31,dark,16)
    cone(0,18.84,0,1.69,1.65,.51,red,12)
    cone(0,19.33,0,1.54,1.54,2.09,'#ffd667',12)
    for(let i=0;i<12;i++){
      const a=i*TAU/12
      cube(sin(a)*1.56,20.35,cos(a)*1.56,.12,2.12,.12,dark)
      cube(sin(a)*2.51,19.28,cos(a)*2.51,.085,.88,.085,dark)
      rod([sin(a)*2.51,19.74,cos(a)*2.51],[sin(a+TAU/12)*2.51,19.74,cos(a+TAU/12)*2.51],.064,dark,4)
    }
    cone(0,21.4,0,1.92,1.91,.28,dark,14)
    cone(0,21.68,0,1.96,.17,1.58,red,14)
    cone(0,23.22,0,.095,.067,1.58,dark,6)
    f(red,[0,24.73,0],[1.76,24.5,.22],[0,24.14,0])
    shadow(.23,0,4.51,3.94)
  }
  function sailboat(){
    const hue=pick(['#f58541','#e44149','#12acc1','#337bba','#efb334'])
    const white='#fff8dc', h=rnd(8.1,12.9)
    const hull=[[-1.16,.96,2.93],[-1.42,.96,-.56],[0,1.2,-4.58],[1.42,.96,-.56],[1.16,.96,2.93]]
    const belt=hull.map(([x,y,z])=>[x*.93,y-.26,z*.94])
    const keel=hull.map(([x,y,z])=>[x*.68,-.35,z*.75])
    wall(keel,belt,'#265474');wall(belt,hull,white);draw(geo,white,hull)
    cube(0,1.18,.4,1.7,.56,2.31,white)
    cube(0,1.33,.4,1.75,.25,2.34,'#316e8f')
    cube(0,1.57,.39,1.86,.22,2.39,white)
    cone(0,1.4,-.47,.078,.04,h-1.3,'#eef3e8',6)
    for(let j=0;j<2;j++){
      const base=j?2.14:1.54, height=j?h:h*.9, w=j?3.82:-3.45
      const p=(t,q)=>[.51*sin(PI*q)*(1-t),base+t*(height-base),-.47+w*(1-t)*q+(j?.13:-.13)]
      for(let k=0;k<5;k++){
        const t=k/5,s=(k+1)/5
        for(let i=0;i<3;i++){
          const q=i/3,u=(i+1)/3
          f(k===1||k===4||(!j&&k===2)?hue:white,p(t,q),p(t,u),p(s,u),p(s,q))
        }
      }
    }
    f(hue,[0,h,-.47],[0,h-.63,-.47],[.17,h-.41,.95])
  }
  function umbrella(){
    const hue=pick(['#ff6249','#20afbc','#ff9d28','#f46174']),white='#fff7df'
    cone(0,-.19,0,.054,.046,2.9,'#eee0bd',7)
    const rim=ring(0,2.02,0,1.74,1.74,12)
    for(let i=0;i<12;i++){
      const a=rim[i],b=rim[(i+1)%12],c=i%2?hue:white
      f(c,[0,2.79,0],a,b)
      f(c,a,b,add(mix(a,b,.5),0,-.28,0))
    }
    for(const x of [-1.12,1.12]){
      for(let k=0;k<5;k++){
        const l=x-.39+k*.156,r=l+.156, c=k%2?hue:white
        f(c,[l,.36,2.07],[r,.36,2.07],[r,.36,.76],[l,.36,.76])
        f(c,[l,.36,.76],[r,.36,.76],[r,.98,.28],[l,.98,.28])
      }
      for(const z of [.72,1.87])cube(x,.15,z,.83,.34,.08,'#f1d9ae')
    }
    shadow(.42,.23,1.78,1.56)
  }
  function balloon(){
    const red=pick(['#eb4a45','#f47137','#e5516b','#157ba4']), gold=pick(['#ffb92f','#fff3d1','#f99842']), cream='#fff5d3'
    const n=24
    let r=ring(0,3.17,0,1.28,1.28,n)
    for(const [y,rad] of [[3.62,1.42],[6.32,3.5],[9.71,5.35],[12.11,5.9],[14.66,5.61],[16.66,4.35],[18.04,2.34],[18.4,.68]]){
      const next=ring(0,y,0,rad,rad,n)
      wall(r,next,i=>{
        const panel=Math.floor(i/2)%3
        const c=y===3.62?red:panel===0?red:panel===1?cream:gold
        return tint(c,(i%2===0?.95:1.045)*(y<7?.8:1))
      })
      r=next
    }
    draw(geo,red,r)
    cube(0,.64,0,1.77,1.28,1.65,'#a65d33');cube(0,1.23,0,1.9,.26,1.79,'#733d2a')
    for(const x of [-.8,.8])for(const z of [-.75,.75])rod([x,1,z],[x*1.21,3.39,z*1.21],.042,'#44322d',4)
    cone(0,2.36,0,.38,.19,.78,'#ffb739',7)
  }
  // Coastal mine and ore terminal. Towers are trussed in 3D, including the
  // pulley rims, signal lamps and diagonal stays visible in silhouette.
  function headframe(){
    const steel='#753d2c',lit='#ce7036',dark='#343b43',metal='#9b9582'
    cube(0,-.65,0,12,1.85,10,'#63584f')
    for(const sx of [-1,1])for(const sz of [-1,1]){
     const at=h=>[sx*(4.25-h*.095),h,sz*(3.65-h*.092)]
     rod(at(0),at(26),.37,steel,5,.22)
     for(let h=1;h<24;h+=5){
      const a=at(h),b=at(h+5)
      rod(a,[-a[0],a[1],a[2]],.12,lit,4)
      rod(a,[b[0],b[1],-b[2]],.12,steel,4)
      rod(a,[-b[0],b[1],b[2]],.12,steel,4)
     }
    }
    cube(0,23.4,0,8.1,.69,5.53,dark)
    for(const x of [-2.77,2.77]){
     const pt=(a,r=2.95)=>[x,26.8+cos(a)*r,sin(a)*r]
     for(let j=0;j<20;j++){
      rod(pt(j*TAU/20),pt((j+1)*TAU/20),.19,lit,4)
      if(j%2===0)rod(pt(0,0),pt(j*TAU/20),.073,dark,4)
     }
     rod(pt(0),[x,1.4,-6.32],.084,'#252b31',4)
     cube(x,.71,-6.32,1.94,1.43,1.72,dark)
     cube(x,1.28,-6.32,2.01,.36,1.73,lit)
     rod(pt(PI/2),[x,1,2.95],.065,'#373035',4)
     cube(x,23.97,2.63,.55,.37,.34,'#ffcc58')
    }
    rod([-3.16,26.8,0],[3.16,26.8,0],.32,metal)
    cube(0,25.23,0,4,3.41,3.42,'#c98340')
    cube(0,25.8,0,4.06,1.14,3.52,'#2b4956')
    cube(0,27.05,0,4.65,.36,4.02,dark)
    cube(0,27.61,0,.44,.77,.44,'#ff5532')
    shadow(0,1,6,5)
  }
  function oreCart(){
    const steel='#423c39',ochre=pick(['#b47032','#bf792d','#906044'])
    for(const x of [-.72,.72]){
     cube(x,.06,0,.12,.2,5.84,'#706d65')
     for(const z of [-1.26,1.26])rod([x-.16,.42,z],[x+.16,.42,z],.336,steel,9)
    }
    for(let j=-2.5;j<2.7;j+=.7)cube(0,-.024,j,2.43,.14,.25,'#6e5340')
    cube(0,.78,0,2.04,.21,3.56,steel)
    const lo=[[-.94,.85,-1.44],[-.94,.85,1.44],[.94,.85,1.44],[.94,.85,-1.44]]
    const hi=lo.map(([x,y,z])=>[x*1.24,2.1,z*1.21])
    wall(lo,hi,ochre)
    for(let i=0;i<4;i++){
     rod(hi[i],hi[(i+1)%4],.1,'#392f2a',4)
     rod(lo[i],hi[i],.084,'#67442a',4)
    }
    for(let i=0;i<9;i++)lump(rnd(-.73,.73),2,rnd(-1.14,1.14),.49,rnd(.27,.54),.57,pick(['#554c48','#423c39','#725137']),5)
  }
  function container(){
    const c=['#a44931','#466677','#9e8342','#3c716b','#923b2e'][variant%5]
    cube(0,1.36,0,2.53,2.71,6.28,c)
    for(const x of [-1.27,1.27]){
     for(let k=-2.94;k<=3;k+=.355)cube(x,1.37,k,.074,2.44,.116,tint(c,1.18))
     for(const z of [-3.14,3.14])cube(x,1.37,z,.125,2.78,.12,tint(c,.67))
    }
    for(const z of [-3.158,3.158])for(const x of [-1,-.17,.17,1])cube(x,1.36,z,.038,2.66,.037,'#c8bba3')
    for(const y of [.13,2.6])cube(0,y,0,2.66,.12,6.42,tint(c,.82))
    panel(.43,1.98,3.173,.32,.28,'#ede4d5')
  }
  function crane(){
    const c='#b84c2b',h='#d07641',iron='#41444d'
    cube(0,-1.7,0,13,3.72,13,'#655a55')
    for(const x of [-4,4])for(const z of [-4,4]){
     const P=y=>[x*(1-y*.019),y,z*(1-y*.019)]
     rod(P(0),P(27),.47,c,4,.32)
     for(let j=2;j<24;j+=5){
      const a=P(j),b=P(j+5)
      rod(a,[-b[0],b[1],b[2]],.21,c,4)
      rod(a,[b[0],b[1],-b[2]],.18,h,4)
     }
    }
    cube(0,26.25,0,6.32,.91,7.11,iron)
    cube(0,28.8,-2.3,4.8,4.44,5.16,h)
    cube(0,29.58,-2.34,4.97,1.36,5.26,'#365465')
    for(const z of [-1.53,1.53]){
     rod([-13,31,z],[33,31,z],.31,c,4)
     rod([-13,33,z],[33,33,z],.23,h,4)
     for(let j=-13;j<32;j+=2.5)rod([j,31,z],[j+2.5,33,z],.091,h,4)
     rod([-3,32,z],[0,43,z],.32,c,4)
     for(const x of [-12,22,32])rod([0,43,z],[x,33,z],.061,iron,4)
     rod([23,31,z],[23,17,z],.064,iron,4)
    }
    cube(23,16.78,0,3.77,.83,4.23,'#f7a531');cube(-10,30,0,5.85,3.2,5.05,iron)
  }
  function oreShip(){
    const hi=ring(0,5.33,9,42,12),lo=ring(0,-1,6.8,36,12)
    wall(lo,hi,'#313d47');draw(geo,'#93523d',hi)
    wall(ring(0,1.02,7.67,38,12),ring(0,1.76,7.93,39,12),'#af422a')
    cube(0,8.59,21,12,6.72,10.5,'#dcdac3');cube(0,12.81,21,14,2.23,11,'#fff5de')
    cube(0,13.04,21,14.2,1.1,11.2,'#3c5360')
    cube(0,15.68,23,4.1,5.95,4.9,'#913729');cube(0,18.14,23,4.12,1.27,4.91,'#212832')
    for(let j=-3;j<=1;j++)for(const x of [-3.3,0,3.3]){
     const count=1+Math.floor(rand()*2)
     for(let i=0;i<count;i++)cube(x,6.35+i*2.34,j*6.27,3.2,2.25,6.12,pick(['#8f412d','#9a7134','#586b71','#697770']))
    }
  }
  // Sandstone steps, green stone mosaic, sun disks and cast-gold finials.
  function temple(){
    const buff='#d1a165',light='#f2cb83',green='#186c65',dim='#795035',gold='#f2bc36'
    for(let i=0;i<8;i++){
     const w=41-i*3.86,y=i*2.63
     cube(0,y+1.12,0,w,2.74,w,buff)
     cube(0,y+2.39,0,w+.41,.326,w+.41,i%3===2?green:dim)
     cube(0,y+2.64,0,w+.66,.28,w+.66,light)
    }
    for(const s of [-1,1])for(let i=0;i<29;i++){
     const z=(22.3-i*.56)*s
     cube(0,i*.72+.45,z,5.6,.85,1.68,i%2?light:buff)
     for(const x of [-3.21,3.21])cube(x,i*.72+.99,z,1.14,1.57,1.36,buff)
    }
    cube(0,24.36,0,11.51,6.96,11.51,'#b07844')
    for(let j=0;j<4;j++){
     const a=j*PI/2,dx=sin(a),dz=cos(a)
     panel(dx*5.79,23.93,dz*5.79,4.17,5.47,'#3e302a',j)
     for(const f of [-1,1]){
      cube(dx*5.86+dz*3.44*f,24.42,dz*5.86-dx*3.44*f,1.36,6.72,1.36,light)
     }
    }
    cube(0,27.61,0,13.18,1.35,13.18,green)
    for(let i=-5;i<=5;i+=2){
     cube(i,27.65,0,.61,.7,13.39,gold);cube(0,27.65,i,13.39,.7,.61,gold)
    }
    for(let i=0;i<3;i++)cube(0,28.73+i*.61,0,14-i*2,.65,14-i*2,light)
    for(let i=0;i<5;i++)cube(0,31.11+i*.8,0,7.4-i*1.5,.89,7.4-i*1.5,gold)
  }
  function stele(){
    const b='#be905a',edge='#e3ba79',patina='#12605d',gild='#ffca41'
    for(let j=0;j<3;j++)cube(0,j*.52+.19,0,3.74-j*.49,.62,3.74-j*.49,edge)
    cube(0,5.25,0,2.21,7.81,2.21,b)
    for(let j=0;j<4;j++){
     const a=j*PI/2,dx=sin(a),dz=cos(a)
     panel(1.123*dx,5.17,1.123*dz,1.43,6.19,patina,j)
     for(let v=0;v<4;v++){
      const x=(v%2?1:-1)*.19,y=3.06+v*1.37
      panel(1.135*dx+x*dz,y,1.135*dz-x*dx,.71,.159,gild,j)
      panel(1.135*dx-x*dz,y+.32,1.135*dz+x*dx,.27,.61,gild,j)
     }
    }
    for(const y of [1.72,8.68,9.63])cube(0,y,0,2.42,.36,2.42,edge)
    cube(0,9.17,0,2.37,.57,2.37,patina)
    cone(0,9.7,0,1.68,.013,2.41,gild,4)
    shadow(0,0,2.4,2.4)
  }
  function ruins(){
    const buff=pick(['#c39259','#b68853','#bf975e','#c79962'])
    const col='#75573c'
    for(let k=0;k<4;k++){
     const x=k*3.82-5.73,height=k%3===1&&variant===1?3:8
     cube(x,.26,0,3.51,1.27,3.51,buff)
     for(let j=0;j<height;j++){
      cone(x,1+j*1.03,0,1.02,.99,.978,tint(buff,rnd(.92,1.05)),10)
      cone(x,1.967+j*1.03,0,1,.997,.085,col,10)
     }
     cube(x,height*1.03+1,0,2.81,.43,2.81,buff)
     if(height===8)cube(x,9.9,0,3.8,1.35,2.38,'#267764')
     for(const z of [-1.23,1.23])for(const v of [-1,0,1])if(height===8)cube(x+v,9.86,z,.42,.61,.1,'#eaba4f')
    }
    if(!variant)cube(0,10.75,0,15.81,.66,3.1,'#e4b971')
  }
  const kinds={headframe,oreCart,crane,container,oreShip,temple,stele,ruins,palm,pine,bush,rock,house,hotel,lighthouse,sailboat,umbrella,balloon,grass,mast}
  function put(kind,x,y,z,yaw=0,scale=1,id=0){
    if(!Object.hasOwn(kinds,kind)) throw Error('Unknown scenery: '+kind)
    const key=Math.floor(x/160)+','+Math.floor(z/160)
    if(!cells.has(key))cells.set(key,{solid:newBuffer(),shadow:newBuffer()})
    const cell=cells.get(key)
    geo=cell.solid;shadowGeo=cell.shadow
    originX=x;originY=y;originZ=z;C=cos(yaw);S=sin(yaw);sz=scale;variant=id
    kinds[kind]()
  }
  function finish(){
    const solids=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})
    const shadows=new THREE.MeshBasicMaterial({color:0x36464e,depthWrite:false,transparent:true,opacity:.21,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
    const group=new THREE.Group()
    group.name='Coast scenery'
    for(const [key,cell] of cells){
      for(const [buf,mat] of [[cell.solid,solids],[cell.shadow,shadows]]){
        if(!buf.p.length)continue
        const g=new THREE.BufferGeometry()
        g.setAttribute('position',new THREE.Float32BufferAttribute(buf.p,3))
        if(buf.c.length)g.setAttribute('color',new THREE.Uint8BufferAttribute(buf.c,3,true))
        g.setIndex(buf.i);g.computeBoundingSphere()
        const mesh=new THREE.Mesh(g,mat);mesh.name='Scenery '+key
        group.add(mesh)
        buf.p=buf.i=buf.c=null
      }
    }
    scene.add(group)
    cells.clear();geo=null;shadowGeo=null
    return group
  }
  return {put,finish}
}
