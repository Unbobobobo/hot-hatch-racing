// The reservoir sits against the back of each weir. The apron, gate piers,
// flowing water, crest crane and bank walls all share one local frame.
import * as THREE from 'three'
const {sin,cos,PI,min,max,abs,floor,ceil,hypot}=Math
const tint=(color,factor)=>new THREE.Color(color).multiplyScalar(factor)
const concrete=0xb8b3a1,shadow=0x586261,steel=0x304746,paint=0x127e81,orange=0xee9b31
export function riverDam({t,metal,land,shade,scene,texture,Batch,clear,props,tools,wp,box,rand}){
 const {block,beam,drum,face}=tools
 const water=new Batch(240,true),spray=new Batch(180,true)
 const foam=texture(256,512,(g,w,h)=>{
  const pix=g.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=4*(y*w+x)
   const flow=x+.8*sin(y*PI/64+x*.09)
   const ribbon=.5+.5*sin(flow*.4+1.5*sin(flow*.067))
   const mist=.28*sin(x*.9+y*PI/128)+.37*sin(x*.13-y*PI/32)+.51*rand()
   const level=min(1,max(0,.34+.46*ribbon+.37*mist))
   pix.data[i]=99+150*level;pix.data[i+1]=178+74*level;pix.data[i+2]=187+66*level;pix.data[i+3]=255
  }
  g.putImageData(pix,0,0)
 })
 function weir(x,z,yaw,height,bays,scale=1){
  const width=23*scale,half=width*bays/2
  const sx=cos(yaw),sz=sin(yaw)
  const at=(u,h,d)=>[x+sx*u-sz*d,h,z+sz*u+sx*d]
  const solid=(u,y,d,w,h,l,c)=>{const [X,Y,Z]=at(u,y,d);block(X,Y,Z,w,h,l,c,yaw)}
  const rod=(a,b,r,c)=>beam(at(...a),at(...b),r,c)
  const top=height+1.9
  const wall=(u,y,d)=>at(u,y,d+21*(1-y/height)**1.65)
  for(let k=0;k<bays;k++){
   const A=-half+k*width,B=A+width,m=(A+B)*.5
   const [X,,Z]=at(m,0,9)
   if(!clear(X,Z,width*.84,-2,top+16))continue
   for(let j=0;j<9;j++){
    const a=height*j/9,b=height*(j+1)/9
    face(wall(A,a,0),wall(B,a,0),wall(B,b,0),wall(A,b,0),tint(concrete,.76+j*.023+(k%2)*.039))
    if(j%2===1)face(wall(A,a,.04),wall(B,a,.04),wall(B,a+.25,.04),wall(A,a+.25,.04),0x777e73)
   }
   solid(m,-1,-6,width+.08,height+1,12,0x848c81)
   solid(m,height-4.7,1.2,width,4.73,2.56,0x586968)
   const wet=(k%5!==0&&k%5!==4)||k===1
   solid(m,height-6.8,2.79,width-3,7.41,.78,wet?0x205355:0x345351)
   for(let j=0;j<5;j++)solid(m,height-6.03+j*1.54,3.23,width-3.48,.22,.37,0x688581)
   for(let j=0;j<9;j++)solid(m+(j-4)*width*.091,height-6.1,3.46,.22,6.38,.29,0x263b3c)
   if(wet){
    const jet=(u,v)=>{
     const y=(height-4.52)*(1-v*v)-.62
     const d=3.86+7.2*v+24*v*v*v
     return at(m+(width*.375+v*1.55)*u,y,d+sin(u*8.6)*.22)
    }
    for(let j=0;j<20;j++){
     const v=j/20,V=(j+1)/20
     for(let col=0;col<4;col++){
      const u=col/2-1,U=u+.5
      water.quad(jet(u,v),jet(U,v),jet(U,V),jet(u,V),tint(0xe7ffff,.8+.19*v+.04*sin(col*2)),col*.37,v*2.4,(col+1)*.37,V*2.4)
     }
    }
    for(let j=0;j<34;j++){
     const u=m+(rand()-.5)*width*1.29,d=33.4+rand()*17,h=.26+rand()*2.42
     const [X,Y,Z]=at(u,-.42,d)
     drum(X,Y,Z,2.52+rand()*2.14,h,j%4===0?0x9ecac8:0xd5e9df,7,1.88)
    }
    for(let j=0;j<22;j++){
     const u=m+(rand()-.5)*width*.95,a=rand()*2.6
     const sprayAt=(U,Y)=>at(u+U,Y,32.1+a)
     spray.quad(sprayAt(-1.86,.1),sprayAt(1.86,.1),sprayAt(2.68,a+2.64),sprayAt(-2.68,a+2.64),0xe8fffc)
    }
   }
   for(const u of [A,B]){
    const wallColor=k%2?0x9c9f92:0xadb09f
    for(let j=0;j<7;j++){
     const a=(height+3)*j/7,b=(height+3)*(j+1)/7
     const depth=7+(1-j/7)**1.5*23
     solid(u,a-.76,depth*.5-1.5,3.47,b-a+1.05,depth,wallColor)
    }
    solid(u,top-1.08,2.17,4.24,3.58,7.36,concrete)
    solid(u,top+2.51,2.17,4.08,.44,7.51,paint)
    solid(u,top+2.98,2.17,.21,3.12,.21,steel)
    solid(u,top+6.02,2.17,.43,.54,.42,0xf44629)
   }
   solid(m,top+.3,1.55,width+.12,.8,6.44,0xe0dcc6)
   for(const f of [-1,1])rod([A,top+2.54,1.5+3*f],[B,top+2.54,1.5+3*f],.1,0xe4912c)
   if(k%4===2){
    solid(m,top+1,-1.66,13,6.25,8.3,0xe1e0d3)
    solid(m,top+3.41,2.56,12.59,2.09,.26,0x2d535f)
    for(let i=-3;i<=3;i++)solid(m+i*1.63,top+3.38,2.75,.13,2.25,.21,0xd0d7d0)
    solid(m,top+7.19,-1.63,14.34,.88,9.48,paint)
   }
  }
  // A yellow travelling gantry is visible at the crest over the spray.
  const crane=height+6
  for(const u of [-39,39]){
   for(const d of [-1,6])rod([u,crane-3,d],[u*.85,crane+12,d],.84,orange)
   rod([u,crane+11,-2],[u,crane+11,7],.61,0x9e6125)
  }
  for(const d of [0,5]){
   for(const h of [11,15])rod([-56,crane+h,d],[56,crane+h,d],.41,orange)
   for(let i=0;i<28;i++)rod([-56+4*i,crane+(i%2?11:15),d],[-52+4*i,crane+(i%2?15:11),d],.24,0xc07222)
  }
  solid(7,crane+11,2.5,5.78,4.95,7.98,0xea9d2c)
  solid(7,crane+12,6.56,4.55,2.38,.2,0x263c42)
  for(const f of [-1,1]){
   const u=f*(half+23)
   for(let j=0;j<9;j++){
    const [X,Y,Z]=at(u+f*9*j,-2,12*sin(j*3))
    if(clear(X,Z,27))drum(X,Y,Z,26,height+rand()*33+6,0x68786b,8,19)
   }
  }
 }
 weir(826,43,PI*.5,87,18)
 weir(1427,867,PI,76,14,.96)
 weir(1875,693,PI*.5,61,9)
 weir(2218,1124,0,66,14)
 weir(2556,1950,PI,58,16)
 weir(3114,1397,0,52,16)
 // Narrow high reservoir on the upstream side of the starting straight.
 for(let s=-65;s<341;s+=5){
  const p=t.at(s),q=t.at(s+5)
  const upper=(p,x,y)=>[p.x+p.rx*x,y,p.z+p.rz*x]
  const a=upper(p,-10,65.6),b=upper(q,-10,65.6),c=upper(q,-340,65.6),d=upper(p,-340,65.6)
  land.quad(a,b,c,d,tint(0x33787c,.98+.031*sin(s*.163)))
  if(s%20===0){
   const [X,Y,Z]=upper(p,-24,65.48)
   drum(X,Y,Z,1.32,1.68,0xf59a22,9,.52)
   drum(X,Y+1.54,Z,.27,.85,0xfff7e0,8)
  }
 }
 // Continuous flared concrete dam faces below the two crest straights.
 for(const [a,b,f] of [[-63,350,1],[2672,3028,1],[5089,5350,-1]]){
  for(let s=a;s<b;s+=4){
   const edge=(d,v)=>{
    const p=t.at(d),off=f*(9.8+v*v*18)
    return [p.x+p.rx*off,p.y*(1-v)-1.6,p.z+p.rz*off]
   }
   const p=t.at(s,17*f)
   if(!clear(p.x,p.z,3.5,-1,p.y-4.2))continue
   for(let j=0;j<6;j++){
    const v=j/6,V=(j+1)/6
    face(edge(s,v),edge(s+4,v),edge(s+4,V),edge(s,V),tint(concrete,.83+.08*(j%2)))
   }
  }
 }
 // Forested valley walls are a continuous, coarsely sampled heightfield.
 // Keep the cliffs out of the full road corridor, including bridge ramps.
 const {minX,maxX,minZ,maxZ}=t.bounds,step=16,grid=[]
 for(let z=minZ-305;z<maxZ+304;z+=step){
  const row=[]
  for(let x=minX-304;x<maxX+305;x+=step){
   const X=x+rand()*4,Z=z+rand()*4
   const river=74+(.52*X)+77*sin(X/322)+46*sin(X/97)
   const r=abs(Z-river)
   const h=14+28*sin(X/101)*cos(Z/64)+13*sin(X/26+Z/43)+min(164,max(0,r-178)*.45)
   const open=weirLake(X,Z)
   let y=open?-3:h+rand()*7
   if(y>=-2){
    if(!clear(X,Z,25))y=-3
    else if(!clear(X,Z,39))y=min(y,15)
    else if(!clear(X,Z,67))y=min(y,38)
   }
   row.push([X,y,Z])
  }
  grid.push(row)
 }
 function weirLake(x,z){
  return x<400&&z<10||hypot(x-693,z-43)<244||hypot(x-1427,z-780)<173||
   hypot(x-1800,z-693)<146||hypot(x-2218,z-1175)<204||
   hypot(x-2556,z-1892)<215||hypot(x-3114,z-1464)<201
 }
 for(let j=1;j<grid.length;j++)for(let i=1;i<grid[j].length;i++){
  const a=grid[j-1][i-1],b=grid[j-1][i],c=grid[j][i],d=grid[j][i-1]
  const high=max(a[1],b[1],c[1],d[1])
  if(high<0)continue
  const steep=high-min(a[1],b[1],c[1],d[1])
  const tone=steep>14?0x677064:high>72?0x345747:0x537753
  land.quad(a,b,c,d,tint(tone,.76+rand()*.24+(c[1]-a[1])*.004))
  if(steep<11&&a[1]>1&&rand()<.22)props.put('pine',a[0],a[1]-.7,a[2],rand()*PI,1+rand()*1.1)
 }
 function pylon(s,side){
  const p=t.at(s,side*37)
  if(!clear(p.x,p.z,8.8))return
  const h=max(26,p.y+16)
  const base=([x,y,z])=>[p.x+x,y,p.z+z]
  for(const x of [-1,1])for(const z of [-1,1]){
   const leg=v=>base([x*(3.8-3.1*v),h*v,z*(3.8-3.1*v)])
   const cross=v=>base([-x*(3.8-3.1*v),h*v,z*(3.8-3.1*v)])
   beam(leg(0),leg(1),.17,steel)
   for(let j=0;j<8;j++){
    beam(leg(j/8),cross((j+1)/8),.086,steel)
    beam(leg(j/8),cross(j/8),.079,steel)
   }
  }
  for(const k of [0,1,2]){
   const y=h-2.4-k*3.48,w=6.3+k*.7
   block(p.x,y,p.z,2*w,.29,.52,steel)
   for(const f of [-1,1])drum(p.x+f*(w-.3),y-1.72,p.z,.25,1.78,0x8dbdbc,7)
  }
  block(p.x,h,p.z,.59,.81,.58,0xff4e33)
 }
 for(let j=0;j<33;j++)pylon(60+201*j,j%4<2?1:-1)
 for(let s=12;s<t.len;s+=18.3){
  if(t.jumpAt(s))continue
  const f=floor(s/150)%2?1:-1
  if(t.clearRoad(s,f)||t.clearRoad(s-2,f)||t.clearRoad(s+2,f))continue
  const p=t.at(s,f*10.05)
  if(t.inCut(p.x,p.z,1.44))continue
  box(s,10*f,2.41,.17,5.09,.17,steel)
  beam(wp(s,10*f,4.82),wp(s,8.35*f,5.93),.106,steel)
  box(s,8.19*f,5.83,1.4,.24,.57,0xf6f3dc)
  box(s,10*f,1.45,.246,.65,.24,orange)
 }
 // Gate towers and maintenance footways flank the three road breaks.
 for(const [i,j] of t.jumps.entries()){
  for(const end of [j.from-10,j.to+12]){
   for(const f of [-1,1]){
    const x=12.1*f,p=t.at(end,x)
    if(t.inCut(p.x,p.z,3.2))continue
    box(end,x,-p.y*.5+4.1,4.2,p.y+9.5,7.6,concrete)
    box(end,x,5.2,4.37,2.55,7.84,paint)
    for(let k=-2;k<=2;k++)box(end+k*1.34,x-2.22*f,5.3,.11,1.7,.96,0x27485c)
    box(end,x,8.43,4.81,.57,8.15,orange)
    box(end,x,9.5,.26,2.1,.26,steel)
    box(end,x,10.6,.55,.54,.55,0xf44727)
   }
   if(end<j.from){
    box(end,0,8.6,21.3,.84,1.28,orange)
    for(let k=-5;k<=5;k++)box(end,k*1.7,8.02,.89,.23,.26,0xffe28d)
   }
  }
  const sign=texture(768,144,(g,w,h)=>{
   g.fillStyle='#0d4142';g.fillRect(0,0,w,h)
   g.fillStyle='#ffca5a';g.fillRect(0,0,14,h);g.fillRect(w-14,0,14,h)
   g.font='bold 64px "PingFang SC","Microsoft YaHei",sans-serif';g.textAlign='center'
   g.fillStyle='#f4faf4';g.fillText('拦江大坝   /   0'+(i+1)+' 号闸',w/2,96)
  })
  const label=new Batch()
  const A=j.from-10
  label.quad(wp(A-.73,-5.46,7.5),wp(A-.73,5.46,7.5),wp(A-.73,5.46,9.53),wp(A-.73,-5.46,9.53),0xffffff)
  label.flush(scene,{map:sign})
  shade.quad(wp(A-1,-9,.04),wp(A-1,9,.04),wp(A+2,9,.04),wp(A+2,-9,.04),0x1c2d37)
 }
 water.flush(scene,{map:foam})
 spray.flush(scene,{transparent:true,opacity:.157,depthWrite:false})
 return foam
}
