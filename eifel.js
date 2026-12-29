import {Color} from 'three'
import {northCity} from './north-city.js'
const {abs,max,min,sin,cos,PI,floor,ceil,hypot}=Math
const tint=(col,f)=>new Color(col).multiplyScalar(f)
const clamp=(v,a,b)=>max(a,min(b,v))
const PI2=2*PI

// Eight original tree silhouettes. Two intersecting cards per tree preserve
// the crown profile down the straight as well as through a side-on hairpin.
function treeArt(texture,rand){
 return texture(1024,512,(g)=>{
  const oval=(x,y,w,h,c)=>{
   g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,PI2);g.fill()
  }
  for(let n=0;n<8;n++){
   const pine=n<4
   g.save();g.translate((n%4)*256,floor(n/4)*256)
   g.beginPath();g.moveTo(120,256);g.lineTo(127,23);g.lineTo(134,256);g.closePath()
   g.fillStyle='#3c4031';g.fill();g.fillStyle='#75684e';g.fillRect(121,203,3,53)
   if(pine){
    const spread=60+rand()*39,tiers=31+n*2
    for(let i=tiers;i>=0;i--){
     const f=i/tiers,y=4+f*(195+n*7),w=spread*(.066+.97*f**.74)
     for(const side of [-1,1]){
      const length=w*(.65+rand()*.44)
      const c=['#193829','#244932','#31583b','#405e38'][n]
      g.beginPath();g.moveTo(128,y-4)
      for(let k=1;k<=9;k++)g.lineTo(128+side*length*k/9,y+k*1.75+rand()*6)
      for(let k=9;k>=0;k--)g.lineTo(128+side*length*k/9,y+13+k*1.44+rand()*12)
      g.fillStyle=c;g.fill()
      for(let k=0;k<32;k++){
       const t=rand(),h=y+t*14+rand()*18
       oval(128+t*side*length,h,2+rand()*7,1+rand()*4,
        side<0&&k%3===0?'#73984d':k%4===0?'#587949':k%2?'#2c522e':'#1b412d')
      }
     }
    }
   }else{
    const dark=['#284a2c','#324d25','#374a2a','#3c592e'][n-4]
    for(let i=0;i<14;i++){
     const side=i%2?1:-1
     g.beginPath();g.moveTo(127,225);g.quadraticCurveTo(130+side*43,158,124+side*(52+rand()*36),96)
     g.lineWidth=1+rand()*4;g.strokeStyle='#524735';g.stroke()
    }
    for(let i=0;i<145;i++){
     const f=rand()**.49,a=rand()*PI2,x=128+cos(a)*f*83,y=113+sin(a)*f*80
     const r=18+rand()*11
     oval(x,y,r*1.13,r,dark)
     for(let k=0;k<27;k++){
      const a=rand()*PI2,d=rand()*r,dx=cos(a)*d,dy=sin(a)*d
      const sun=dx*.38+dy-.09*(115-y)
      const c=sun< -16?'#91ad51':sun< -8?'#708f41':sun<4?'#506f33':dark
      oval(x+dx,y+dy,2+rand()*7,1.2+rand()*5,c)
     }
    }
   }
   g.restore()
  }
  // Fine, correlated leaf clusters break up the large brush shapes. Bake
  // the direction of skylight and the shaded lower crown into the atlas.
  if(g.getImageData){
   const image=g.getImageData(0,0,1024,512),rgba=image.data
   const noise=new Float32Array(512*256)
   for(let i=0;i<noise.length;i++)noise[i]=rand()-.5
   for(let z=0;z<512;z++)for(let x=0;x<1024;x++){
    const i=(z*1024+x)*4
    if(!rgba[i+3])continue
    const u=(x%256)/256,v=(z%256)/256
    const fine=noise[(z>>1)*512+(x>>1)],mid=noise[(z>>2)*512+(x>>2)]
    const fleck=.29*fine+.34*mid+.37*(rand()-.5)
    const shade=1.18-.21*u-.28*v+fleck
    rgba[i]=rgba[i]*shade
    rgba[i+1]=rgba[i+1]*shade
    rgba[i+2]=rgba[i+2]*(shade+.09)+6
    if(v<.84&&fine<-.42&&mid<-.19)rgba[i+3]=0
   }
   g.putImageData(image,0,0)
  }
 })
}

