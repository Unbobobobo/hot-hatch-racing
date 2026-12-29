// Small static meshes in world coordinates. Most pieces share the existing
// track furniture batch and are therefore culled together, by district.
import * as T from 'three'
import {brakingPoint} from './practice.js'
const {min,max,ceil,floor,sin,cos,PI,hypot}=Math
const tint=(c,a)=>new T.Color(c).multiplyScalar(a)

export function toolkit(batch){
 const face=(a,b,c,d,col)=>batch.quad(a,b,c,d,col)
 function block(x,y,z,w,h,l,col,yaw=0){
  const s=sin(yaw),c=cos(yaw)
  const p=(i,j,k)=>[x+i*w*c-k*l*s,y+j*h,z+i*w*s+k*l*c]
  const a=p(-.5,0,.5),b=p(.5,0,.5),d=p(-.5,1,.5),e=p(.5,1,.5)
  const A=p(-.5,0,-.5),B=p(.5,0,-.5),D=p(-.5,1,-.5),E=p(.5,1,-.5)
  face(a,b,e,d,col);face(A,B,E,D,tint(col,.79));face(d,e,E,D,tint(col,1.47))
  face(a,A,D,d,tint(col,.68));face(b,B,E,e,tint(col,.83))
  if(y>1.25)face(a,A,B,b,tint(col,.48))
 }
 function drum(x,y,z,r,h,col,n=10,top=r){
  const p=(k,up)=>[x+(up?top:r)*sin(k*PI*2/n),y+(up?h:0),z+(up?top:r)*cos(k*PI*2/n)]
  for(let i=0;i<n;i++){
   const a=p(i,0),b=p(i+1,0),c=p(i+1,1),d=p(i,1)
   face(a,b,c,d,tint(col,.56+.53*(.5+.5*sin(2*PI*i/n-.45))))
   face(d,c,[x,y+h,z],[x,y+h,z],tint(col,1.25))
  }
 }
 function beam(a,b,r,col){
  const u=new T.Vector3().fromArray(a),v=new T.Vector3().fromArray(b)
  const n=v.clone().sub(u).normalize(),side=new T.Vector3().crossVectors(n,Math.abs(n.y)>.99?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const up=new T.Vector3().crossVectors(side,n).normalize()
  const at=(p,i,j)=>p.clone().addScaledVector(side,r*i).addScaledVector(up,r*j).toArray()
  for(let j of [-1,1]){
   face(at(u,j,-1),at(u,j,1),at(v,j,1),at(v,j,-1),tint(col,j===1?.8:.68))
   face(at(u,-1,j),at(u,1,j),at(v,1,j),at(v,-1,j),tint(col,j===1?1.26:.52))
  }
 }
 return {block,drum,beam,face}
}

// Includes open-track extensions and both slip roads. A support can run down
// to the foundation only where *every* lower deck clears its full footprint.
export function clearanceIndex(t){
 const cells=new Map(),stride=24
 const key=(x,z)=>x*16384+z
 for(const r of [t,...t.cuts]){
  const main=r===t
  for(let s=main?-74:0;s<=r.len+(main?113:1.5);s+=1.5){
   const p=r.at(s),k=key(floor(p.x/stride),floor(p.z/stride))
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push({x:p.x,z:p.z,y:p.y,half:main?t.limitAt(s)+2.08:(r.limitAt?.(s)??r.limit)+.32})
  }
 }
 return (x,z,r,low=-1e5,high=1e5)=>{
  const pad=r+20
  for(let i=floor((x-pad)/stride);i<=floor((x+pad)/stride);i++){
   for(let j=floor((z-pad)/stride);j<=floor((z+pad)/stride);j++){
    const cell=cells.get(key(i,j));if(!cell)continue
    for(const p of cell){
     if(p.y+6.6<low||p.y-2.6>high)continue
     if((p.x-x)**2+(p.z-z)**2<(p.half+r+.24)**2)return false
    }
   }
  }
  return true
 }
}

// Sandstone foundations follow the city down to the water. Keep the
// footprint of each stepped platform clear of all six crossing decks.
export function templeTerraces({t,land,metal,props,clear,rand}){
 const {block}=toolkit(land),detail=toolkit(metal)
 const used=[]
 for(let s=25;s<t.len;s+=24+rand()*17){
  const side=rand()<.5?1:-1
  const p=t.at(s,side*(38+rand()*22)),wide=10+rand()*5
  if(!clear(p.x,p.z,wide*1.48)||used.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<2.1*wide))continue
  used.push(p)
  const y=Math.max(3.5,p.y-10+rand()*13),yaw=p.yaw
  const n=Math.max(3,Math.ceil(y/6))
  for(let k=0;k<n;k++){
   const width=wide*(2-k/n*.68),h=(y+2)/n,bottom=-2+k*h
   block(p.x,bottom,p.z,width,h+.05,width,k%2?0xc3975c:0xb68555,yaw)
   block(p.x,bottom+h-.42,p.z,width+.34,.5,width+.34,0xe5be82,yaw)
  }
  detail.block(p.x,y-.24,p.z,wide*1.42,.55,wide*1.42,0x21685d,yaw)
  const pick=rand()
  if(pick<.26)props.put('temple',p.x,y+.31,p.z,-yaw+PI/2,wide*.032)
  else if(pick<.65)props.put('ruins',p.x,y+.31,p.z,-yaw,wide*.081,rand()<.5?1:0)
  else if(pick<.85)props.put('stele',p.x,y+.31,p.z,-yaw,1.16)
  else props.put('palm',p.x,y+.3,p.z,-yaw,1.4)
 }
}

