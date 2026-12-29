// HardNorth: a continuous hillside city. Street frontages, recessed shops,
// curtain walls, station banners and rooftop trim share one local atlas.
import {Color} from 'three'
const {abs,min,max,hypot,floor}=Math
const tile=384
const shops=['NORTH   /   METRO','ATELIER    06','CORNER    CAFE','STUDIO   ∙   86']
const districts=['CENTRAL','HARBOR','OLD TOWN','HEIGHTS']
const colors=['#19787f','#325b85','#bc5036','#a2703f']
function facadeAtlas(texture,rand,mobile){
 const scale=mobile?2/3:1
 return texture(tile*4*scale,tile*4*scale,g=>{
  g.scale(scale,scale)
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const label=(s,x,y,font,w,c)=>{g.font=font;g.fillStyle=c;g.textAlign='center';g.fillText(s,x,y,w)}
  const face=['#78aaba','#d4cab4','#28465a','#a6b9bc','#ac604a','#e6dbc1','#586b75','#dedfd8']
  for(let k=0;k<16;k++){
   g.save();g.translate(k%4*tile,floor(k/4)*tile)
   g.beginPath();g.rect(0,0,tile,tile);g.clip()
   if(k<8){
    const glass=k===0||k===2||k===3,bays=glass?10:k===5?4:6,W=tile/bays
    rect(0,0,tile,tile,face[k])
    if(k===4)for(let i=0;i<64;i++){
     rect(0,i*6,384,1,'#f4c99749')
     for(let j=0;j<21;j++)rect(j*19+(i%2)*10,i*6,1,6,'#fbd6a04a')
    }
    for(let i=0;i<6;i++){
     const y=i*64
     for(let j=0;j<bays;j++){
      const x=j*W,pad=glass?1:k===4?11:k===6?2:7
      const h=glass?56:k===6?38:k===7?47:42,top=y+(glass?2:10),w=W-pad*2
      const light=(j+2*i+k)%7
      const warm=rand()<.073
      rect(x+pad-2,top-2,w+4,h+5,'#27343e')
      rect(x+pad,top,w,h,warm?'#e5bb89':glass?['#6093a6','#81acb9','#76a5b8','#4e778d','#6998a9','#54879d','#93b8c2'][light]:['#405463','#67818b','#344c5f','#263e54','#738b98','#668490','#324954'][light])
      if(k===2||k===6)rect(x+pad,top,w,h,'#08304255')
      rect(x+pad,top,w,4,'#0b1e3166')
      rect(x+pad,top+4,w,h*.25,'#c6edf02d')
      if(!glass){
       rect(x+W*.48,top,2,h,'#bbbfb4')
       rect(x+pad,top+14,w,2,'#2b3944')
       if(rand()<.48)rect(x+pad,top+4,w*.46,6+rand()*24,'#ebe1c068')
       rect(x+pad-3,top+h+2,w+6,4,'#f3e8d8')
       rect(x+pad-3,top+h+6,w+6,3,'#31312567')
      }else{
       rect(x+pad,top+40,w,8,'#243c4b5c')
       rect(x+W-2,y,2,64,k===3?'#e3ebe5':'#234153')
       rect(x+pad,top+16,w,1,'#e9fbf855')
      }
     }
     if(k===0||k===7||k===5){
      rect(0,y+57,384,4,k===0?'#355b66':'#e7e5da')
      rect(0,y+61,384,3,'#142f4380')
     }
     if(k===5)for(let j=0;j<4;j++){
      rect(j*96+4,y+38,88,18,'#3e5f6f9c');rect(j*96+4,y+37,88,2,'#142f43')
      for(let p=6;p<92;p+=9)rect(j*96+p,y+38,1.5,18,'#243b48')
     }
    }
    if(glass)for(let j=0;j<4;j++){
     const x=rand()*390
     g.beginPath();g.moveTo(x,0);g.lineTo(x+34,0);g.lineTo(x-46,tile);g.lineTo(x-80,tile);g.closePath()
     g.fillStyle='#ecfaff16';g.fill()
    }
    if(k===1||k===3||k===7)for(let x=0;x<384;x+=W*2){
     rect(x-2,0,6,384,'#efe6d5');rect(x+4,0,4,384,'#203e4857')
    }
   }else if(k<12){
    const n=k-8
    rect(0,0,384,384,'#1e2832');rect(0,12,384,83,colors[n])
    rect(0,91,384,4,'#f6ca80')
    label(shops[n],192,70,'bold 49px Arial',349,'#fff9df')
    for(let j=0;j<6;j++){
     const x=j*64
     rect(x+3,111,58,237,j%3?'#364953':'#475f6b')
     rect(x+3,116,58,28,'#f4ca84')
     rect(x+3,151,58,60,'#9cb0b165')
     rect(x+3,313,58,49,'#142b37')
     rect(x+5,206,17,97,'#a4ccc33f')
     for(let i=0;i<4;i++)rect(x+9+i*11,262+rand()*36,9,32,rand()>.5?'#dc975f':'#9cb1a5')
     rect(x+3,304,58,7,'#1d303e')
     rect(x,111,3,242,'#b9c2bb')
    }
    rect(0,365,384,19,'#95938a')
   }else{
    const n=k-12
    rect(0,0,384,384,colors[n]);rect(0,0,384,14,'#fbc663')
    rect(0,297,384,87,'#112d3a')
    label('0'+(n+1),192,229,'900 234px Arial',319,'#fff5db')
    label(districts[n],192,355,'bold 50px Arial',328,'#fff7e6')
    rect(38,255,306,7,'#fff8e1')
   }
   g.restore()
  }
 })
}