function distanceArt(texture){
 return texture(384,84,g=>{
  g.textAlign='center';g.textBaseline='middle';g.font='bold 52px Arial'
  for(const [i,metres] of [50,100,150].entries()){
   g.fillStyle='#f7f0d9';g.fillRect(i*128+4,4,120,76)
   g.strokeStyle='#344239';g.lineWidth=4;g.strokeRect(i*128+7,7,114,70)
   g.fillStyle='#272f2e';g.fillText(metres,i*128+64,45,96)
  }
 })
}

// A two-sided enamel plaque on the elevated walkway. Keep it above the deck
// and outside the rails, without touching the road or its collision shape.
function bridgePlaque(texture){
 return texture(768,192,g=>{
  g.fillStyle='#11292b';g.fillRect(0,0,768,192)
  g.strokeStyle='#c3ab6a';g.lineWidth=4;g.strokeRect(6,6,756,180)
  g.fillStyle='#fff7d8';g.textAlign='center';g.textBaseline='alphabetic'
  g.font='900 176px Arial, sans-serif';g.fillText('dami',384,155,425)
  for(const side of [-1,1]){
   for(let i=0;i<3;i++){
    const x=384+side*(249+i*33)
    g.fillStyle=['#ffc637','#dda842','#a88242'][i]
    g.beginPath();g.moveTo(x,56);g.lineTo(x+side*19,56)
    g.lineTo(x+side*2,136);g.lineTo(x-side*17,136);g.closePath();g.fill()
   }
  }
 })
}
const bridgeStation=4055
function skyBridge(frame,beam,face,shade,t){
 const {point,box}=frame(bridgeStation,1,0)
 for(const side of [-1,1]){
  box(0,side*12.45,-3.5,4.46,6,12.48,0x42515b)
  box(0,side*12.45,8.98,4.72,6.24,.39,0xc7ceca)
  box(-3.05,side*12.45,-1,3.32,.12,9.58,0x365b70)
  for(const j of [-1,1])box(-3.14,side*12.45+j*1.67,-1,.21,.21,9.64,0xc5c5b7)
  box(-3.16,side*12.45,6.04,4.36,.18,.26,0xe8a445)
 }
 box(0,0,6.12,25,3.66,.37,0x354553)
 box(0,0,8.76,25,3.74,.3,0xd6dbd8)
 for(const side of [-1,1]){
  const q=(d,h,off=0)=>point((1.76+off)*side,d,h)
  for(let i=0;i<12;i++){
   const d=(i-6)*1.74
   face(q(d,6.49),q(d+1.74,6.49),q(d+1.74,8.76),q(d,8.76),i%3===1?0x548196:0x416373)
   face(q(d,7.95,.03),q(d+1.74,7.95,.03),q(d+1.74,8.46,.03),q(d,8.46,.03),0x91b3be)
   box(1.8*side,d,6.43,.106,.123,2.34,0x233845)
  }
  box(1.88*side,0,6.35,21.4,.06,.12,0xe0ad57)
  box(1.88*side,0,8.69,21.4,.06,.104,0x304554)
 }
 const at=(s,d)=>{const p=t.at(s,d);return [p.x,p.y+.041,p.z]}
 shade.quad(at(bridgeStation-2.55,-9.1),at(bridgeStation-2.55,9.1),
  at(bridgeStation+2.55,9.1),at(bridgeStation+2.55,-9.1),0x1d282d)
 return bridgeStation
}