export function meadowFalls({t,metal,land,props,rand,clear,scene,texture,Batch}){
 const {block,drum,beam,face}=toolkit(metal)
 const fields=toolkit(land)
 const water=new Batch()
 const current=texture(256,512,(g,w,h)=>{
  g.fillStyle='#90cee0';g.fillRect(0,0,w,h)
  for(let k=0;k<1300;k++){
   const x=rand()*w,y=rand()*h,r=.4+rand()*3,l=rand()*131+11
   g.fillStyle=k%4?'rgba(247,255,255,.38)':'rgba(60,137,175,.33)'
   for(const offset of [-h,0])g.fillRect(x,y+offset,r,l)
  }
 })
 function waterfall(s,side,scale){
  const origin=t.at(s,side*47),road=t.at(s)
  const point=(x,y,z)=>[
   origin.x+scale*(road.rz*x-road.rx*side*z),
   road.y+scale*y,
   origin.z-scale*(road.rx*x+road.rz*side*z)
  ]
  for(let k=-6;k<=6;k++){
   const high=34+6*Math.cos(k*1.87)+rand()*4
   const [x,y,z]=point(k*6,-10,-6-rand()*3)
   if(!clear(x,z,10*scale))continue
   fields.drum(x,y,z,10*scale,(high+10)*scale,k%3?0x756e5d:0x86806b,8,6.7*scale)
   fields.drum(x,y+scale*high,z,6.9*scale,scale*1.72,0x588043,8,5.8*scale)
   props.put('pine',x,y+scale*(high+1.32),z,k,scale*(1.3+rand()))
   for(let j=0;j<3;j++){
    const p=point(k*6+rand()*4,j*9-3,-1-rand()*3)
    if(clear(p[0],p[2],5.6*scale))props.put('rock',...p,k+j,scale*(1.5+rand()))
   }
  }
  for(const [x,width,height] of [[-12,4.3,29],[-6,6.3,35],[1,6,41],[9,3.7,31],[14,2.1,28]]){
   const section=(f,lateral)=>point(x+lateral*width*(1+.28*f),height-(height+4)*f,1.8+f*f*5+.2*Math.sin(x))
   for(let j=0;j<8;j++){
    const f=j/8,end=(j+1)/8
    water.quad(section(f,-.5),section(f,.5),section(end,.5),section(end,-.5),0xffffff,x*.1,f*2,x*.1+.75,end*2)
   }
   for(let k=0;k<10;k++){
    const [X,Y,Z]=point(x+(rand()-.5)*width,-4+rand()*2,7+rand()*3)
    drum(X,Y,Z,(1+rand()*2.7)*scale,scale*(.5+rand()*1.4),k%2?0xe3f8f7:0xb3e1df,8,.65*scale)
   }
  }
  for(let i=0;i<20;i++){
   const a=i*PI/10,b=(i+1)*PI/10
   const p=v=>point(26*Math.cos(v),-3.64,8+13*Math.sin(v))
   const centre=point(0,-3.64,8)
   fields.face(centre,p(a),p(b),centre,0x439b9e)
  }
 }
 waterfall(t.len*.355,-1,1)
 waterfall(t.len*.706,1,.87)
 const colors=[0x819d46,0xd9b445,0xaaba50,0xb4bd66,0x9caf51]
 for(let s=32;s<t.len;s+=24){
  for(const side of [-1,1]){
   if(t.jumpAt(s)||t.clearRoad(s,side))continue
   const p=t.at(s,side*27)
   if(!clear(p.x,p.z,14))continue
   const y=p.y-.86,angle=p.yaw
   const stripe=(u,v)=>[p.x+p.rx*u+p.rz*v,y,p.z+p.rz*u-p.rx*v]
   const tone=colors[floor(s/84)%colors.length]
   for(let j=0;j<11;j++){
    const x=-10+j*1.8
    fields.face(stripe(x,-11.9),stripe(x+1.81,-11.9),stripe(x+1.81,11.9),stripe(x,11.9),tint(tone,j%2?.87:1))
   }
   if(rand()<.27){
    for(let k=0;k<3;k++){
     const [x,h,z]=stripe(-6+k*4,2+k*3)
     drum(x,h,z,1.32,1.15,0xc99337,10)
     drum(x,h+.6,z,1.34,.09,0x8e642b,10)
    }
   }
   const a=t.at(s,side*14)
   if(!clear(a.x,a.z,.56))continue
   for(const f of [-1,0,1])block(a.x+f*7.9*a.rz,a.y-.34,a.z-f*7.9*a.rx,.18,1.57,.18,0x856446,angle)
   for(const y of [.31,.88])beam([a.x-8*a.rz,a.y+y,a.z+8*a.rx],[a.x+8*a.rz,a.y+y,a.z-8*a.rx],.075,0xb99b6d)
  }
 }
 for(const [k,s] of [86,310,553,898,1055,1276,1533,1936].entries()){
  const {x,y,z}=t.at(s,k%2?-35:36)
  if(!clear(x,z,16))continue
  const wall=k%2?0xab4e36:0xbf6939
  block(x,y-6,z,14,12,17,wall)
  for(const f of [-1,1]){
   const e=z+f*8.54
   face([x-7,y+6,e],[x+7,y+6,e],[x,y+10,e],[x,y+10,e],wall)
   block(x,y-1,e,5.4,6,.24,0x643f32)
   for(const sign of [-1,1]){
    block(x+sign*6.87,y-.6,e,.3,6.8,.36,0xf2e4ca)
    beam([x+2.6*sign,y,e+f*.19],[x-2.6*sign,y+4.8,e+f*.19],.11,0xeae2ce)
   }
   block(x,y+5,e,6,.32,.42,0xf5eed8)
   face([x,y+10.2,z-9.5],[x+f*7.8,y+5.85,z-9.5],[x+f*7.8,y+5.85,z+9.5],[x,y+10.2,z+9.5],f>0?0x4b5251:0x323d41)
  }
  drum(x+11,y-6,z,3.3,16,0xa49e8a,14)
  drum(x+11,y+10,z,3.5,2.4,0x596164,14,.4)
 }
 water.flush(scene,{map:current})
 return current
}