export function northCity({Batch,texture,flush,frame,clear,t,mobile,rand,stats,tree,road,light}){
 const fronts=new Batch(mobile?155:202,true),solid=new Batch(mobile?150:194),street=new Batch(mobile?112:152)
 const atlas=facadeAtlas(texture,rand,mobile),L=t.len
 const occupied=new Map(),key=(x,z)=>x*65536+z
 const zone=s=>s<3050||s>18600?0:s<7270?1:s<11700?2:s<16250?3:1
 const park=(s,side)=>side===(s<11200?1:-1)&&((s>3020&&s<3540)||(s>7390&&s<7980)||(s>13900&&s<14370)||(s>17620&&s<18550))
 function lot(x,z,r){
  if(!clear(x,z,r))return false
  const a=floor(x/56),b=floor(z/56)
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const list=occupied.get(key(i,j))
   if(list?.some(q=>(q.x-x)**2+(q.z-z)**2<(r+q.r+.65)**2))return false
  }
  const k=key(a,b)
  if(!occupied.has(k))occupied.set(k,[])
  occupied.get(k).push({x,z,r})
  return true
 }
 function panel(a,b,c,d,k,tint,ratio=1){
  const x=k%4*.25,y=.75-floor(k/4)*.25
  fronts.quad(a,b,c,d,tint,x+.001,y+.001,x+.249,y+.249*ratio)
 }
 // Bake a soft shadow into the two existing asphalt edge vertices. No
 // overlay geometry, per-frame raycasts or changes to the collision mesh.
 const shadows=new Float32Array(t.n*2)
 function cast(s,side,d,w,h){
  const p=t.at(s)
  const across=(light.x*p.rx+light.z*p.rz)*side
  if(across<.18)return
  const along=(light.x*p.rz-light.z*p.rx)/across
  for(let e=0;e<2;e++){
   const distance=d-(e?1:-1)*side*p.roadHalf
   const cover=min(1,(h*across/light.y-distance)/3)
   if(cover<=0)continue
   const station=s-distance*along
   const start=floor((station-w-1)/t.ds)
   for(let i=start;i*t.ds<station+w+1;i++){
    const fade=min(1,(w+1-abs(i*t.ds-station))*.55)
    const j=2*((i+t.n)%t.n)+e
    shadows[j]=max(shadows[j],fade*cover)
   }
  }
 }
 function building(s,side,depth,dist){
  const f=frame(s,side,dist),z=zone(s)
  const cbd=z===0||z===1,near=depth===0,far=depth===2
  const w=near?14+rand()*8:18+rand()*14,l=near?11+rand()*5:15+rand()*11
  if(near&&park(s,side)||!lot(f.x,f.z,hypot(w,l)*.5+.72))return
  const base=near?-1.4:far?-25:-10
  const floors=near?3+floor(rand()*(cbd?8:4)):far?11+floor(rand()*28):6+floor(rand()*(cbd?19:9))
  const style=cbd?[0,2,3,1,7,0,3]:[1,4,5,7,6,4,1]
  const k=style[floor(rand()*style.length)]
  const h=3.18*floors,top=near?4.55:base,shade=.86+rand()*.19
  const p=(u,d,y)=>f.point(u,d,y)
  // A facade tile is always six floors tall. Crop the top repeat so even
  // short apartments and full towers have windows at the same scale.
  function shell(a,b,W,D,idx){
   const pts=[[-W,-D],[W,-D],[W,D],[-W,D]]
   for(let j=0;j<4;j++){
    const [x,y]=pts[j],[u,v]=pts[(j+1)%4]
    const face=(j===0?1:j===1?.79:j===2?.82:.65)*shade
    const color=new Color(0xfff9ec).multiplyScalar(face)
    for(let q=a;q<b-.001;q+=19.08){
     const r=min(b,q+19.08)
     panel(p(x,y,q),p(u,v,q),p(u,v,r),p(x,y,r),idx,color,(r-q)/19.08)
    }
   }
   solid.quad(...pts.map(([u,d])=>p(u,d,b)),0x899395)
  }
  const W=w/2,D=l/2
  if(near){
   // Retaining walls extend beneath the sidewalk on steep downhill streets.
   const face=side<0?-1:1
   const storefront=floor(rand()*4)
   const lobby=(floor(s/29)+z)%3===0
   for(const j of [-1,1]){
    const a=j*W
    solid.quad(p(a,-D,-10),p(a,D,-10),p(a,D,base),p(a,-D,base),0x535d63)
    panel(p(a,-D,base),p(a,D,base),p(a,D,top),p(a,-D,top),2,0xc4cace,.16)
   }
   for(const j of [-1,1]){
    const d=j*D,sign=j*face
    solid.quad(p(-W,d,-10),p(W,d,-10),p(W,d,base),p(-W,d,base),0x5c6768)
    panel(p(-W*sign,d,base),p(W*sign,d,base),p(W*sign,d,top),p(-W*sign,d,top),lobby?2:8+storefront,0xfffbf4,lobby?.16:1)
    if(j<0&&lobby)for(let n=-2;n<=2;n++){
     const a=n*W*.47
     solid.quad(p(a-.22,d-.03,base),p(a+.22,d-.03,base),p(a+.22,d-.03,top),p(a-.22,d-.03,top),0xbcbeb4)
    }
   }
   solid.quad(p(-W,-D-1,top),p(W,-D-1,top),p(W,-D,top),p(-W,-D,top),0x455265)
   solid.quad(p(-W,-D-1,top-.27),p(W,-D-1,top-.27),p(W,-D-1,top),p(-W,-D-1,top),0xe0d7c6)
  }
  if(near&&k>3){
   for(let n=2;n<=floors;n+=2){
    const y=top+n*3.18
    solid.quad(p(-W,-D-1.06,y),p(W,-D-1.06,y),p(W,-D,y),p(-W,-D,y),0x414c51)
    solid.quad(p(-W,-D-1.06,y-.31),p(W,-D-1.06,y-.31),p(W,-D-1.06,y),p(-W,-D-1.06,y),0xe8e1d4)
   }
  }
  if(near)cast(s,side,dist-D,W,h+top)
  const step=!near&&floors>12&&rand()<.65?6:0
  shell(top,top+h-step*3.18,W,D,k)
  if(step)shell(top+h-step*3.18,top+h,W*.72,D*.73,k===4?6:k)
  if((!mobile&&near)||floors>21){
   const u=W*.25,d=D*.21,y=top+h
   solid.quad(p(-u,-d,y),p(u,-d,y),p(u,-d,y+1.9),p(-u,-d,y+1.9),0x66737a)
   solid.quad(p(-u,d,y),p(u,d,y),p(u,d,y+1.9),p(-u,d,y+1.9),0x77878b)
   for(const a of [-u,u])solid.quad(p(a,-d,y),p(a,d,y),p(a,d,y+1.9),p(a,-d,y+1.9),0x556166)
   solid.quad(p(-u,-d,y+1.9),p(u,-d,y+1.9),p(u,d,y+1.9),p(-u,d,y+1.9),0xc5c6c0)
  }
  stats.buildings++
  stats.blocks[z]++
  if(floors>13)stats.towers++
 }
 Object.assign(stats,{blocks:[0,0,0,0],towers:0,lights:0})
 // Reserve the close street wall first. Retain wider view corridors over
 // the valley to expose the skyline on the far side of each switchback.
 for(let layer=0;layer<3;layer++){
  for(const side of [-1,1]){
   const step=layer===0?29:layer===1?44:mobile?86:69
   for(let x=side>0?5:17;x<L;x+=step){
    const s=min(L-.1,x+rand()*6)
    const d=layer===0?24.8+rand()*4:layer===1?60+rand()*20:128+rand()*110
    building(s,side,layer,d)
   }
  }
 }
 for(const side of [-1,1]){
  for(let s=side>0?16:35;s<L;s+=39){
   const f=frame(s,side,11.6)
   if(abs(s-4055)<12||!clear(f.x,f.z,.58))continue
   const at=(d,h,u=0)=>f.point(u,d,h)
   // Crossed blades give a thin shaft a silhouette from either direction.
   for(const d of [-.06,.06]){
    street.quad(at(-.082,-.5,d),at(.082,-.5,-d),at(.053,7.8,-d),at(-.053,7.8,d),0x3e505a)
   }
   street.quad(at(.02,7.64),at(-2.22,8.14),at(-2.22,8.28),at(.02,7.8),0x37444e)
   street.quad(at(-2.2,8.14),at(-3.38,8.14),at(-3.38,8.34),at(-2.2,8.34),0x293d4b)
   street.quad(at(-2.3,8.136,-.12),at(-3.32,8.136,-.12),at(-3.32,8.136,.12),at(-2.3,8.136,.12),0xfff0c0)
   if((stats.lights+(side<0?2:0))%4===0){
    const l=side>0?-1.27:-.07,r=side>0?-.07:-1.27
    panel(at(l,3.1),at(r,3.1),at(r,5.41),at(l,5.41),12+zone(s),0xffffff)
   }
   stats.lights++
  }
  for(let s=14;s<L;s+=park(s,side)?10:27){
   const d=park(s,side)?16+rand()*4:15.3
   if(abs(s-4055)>12)tree(s,side,d,false,true)
  }
 }
 // The north loop has one road quad per station, without branch inserts.
 if(road.c.length===t.n*12){
  for(let i=0;i<t.n;i++)for(let v=0;v<4;v++){
   const a=shadows[2*((i+(v>1?1:0))%t.n)+(v===1||v===2?1:0)],j=i*12+v*3
   road.c[j]*=1-.31*a;road.c[j+1]*=1-.265*a;road.c[j+2]*=1-.19*a
  }
 }
 flush(fronts,{map:atlas},'city blocks')
 flush(solid,{},'city roofs')
 flush(street,{},'street lamps')
}
