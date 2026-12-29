// 盘根错节 · rows of old tong lau, with ground-floor trades and projecting
// enamel lightboxes. All art is local, painted once onto two texture atlases.
import {Color,DataTexture,LinearFilter,Vector4} from 'three'
import {toolkit} from './site.js'
const {sin,abs,min,max,hypot,floor,ceil}=Math
const tint=(c,f)=>new Color(c).multiplyScalar(f)
const trades=[
 ['金龍冰室','GOLDEN DRAGON', '#be323b','#fff2b9'],
 ['永安大押','WING ON PAWN','#11695e','#f4d775'],
 ['九龍酒家','KOWLOON HOUSE','#922e32','#fff0bd'],
 ['南華電器','SOUTH ELECTRIC','#254465','#84f6ff'],
 ['美華照相','MEI WAH STUDIO','#4a395d','#ffc5cd'],
 ['和記麵家','WO KEE NOODLES','#e5ac45','#68232b'],
 ['德興茶樓','TAK HING TEA','#3a6750','#f7e3a3'],
 ['大同車房','TAI TUNG MOTOR','#1f404e','#fff292'],
 ['明記燒味','MING KEE BBQ','#cd3d2a','#ffe3a3'],
 ['星光戲院','STAR THEATRE','#433857','#ff88a0'],
 ['龍城餅家','LUNG SHING','#105e77','#fefcdf'],
 ['環球藥房','GLOBAL PHARMACY','#22766c','#eeffcd'],
 ['紅棉旅館','KAPOK HOTEL','#b73155','#fff6df'],
 ['富興五金','FOO HING CO.','#804336','#ffd485'],
 ['勝利眼鏡','VICTORY OPTICAL','#2e537d','#d7f7ff'],
 ['金鳳茶餐廳','GOLDEN PHOENIX','#a23d39','#ffe18b']
]
const windowColors=['#172737','#213646','#354b54','#637379','#58727b','#425963','#264052']
const plaster=['#bcaa91','#9b9a8d','#949d95','#9fa6ac','#b18b78','#90979d','#879e99','#b79b8e','#999687','#a3adab','#9c8b84','#968d84','#9aafa1','#a8a39e','#c5a48e','#819494']
const cols=4,unit=320,dim=unit*4
function apartmentArt(texture,rand){
 return texture(dim,dim,(g)=>{
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const pick=a=>a[floor(rand()*a.length)]
  for(let k=0;k<16;k++){
   g.save();g.translate((k%cols)*unit,floor(k/cols)*unit)
   rect(0,0,unit,unit,plaster[k])
   for(let q=0;q<360;q++){
    const x=floor(rand()*unit),y=floor(rand()*unit)
    rect(x,y,min(unit-x,rand()*24+1),min(unit-y,rand()*15+1),q%3?'#241d1911':'#fffde00b')
   }
   const rs=4,bays=k%3===0?3:4,span=unit/bays
   for(let j=0;j<rs;j++){
    const y=j*80
    rect(0,y,unit,5,'#24343990');rect(0,y+5,unit,5,'#222a3027')
    rect(0,y+75,unit,3,'#e5d1b654')
    for(let d=0;d<bays;d++){
     const x=d*span+7,w=span-17
     const y0=y+13
     rect(x-2,y0-1,w+6,56,'#3c382b7c')
     rect(x,y0,w,50,'#243443')
     const tone=rand()<.215?pick(['#efb562','#ffd196','#f6c576','#a4dadb']):pick(windowColors)
     const panes=k%3===0?4:3
     for(let i=0;i<panes;i++){
      const xp=x+3+i*(w-4)/panes,W=(w-4)/panes-2
      rect(xp,y0+3,W,43,tone)
      rect(xp,y0+3,W,11,'#e4f0ee27');rect(xp,y0+14,W,2,'#a4a194')
      rect(xp,y0+16,W,2,'#0b22242b')
      if(rand()<.54){
       const h=14+floor(rand()*24)
       rect(xp,y0+3,W,h,pick(['#97816c80','#d7c6a189','#e4cdad99','#101d3696','#edb9a688']))
       for(let l=4;l<h+1;l+=3)rect(xp,y0+l,W,1,'#1407172a')
      }else{
       rect(xp,y0+17,W*.43,29,'#23324741')
       rect(xp,y0+42,W,4,'#14171947')
      }
     }
     rect(x-3,y0+49,w+7,5,'#a99f8b');rect(x-2,y0+54,w+5,3,'#17212b97')
     if((d+j+k)%3===0){
      rect(x-1,y0+34,w+3,2,'#353e41')
      for(let l=1;l<w;l+=7)rect(x+l,y0+34,1,16,'#202831')
     }
     if(rand()<.50){
      const left=rand()<.5?x+3:x+w-24,Y=y0+39
      rect(left+3,Y+3,24,17,'#09161fb1')
      rect(left,Y,23,16,'#d1cabc');rect(left+1,Y+1,20,1,'#e5dfd3')
      for(let l=0;l<5;l++)rect(left+2,Y+4+2*l,11,1,'#465355')
      rect(left+15,Y+3,6,9,'#ada99c')
     }
     if(rand()<.38)for(let n=0;n<6;n++){
      const x0=x+rand()*w
      rect(x0,y0+57,1+rand()*2,rand()*9,'#3f362928')
     }
    }
   }
   for(const x of [2,unit-8,span-4]){
    rect(x,0,6,unit,'#333e45ac');rect(x+1,0,3,unit,'#958f83')
    for(let q=6;q<unit;q+=32)rect(x-1,q,8,2,'#4a504e')
   }
   g.restore()
  }
 })
}
// Store fronts occupy the upper half of the atlas. Their separate hanging
// signs have front and rear faces, so characters are readable on both sides.
const signW=128,signH=512,artW=2048,artH=1536,shopW=512,shopH=256
function tradeArt(texture,rand){
 return texture(artW,artH,g=>{
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const font=(size,weight=800)=>weight+' '+size+'px "PingFang TC","Noto Sans CJK TC","Microsoft YaHei",sans-serif'
  g.textAlign='center';g.textBaseline='middle'
  trades.forEach(([name,en,color,ink],k)=>{
   g.save();g.translate((k%4)*shopW,floor(k/4)*shopH)
   rect(0,0,shopW,shopH,'#333434')
   rect(4,2,504,82,color)
   rect(13,8,486,2,ink);rect(13,77,486,2,ink)
   g.fillStyle=ink;g.font=font(52,900)
   const chars=[...name]
   chars.forEach((c,i)=>g.fillText(c,105+302*i/(chars.length-1),39,60))
   g.font='bold 12px sans-serif';g.fillText(en.split('').join(' '),256,66,356)
   rect(2,84,508,7,'#e1d6b7');rect(0,91,512,10,'#201f20')
   for(let j=0;j<4;j++){
    const a=j*124+10,Y=106
    if(k%4===1&&j<3){
     rect(a,Y,117,144,'#343e45')
     for(let l=0;l<27;l++)rect(a,Y+3+l*5,117,2,l%2?'#596268':'#717174')
     if(j===1){
      rect(a+14,Y+20,91,57,'#69382c')
      g.font=font(29);g.fillStyle='#ffd292';g.fillText('休息',a+59,Y+49,82)
     }
     continue
    }
    if((k+j)%3===2){
     rect(a,Y,117,141,'#121d27')
     rect(a+6,Y+3,104,103,j%2?'#66888e':'#426277')
     rect(a+7,Y+3,28,103,'#c8dde130')
     rect(a+8,Y+7,100,7,'#fde5a9')
     rect(a+57,Y+5,4,114,'#152832')
     rect(a+4,Y+66,109,4,'#192d35')
     rect(a+4,Y+107,109,30,'#334649')
     continue
    }
    rect(a,Y,117,144,rand()<.38?'#79705b':'#2f4146')
    if((j+k)%5===0){
     for(let l=0;l<22;l++)rect(a,Y+4+l*6,117,2,'#252f3e')
     continue
    }
    rect(a+6,Y+3,106,22,rand()<.48?'#ace6d7':'#ffd38c')
    rect(a+6,Y+32,106,100,rand()<.4?'#4e7374':'#956539')
    for(let shelf=0;shelf<3;shelf++){
     for(let item=0;item<9;item++){
      const h=7+rand()*13
      rect(a+9+11*item,Y+59+shelf*30-h,8,h,['#fabe80','#263430','#bbd3bf','#9f4c39','#433634'][floor(rand()*5)])
     }
     rect(a+6,Y+59+shelf*30,106,5,'#21323b')
    }
    rect(a+57,Y+27,6,110,'#202830');rect(a+10,Y+28,13,99,'#a5cfdb4a')
   }
   g.restore()
   g.save();g.translate(k*signW,4*shopH)
   rect(0,0,128,512,'#1a2229')
   rect(4,4,120,504,color)
   rect(8,8,112,496,'#0e0e2445')
   for(const x of [8,116])rect(x,8,4,496,ink)
   for(const y of [8,500])rect(8,y,112,4,ink)
   g.font=font(chars.length===4?90:81,900)
   g.shadowBlur=12;g.shadowColor=ink;g.fillStyle=ink
   chars.forEach((c,i)=>g.fillText(c,64,31+447*(i+.5)/chars.length,101))
   g.shadowBlur=0
   for(let i=0;i<9;i++)for(const y of [22,490])rect(19+i*11,y,4,3,ink)
   g.restore()
  })
 })
}
const uv=(batch,pts,pixel,atlas,tone=0xffffff)=>{
 const [x,y,w,h]=pixel,[W,H]=atlas
 batch.quad(...pts,tone,(x+1.5)/W,1-(y+h-1.5)/H,(x+w-1.5)/W,1-(y+1.5)/H)
}
const aptSize=[dim,dim],shopSize=[artW,artH]
function residential(buf,p0,p1,bottom,roof,k,tone){
 const levels=max(1,Math.round((roof-bottom)/12.75))
 for(let i=0;i<levels;i++){
  const lo=bottom+(roof-bottom)*i/levels,hi=bottom+(roof-bottom)*(i+1)/levels
  const n=(k+i*5)%16
  uv(buf,[[p0[0],lo,p0[2]],[p1[0],lo,p1[2]],[p1[0],hi,p1[2]],[p0[0],hi,p0[2]]],[(n%cols)*unit,floor(n/cols)*unit,unit,unit],aptSize,tone)
 }
}
function hollow(t){
 // Mark a building plot at its actual position, rather than at the route's
 // lateral coordinate alone. This protects all eight branches and the ramps
 // that pass underneath the building's own street.
 const cells=new Map(),key=(x,z)=>floor(x/26)*8192+floor(z/26)
 for(const r of [t,...t.cuts]){
  const main=r===t
  for(let s=main?-76:0;s<=r.len+(main?115:.8);s+=1.95){
   const p=r.at(s),id=key(p.x,p.z)
   let group=cells.get(id)
   if(!group)cells.set(id,group=[])
   group.push({x:p.x,z:p.z,w:main?10.7:r.limit+1.0})
  }
 }
 return (p,w,d,side,span)=>{
  const reach=hypot(w/2,span+d)+12
  for(let i=floor((p.x-reach)/26);i<=floor((p.x+reach)/26);i++){
   for(let j=floor((p.z-reach)/26);j<=floor((p.z+reach)/26);j++){
    const group=cells.get(i*8192+j)
    if(!group)continue
    for(const q of group){
     const x=q.x-p.x,z=q.z-p.z
     const across=(x*p.rx+z*p.rz)*side,along=x*p.rz-z*p.rx
     const dx=max(0,span-across,across-span-d),dz=max(0,abs(along)-w*.5)
     if(dx*dx+dz*dz<q.w*q.w)return false
    }
   }
  }
  return true
 }
}