export function plant({t,metal,paint,land,sign,shade,box,wp,rand,clear,scene,texture,Batch}){
 const {block,drum,beam,face}=toolkit(metal),turquoise=0x61fafa,amber=0xffab45,steel=0x47546b
 const {minX,maxX,minZ,maxZ}=t.bounds
 const deck=0x293748
 // The retaining walls are shared with the elevated contours in embankments.js.
 // Closely spaced downlights model the pools of warm and cool light on
 // alternate decks. The same interval drives the road shader.
 for(let k=0;k<t.len/32+2;k++){
  const s=k*32-4,accent=k%6<3?turquoise:amber
  for(const side of [-1,1]){
   if(t.clearRoad(s,side)||t.clearRoad(s-1.1,side)||t.clearRoad(s+1.1,side))continue
   const x=side*9.96
   const post=t.at(s,x)
   if(t.inCut(post.x,post.z,1.2))continue
   box(s,x,2.41,.155,5.09,.158,steel)
   box(s,x,1.23,.295,2.61,.275,0x36445a)
   box(s,x-side*.15,1.68,.05,.84,.225,accent)
   const a=wp(s,x,4.81),b=wp(s,x-side*1.23,5.68)
   beam(a,b,.116,steel)
   box(s,x-side*1.89,5.62,1.67,.22,.39,0x192334)
   box(s,x-side*1.89,5.485,1.52,.09,.31,0xf0fcff)
   box(s-.18,x-side*1.89,5.62,1.52,.076,.046,accent)
  }
 }
 const logos=new Batch(),labels=['FOUNDRY','TURBINE','STEEL WORKS','POWER GRID','NIGHT SHIFT','LOADING BAY']
 const tex=texture(1024,768,(ctx,w,h)=>{
  for(let i=0;i<6;i++){
   const y=(5-i)*128
   ctx.fillStyle='#101a2c';ctx.fillRect(0,y,w,128)
   ctx.fillStyle=i%2?'#ffb94d':'#58fafa';ctx.fillRect(0,y+4,12,120)
   ctx.font='900 italic 78px Arial, sans-serif';ctx.textAlign='left'
   ctx.fillText('0'+(i+1),32,y+93)
   ctx.fillStyle='#e7f3ff';ctx.fillText(labels[i],179,y+93,788)
   ctx.fillStyle=i%2?'#ffb94d':'#58fafa';ctx.fillRect(1011,y+4,12,120)
  }
 })
 for(const [j,s] of [125,535,1140,1750,2160,2540,3110,3660,4230,4470,5070,5590,6220,6710,6980].entries()){
  if(t.clearRoad(s,1)||t.clearRoad(s,-1)||t.inCut(t.at(s).x,t.at(s).z,11))continue
  const accent=j%2?amber:turquoise
  for(const f of [-1,1]){
   const x=f*10.22
   box(s,x,3.61,.68,7.59,.7,0x314255)
   box(s-.38,x,2.21,.36,3.11,.08,accent)
   box(s,x,6.87,1.52,.71,1.37,steel)
   beam(wp(s,x,4.33),wp(s,x-f*2.35,6.47),.16,0x55758b)
  }
  box(s,0,7.35,21.3,1.65,.72,0x20314e)
  box(s-.12,0,8.18,21.55,.13,.8,accent)
  for(let i=-4;i<=4;i++)box(s,i*2.22,6.42,1.66,.11,.66,i%2?0xeaeffa:accent)
  const a=(x,y)=>{const p=t.at(s);return [p.x+p.rx*x-p.rz*.396,p.y+y,p.z+p.rz*x+p.rx*.396]}
  const idx=j%6
  logos.quad(a(-6.31,6.565),a(6.31,6.565),a(6.31,8.12),a(-6.31,8.12),0xffffff,0,idx/6,1,(idx+1)/6)
 }
 logos.flush(scene,{map:tex})
 // A gridded harbour. Water remains between loading aprons. All structures
 // use a conservative footprint, including overhanging crane booms.
 const occupied=[]
 function reserve(x,z,r,h){
  if(!clear(x,z,r,-1,h)||occupied.some(([u,v,w])=>(x-u)**2+(z-v)**2<(r+w+1.5)**2))return false
  occupied.push([x,z,r]);return true
 }
 const pad=(x,z,r)=>{block(x,-1.6,z,r*1.63,2.22,r*1.62,deck);block(x,.6,z,r*1.63,.25,r*1.62,0x48566b)}
 function stack(x,z,h,r){
  drum(x,.8,z,r,h,0x655767,9,r*.74)
  for(const k of [.58,.74,.9]){
   const a=r*(1.028-.26*k)
   drum(x,h*k,z,a,h*.067,0xbc4c43,9,a-.09)
   drum(x,h*k+h*.067,z,a,.43,0xe6b59c,9)
  }
  drum(x,h+.81,z,r*.93,1.05,0x242d3c,9)
  drum(x,h+1.86,z,r*.81,.42,0xff5a45,9)
  for(const q of [-1,1])block(x+q*r*.68,h+2.25,z,.46,.69,.45,0xff3c38)
 }
 function hall(x,z,h,w,l,accent){
  block(x,.79,z,w,h,l,0x31465d)
  block(x,h+.8,z,w+.48,.72,l+.74,0x506478)
  for(let a=0;a<3;a++){
   const f=(a-1)*w*.284
   block(x+f,h+1.54,z,w*.22,1.5,l*.71,0x2c354a)
   block(x+f,h+3.04,z,w*.21,.24,l*.64,0x64818e)
  }
  for(const f of [-1,1]){
   const xx=x+f*(w/2+.036),zz=z+f*(l/2+.04)
   for(let a=0;a<4;a++){
    const y=h*(.29+.192*a)
    for(let j=-1;j<=1;j++){
     const c=rand()<.21?0x304159:rand()<.21?0xe9bf7b:accent
     block(xx,y,z+j*l*.3,.14,.82,l*.254,c)
     block(x+j*w*.304,y,zz,w*.257,.79,.12,c)
    }
   }
   block(xx,h-.52,z,.19,.21,l*.93,accent)
   block(x,h-.52,zz,w*.92,.23,.18,accent)
  }
 }
 function boiler(x,z,h,r,accent){
  drum(x,.84,z,r,h,0x657187,12)
  for(let i=1;i<=3;i++){
   const y=.8+h*i/3
   drum(x,y-.71,z,r*1.037,.65,0x263547,12)
   drum(x,y-.08,z,r*1.03,.22,accent,12)
  }
  drum(x,h+1,z,r*.99,r*.32,0x647790,12,r*.38)
  drum(x,h+1+r*.32,z,r*.42,1.4,0x273b53,9)
  for(const f of [-1,1])block(x+f*r,.77,z,.31,h+.8,.31,0xc47546)
 }
 function crane(x,z,h){
  const c=0xe2833e
  for(let f of [-1,1]){
   block(x+f*4.6,.78,z,1.4,h,1.74,c)
   beam([x+f*4.6,1,z],[x-f*4.6,h*.49,z],.41,c)
   beam([x+f*4.6,h*.49,z],[x-f*4.6,h,z],.41,c)
  }
  block(x,h,z,34,1.61,2.25,c)
  block(x-4,h+1.61,z,1.05,8.28,1.15,c)
  for(let f of [-1,1])beam([x-4,h+9.67,z],[x+f*16,h+1.54,z],.14,0x8e9ca6)
  block(x-13,h+1.6,z,6.1,2.4,3.2,0x3b4c61)
  block(x+14,h-10,z,.1,10,.1,0x495260)
  block(x+14,h-10.9,z,2.5,.91,1.16,0xffc255)
  block(x-4,h+9.87,z,.68,.94,.86,0xff563f)
 }
 // Landmarks at the eye of the large climbing and descending spirals.
 for(const [x,z,h] of [[502,119,95],[1391,663,75],[726,712,66]]){
  if(!reserve(x,z,20,h+7))continue
  pad(x,z,21);boiler(x,z,h,13.7,amber)
  for(let k=0;k<10;k++){
   const a=PI*k/5
   block(x+13.9*sin(a),3,z+13.9*cos(a),.36,h*.867,.36,k%2?0x309fac:0x96745e)
  }
  stack(x+10,z+11,h*1.08,2.5)
 }
 for(let i=0;i<390;i++){
  const s=-65+rand()*(t.len+140),q=t.at(s,(rand()<.5?-1:1)*(27+rand()*92))
  const x=q.x,z=q.z,h=19+rand()*49,r=13+rand()*9,accent=rand()<.52?0xf1ac5e:0x67b9d4
  const kind=i%7
  if(!reserve(x,z,r+1,h*1.47))continue
  pad(x,z,r)
  if(kind<3)hall(x,z,h*.79,r*1.36,r*1.21,accent)
  else if(kind===3&&r>17.4)crane(x,z,h)
  else if(kind<6)boiler(x,z,h,r*.64,accent)
  else {
   for(const f of [-1,1])stack(x+f*r*.4,z,h*(f===1?1.28:1.03),r*.185)
   block(x,.7,z+3,r*1.36,9,r*.51,0x394960)
  }
 }
 for(let i=0;i<180;i++){
  const x=minX-136+rand()*(maxX-minX+272),z=minZ-136+rand()*(maxZ-minZ+272)
  const r=14+rand()*18,h=25+rand()*92
  if(!reserve(x,z,r,h+6))continue
  pad(x,z,r)
  if(i%4===1)stack(x,z,h,r*.17)
  else{
   block(x,.6,z,r*1.24,h,r*.96,0x202c42)
   for(let j=0;j<6;j++)block(x,h*(.34+.116*j),z,r*1.24+.19,.82,r*.96+.34,j%3===0?0xdb975b:0x428696)
   block(x,h+.6,z,1.2,1.2,1.2,0xff5e4f)
  }
 }
}