export function countyScene({scene,t,land,shade,road,light,texture,Batch,rand,clear,tools,mobile=false}){
 const nord=t.theme==='nord',L=t.len
 const {block,beam,face}=tools
 const stats={trees:0,buildings:0,fences:0,terrain:0,signs:0}
 const woods=new Batch(mobile?196:244,true),signs=new Batch(mobile?185:220,true)
 const berm=new Batch(mobile?184:236)
 const apron=s=>t.limitAt(s)+.34
 const across=(p,side,d,h=0)=>[p.x+p.rx*side*d,p.y+p.bank*side*min(d,10)+h,p.z+p.rz*side*d]
 const wrap=s=>((s%L)+L)%L
 const nearGrid=s=>{const a=wrap(s);return a<(nord?116:310)||a>L-(nord?118:268)}
 const flush=(batch,opts,name)=>{
  const before=scene.children.length
  batch.flush(scene,opts)
  for(let i=before;i<scene.children.length;i++)scene.children[i].name='Roadside '+name
  if(scene.children.length===before)opts.map?.dispose()
 }

 // A narrow, sparse height field around the racing line. Its cost scales
 // with distance driven, not with the area inside the twenty-kilometre lap.
 // Every lattice vertex carries both the nearest station and a conservative
 // minimum deck elevation across its adjacent square, including return legs.
 const grid=nord?36:25,reach=nord?510:440,radius=ceil(reach/grid)
 const cells=new Map(),key=(i,j)=>i*65536+j
 for(let s=0;s<L;s+=grid*.51){
  const p=t.at(s),i0=Math.round(p.x/grid),j0=Math.round(p.z/grid)
  for(let i=i0-radius;i<=i0+radius;i++){
   const x=i*grid,dx=x-p.x,width=Math.sqrt(max(0,reach*reach-dx*dx))
   for(let j=ceil((p.z-width)/grid);j<=floor((p.z+width)/grid);j++){
    const z=j*grid,dist=dx*dx+(z-p.z)**2,k=key(i,j)
    let v=cells.get(k)
    if(!v){v={x,z,i,j,d2:Infinity,ceiling:Infinity};cells.set(k,v)}
    if(dist<v.d2){v.d2=dist;v.base=p.y}
    if(dist<(grid*1.6+17)**2)v.ceiling=min(v.ceiling,p.y-5.2)
   }
  }
 }
 for(const v of cells.values()){
  const {x,z,base,ceiling}=v,d=Math.sqrt(v.d2),f=clamp((d-50)/210,0,1)
  const relief=(nord?43:19)*f*(.35+sin(x*.013+z*.0045)*.42+cos(z*.023)*.25+sin((x+z)*.029)*.32)
  v.p=[x,min(ceiling,base-(nord?6:4.4)+relief),z]
 }
 for(const {i,j,p} of cells.values()){
  const q=cells.get(key(i+1,j)),r=cells.get(key(i+1,j+1)),s=cells.get(key(i,j+1))
  if(!q||!r||!s)continue
  const f=.96+.08*sin(i*.44-j*.31)+.08*cos(i*.35+j*.31)
  land.quad(p,q.p,r.p,s.p,tint(nord?0x748087:0x79904b,f));stats.terrain++
 }
 // A separate close-range lookup clips the banks where two sections of
 // road approach one another. Only nearby cells are visited at a bend.
 const decks=new Map(),spacing=30
 for(let s=0;s<L;s+=4){
  const p=t.at(s),k=key(floor(p.x/spacing),floor(p.z/spacing))
  if(!decks.has(k))decks.set(k,[])
  decks.get(k).push({s,x:p.x,z:p.z,y:p.y})
 }
 function below(x,z,y,s,pad){
  let top=y
  for(let i=floor((x-pad)/spacing);i<=floor((x+pad)/spacing);i++){
   for(let j=floor((z-pad)/spacing);j<=floor((z+pad)/spacing);j++){
    const list=decks.get(key(i,j));if(!list)continue
    for(const q of list){
     const gap=abs(q.s-s)
     if(min(gap,L-gap)<36)continue
     if((x-q.x)**2+(z-q.z)**2<pad*pad)top=min(top,q.y-3.9)
    }
   }
  }
  return top
 }
 function grade(s,side,d){
  if(!nord)return -.12-max(0,d-31)*.036
  return -.09-max(0,d-20)*.065
 }
 function terrainPoint(s,p,side,d){
  const a=across(p,side,d,grade(s,side,d))
  a[1]=below(a[0],a[2],a[1],s,d<24?18:d<42?23:31)
  return a
 }
 function verge(s,side){
  const p=t.at(s),lip=apron(s),bend=max(0,p.k*side)
  // Pull tight inside banks towards their own rail before the offset
  // curve folds over. The coarse field fills the central grass island.
  const radius=1/max(.0001,bend)
  const steps=[lip-.12,max(lip+.5,min(14,radius*.72)),max(lip+1,min(23,radius*.78)),
   max(lip+1.5,min(36,radius*.83)),max(lip+2,min(53,radius*.89)),max(lip+2.5,min(73,radius*.91))]
  return steps.map((d,i)=>i?terrainPoint(s,p,side,d):across(p,side,d,-.084))
 }
 const piece=mobile?4:3
 for(const side of [-1,1]){
  let a=verge(0,side)
  for(let i=0;i<t.n;){
   // Follow the exact shoulder samples through hairpins. Even a four-point
   // chord can otherwise cut into the road along a tight, banked outside.
   const sharp=abs(t.pts[i].k)>.012||abs(t.pts[min(i+piece,t.n-1)].k)>.012
   const end=min(i+(sharp?1:piece),t.n),s=end*t.ds,b=verge(s,side)
   for(let j=0;j<a.length-1;j++){
    let color
    if(!nord)color=j<3?((floor(s/21)+j)%2?0xa3a75c:0x9ba153):0x839754
    else color=j===0?0xb3afa5:j===1?0x949b99:j===2?0x7b8484:0x707e79
    const light=.97+sin(s*.067+j*.35)*.043+sin(s*.028)*.044
    land.quad(a[j],a[j+1],b[j+1],b[j],tint(color,light));stats.terrain++
   }
   a=b
   i=end
  }
 }

 // Artwork and buildings use the same tangent convention as the cars.
 // Positive u is further along the track, positive d is away from the rail.
 function frame(s,side,offset){
  const p=t.at(s),x=p.x+side*offset*p.rx,z=p.z+side*offset*p.rz,y=p.y+p.bank*side*min(10,offset)
  const point=(u,d,h)=>[x+p.rz*u+p.rx*side*d,y+h,z-p.rx*u+p.rz*side*d]
  const box=(u,d,h,w,l,height,c)=>block(...point(u,d,h),w,height,l,c,p.yaw)
  return {p,x,y,z,point,box}
 }
 const room=(f,r)=>clear(f.x,f.z,r)
 if(nord){
  stats.footbridge=skyBridge(frame,beam,face,shade,t)
  const plaque=new Batch(),{point}=frame(bridgeStation,1,0)
  for(const side of [-1,1]){
   const q=(d,h)=>point(1.97*side,-side*d,h+.22)
   plaque.quad(q(-3.94,6.31),q(3.94,6.31),q(3.94,8.28),q(-3.94,8.28),0xffffff)
  }
  flush(plaque,{map:bridgePlaque(texture)},'dami')
 }

 // Set buildings behind the verge and test each footprint against every road.
 function cottage(s,side,d,index){
  const f=frame(s,side,d),wide=10.2,long=12.6
  if(!room(f,Math.hypot(wide,long)*.58))return
  const {point:q,box}=f,b=grade(s,side,d),h=4.2
  const wall=[0xceb289,0xddc8a3,0xe2c797][index%3]
  const roof=[0x9a5240,0x855044][index%2]
  box(0,0,b-1.25,wide,long,h+1.25,wall)
  box(0,0,b-.38,wide+.1,long+.1,.5,0x87847a)
  const radius=long/2+.4,edge=wide/2+.42,ridge=b+h+2.2
  for(const k of [-1,1]){
   face(q(-radius,k*edge,b+h),q(radius,k*edge,b+h),q(radius,0,ridge),q(-radius,0,ridge),roof)
   face(q(k*long/2,-wide/2,b+h),q(k*long/2,wide/2,b+h),q(k*long/2,0,ridge-.2),q(k*long/2,-wide/2,b+h),wall)
  }
  for(const u of [-long*.31,long*.31]){
   box(u,-wide/2-.06,b+1.46,.14,1.9,1.28,0x554d44)
   box(u,-wide/2-.15,b+1.55,.08,1.54,1.04,0x36525b)
   box(u,-wide/2-.17,b+2.03,.07,1.52,.07,0x999589)
  }
  box(0,-wide/2-.07,b,.16,1.36,2.4,0x5a493d)
  box(long*.25,wide*.14,ridge-1.54,.65,.73,2.5,0x8c8071)
  stats.buildings++
 }
 const hamlets=nord?[]:
  [[74,1],[146,-1],[410,1],[820,1],[1830,-1],[2480,1],[3730,1],[4650,-1]]
 for(const [i,[s,side]] of hamlets.entries()){
  for(let j=-2;j<=2;j++)cottage(s+j*22,side,24+(j*j%3)*5,i+j+2)
  for(let j=-1;j<=1;j++)cottage(s+j*39+6,side,48,i+j+2)
 }
 if(!nord)for(const turn of t.turns){
  if(turn.amount<.67)continue
  for(const [i,metres] of [50,100,150].entries()){
   const s=turn.start-metres,side=-turn.dir,f=frame(s,side,max(13.6,apron(s)+3.6))
   if(!room(f,1.45)||nearGrid(s))continue
   const q=f.point
   block(f.x,f.y-.36,f.z,.12,2.15,.12,0x686c61)
   const at=(d,y)=>q(0,d*side,y)
   signs.quad(at(-1.11,1.25),at(1.11,1.25),at(1.11,2.57),at(-1.11,2.57),0xffffff,i/3,0,(i+1)/3,1)
   stats.signs++
  }
 }
 // Short stretches of timber fencing border the villages and meadows.
 if(!nord)for(const side of [-1,1]){
  for(let s=11;s<L-5;s+=5.9){
   if(!nearGrid(s))continue
   const a=t.at(s),b=t.at(s+5.9),p=terrainPoint(s,a,side,13.7),q=terrainPoint(s+5.9,b,side,13.7)
   if(!clear(p[0],p[2],1.6)||!clear(q[0],q[2],1.6))continue
   const raise=([x,y,z],h)=>[x,y+h,z]
   beam(raise(p,-.17),raise(p,1.17),.13,0x78654d)
   for(const h of [.43,.91])beam(raise(p,h),raise(q,h),.08,0x8d7657)
   stats.fences++
  }
 }
 // The south course has orchard rows. The north course has street trees.
 const colors=[0xc2d2aa,0xc7d6ba,0xe4ebcc,0xe2d998,0xe0ecd1,0xf5e5b4,0xb1c9af,0xe5ebd6]
 function tree(s,side,d,far,orchard=false){
  const p=t.at(s),q=terrainPoint(s,p,side,d)
  const n=orchard?4+floor(rand()*4):floor(rand()*8),h=orchard?5+rand()*3:(n<4?14:10)+(n<4?11:8)*rand()
  const w=(n<4?.265:.424)*h
  if(!clear(q[0],q[2],w+.6))return
  // Grass has been pulled back from an adjoining bend here. Do not plant
  // under a buried bank or over the far side of a hairpin.
  if(q[1]<p.y-10||p.k*side*d>.79)return
  const a=rand()*PI,c=colors[floor(rand()*colors.length)]
  const x=q[0],y=q[1]-(nord?.14:1.4),z=q[2],U=n%4*.25,V=n<4?.5:0
  for(let k=0;k<2;k++){
   const dx=w*cos(a+k*PI*.5),dz=w*sin(a+k*PI*.5)
   woods.quad([x+dx,y,z+dz],[x-dx,y,z-dz],[x-dx,y+h,z-dz],[x+dx,y+h,z+dz],c,U+.001,V+.002,U+.249,V+.498)
  }
  if(!far&&!mobile){
   const y0=q[1]+.08,k=nord?1.92:4.1
   const f=(dx,dz)=>[x+dx,y0+(nord?p.slope*(dx*p.rz-dz*p.rx):0),z+dz]
   berm.quad(f(-k,0),f(-1,-k*.51),f(k,0),f(1,k*.52),0x435c36)
  }
  stats.trees++
 }
 if(nord)northCity({Batch,texture,flush,frame,clear,t,mobile,rand,stats,tree,road,light})
 else{
  for(const side of [-1,1]){
   const interval=mobile?10:7.2
   for(let x=0;x<L;x+=interval){
    const s=wrap(x+rand()*interval*.8),paddock=s<381||s>L-350
    if(!paddock&&rand()<.28)tree(s,side,39+rand()*13,false)
    if(!paddock)tree(wrap(s+rand()*3),side,51+rand()*10,true)
    if(!mobile||rand()<.8)tree(s,side,(paddock?64:46)+rand()*12,true)
   }
  }
  for(const [s,side] of [[166,1],[980,-1],[2220,1],[3170,-1],[4040,1]]){
   for(let i=0;i<(mobile?13:18);i++){
    for(const depth of [30,41,52])tree(wrap(s+i*10.5),side,depth,true,true)
   }
  }
 }
 flush(woods,{map:treeArt(texture,rand),alphaTest:.37},nord?'avenue trees':'woodland')
 if(!nord)flush(signs,{map:distanceArt(texture),alphaTest:.45},'distance boards')
 flush(berm,{},'tree shade')
 return stats
}