// A static light field baked from the actual shop positions. RGB is local
// sign light; alpha stores the highest deck. Lower lanes under an overpass
// shade independently, without shadow-map passes on the phone.
function cityField(t){
 const {minX,minZ,maxX,maxZ}=t.bounds,step=2.5
 const x0=minX-125,z0=minZ-125
 const w=ceil((maxX-minX+250)/step),h=ceil((maxZ-minZ+250)/step)
 const data=new Uint8Array(w*h*4)
 const map=new DataTexture(data,w,h)
 map.magFilter=map.minFilter=LinearFilter
 map.needsUpdate=true
 for(const r of [t,...t.cuts]){
  const half=r.limit/step+.6
  for(let s=r===t?-73:0;s<r.len+(r===t?112:1);s+=step*.93){
   const p=r.at(s)
   const x=(p.x-x0)/step-.5,z=(p.z-z0)/step-.5
   for(let j=max(0,ceil(z-half));j<=min(h-1,floor(z+half));j++){
    for(let i=max(0,ceil(x-half));i<=min(w-1,floor(x+half));i++){
     if((i-x)**2+(j-z)**2>half*half)continue
     const at=(i+w*j)*4+3
     data[at]=max(data[at],min(255,floor(2*(p.y+16))))
    }
   }
  }
 }
 function lamp(p,side,code){
  const x=(p.x+side*p.rx*6.1-x0)/step-.5,z=(p.z+side*p.rz*6.1-z0)/step-.5
  const tint=new Color(trades[code][2]).lerp(new Color(trades[code][3]),.23).convertLinearToSRGB()
  const amp=code%4===1?80:207
  for(let j=max(0,ceil(z-4));j<=min(h-1,floor(z+4));j++)for(let i=max(0,ceil(x-4));i<=min(w-1,floor(x+4));i++){
   const at=(i+w*j)*4,offset=((i-x)*p.rx+(j-z)*p.rz)
   const v=amp*Math.exp(-((i-x)**2+(j-z)**2+offset**2)*.24)
   data[at]=min(255,data[at]+v*tint.r)
   data[at+1]=min(255,data[at+1]+v*tint.g)
   data[at+2]=min(255,data[at+2]+v*tint.b)
  }
 }
 return {map,extent:new Vector4(x0,z0,w*step,h*step),lamp}
}
const awns=[0x276452,0xc75c44,0x417376,0x733749,0x896645,0x304d69]
export function kowloonScene({t,land,clear,scene,texture,Batch,mobile,rand}){
 const field=cityField(t)
 const walls=new Batch(114,true),shops=new Batch(114,true)
 const apt=apartmentArt(texture,rand),lights=tradeArt(texture,rand)
 const details=new Batch(105),{beam,drum,block}=toolkit(details)
 const fit=hollow(t)
 const recent=[]
 const bottom=min(-4,...t.pts.map(p=>p.y-6),...t.cuts.flatMap(c=>c.pts.map(p=>p.y-6)))
 const stats={shops:0,signs:0,towers:0,wires:0,lanterns:0,byRoute:[]}
 const cache=new Map()
 const color=(hex,f=1)=>{
  const id=hex*1024+Math.round(f*100)
  if(!cache.has(id))cache.set(id,tint(hex,f))
  return cache.get(id)
 }
 // Blocks are locally aligned to the street; the widths of doorways and
 // apartments remain stable even where the gradient changes sharply.
 function frontage(r,s,side,width,depth,setback,index){
  const p=r.at(s),street=p.y-.88
  const x0=r.limit+setback
  if(!fit(p,width+.6,depth+1.3,side,x0-1.3))return false
  const zone=(floor(s/420)+5)%5
  let code=(index+floor(rand()*15))%16
  while(recent.includes(code))code=(code+5)%16
  recent.push(code)
  if(recent.length>5)recent.shift()
  field.lamp(p,side,code)
  const roof=street+5+3.14*(4+floor(rand()*6)+(zone===2?4:zone===4?2:0))
  const a=width*.5
  // Local u points to the right when viewing the storefront from the road.
  const pt=(u,y,v=0)=>[p.x+side*((x0+v)*p.rx-u*p.rz),y,p.z+side*((x0+v)*p.rz+u*p.rx)]
  const face=(x,X,h,H,v=0)=>[pt(x,h,v),pt(X,h,v),pt(X,H,v),pt(x,H,v)]
  const slab=(lo,hi,v,V,y,tone)=>details.quad(pt(lo,y,v),pt(hi,y,v),pt(hi,y,V),pt(lo,y,V),tone)
  const shell=floor(rand()*16),lit=side*p.rx*.5-side*p.rz*.7
  const mainColor=color(0xf7ecdf,.71+.16*lit+rand()*.16)
  const other=color(0xbec8ce,.68+.21*rand())
  const foot=street-.16
  // Build a sidewalk from the curb to the shop, but only where a second
  // road cannot pass through the plot. A tiered district has no ground
  // plane at the height of its shop doors.
  if(r===t&&!t.clearRoad(s,side)&&!t.clearRoad(s+a,side)&&!t.clearRoad(s-a,side)){
   const inner=10.05-x0
   const extended=pt(0,0,inner)
   if(!t.inCut(extended[0],extended[2],a+2.5)){
    const contact=u=>pt(u,foot+.07-side*u*p.slope,inner)
    const stop=u=>pt(u,p.y+side*p.bank*9.95-.115-side*u*p.slope,inner)
    const corner=u=>pt(u,foot+.065,-1.16)
    const A=stop(-a),B=stop(a),C=corner(a),D=corner(-a)
    // The contact follows the actual bank and grade. The shop end stays
    // level to meet the entrance, including on the 8% climb.
    const free=[A,B].every(([x,y,z])=>clear(x,z,.9,bottom,y-3.8))
    if(free){
     details.quad(A,B,C,D,0x797577)
     const a0=contact(-a),b0=contact(a)
     a0[1]=min(a0[1],A[1]-.9);b0[1]=min(b0[1],B[1]-.9)
     details.quad(a0,b0,B,A,0x464749)
    }
   }
  }
  // Tie every shop to a continuous apron and dark riser. Both remain
  // inside the survey rectangle, including the inside of hairpin turns.
  slab(-a,a,-1.28,.03,foot+.055,0x948981)
  details.quad(...face(-a,a,foot-1.28,foot+.057,-1.28),0x555556)
  residential(walls,pt(-a,0),pt(a,0),street+4.8,roof,shell,mainColor)
  if(foot>bottom+.3)residential(walls,pt(-a,0),pt(a,0),bottom,foot,shell+3,other)
  residential(walls,pt(a,0,depth),pt(-a,0,depth),bottom,roof,(shell+2)%16,other)
  for(const f of [-1,1])residential(walls,pt(f*a,0),pt(f*a,0,depth),bottom,roof,(shell+7)%16,other)
  slab(-a,a,0,depth,roof,0x676969)
  slab(-a-.12,a+.12,-.31,depth,roof+.08,0x93948b)
  details.quad(...face(-a-.1,a+.1,roof-.26,roof+.08,-.26),0x545854)
  uv(shops,face(-a,a,foot,street+4.801),[(code%4)*shopW,floor(code/4)*shopH,shopW,shopH],shopSize)
  const awn=awns[(code+zone)%awns.length]
  if(index%5!==1){
   const x=a-.14
   details.quad(pt(-x,street+2.72,-1.21),pt(x,street+2.72,-1.21),pt(x,street+3.15),pt(-x,street+3.15),color(awn,1.18))
   details.quad(...face(-x,x,street+2.46,street+2.72,-1.21),color(awn,.86))
   if(index%3===0)for(let j=0;j<6;j++){
    const u=-x+j*2*x/6,w=x/9
    details.quad(pt(u,street+2.735,-1.215),pt(u+w,street+2.735,-1.215),pt(u+w,street+3.161),pt(u,street+3.161),0xe7ccac)
   }
  }
  // Solid bay windows disrupt the flush skyline. The shape remains flat at
  // the shop entrance, so the two rows have independent widths and colours.
  if(index%4!==2){
   const l=-a+.5+rand()*.55,L=l+width*(.33+.18*rand()),h=street+5.04,H=roof-.59,D=-.67
   const n=(shell+4)%16
   residential(walls,pt(l,0,D),pt(L,0,D),h,H,n,mainColor)
   for(const f of [l,L])details.quad(pt(f,h,D),pt(f,h),pt(f,H),pt(f,H,D),0x656567)
   slab(l,L,D,0,h,0x363d42);slab(l,L,D,0,H,0x9c9c92)
   for(let y=h+3.12;y<H;y+=6.24)details.quad(...face(l,L,y-.11,y,-.71),0x746e62)
  }
  // Close-range air conditioner boxes and exposed drainage pipes.
  const drain=pt(a-.22,street+2.6,-.12)
  beam(drain,pt(a-.22,roof+.42,-.12),.079,0x515e63)
  const units=2+(index%2)
  for(let j=0;j<units;j++){
   const x=a-1.36-rand()*1.3,y=street+6.7+j*3.2
   const q=pt(x,y,-.31)
   if(mobile&&j>0)continue
   block(...q,.48,.63,1.16,0xa9aa9e,p.yaw)
   details.quad(...face(x-.5,x+.43,y+.11,y+.52,-.561),0x40494c)
   details.quad(...face(x-.47,x+.17,y+.28,y+.357,-.575),0xb5b29b)
  }
  if(index%3===0){
   const q=pt(.1,roof+.07,depth*.5)
   block(...q,3.1,2.05,3.87,0x675e59,p.yaw)
   if(index%2===0)drum(q[0],q[1]+2.05,q[2],1.12,1.67,0x727778,6,1.13)
   else{
    const rod=pt(-1,roof+.09,2)
    beam(rod,pt(-1,roof+5.75,2),.067,0x4c5355)
    for(let j=0;j<2;j++)beam(pt(-2.34,roof+5+j*.5,2),pt(.34,roof+5+j*.5,2),.046,0x394248)
   }
  }
  // Projecting shop sign attached by a pair of brackets, with a distinct
  // face on each side. UV orientation follows the driver's direction.
  if(index%3!==2){
   const u=(.2-rand()*.38)*width
   const y=street+5.72+rand()*3.2,H=4.3+rand()*3.9
   const near=-.87,far=near-H/4
   const z=pt(u,0,far*.5)
   if(clear(z[0],z[2],abs(far)*.51,y-.19,y+H+.14)){
    for(const j of [.32,H-.35])beam(pt(u,y+j,0),pt(u,y+j,far+.27),.065,0x262f39)
    for(const sideFace of [-1,1]){
     const v=sideFace===1?far:near,V=sideFace===1?near:far,X=u+sideFace*.085
     uv(shops,[pt(X,y,v),pt(X,y,V),pt(X,y+H,V),pt(X,y+H,v)],[code*signW,4*shopH,signW,signH],shopSize)
    }
    details.quad(...face(u-.086,u+.086,y,y+H,far),0x38272e)
    slab(u-.086,u+.086,far,near,y,0x332733)
    stats.signs++
   }
  }
  stats.shops++
  return true
 }
 // Each branch gets its own shop fronts, including those running underneath
 // or just inside another bend. Shorter plots fit the tightest alley sections.
 for(const [route,r] of [t,...t.cuts].entries()){
  const before=stats.shops,main=!route
  for(const side of [-1,1]){
   for(let s=main?-69:4,j=0;s<r.len+(main?101:-4);j++){
    const width=main?10.2+rand()*6.8:8.6+rand()*4.4
    const station=s+width*.5
    const depth=6.4+rand()*5.4
    const gap=(main?3.35:2.7)+rand()*2.18
    if(!frontage(r,station,side,width,depth,gap,j+route*2+(side>0?4:0))){
     frontage(r,station,side,width*.75,depth*.58,gap+1.45,j+route*2+(side>0?4:0))
    }
    s+=width+(j%7===3?3.2:rand()*.6-.35)
   }
  }
  stats.byRoute.push(stats.shops-before)
  for(let s=39;s<r.len-18;s+=56+rand()*96){
   if(!main&&r.at(s).gap<20)continue
   const p=r.at(s),h=10.8+rand()*5.4
   const e=(x,d,y)=>[p.x+p.rx*x+p.rz*d,p.y+y,p.z+p.rz*x-p.rx*d]
   const w=r.limit+6.5
   let safe=true
   for(let j=-w;j<=w;j+=2){
    const a=e(j,0,h)
    if(!clear(a[0],a[2],1.7,a[1]-1.91,a[1]+1.66)){safe=false;break}
   }
   if(!safe)continue
   for(let k=0;k<2;k++)for(let j=0;j<7;j++){
    const point=v=>e((2*v-1)*w,.76*k,h-5.8*v*(1-v)+k*.24)
    const a=point(j/7),b=point((j+1)/7)
    beam(a,b,k?.03:.041,0x2b3135)
   }
   if((floor(s/310)+route)%4===0){
    // Strings of red silk lanterns distinguish the market district.
    const y=v=>h-5.8*v*(1-v)
    for(let j=1;j<=7;j++){
     const t=j/8,X=(t*2-1)*w
     const top=e(X,0,y(t)),q=e(X,0,y(t)-1.27)
     beam(top,e(X,0,y(t)-.34),.029,0x2a2a31)
     drum(q[0],q[1],q[2],.255,.18,0xf39e41,6,.45)
     drum(q[0],q[1]+.18,q[2],.45,.58,0xff5038,6,.45)
     drum(q[0],q[1]+.76,q[2],.45,.19,0xf49936,6,.249)
     beam(q,e(X,0,y(t)-1.61),.058,0xf3b953)
     stats.lanterns++
    }
   }
   stats.wires++
  }
 }
 // The second and third ranks of residential blocks and the far skyline are
 // cheap four-sided shells. They rise from the same ground as the near row.
 const {minX,maxX,minZ,maxZ}=t.bounds
 const W=40
 for(let z=minZ-174;z<maxZ+174;z+=W)for(let x=minX-174;x<maxX+174;x+=W){
  const X=x+rand()*8,Z=z+rand()*8
  const a=8.1+rand()*6.35,D=9.1+rand()*5.6
  if(!clear(X,Z,hypot(a,D)+8))continue
  if(rand()<.19)continue
  const roof=33+rand()*58+21*sin(x*.023+z*.004)
  if(roof<13)continue
  const p=(u,v)=>[X+u*a,0,Z+v*D]
  const points=[p(1,1),p(1,-1),p(-1,-1),p(-1,1)]
  const tone=color(0x9ca4b6,.54+rand()*.27),code=floor(rand()*16)
  for(let i=0;i<4;i++)residential(walls,points[i],points[(i+1)%4],bottom,roof,(code+i)%16,tone)
  const flat=points.map(([x,,z])=>[x,roof,z])
  details.quad(...flat,0x677480);stats.towers++
 }
 // Never leave sky or a water plane visible through an open intersection.
 for(let x=minX-230;x<=maxX+230;x+=76)for(let z=minZ-230;z<=maxZ+230;z+=76){
  land.quad([x,bottom,z],[x+76,bottom,z],[x+76,bottom,z+76],[x,bottom,z+76],0x34383f)
 }
 const emit=(batch,name,opts={})=>{
  const start=scene.children.length
  batch.flush(scene,opts)
  for(let i=start;i<scene.children.length;i++)scene.children[i].name='Kowloon '+name
 }
 emit(walls,'apartments',{map:apt})
 emit(shops,'shops',{map:lights})
 emit(details,'details')
 return {stats,field}
}