export function trainingStrip({t,scene,air,road,metal,paint,sign,shade,land,texture,Batch,asphalt,box,stripeTex,finishTex,logos,finishLogos}){
 const {block,beam,face}=toolkit(metal),w=t.w
 const blue=0x1e5975,white=0xf0f4f3,yellow=0xffc344,ink=0x182738
 const point=(s,x,h=0)=>[x,4+h,-s]
 const lane=(a,x,X,b,c,y=.017)=>paint.quad(point(a,x,y),point(a,X,y),point(b,X,y),point(b,x,y),c)
 const panel=(out,s,x,y,width,h,c)=>out.quad(point(s,x-width/2,y),point(s,x+width/2,y),point(s,x+width/2,y+h),point(s,x-width/2,y+h),c)
 for(let s=-70;s<t.len+165;s+=5){
  road.quad(point(s,-w),point(s,w),point(s+5,w),point(s+5,-w),0xffffff,0,s/13,1,(s+5)/13)
  for(const f of [-1,1]){
   lane(s,(w-.42)*f,(w-.27)*f,s+5,white)
   const braking=s>=brakingPoint&&s<brakingPoint+30
   lane(s,(w-.87)*f,(w-.56)*f,s+5,braking?0xf5a044:0x7aacbd)
   if(braking)lane(s,(w-1.37)*f,(w-.98)*f,s+2.4,yellow)
   box(s+2.5,(w+.47)*f,.36,.63,.94,5.01,s%20===0?blue:0xc0c9c7)
   box(s+2.5,(w+.47)*f,.89,.64,.16,5,braking?yellow:white)
  }
 }
 land.quad([-540,3.71,340],[540,3.71,340],[540,3.71,-1060],[-540,3.71,-1060],0x8fa463)
 const stations=[50,100,150,200,250,brakingPoint,350,t.len]
 const signs=new Batch(),labels=stations.map(v=>v+' m')
 const tex=texture(640,128*stations.length,(ctx,W,H)=>{
  ctx.textAlign='center'
  ctx.font='900 74px "PingFang SC",Arial,sans-serif'
  labels.forEach((title,i)=>{
   const y=128*i
   ctx.fillStyle=stations[i]===brakingPoint?'#d78021':'#153749';ctx.fillRect(0,y,W,128)
   ctx.fillStyle='#fbfcf7';ctx.fillText(title,320,y+91)
   ctx.fillStyle=stations[i]===brakingPoint?'#ffe277':'#ffd23c';ctx.fillRect(0,y,18,128)
  })
 })
 for(const [i,s] of stations.entries()){
  for(const f of [-1,1]){
   const x=f*(w+3.6)
   box(s,x,2.08,.21,4.19,.26,ink)
   signs.quad(point(s-.16,x-2.56,3.05),point(s-.16,x+2.56,3.05),point(s-.16,x+2.56,4.08),point(s-.16,x-2.56,4.08),white,0,1-(i+1)/stations.length,1,1-i/stations.length)
  }
  if(s===brakingPoint)lane(s-.16,-w,w,s+.16,yellow)
 }
 signs.flush(scene,{map:tex})
 for(const s of [0,t.len]){
  if(s)for(let i=0;i<24;i++)for(let j=0;j<3;j++)lane(s-.75+j*.5,w*(i/12-1),w*((i+1)/12-1),s-.25+j*.5,(i+j)%2?ink:white,.038)
  else lane(-.12,-w,w,.12,white)
  const span=w+1.34
  for(const f of [-1,1]){
   box(s,span*f,3.93,.83,8.15,.9,ink)
   box(s,span*f,2.11,.91,4.25,.96,0x91b625)
   beam(point(s,span*f,4.61),point(s,(span-2.65)*f,6.71),.23,blue)
  }
  box(s,0,7.81,span*2+.86,2.16,.83,ink)
  box(s,0,8.94,span*2+.93,.13,.94,0xffd23c)
  const image=s?finishLogos:logos
  image.quad(point(s-.46,-span,6.94),point(s-.46,span,6.94),point(s-.46,span,8.72),point(s-.46,-span,8.72),white)
  for(let j=-2;j<=2;j++)box(s-.28,j*.7,6.48,.49,.28,.24,0xd8fe5f)
 }
 for(const f of [-1,1])for(let j=0;j<22;j++){
  const s=j*24+4,x=f*(w+5.5)
  box(s,x,5.4,.18,11,.21,0x697788)
  box(s,x,11,3.35,1.2,.23,ink)
  for(let n=-2;n<=2;n++)box(s-.17,x+n*.64,11,.57,.93,.18,white)
  if(j%2===0)panel(sign,s+7,x+1.15*f,3.2,2,3,j%4?blue:0xe99032)
 }
 // Grandstand, low pit garages, glazed observation tower and service apron.
 for(let j=0;j<6;j++){
  const s=j*85+26
  for(let i=0;i<9;i++){
   const x=-w-9.2-i*1.39
   box(s,x,.74+i*.61,1.42,1.11,59.56,0x687988)
   box(s,x,1.29+i*.61,1.34,.35,59.55,i%3===0?white:i%3===1?blue:0xc1dd48)
  }
  for(let i=-2;i<=2;i++){
   box(s+i*14,-w-20.4,5.18,.42,10.54,.45,ink)
   beam(point(s+i*14,-w-20,7.1),point(s+i*14,-w-12,10.3),.14,blue)
  }
  box(s,-w-16,10.56,14.81,.51,60.17,0xd2dbdc)
  face(point(s-30.08,-w-23.4,10.29),point(s-30.08,-w-8.6,10.29),point(s+30.08,-w-8.6,10.29),point(s+30.08,-w-23.4,10.29),0x607986)
  box(s,-w-8.55,10.42,.34,.78,60.11,blue)
  const x=w+21
  box(s,x,3.43,18.2,7.46,64.4,0xc8d2d4)
  box(s,x,7.2,18.77,.89,65.11,blue)
  for(let k=-3;k<=3;k++){
   box(s+k*8.88,x-9.21,2.27,.31,4.54,7.67,0x456279)
   box(s+k*8.88,x-9.45,4.81,.31,.55,7.87,k%2?yellow:0xffd23c)
   for(let h=1;h<6;h++)box(s+k*8.88,x-9.38,.71*h,.06,.09,7.65,0x728590)
  }
 }
 for(const [s,x] of [[54,w+32],[369,-w-36]]){
  block(x,3.71,-s,9,19,11,0xbac3c4)
  block(x,22,-s,14.2,1.12,15.6,ink)
  block(x,23.12,-s,12.9,4.13,14,0x3a7089)
  block(x,27.26,-s,14.6,.9,15.8,white)
  block(x,27.96,-s,.21,8,.21,ink)
  block(x,35.72,-s,.42,.66,.38,0xff543e)
 }
 const surface=road.flush(scene,{map:asphalt}),earthmesh=land.flush(scene)
 metal.flush(scene);paint.flush(scene);sign.flush(scene)
 shade.flush(scene,{transparent:true,opacity:.175,depthWrite:false})
 logos.flush(scene,{map:stripeTex});finishLogos.flush(scene,{map:finishTex})
 return {surface,earthmesh,light:()=>{},updateSky:air.updateSky,noise:air.noise}
}

// Each branch retains the road survey's banking at its merge points. Its
// centre section has a local paving treatment and a distinct built landmark.
export function aegean({t,metal,land,box,wp,rand,clear,props}){
 const {block,drum,beam,face}=toolkit(metal),white=0xfffbed,blue=0x125cac,cyan=0x329fc3
 // Raise the actual volcanic coastline continuously under each terrace.
 // The ceiling grid is a minimum over every crossing, not just the nearest
 // projected road. The extra cell diagonal protects the interpolated faces.
 const unit=8.6,x0=t.bounds.minX-176,z0=t.bounds.minZ-176
 const width=ceil((t.bounds.maxX-x0+176)/unit),rows=ceil((t.bounds.maxZ-z0+176)/unit)
 const field=new Float32Array(width*rows).fill(-4),limit=new Float32Array(width*rows).fill(999)
 const stamp=(x,z,r,visit)=>{
  for(let j=max(0,floor((z-z0-r)/unit));j<=min(rows-1,ceil((z-z0+r)/unit));j++){
   for(let i=max(0,floor((x-x0-r)/unit));i<=min(width-1,ceil((x-x0+r)/unit));i++){
    const dx=x0+i*unit-x,dz=z0+j*unit-z,ds=dx*dx+dz*dz
    if(ds<=r*r)visit(j*width+i,Math.sqrt(ds))
   }
  }
 }
 for(const route of [t,...t.cuts]){
  for(let s=0;s<=route.len+1;s+=3.3){
   const p=route.at(s),r=route===t?24:18.4
   stamp(p.x,p.z,r,(index,d)=>{limit[index]=min(limit[index],p.y-3.12-.044*d)})
  }
 }
 const busy=[]
 const reserve=(x,z,r)=>{
  if(!clear(x,z,r)||busy.some(([a,b,c])=>(x-a)**2+(z-b)**2<(r+c-.28)**2))return false
  busy.push([x,z,r]);return true
 }
 function dome(x,y,z,r){
  let last=r
  for(let k=0;k<5;k++){
   const a=k*PI/10,b=(k+1)*PI/10
   drum(x,y+r*sin(a),z,last,r*(sin(b)-sin(a)),tint(blue,1+.09*k),11,r*cos(b))
   last=r*cos(b)
  }
  block(x,y+r-.01,z,.13,1.03,.15,white)
  block(x,y+r+.58,z,.73,.128,.15,white)
 }
 function blossom(x,y,z){
  for(let i=0;i<3;i++){
   const dx=x+(i-1)*.39,dz=z+sin(i*2.4)*.27,dy=y+.32*rand()
   if(i===1)block(dx,dy-.28,dz,1.11,.64,.55,0x438749)
   drum(dx,dy+.13,dz,.4,.44,i%2?0xcf2863:0xef5a88,5,.19)
  }
 }
 function terrace(p,sc,church=false){
  const {x,y,z}=p,r=7.25*sc,h=(church?7.62:4.32+rand()*3.1)*sc
  const w=r*1.31,l=r*1.14
  // Low, rounded volcanic outcrop and a whitewashed parapet on top.
  stamp(x,z,65,(index,d)=>{field[index]=max(field[index],y-.48-max(0,d-r*.94)*1.36)})
  drum(x,-.72,z,r*1.14,y+.52,tint(0xbd9070,.85+rand()*.29),9,r*.99)
  drum(x,y-.21,z,r,.44,0xe0ba91,10,r*.96)
  block(x,y+.13,z,w,h,l,white)
  block(x,y+h,z,w+.24,.36,l+.3,0xe8e7df)
  block(x,y+h+.36,z,w+.02,.19,l+.09,white)
  if(church){
   const rr=2.81*sc
   drum(x,y+h+.47,z,rr,1.76*sc,white,14)
   drum(x,y+h+2.18*sc,z,rr*1.05,.34,blue,14)
   dome(x,y+h+2.18*sc+.28,z,rr*1.05)
   for(let i=0;i<8;i++){
    const a=i*PI*.25
    block(x+sin(a)*rr,y+h+.77,z+cos(a)*rr,.51*sc,.99*sc,.19,0x1c5c89,-a)
   }
   block(x+w*.35,y+h,z-l*.29,1.28*sc,3.2*sc,1.21*sc,white)
   dome(x+w*.35,y+h+3.2*sc,z-l*.29,.79*sc)
  }else{
   block(x-w*.13,y+h+.43,z-.4,w*.57,1.41*sc,l*.53,white)
   block(x-w*.13,y+h+1.82*sc,z-.4,w*.59,.17,l*.55,cyan)
  }
  for(const f of [-1,1]){
   const xx=x+f*w*.5,zz=z+f*l*.5
   for(const j of [-1,0,1]){
    const py=y+(j===0?.19:h*.42),ht=j===0?2.77*sc:1.62*sc
    block(xx,py,z+j*l*.316,.19,ht,1.19*sc,j===0?blue:cyan)
    block(x+j*w*.31,py,zz,1.21*sc,ht,.19,j===0?blue:0x207cbb)
    if(j!==0){
     block(x+j*w*.31,py-.16,zz,1.57*sc,.24,.51,0xe7e0d6)
     block(xx,py-.16,z+j*l*.316,.55,.25,1.46*sc,0xe7e0d6)
    }
   }
   block(x,y+h-.28,zz,w+.17,.14,.17,0x95cddd)
   block(xx,y+h-.28,z,.18,.14,l+.17,0x95cddd)
   if(rand()<.71)blossom(xx+f*.34,y+h*.42,z+l*.31)
   if(rand()<.78)blossom(x+w*.31,y+h*.42,zz+f*.39)
   if(!church)block(x,y+2.97*sc,zz+f*.54,3.55*sc,.21,1.77,blue)
  }
 }
 for(let s=0;s<t.len;s+=15.9+rand()*5.2){
  const inland=1,phase=sin(s/138)+.56*cos(s/67)
  for(const f of [inland,-inland]){
   if(f<0&&(phase<1.15||s>t.len-125||s<115))continue
   if(f>0&&phase<-.78&&rand()<.67)continue
   const sc=.77+rand()*.38,side=f*(12.96+7.5*sc+rand()*4.78)
   const p=t.at(s,side)
   p.y=t.at(s).y-(f>0?1.37:3.51)+rand()*1.38
   if(!reserve(p.x,p.z,8.45*sc))continue
   terrace(p,sc,(s<93&&f>0)||rand()<.235)
  }
  if(phase>-.58){
   const sc=.92+rand()*.61,p=t.at(s+5,42+rand()*15)
   p.y=t.at(s).y+3.87+rand()*7.77
   if(reserve(p.x,p.z,8.45*sc))terrace(p,sc,rand()<.38)
  }
 }
 for(let s=8;s<t.len;s+=13.2){
  for(const f of [-1,1]){
   if(t.clearRoad(s,f)||t.clearRoad(s+2,f))continue
   const p=t.at(s,f*(t.limitAt(s)+.54))
   if(rand()<.54){
    block(p.x,p.y-.17,p.z,.74,1.01,1.37,white,p.yaw)
    blossom(p.x,p.y+.97,p.z)
   }
   if(rand()<.45)continue
   const q=t.at(s+1.4,f*(t.limitAt(s+1.4)+3.03))
   if(!clear(q.x,q.z,.84))continue
   drum(q.x,-.75,q.z,2.31,q.y+.15,0xc59b79,8,1.58)
   props.put('pine',q.x,q.y-.74,q.z,rand()*PI,.86+rand()*.62)
  }
 }
 const vertex=(i,j)=>{
  const id=j*width+i,v=field[id]
  const val=v<0?-4:min(v+sin(i*2.31+j*1.75)*.84+sin(i*.61-j*.85)*.94,limit[id])
  return [x0+unit*i,val,z0+unit*j]
 }
 for(let j=1;j<rows;j++)for(let i=1;i<width;i++){
  const id=j*width+i
  if(max(field[id],field[id-1],field[id-width],field[id-width-1])<=0)continue
  const a=vertex(i-1,j-1),b=vertex(i,j-1),c=vertex(i,j),d=vertex(i-1,j)
  const dh=max(a[1],b[1],c[1],d[1])-min(a[1],b[1],c[1],d[1])
  const col=new T.Color(dh>8.3?0xc28e71:dh<3?0xbda671:0xc9a47a)
  col.multiplyScalar(max(.52,min(1.21,.82+.19*rand()+.018*(a[1]-c[1]))))
  land.quad(a,b,c,d,col)
 }
 for(let s=110;s<t.len;s+=119){
  const p=t.at(s,-67-88*rand())
  if(reserve(p.x,p.z,15))props.put('sailboat',p.x,-.49,p.z,rand()*PI,1.2+rand()*.65)
 }
}
