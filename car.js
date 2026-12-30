import {focusFascia,focusWindows} from './ford-art.js'
import {finishEdition,finishCustomPaint,decorateCar} from './liveries.js'
import {driftFlameTime} from './src/driving/drift-boost.ts'
import {bodies,oneMCoupe} from './profiles.js'
import {variant} from './progression.js'
import {factoryFor,paintColor} from './fleet.js'
import {golfTier,GOLF_ART} from './golf-art.js'
import {buildMini} from './mini-art.js'
import * as THREE from 'three';

// The coachwork is built as cross sections, including the openings over the
// wheels. Coordinates are in metres, +Z looks out the back of the car.
const UP=[0,1,0], DOWN=[0,-1,0], BACK=[0,0,1], FRONT=[0,0,-1];
const dark=0x141c2b, trim=0x243247, carbon=0x101722, chrome=0xbacada, pearl=0xfff1d4;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const C=(c,s=1)=>new THREE.Color(c).multiplyScalar(s);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

// Accumulate geometry by finish. Each painted surface, lens or piece of
// trim is just a group of triangles in a shared draw call.
class Batch {
  constructor(){this.p=[];this.c=[];}
  tri(a,b,c,col,aim){
    const ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
    const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];
    if(nx*aim[0]+ny*aim[1]+nz*aim[2]<0) [b,c]=[c,b];
    this.p.push(...a,...b,...c);
    const t=col.isColor?col:C(col);
    for(let i=0;i<3;i++)this.c.push(t.r,t.g,t.b);
  }
  quad(a,b,c,d,col,aim=UP){this.tri(a,b,c,col,aim);this.tri(a,c,d,col,aim)}
  box(x,y,z,w,h,l,col){
    const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,e=z-l/2,f=z+l/2;
    for(const X of [a,b])this.quad([X,c,e],[X,d,e],[X,d,f],[X,c,f],col,[X-x,0,0]);
    for(const Y of [c,d])this.quad([a,Y,e],[b,Y,e],[b,Y,f],[a,Y,f],col,[0,Y-y,0]);
    for(const Z of [e,f])this.quad([a,c,Z],[b,c,Z],[b,d,Z],[a,d,Z],col,[0,0,Z-z]);
  }
  // An elliptical, optionally hollow section running along the z axis.
  disk(x,y,z,rx,ry,col,inner=0,n=16,face=1){
    const p=(k,r)=>[x+Math.cos(k*Math.PI*2/n)*r*rx,y+Math.sin(k*Math.PI*2/n)*r*ry,z];
    for(let i=0;i<n;i++){
      if(inner>0)this.quad(p(i,1),p(i+1,1),p(i+1,inner),p(i,inner),col,[0,0,face]);
      else this.tri(p(i,1),p(i+1,1),[x,y,z],col,[0,0,face]);
    }
  }
  mesh(material){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.computeVertexNormals();
    return new THREE.Mesh(g,material);
  }
}

function buildGolfWheel(side,tier=0,special=false){
  const b=new Batch(), nx=[side,0,0], num=36
  const p=(x,r,a)=>[x*side,Math.cos(a)*r,Math.sin(a)*r]
  const profile=[[-.14,.257],[-.14,.308],[-.111,.342],[.097,.342],[.134,.317],[.142,.254],[.141,.224],[.146,.210],[.126,.198]]
  const tones=[0x101315,0x15181b,0x0b0e11,0x1d1e20,0x1a202b,0x121620,0xc2c6c7,0x596475]
  for(let i=0;i<num;i++){
    const a=i*2*Math.PI/num,d=(i+1)*2*Math.PI/num,rad=[0,Math.cos((a+d)*.5),Math.sin((a+d)*.5)]
    for(let j=0;j<profile.length-1;j++){
      const [x,r]=profile[j],[u,s]=profile[j+1]
      b.quad(p(x,r,a),p(x,r,d),p(u,s,d),p(u,s,a),tones[j],j<1?[-side,0,0]:j<4?rad:nx)
    }
    b.tri(p(.123,.208,a),p(.123,.208,d),p(.123,0,0),0x222a36,nx)
    b.tri(p(.16,.05,a),p(.16,.05,d),p(.16,0,0),0x252f3a,nx)
    // Dark inner barrel behind the spokes.
    b.quad(p(.132,.204,a),p(.132,.204,d),p(.144,.204,d),p(.144,.204,a),0x0c1118,nx)
  }
  const spoke=(a,r1,r2,w1,w2,x1,x2,col,off=0)=>{
    const q=(r,w,x)=>p(x,r,a+w)
    b.quad(q(r1,-w1,x1),q(r1,w1,x1),q(r2,w2,x2),q(r2,-w2,x2),col,nx)
  }
  const hubRing=tier===1?0xd21c2c:tier===2?0x1c6fe2:special?0x1c6fe2:0x8f9aa3
  const hubCap=tier===1?0x181d24:tier===2?0x0e141b:0x1b222b
  // Machined rim lip and bead.
  for(let j=0;j<40;j++){
    const a=j*2*Math.PI/40,d=(j+1)*2*Math.PI/40
    b.quad(p(.151,.223,a),p(.151,.223,d),p(.159,.206,d),p(.159,.206,a),tier===2?0x8a96a1:0xd6dde1,nx)
    b.quad(p(.159,.206,a),p(.159,.206,d),p(.161,.194,d),p(.161,.194,a),0x2a333d,nx)
  }
  if(tier===0){
    // R-Line split Y rims with polished shoulders and recessed graphite webs.
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5
      spoke(a,.045,.121,.302,.128,.155,.16,0x606972)
      spoke(a,.048,.112,.178,.071,.158,.164,0xc8ced1)
      for(const dir of [-1,1]){
        const tip=a+dir*.282
        b.quad(p(.157,.066,a-.173),p(.157,.066,a+.173),p(.164,.213,tip+.123),p(.164,.213,tip-.123),0x353c43,nx)
        b.quad(p(.163,.087,a-.113),p(.163,.087,a+.113),p(.169,.215,tip+.075),p(.169,.215,tip-.075),0xbcc3c8,nx)
        b.quad(p(.164,.092,a-.061),p(.164,.092,a-.024),p(.17,.215,tip-.038),p(.17,.215,tip-.073),0xe0e7eb,nx)
      }
    }
  }else if(tier===1){
    // GTI Richmond-style 5-spoke: black pockets, diamond-cut faces.
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5
      spoke(a,.045,.212,.088,.052,.152,.164,0x1b222a)
      spoke(a-.032,.055,.213,.034,.022,.158,.167,0xc3ccd2)
      spoke(a+.032,.055,.213,.034,.022,.158,.167,0xd8e0e4)
      spoke(a-.032,.07,.204,.015,.010,.167,.17,0xf5fbfd)
      spoke(a+.032,.07,.204,.015,.010,.167,.17,0xf5fbfd)
      b.quad(p(.165,.055,a-.085),p(.165,.055,a+.085),p(.165,.036,a+.075),p(.165,.036,a-.075),0x3d4751,nx)
    }
  }else{
    // R Estoril-style 5-spoke: gloss graphite with bright machined edges.
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5
      spoke(a,.044,.214,.095,.058,.151,.164,0x161d26)
      spoke(a-.036,.054,.214,.038,.024,.157,.168,0x252f3b)
      spoke(a+.036,.054,.214,.038,.024,.157,.168,0x2d3845)
      spoke(a-.036,.07,.207,.016,.010,.167,.171,0xaebbc6)
      spoke(a+.036,.07,.207,.016,.010,.167,.171,0x93a2af)
      b.quad(p(.165,.056,a-.09),p(.165,.056,a+.09),p(.165,.036,a+.08),p(.165,.036,a-.08),0x1c2630,nx)
    }
  }
  // Hub, centre cap ring and five lug bolts.
  for(let j=0;j<24;j++){
    const a=j*2*Math.PI/24,d=(j+1)*2*Math.PI/24
    b.quad(p(.162,.066,a),p(.162,.066,d),p(.166,.056,d),p(.166,.056,a),hubRing,nx)
    b.quad(p(.166,.056,a),p(.166,.056,d),p(.167,.03,d),p(.167,.03,a),hubCap,nx)
  }
  for(let j=0;j<16;j++){
    const a=j*2*Math.PI/16,d=(j+1)*2*Math.PI/16
    b.tri(p(.168,.022,a),p(.168,.022,d),p(.168,0,0),hubRing,nx)
  }
  for(let j=0;j<5;j++){
    const a=j*2*Math.PI/5+Math.PI/10
    const cx=Math.cos(a)*.043,cy=Math.sin(a)*.043
    for(let k=0;k<6;k++){
      const u=k*Math.PI/3,v=(k+1)*Math.PI/3
      b.tri([.168*side,cx+Math.cos(u)*.008,cy+Math.sin(u)*.008],[.168*side,cx+Math.cos(v)*.008,cy+Math.sin(v)*.008],[.168*side,cx,cy],0xaeb9c2,nx)
    }
  }
  return b.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:58,specular:0x4a5058}))
}
function buildWheel(side,variant,ego=false,tier=0,special=false){
  if(variant===6)return buildGolfWheel(side,tier,special)
  const b=new Batch(), nx=[side,0,0], num=36;
  const p=(x,r,a)=>[x*side,Math.cos(a)*r,Math.sin(a)*r];
  const profile=[[-.14,.257],[-.14,.308],[-.111,.342],[.097,.342],[.134,.317],[.142,.254],[.141,.224],[.146,.210],[.126,.198]];
  const tones=[0x101315,0x15181b,0x0b0e11,0x1d1e20,0x1a202b,0x121620,0xc2c6c7,0x596475];
  if(ego)tones[7]=0xb41e1a
  const silverEdition=variant===4&&special
  if(silverEdition)tones[7]=0x008f88
  for(let i=0;i<num;i++){
    const a=i*2*Math.PI/num,d=(i+1)*2*Math.PI/num,rad=[0,Math.cos((a+d)*.5),Math.sin((a+d)*.5)];
    for(let j=0;j<profile.length-1;j++){
      const [x,r]=profile[j],[u,s]=profile[j+1];
      b.quad(p(x,r,a),p(x,r,d),p(u,s,d),p(u,s,a),tones[j],j<1?[-side,0,0]:j<4?rad:nx);
    }
    b.tri(p(.123,.208,a),p(.123,.208,d),p(.123,0,0),0x242b39,nx);
    b.tri(p(.16,.048,a),p(.16,.048,d),p(.16,0,0),0x27333d,nx);
  }
  for(let j=0;j<30;j++){
    const a=j*2*Math.PI/30,d=(j+1)*2*Math.PI/30;
    b.quad(p(.138,.149,a),p(.138,.149,d),p(.138,.098,d),p(.138,.098,a),0x515c60,nx)
    b.quad(p(.157,.045,a),p(.157,.045,d),p(.157,.027,d),p(.157,.027,a),0x768189,nx)
    b.tri(p(.162,.026,a),p(.162,.026,d),p(.162,0,0),0x131e26,nx)
  }
  for(let j=0;j<5;j++){
    const a=j*2*Math.PI/5
    b.quad(p(.164,.034,a-.123),p(.164,.034,a+.123),p(.164,.042,a+.123),p(.164,.042,a-.123),0x172027,nx)
  }
  if(variant===9){
   const finish=[0xb3bec5,0x8c9ba6,0x394652][tier]
   const bevel=[0xe6eae8,0xbec8d0,0x798492][tier]
   const spokes=[5,6,5][tier]
   for(let i=0;i<num;i++){
    const a=i*2*PI/num,d=(i+1)*2*PI/num
    b.quad(p(.152,.239,a),p(.152,.239,d),p(.160,.216,d),p(.160,.216,a),finish,nx)
    b.quad(p(.160,.216,a),p(.160,.216,d),p(.167,.208,d),p(.167,.208,a),bevel,nx)
   }
   for(let i=0;i<spokes;i++){
    const a=i*2*PI/spokes,offset=side*([.09,.05,.14][tier])
    const blade=(lo,hi,base,tip,width)=>b.quad(
     p(.165,lo,a+base-width*1.9),p(.165,lo,a+base+width*1.9),
     p(.159,hi,a+tip+width),p(.159,hi,a+tip-width),finish,nx)
    if(tier===0)blade(.043,.216,0,offset,.126)
    else{
     blade(.047,.213,-.118,offset-.113,.068)
     blade(.047,.213,.118,offset+.113,.068)
    }
    b.quad(p(.168,.066,a-.17),p(.168,.066,a-.103),
     p(.162,.210,a+offset-.089),p(.162,.210,a+offset-.122),bevel,nx)
   }
   return b.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:62,specular:0x56606a}))
  }
  if(variant===8){
   const finish=special?0xb8f410:tier===2?0x28303a:tier===1?0x5c656c:0xb2bdc8
   const edge=special?0xd6ff2c:tier===2?0x818d9c:0xd6dee6
   const n=special?5:tier===2?9:tier===1?5:8
   for(let i=0;i<36;i++){
    const a=i*PI/18,z=a+PI/18
    b.quad(p(.156,.239,a),p(.156,.239,z),p(.171,.216,z),p(.171,.216,a),finish,nx)
    b.quad(p(.171,.216,a),p(.171,.216,z),p(.17,.209,z),p(.17,.209,a),edge,nx)
    b.tri(p(.176,.029,a),p(.176,.029,z),p(.176,0,0),0x164885,nx)
   }
   for(let i=0;i<n;i++){
    const a=i*2*PI/n
    for(const s of [-1,1]){
     const spread=s*(special?.072:tier===1?.194:.081),x=a+spread
     b.quad(p(.172,.041,a+s*(special?.41:.21)),p(.172,.039,a),p(.157,.219,x-s*(special?.072:.043)),p(.157,.219,x+s*(special?.105:.047)),finish,nx)
     b.quad(p(.174,.048,a+s*.217),p(.174,.048,a+s*.143),p(.162,.213,x+s*.043),p(.161,.213,x+s*.065),edge,nx)
    }
   }
   return b.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:63,specular:0x48515c}))
  }
  if(variant===7){
   const shade=special?0x545d64:[0x434b52,0x202830,0x11171c][tier],spokes=[5,8,10][tier]
   for(let j=0;j<48;j++){
    const a=j*2*Math.PI/48,d=(j+1)*2*Math.PI/48
    b.quad(p(.153,.235,a),p(.153,.235,d),p(.166,.213,d),p(.166,.213,a),shade,nx)
    b.quad(p(.166,.213,a),p(.166,.213,d),p(.167,.206,d),p(.167,.206,a),special?0xdfe4e6:tier===2?0xe12329:0x919ba4,nx)
    b.tri(p(.17,.036,a),p(.17,.036,d),p(.17,0,0),tier===2?0xc81d29:0xa7b0b7,nx)
   }
   for(let i=0;i<spokes;i++){
    const a=i*2*Math.PI/spokes
    b.quad(p(.165,.037,a-.184),p(.165,.037,a+.184),p(.157,.222,a+.159),p(.157,.222,a+.012),shade,nx)
    b.quad(p(.166,.05,a+.111),p(.166,.05,a+.172),p(.16,.221,a+.151),p(.16,.221,a+.106),special?0xb4c1c8:0x414851,nx)
   }
   return b.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:65,specular:0x484f54}))
  }
  if(silverEdition){
    for(let j=0;j<48;j++){
      const a=j*2*Math.PI/48,d=(j+1)*2*Math.PI/48
      b.quad(p(.157,.224,a),p(.157,.224,d),p(.162,.214,d),p(.162,.214,a),0x00b1a3,nx)
      b.quad(p(.162,.214,a),p(.162,.214,d),p(.165,.204,d),p(.165,.204,a),0x343c42,nx)
    }
    for(let i=0;i<10;i++)for(const dir of [-1,1]){
      const a=i*Math.PI/5,tip=a+.113*dir
      b.quad(p(.165,.044,a-.104),p(.165,.044,a+.104),p(.16,.208,tip+.043),p(.16,.208,tip-.043),0x586068,nx)
      b.quad(p(.166,.054,a-.047),p(.166,.054,a+.047),p(.162,.211,tip+.025),p(.162,.211,tip-.025),0xd6d9db,nx)
    }
    return b.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:72,specular:0x525a60}))
  }
  if(variant===5&&tier===1&&!special){
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5
      // Wide dark blades, bevels polished on both edges.
      for(const k of [-1,1]){
        const at=(r,angle,x)=>p(x,r,a+k*angle)
        b.quad(at(.043,0,.161),at(.05,.49,.16),at(.144,.29,.165),at(.145,0,.167),0x171a1e,nx)
        b.quad(at(.145,0,.167),at(.144,.29,.165),at(.219,.44,.154),at(.217,.054,.158),0x0b1014,nx)
        b.quad(at(.05,.44,.166),at(.05,.49,.166),at(.144,.29,.171),at(.144,.248,.171),0xe2e7eb,nx)
        b.quad(at(.144,.248,.171),at(.144,.29,.171),at(.219,.44,.162),at(.219,.406,.162),0xdbe3e7,nx)
      }
    }
    return b.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:62,specular:0x393e44}))
  }
  if(tier){
    const turbine=variant===5&&tier===2
    const smoked=!special&&tier===2&&(variant===1||variant===4||variant===0)
    const count=turbine?12:tier===2?[5,7,10,8,5,12][variant]:[5,5,7,10,7,5][variant]
    const finish=turbine?0xf1f4ed:smoked?0x151b21:tier===2?0x48515c:0x939fac
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count,spread=turbine?.22:.082
      for(const dir of [-1,1]){
        const stem=.035*dir,tip=dir*spread+.05*side
        b.quad(p(.161,.041,a+stem-.111),p(.161,.041,a+stem+.111),
          p(.148,.214,a+tip+.048),p(.148,.214,a+tip-.048),finish,nx)
        b.quad(p(.162,.077,a+stem),p(.162,.081,a+stem+.022),
          p(.152,.213,a+tip+.046),p(.152,.213,a+tip+.016),smoked?0x58606a:0xe3e6e9,nx)
      }
    }
    return b.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:56,specular:0x464a50}))
  }
  const spokes=[5,5,5,10,5,5][variant];
  for(let i=0;i<spokes;i++){
    const a=i*2*Math.PI/spokes;
    if(variant===5||variant===4){
     const blade=(r1,r2,t1,t2,t3,t4,x,c)=>b.quad(p(x,r1,a+t1),p(x,r1,a+t2),p(x-.005,r2,a+t3),p(x-.005,r2,a+t4),c,nx)
     if(variant===5){
      blade(.039,.211,-.51,.46,.42,-.113,.152,0x727e83)
      blade(.042,.21,-.39,.4,.36,-.11,.155,0xc7ccd0)
      blade(.05,.211,-.38,-.19,-.028,-.11,.156,0xf6fbf8)
      blade(.094,.204,.09,.36,.33,.119,.158,ego?0xbb2119:0x657384)
      blade(.099,.205,.31,.37,.36,.307,.16,ego?0xe94028:0xe7eded)
     }else{
      blade(.034,.209,-.52,.53,.24,-.18,.153,0x4a565f)
      blade(.037,.21,-.36,.4,.184,-.15,.155,0x232930)
      blade(.051,.207,-.34,-.13,-.082,-.161,.157,0x50565d)
      blade(.089,.209,.116,.333,.302,.12,.154,0x353b41)
      blade(.061,.209,.359,.56,.374,.316,.159,0x74797e)
     }
     continue
    }
    if(variant===0||variant===1||variant===2){
     b.quad(p(.157,.032,a-.42),p(.157,.032,a+.42),p(.157,.118,a+.19),p(.157,.118,a-.13),0x808b91,nx)
     for(const s of [-1,1]){
      b.quad(p(.159,.075,a-.13),p(.159,.075,a+.14),p(.149,.213,a+s*(variant===1?.161:variant===2?.07:.26)+.067),p(.149,.213,a+s*(variant===1?.161:variant===2?.07:.26)-.064),s<0?0xbfc8ce:0x66717a,nx)
      b.quad(p(.161,.112,a+s*.133),p(.16,.119,a+s*.128),p(.153,.209,a+s*(variant===1?.171:variant===2?.086:.27)+.032),p(.153,.21,a+s*(variant===1?.171:variant===2?.086:.27)-.022),0xe0e3de,nx)
     }
     continue
    }
    b.quad(p(.154,.034,a-.44),p(.154,.034,a+.44),p(.142,.212,a+.22),p(.142,.212,a-.038),variant===3?0x8d949e:0xc3cbd2,nx);
    b.quad(p(.154,.038,a-.44),p(.142,.212,a-.038),p(.134,.21,a-.12),p(.135,.036,a-.5),0x5d6670,nx);
  }
  return b.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:32,specular:0x262731}));
}

import {fascia} from './fascia.js'
const {sin,cos,abs,pow,exp,PI,max,min,sqrt}=Math
const seq=n=>Array.from({length:n+1},(_,i)=>i/n)
const avg=(a,b,t)=>a+(b-a)*t
function curve(values,x){
  let j=1
  while(j<values.length-1&&x>values[j][0])j++
  const a=values[j-1],b=values[j]
  return avg(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1))
}
// Distant rivals reuse the exact positions, normals, UVs and materials of
// their close models. Keep *every* edge vertex to avoid seams between panels.
// A second immutable index range switches detail without allocating per frame.
function distanceRanges(geometry,charts){
 const far=[]
 for(const [offset,w,h] of charts){
  const u=w-1,v=h-1
  const quad=(a,b,c,d)=>far.push(a,b,c,a,c,d)
  if(u<3||v<3){
   for(let y=0;y<v;y++)for(let x=0;x<u;x++){
    const a=offset+y*w+x
    quad(a,a+1,a+1+w,a+w)
   }
   continue
  }
  const nx=Math.max(1,Math.round(u/3)),ny=Math.max(1,Math.round(v/3))
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const x=Math.round(i*u/nx),y=Math.round(j*v/ny)
   const X=Math.round((i+1)*u/nx),Y=Math.round((j+1)*v/ny)
   const a=offset+x+y*w,b=offset+X+y*w,c=offset+X+Y*w,d=offset+x+Y*w
   if(x&&y&&X<u&&Y<v){quad(a,b,c,d);continue}
   const centre=offset+Math.floor((x+X)/2)+Math.floor((y+Y)/2)*w
   if(y===0){for(let k=a;k<b;k++)far.push(k,k+1,centre)}else far.push(a,b,centre)
   if(X===u){for(let k=b;k<c;k+=w)far.push(k,k+w,centre)}else far.push(b,c,centre)
   if(Y===v){for(let k=c;k>d;k--)far.push(k,k-1,centre)}else far.push(c,d,centre)
   if(x===0){for(let k=d;k>a;k-=w)far.push(k,k-w,centre)}else far.push(d,a,centre)
  }
 }
 const full=geometry.index.array
 if(!far.length||far.length>=full.length*.88)return null
 const both=new full.constructor(full.length+far.length)
 both.set(full);both.set(far,full.length)
 geometry.setIndex(new THREE.BufferAttribute(both,1))
 geometry.setDrawRange(0,full.length)
 return {geometry,near:full.length,far:far.length}
}
function setRivalDetail(group){
 const panels=[]
 for(const child of group.children){
  const geometry=child.geometry,charts=geometry?.userData.charts
  if(!charts)continue
  const range=distanceRanges(geometry,charts)
  delete geometry.userData.charts
  if(range)panels.push(range)
 }
 let coarse=false
 group.userData.setDistance=(d2,threshold)=>{
  // Keep the detail level steady around the boundary.
  const next=d2>(threshold+(coarse?-2:1))**2
  if(next===coarse)return
  coarse=next
  for(const r of panels)r.geometry.setDrawRange(coarse?r.near:0,coarse?r.far:r.near)
 }
}

// Each continuous sheet has shared normals, while a stamping or shut line
// splits the sheet. Batch by finish, including curved door and window frames.
class Panels {
 constructor(rival=false){this.pos=[];this.idx=[];this.col=[];this.uv=[];this.charts=rival?[]:null}
 add(U,V,P,col=0xffffff){
  const n=this.pos.length/3,w=U.length,c=C(col)
  this.charts?.push([n,w,V.length])
  for(let j=0;j<V.length;j++)for(let i=0;i<w;i++){
   const a=n+i+j*w;this.pos.push(...P(U[i],V[j]));this.uv.push(U[i],V[j]);this.col.push(c.r,c.g,c.b)
   if(i&&j)this.idx.push(a-w-1,a-w,a,a-w-1,a,a-1)
  }
 }
 mesh(material,stitch=false){
  const g=new THREE.BufferGeometry()
  for(const [name,arr,num] of [['position',this.pos,3],['color',this.col,3],['uv',this.uv,2]])g.setAttribute(name,new THREE.Float32BufferAttribute(arr,num))
  g.setIndex(this.idx);g.computeVertexNormals()
  if(this.charts)g.userData.charts=this.charts
  // Smooth matching vertices of neighboring surface patches, without
  // blurring the sharp edge where a side panel meets the roof.
  if(stitch){
   const normals=g.attributes.normal.array,merged=new Map(),rows=[]
   for(let i=0;i<this.pos.length;i+=3){
    const key=Math.round(this.pos[i]*12000)+Math.round(this.pos[i+1]*12000)*65536+Math.round(this.pos[i+2]*12000)*4294967296
    const x=normals[i],y=normals[i+1],z=normals[i+2]
    let t=merged.get(key)
    if(!t){merged.set(key,[x,y,z,i]);continue}
    const len=Math.sqrt(t[0]*t[0]+t[1]*t[1]+t[2]*t[2])
    if(t[0]*x+t[1]*y+t[2]*z<len*.67)continue
    if(t.length===4)rows.push(t)
    t[0]+=x;t[1]+=y;t[2]+=z;t.push(i)
   }
   for(const t of rows){
    const d=1/(Math.hypot(t[0],t[1],t[2])||1)
    for(let j=3;j<t.length;j++){
     const k=t[j];normals[k]=t[0]*d;normals[k+1]=t[1]*d;normals[k+2]=t[2]*d
    }
   }
  }
  return new THREE.Mesh(g,material)
 }
}
function surface(color,glass,weather,crown,end){
 const dark=weather==='storm',warm=weather==='dusk'||weather==='mine'
 const mat=new THREE.MeshPhongMaterial({color,vertexColors:true,shininess:glass?85:58,specular:glass?0x75808c:0x56555b,side:THREE.DoubleSide})
 mat.customProgramCacheKey=()=>String(glass)+weather
 // Analytic clear-coat reflection, oriented to the horizon in world space.
 // This avoids a cube-map render for each of the ten moving cars.
 mat.onBeforeCompile=shader=>{
  if(glass){
   shader.uniforms.rearGlassSpan={value:new THREE.Vector2(crown,end)}
   shader.vertexShader='varying vec3 coachP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoachP=position;')
   shader.fragmentShader='varying vec3 coachP; uniform vec2 rearGlassSpan;\n'+shader.fragmentShader
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 rdir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float ridge=0.105+0.032*sin(rdir.x*13.+rdir.z*4.)+0.022*sin(rdir.z*23.+rdir.x*19.);
    float rh=rdir.y-ridge;
    vec3 env=mix(vec3(.023,.032,.041),vec3(.087,.105,.102),(1.-smoothstep(-.59,-.08,rh)));
    vec3 sk=mix(${warm?'vec3(1.,.63,.37)':dark?'vec3(.66,.78,.85)':'vec3(.84,.93,1.)'},${dark?'vec3(.09,.14,.21)':'vec3(.17,.37,.65)'},smoothstep(0.,.84,rh));
    env=mix(env,sk,smoothstep(-.068,.085,rh));
    env+=vec3(.70,.79,.91)*exp(-abs(rh+.21)*38.)*.22;
    float fres=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
    outgoingLight=mix(outgoingLight,env,${glass?'.106+fres*.338':'.059+fres*.46'});
    outgoingLight+=env*diffuseColor.rgb*${glass?'.11':'.31'};
    ${glass?`float horizon = smoothstep(-.43,.03,rh);
    vec3 tint=mix(vec3(.0045,.009,.015),vec3(.026,.046,.06),horizon);
    outgoingLight = tint + env*(.104+fres*.34) + outgoingLight*.042;
    outgoingLight += .009*smoothstep(.17,.38,rdir.y);
    float topglass=(coachP.z-rearGlassSpan.x)/(rearGlassSpan.y-rearGlassSpan.x);
    float sideglass=smoothstep(.62,.726,abs(coachP.x));

    float rimz=abs(coachP.x);
    float sw=smoothstep(.04,.18,topglass)*(1.-smoothstep(.835,.962,topglass));
    float area=sw*(1.-smoothstep(.554,.696,rimz-.054*topglass));
    float hshape=length(vec2((rimz-.364)*1.01,max(.0,.654-topglass)*.694));
    float seats=1.-smoothstep(.099,.117,hshape);
    float headrear=1.-smoothstep(.105,.134,length(vec2((rimz-.432)*.98,max(.0,.74-topglass)*.557)));
    float centre=1.-smoothstep(.08,.102,length(vec2(rimz,max(.0,.829-topglass)*.57)));
    float cabin=1.-smoothstep(.46,.586,rimz);
    cabin*=smoothstep(.273,.401,topglass)*(1.-smoothstep(.664,.726,topglass));
    vec3 outsideTint=tint*.46+env*(.071+fres*.212);
    vec3 shadedGlass=outsideTint+vec3(.03,.039,.047)*cabin;
    shadedGlass=mix(shadedGlass,outsideTint*.365,max(max(headrear,seats),centre)*.68);
    shadedGlass*=.49+.51*smoothstep(.08,.62,topglass);
    outgoingLight=mix(outgoingLight*.8,shadedGlass,area);
    outgoingLight*=mix(1.,.51,sideglass*(.45+.55*smoothstep(-.23,1.12,coachP.z)));
    if(topglass<0.&&sideglass<.47&&coachP.z>-.23)outgoingLight*=.45;
    outgoingLight+=vec3(.006,.009,.012)*area;
    float windshield=(1.-smoothstep(-.47,-.19,coachP.z))*(1.-smoothstep(.61,.72,rimz));
    vec2 cushion=abs(vec2(rimz-.359,coachP.y-1.143))-vec2(.064,.052);
    float head=1.-smoothstep(.046,.068,length(max(vec2(0.),cushion)));
    float backrest=1.-smoothstep(.191,.222,length(vec2(rimz-.359,max(0.,coachP.y-.941)*1.68)));
    head=max(head,backrest*.85);
    float rearview=(1.-smoothstep(.114,.125,rimz))*(1.-smoothstep(.036,.042,abs(coachP.y-1.302)));
    float dash=1.-smoothstep(.907,.992,coachP.y);
    float driver=max(max(dash*.97,head*.75),rearview);
    outgoingLight*=1.-.39*driver*windshield;
    outgoingLight+=vec3(.02,.029,.033)*windshield*smoothstep(.94,1.24,coachP.y)*(1.-driver);
    outgoingLight*=1.-sideglass*(1.-smoothstep(.108,.146,abs(coachP.z-.137)))*.14;`:`outgoingLight+=vec3(.055,.063,.067)*exp(-abs(rh-.056)*23.)*(.85+.3*fres);
    outgoingLight*=.87+.16*smoothstep(-.67,.19,rdir.y);`}
    #include <opaque_fragment>
  `)
 }
 return mat
}
// Re-stitch matching vertices after the final corner deformation. Batch meshes
// are non-indexed, while the indexed coachwork carries duplicated vertices at
// section boundaries; sharing normals there removes per-section shading bands.
function smoothNormals(g){
 const normals=g.attributes.normal.array,pos=g.attributes.position.array,merged=new Map(),rows=[]
 for(let i=0;i<pos.length;i+=3){
  const key=Math.round(pos[i]*12000)+Math.round(pos[i+1]*12000)*65536+Math.round(pos[i+2]*12000)*4294967296
  const x=normals[i],y=normals[i+1],z=normals[i+2]
  let t=merged.get(key)
  if(!t){merged.set(key,[x,y,z,i]);continue}
  const len=Math.sqrt(t[0]*t[0]+t[1]*t[1]+t[2]*t[2])
  if(t[0]*x+t[1]*y+t[2]*z<len*.67)continue
  if(t.length===4)rows.push(t)
  t[0]+=x;t[1]+=y;t[2]+=z;t.push(i)
 }
 for(const t of rows){
  const d=1/(Math.hypot(t[0],t[1],t[2])||1)
  for(let j=3;j<t.length;j++){
   const k=t[j];normals[k]=t[0]*d;normals[k+1]=t[1]*d;normals[k+2]=t[2]*d
  }
 }
 g.attributes.normal.needsUpdate=true
}
export function createCar(color=0x146ec6,index=1,weather='sun',cache=new Map(),special=false,tier=0,rival=false,customPaint=null){
 const spec=variant(index,tier),id=spec.shape
 if(id===9){
  const mini=buildMini({spec,tier,color,special,rival,customPaint,cache,sheet:()=>new Panels(rival),
   surface:(hex,glass,crown,end)=>surface(hex,glass,weather,crown,end),wheel:side=>buildWheel(side,9,false,tier,special)})
  if(rival)setRivalDetail(mini)
  return mini
 }
 const golf=id===6,civic=id===7,ford=id===8
 if(golf)tier=Math.max(tier||0,golfTier(spec))
 if(golf&&special)color=0xe9eef2
 const oneM=spec.series==='E82',m2=spec.series==='G87',coupe=id===3||oneM,cla=spec.series==='C118'
 const typeR=spec.series==='FL5',si=spec.series==='FE'
 const body={...(oneM?oneMCoupe:bodies[id])}
 // FL and FE share the cabin hard points, not the Type R aero kit.
 if(civic){
  if(si)Object.assign(body,{
   start:-1.204,peak:-.248,b:.108,c:1.268,pane:1.036,rail:.693,tip:.802,fall:.071,
   back:.251,taper:3.55,flare:.037,lip:.027,scallop:.029,corner:.208,
   belt:[.671,.834,.893,.946,.994,1.035],pill:[.191,.089,.446]})
  else if(!typeR)Object.assign(body,{
   c:1.426,rail:.695,tip:.841,fall:.055,flare:.031,lip:.021,scallop:.025,corner:.215,
   belt:[.669,.835,.894,.946,.974,1.003],pill:[.191,.089,.492]})
 }else if(ford&&tier){
  body.flare+=tier===2?.026:.009
  body.lip=tier===2?.207:.224
  if(tier===2)Object.assign(body,{start:-1.22,peak:-.302,b:.124,c:1.472,pane:1.078,rail:.719,fall:.036,back:.206,taper:3.21,scallop:.044,corner:.18,
   belt:[.69,.849,.917,.964,1.045,1.071],pill:[.183,.116,.474],backDrop:.056,shoulder:.842})
 }else if(tier&&!oneM){
  if(golf){
   body.lip+=[0,.02,.04][tier]||0
   body.flare+=[0,.006,.011][tier]||0
  }else{
   body.lip+=[.039,.037,.012,.014,.052,.063][id]*tier
   body.flare+=tier*.007
  }
  if(m2)Object.assign(body,{
   start:-.973,peak:-.217,b:.487,c:1.231,pane:1.084,rail:.715,tip:.826,fall:.052,
   top:.048,back:.21,taper:4.7,corner:.145,scallop:.042,flare:.083,lip:.062,
   belt:[.708,.869,.946,1.004,1.047,1.059],pill:[.177,.075,.322],wing:[.254,.87,.715]
  })
  if(cla)body.lip=tier===2?.049:.042
 }
 const W=spec.wide/2+(coupe||cla||civic?0:golf?([0,.006,.011][tier]||0):.008*tier),
       H=spec.tall-(coupe||cla||civic?0:golf?([0,.006,.008][tier]||0):.009*tier)
 const L=spec.long/2,Z=L-body.back,F=-L+.249
 const front=-L+spec.front,rear=front+spec.base,sedan=coupe||id===2||civic,tour=id===4,tiny=id===5
 const ego=tiny&&special,sport=id===0,golfSpecial=golf&&special
 // The A1 uses body paint across the roof, pillars and spoiler. Keep the
 // contrast roof on S1 and quattro, and the separate white Ego treatment.
 const blackA1=tiny&&tier>0&&!ego&&!customPaint
 const signature=!special&&!customPaint&&factoryFor(index,tier)?.[1]===color
 const yellowS1=signature&&tiny&&tier===1,greenA45=signature&&tour&&tier===2
 const m140=spec.mark==='M140i'&&!special&&!customPaint&&color===paintColor(index,spec.defaultPaint,tier)
 const hardwareColor=customPaint?0x212831:color
 const carbonBlack=0x101317,champagne=0xe2ae68,egoWhite=0xfffefa
 const gt=golf?golfTier({...spec,tier}):0
 const end=spec.window,crown=spec.hatch,{start,peak}=body
 const g=new THREE.Group(),paint=new Panels(rival),glass=new Panels(rival),trim=new Panels(rival),dark=new Batch(),bright=new Batch(),parts=new Batch()
 const zlist=[F,F+.044,F+.121,F+.226,-1.71,-1.57,-1.3,-1.11,-.92,-.74,-.5,-.16,.24,.5,.84,1.05,1.29,1.49,1.65,Z-.136,Z-.06,Z]
 // A stamped recess can have a vertical or horizontal local normal.
 // Tag its whole sheet in the unused paint UV channel to keep vinyl intact.
 const sheetPaint=(projection,...args)=>{
  const n=paint.uv.length;paint.add(...args)
  if(special&&!tiny)for(let i=n;i<paint.uv.length;i+=2)paint.uv[i]=projection
 }
 const arch=oneM?.372:civic?.394:tiny?.367:id===3?.374:id===1?.385:tour?.378:golf?.371:.382
 for(const pos of [front,rear]){
  for(let i=0;i<=20;i++)zlist.push(pos+arch*cos(i*PI/20))
  zlist.push(pos-arch-.007,pos+arch+.007,pos-arch-.04,pos+arch+.04)
 }
 const zs=[...new Set(zlist.filter(z=>z>=F&&z<=Z))].sort((a,b)=>a-b)
 const by=body.belt
 const outline=[[F,by[0]],[F+.11,by[0]+.055],[avg(F,start,.57),avg(by[0],by[1],.762)],[start,by[1]],[body.b,by[2]],[rear-.37,by[3]],[rear+.125,by[4]],[Z,by[5]]]
 const hoodY=z=>curve(outline,z)
 const shoulderDrop=z=>avg(.066,body.backDrop,clamp((z-.2)/(Z-.2),0,1))
 const belt=z=>hoodY(z)-shoulderDrop(z)
 const floor=z=>{const q=min(abs(z-front),abs(z-rear));return q<=arch+.0001?.335+sqrt(max(0,arch*arch-q*q)):.156+.052*clamp((z-rear-arch-.014)/(Z-rear-arch-.014),0,1)}
 const width=(z,y)=>{
  const q=min(abs(z-front),abs(z-rear)),A=exp(-(q*q)/.171)
  const s=y/belt(z)
  const frontBlend=exp(-(((z-F)/.134)**2)),tailBlend=exp(-(((z-Z)/body.corner)**2))
  const pinch=body.scallop*(.59+.41*cos(2.1*z))*exp(-(((s-.462)/.209)**2))
  const line=body.crease*exp(-(((s-body.shoulder)/.034)**2))*.38
  const crown=.0045*sin((z+.3)*3.2)*(1-tailBlend)
  return W*(1-body.flare+body.flare*A-.049*frontBlend-(.017+body.corner*.032)*tailBlend)
   +curve([[.13,-.063],[.211,-.022],[.289,-.011],[.329,-.014],[.64,0],[.764,.006],[.858,.003],[.918,.001],[.957,-.009],[1,-.036],[1.1,-.088]],s)
   -pinch+line+crown
 }
 const sidePoint=(s,z,y,off=0)=>[s*(width(z,y)+off),y,z]
 const sheet=(q,z)=>avg(floor(z),belt(z),q)
 const sides=[-1,1]
 for(const s of sides){

  sheetPaint(6,zs,[0,.052,.118,.146,.201,.28,.356,.435,.51,.6,.67,.738,.79,.822,.86,.9,.934,.962,.986,1],(z,q)=>sidePoint(s,z,sheet(q,z)))
  trim.add(zs,[0,1],(z,k)=>[s*avg(width(z,floor(z)),W-.312,k),floor(z)-.012*k,z],0x0b0d12)
  for(const pos of [front,rear]){
   const at=(u,r,off)=>sidePoint(s,pos+cos(u)*r,.335+sin(u)*r,off)
   trim.add(seq(20),[0,1],(u,v)=>at(u*PI,arch-.006+v*.009,.003),0x16171a)
   ;(ego?trim:paint).add(seq(24),[0,.25,.75,1],(u,v)=>at(u*PI,arch+.003+v*(tiny?.047:body.flare),.005+.006*sin(v*PI)),ego?0xe4e5da:0xefefef)
   if(ego)for(const sign of [-1,1])trim.add([0,1],[0,1],(u,v)=>sidePoint(s,pos+sign*(arch+.002+u*.048),.185+v*.154,.012),0xe4e5da)
   dark.box(s*(W-.25),.378,pos,.12,.586,.792,0x080c10)
  }
  const sill=(z,k)=>sidePoint(s,z,.145+k*.086,.016+sin(k*PI)*.012)
  trim.add([front+.37,rear-.37],[0,.48,1],sill,0x141922)
  ;(ego?trim:paint).add(seq(24).map(f=>avg(front+.38,rear-.38,f)),[0,.5,1],(z,k)=>sidePoint(s,z,.192+(ego?.05:.071)*k,.015+.011*sin(k*PI)),ego?0xe9e7db:0xd7dce1)
  if(tour){
   const line=(k,q,h)=>{const z=avg(front+.398,rear-.295,k),y=.322+.042*k+.108*k**2.35+q
    return sidePoint(s,z,max(floor(z)+.012,y),h)}
   paint.add(seq(30),[-.031,0,.038],(k,q)=>line(k,q,.004+.019*(1-abs(q)*25)),0xf6f7f7)
   paint.add(seq(30),[0,1],(k,q)=>line(k,.002+.026*q,.026-.017*q),0xbfc3c3)
   paint.add(seq(30),[0,1],(k,q)=>line(k,-.025+.024*q,.01+.015*q),0xffffff)
  }
  if(oneM){
   // Long E82 swage pressed over the rear haunch and a functional-looking
   // chrome-edged gill immediately behind the front arch.
   for(const [lo,hi,c] of [[-.021,0,0xb7c2c8],[0,.012,0xfcfcfc]]){
    paint.add(seq(42),[lo,hi],(k,h)=>{
     const z=avg(front+.21,Z-.082,k),y=max(floor(z)+.025,belt(z)-.099+.046*k+h)
     return sidePoint(s,z,y,.006+(h===0?.006:0))
    },c)
   }
   const gill=(u,v,h)=>sidePoint(s,front+.316+.24*u+.036*v,.641+.032*u+.069*v*(1-.43*u),h)
   trim.add(seq(10),[0,1],(u,v)=>gill(u,v,.015),0x151921)
   trim.add(seq(10),[.61,.86],(u,v)=>gill(u,v,.018),0xb3bfc9)
   for(const [j,c] of [0x47a9ea,0x224a86,0xd02a31].entries()){
    trim.add([0,1],[0,1],(u,v)=>gill(.52+.061*(j+u),.17+.4*v,.019),c)
   }
  }
  const doors=[oneM?[-.831,-.887]:id===1?[-.773,-.881]:[front+.328,front+.403],[body.b+.058,body.b+.032]]
  if(!tiny&&!coupe)doors.push([tour?1.31:body.c-.103,rear-.368])
  for(const [a,b] of doors){
   trim.add([-.0045,.0045],seq(18),(d,k)=>{
    const z=avg(b,a,k*k*.31+.69*k)+d,y=avg(.249,belt(z),k)
    return sidePoint(s,z,max(floor(z)+.011,y),.006)
   },0x171d23)
  }
  for(const z of (tiny||coupe?[body.b-.12]:golf?[body.b-.12,body.c-.22]:[body.b-.12,rear-(tour?.326:.256)])){
   const y=belt(z)-(id===2?.091:id===1?.115:tiny?.13:.101)
   dark.box(s*(width(z,y)+.007),y,z,.018,.029,.186,0x232931)
   parts.box(s*(width(z,y)+.019),y+.015,z,.036,.027,.164,hardwareColor)
  }
 }
 const fade=(v,a,b)=>{const u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)}
 const face=(back,u,v,offset=0)=>{
  const z=back?Z:F,r=2*u-1,k=back?1:-1,R=abs(r)
  const bottom=back?.184+.024*R**3:.156,y=bottom+v*(hoodY(z)-bottom-shoulderDrop(z)*r**6),w=width(z,y)
  if(!back){
   const bulge=golf?curve([[0,-.038],[.15,-.004],[.31,.008],[.42,-.006],[.6,-.026],[.8,-.031],[.95,-.04],[1,-.058]],v):
    curve([[0,-.056],[.14,-.006],[.28,.006],[.35,-.005],[.49,-.028],[.78,-.032],[.951,-.041],[1,-.063]],v)
   return [r*w,y,z-k*(-(1-R**4)*(.249+bulge)-offset)]
  }
  const [edge,a,b,c,D]=body.well
  const inset=D*(1-fade(R,edge-.046,edge+.045))*fade(v,a-.04,a+.064)*(1-fade(v,b,c))
  const shoulders=.016*sin(PI*fade(R,.53,.989))*(.32+.68*fade(v,.3,.66))
  const ramp=1-R**body.taper,flare=Math.pow(Math.max(0,ramp),.766)*(body.back+curve(body.stamp,v))
  const bumper=body.crease*(1-fade(v,.245,.479))*Math.exp(-(((R-.761)/.161)**2))*.63
  return [r*w,y,z+flare-inset+shoulders+bumper+offset]
 }
 const faces=[0,.003,.008,.014,...seq(40).map(q=>.022+q*.956),.986,.992,.997,1],levels=[...new Set([0,.042,.089,.146,.215,.251,.293,.329,.371,.42,.45,.488,.526,.571,.619,.68,.742,.778,.8,.863,.92,.953,.981,1,...body.stamp.map(p=>p[0])])].sort((a,b)=>a-b)
 for(const back of [false,true]){
  const uList=back?faces:seq(24),vList=back?levels:seq(15)
  sheetPaint(4,uList,vList,(u,v)=>face(back,u,v))
  const decal=new Panels(rival);decal.add(uList,vList,(u,v)=>face(back,u,v,.006))
  if(back){
   // Turn the outer pixels of the lens itself round the corner. The rear and
   // side share one UV seam, a single draw call and both brake-light states.
   // The clamshell on the three-door A1 carries the entire light on its hatch.
   const [inset,extent,tip,rise]=oneM?[.037,.065,.77,.003]:coupe?[.038,.077,.76,.002]:cla?[.032,.070,.63,.008]:[
    [.048,.095,.57,.018],[.046,.083,.80,.012],[.037,.078,.62,.016],
    [.043,.086,.79,.007],[.035,.067,.61,.010],[0,0,0,0],
    [.046,.089,.64,.01],[.041,.082,.89,.003],ford&&tier===2?[.049,.094,.71,.019]:[.034,.068,.636,.011]
   ][id]
   g.userData.lampWing={enabled:!!extent,shape:id,series:spec.series,extent,inset,
    tipZ:Z-extent,seam:0,uvSeam:0}
   if(extent){
    const audit=g.userData.lampWing
    const weight=v=>fade(v,.526,.619)*(1-fade(v,.953,1))
    // Leave the badge, the hatch joint and bumper graphics in place.
    for(let k=0;k<decal.uv.length;k+=2){
     const u=decal.uv[k],v=decal.uv[k+1]
     decal.uv[k]=u-Math.sign(u-.5)*inset*weight(v)*fade(abs(u-.5),.369,.5)
    }
    const steps=seq(12),vs=vList.filter(v=>v>=.526)
    for(const s of sides){
     const first=decal.uv.length
     decal.add(steps,vs,(u,v)=>{
      const edge=face(true,s>0?1:0,v,.006)
      const z=Z+.006-u*(extent+.006)
      const centre=face(true,s>0?1:0,.79,.006)[1]
      const y=edge[1]+(rise+(centre-edge[1])*(1-tip))*u*u
      const side=sidePoint(s,z,y,.005)
      return mix(edge,side,Math.min(1,u*steps.length))
     })
     for(let j=0;j<vs.length;j++)for(let i=0;i<steps.length;i++){
      const k=first+2*(j*steps.length+i),u=steps[i],v=vs[j]
      const eye=inset*weight(v)*(1-u)
      decal.uv[k]=s>0?1-eye:eye
      if(!i){
       const p=vList.indexOf(v)*uList.length+(s>0?uList.length-1:0)
       audit.seam=max(audit.seam,...[0,1,2].map(axis=>abs(decal.pos[3*p+axis]-decal.pos[3*k/2+axis])))
       audit.uvSeam=max(audit.uvSeam,abs(decal.uv[2*p]-decal.uv[k]),abs(decal.uv[2*p+1]-decal.uv[k+1]))
      }
     }
    }
   }
  }
  const getMap=lit=>{
   const pixels=rival?512:1024
   const key=[id,tier,back,lit,ego,special?1:0,yellowS1,greenA45,pixels].join('-')
   if(!cache.has(key))cache.set(key,ford?focusFascia(spec,!back,lit,special,tier,pixels):fascia(yellowS1||greenA45?{...spec,signature:true}:spec,id,!back,lit,ego,special,tier,pixels))
   return cache.get(key)
  }
  const mat=new THREE.MeshBasicMaterial({map:getMap(false),side:THREE.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  if(rival)mat.forceSinglePass=true
  const mesh=decal.mesh(mat);mesh.renderOrder=2;g.add(mesh)
  if(back){g.userData.rear=mat;g.userData.stops=[mat.map,getMap(true)]}
  const inner=back?min(Z,end-.032):start+.05
  const edgeTop=(z,r)=>[r*width(z,belt(z)),hoodY(z)-shoulderDrop(z)*abs(r)**6,z]
  const hoodV=back?seq(8):[...new Set([0,1,...zs.filter(z=>z>F&&z<inner).map(z=>(z-F)/(inner-F)),...seq(16)])].sort((a,b)=>a-b)
  const bonnet=(u,v)=>{
   const r=2*u-1,edge=abs(r),a=mix(face(back,u,1),edgeTop(inner,r),v)
   const hump=back?(sedan?(id===2?.025:.017):.011):.017
   if(!back){
    const z=avg(F,inner,v),P=edgeTop(z,r),weight=fade(v,0,.24)
    a[0]=avg(a[0],P[0],weight)
    a[1]=avg(a[1],P[1],weight)
    a[2]=avg(a[2],P[2],weight)
    a[1]+=.014*sin(v*PI)*Math.exp(-(((edge-.635-.066*v)/.065)**2))
   }
   a[1]+=sin(v*PI)*hump*(1-r*r)
   return a
  }
  sheetPaint(5,faces,hoodV,bonnet)
  if(!back&&typeR&&!special){
   for(const [j,col] of [0x13191d,0x3e484e,0x101317,0x333e44,0x090e13].entries()){
    trim.add(seq(18),[0,1],(u,k)=>{
     const v=.589+j*.025+k*.025,pt=bonnet(.5+(u-.5)*(.253+.035*k+.003*j),v)
     pt[1]+=.008;return pt
    },col)
   }
  }
  if(!back&&greenA45){
   // Project each stripe onto the folded bonnet, from the grille to the cowl.
   // Leave a fine body-colour slit between the main satin band and its rail.
   for(const [x0,x1,hue] of [[.022,.309,carbonBlack],[.309,.326,champagne],[-.064,-.006,carbonBlack]]){
    trim.add(seq(6),hoodV,(u,v)=>{
     const x=avg(x0,x1,u)*(.97+.055*v)
     const a=bonnet(.5+x/(2*W),v)
     a[1]+=.0043;return a
    },hue)
    trim.add(seq(7),seq(6),(u,v)=>face(false,.5+avg(x0,x1,u)*.97/(2*W),.78+v*.22,.003),hue)
   }
   trim.add(seq(65),[0,1],(u,k)=>face(false,.037+.926*u,.007+.011*k,.057),champagne)
  }
  if(back&&greenA45){
   trim.add(seq(40),[0,1],(u,k)=>face(true,.091+.818*u,.044+.009*k,.021),champagne)
  }
  if(!back)for(const s of sides){
   if(golf){
    // Two crisp bonnet character lines running back to the A-pillar.
    for(const [u0,u1,col] of [[.5+s*.252,.5+s*.292,0x28343b],[.5+s*.335,.5+s*.372,0x38444b]])
     trim.add(hoodV,[-.0016,.0016],(v,e)=>{const a=bonnet(u0+(u1-u0)*v+e,v);a[1]+=.0024;return a},col)
    const length=.262
    const lamp=(u,v,off)=>{
     const z=F+u*length,vv=(v-.5)*(1-.5*u)+.5
     const y=belt(z)-.07-(1-u**1.1)*.088*(1-.42*vv)+.007*u+.044*vv*(1-.3*u)
     return sidePoint(s,z-.006*(1-u),y,off)
    }
    trim.add(seq(18),[0,.1,.48,.9,1],(u,v)=>lamp(u,v,.004),0x18242e)
    trim.add(seq(16),[0,1],(u,v)=>lamp(u*.97,.11+.71*v,.008),golfSpecial?0x5a93c8:gt?0x65727f:0x91a2ae)
    trim.add(seq(16),[0,1],(u,v)=>lamp(u*.94,.72+.15*v,.011),0xe5f8ff)
    trim.add(seq(12),[0,1],(u,v)=>lamp(u*.62,.18+.1*v,.012),0x182028)
   }else{
    trim.add(hoodV,[-.0018,.0018],(v,e)=>{
     const a=bonnet(.5+s*(.396+.025*v+e),v);a[1]+=.0026;return a
    },0x293438)
    const lamp=(u,v,off)=>{
     const length=oneM?.234:coupe?.188:cla?.321:[.211,.249,.294,.224,.233,.191,.262,.285,ford&&tier===2?.325:.273][id],z=F+u*length
     const y=belt(z)-.022+.02*u-(1-u**1.4)*(.108-.1*v)
     return sidePoint(s,z-.004*(1-u),y,off)
    }
    trim.add(seq(15),[0,.38,.8,1],(u,v)=>lamp(u,v,.005),0x243441)
    trim.add(seq(12),[0,1],(u,v)=>lamp(u*.935,.14+.74*v,.009),0x8495a1)
    trim.add(seq(14),[0,1],(u,v)=>lamp(u*.923,.72+.17*v,.011),0xd3e9ef)
   }
  }
  if(back&&sedan){
   // Shut lines on both sides of the trunk, following the top of the deck.
   for(const s of sides)trim.add(seq(23),[-.0026,.0026],(v,e)=>{
    const r=s*(avg(id===2?.845:.78,.799,v)+e)
    const a=mix(face(true,(r+1)*.5,1),edgeTop(inner,r),v)
    a[1]+=.004+sin(v*PI)*(id===2?.025:.017)*(1-r*r)
    return a
   },0x18212a)
  }
 }
 dark.box(0,.193,0,1.19,.049,2*L-1.32,0x111518)
 // The visible lower edge is a short undertray. The tyres remain visible on
 // either side in a rear view and the exhaust tips sit proud of the valance.
 trim.add(faces,[0,.16,1],(u,v)=>{
  const a=face(true,u,0)
  return [a[0]*(1-v*.15),a[1]-.014*Math.sin(v*PI),a[2]-v*.588]
 },0x10141a)
 let tips=id===1?[[-.486,.254,.052]]:id===3?[[-.561,.252,.063],[.561,.252,.063]]:tiny?[[-.485,.211,.045],[-.382,.211,.045]]:[]
 if(civic&&!typeR){
  tips=si?[[-.579,.246,.057],[.579,.246,.057]]:[[-.55,.247,.055]]
  for(const s of sides){
   trim.add(seq(22),[0,.5,1],(f,k)=>sidePoint(s,avg(front+.392,rear-.39,f),.16+.041*k,.022+.009*sin(f*PI)),0x21282f)
  }
 }
 if(typeR){
  tips=[[-.157,.245,.062],[0,.249,.076],[.157,.245,.062]]
  for(const side of sides){
   const sill=(f,k)=>sidePoint(side,avg(front+.394,rear-.394,f),.144+k*.08,.042+.014*sin(f*PI))
   trim.add(seq(24),[0,.25,.77,1],sill,carbonBlack)
   trim.add(seq(24),[0,1],(f,k)=>sill(f,.17+.086*k),special?0xe83129:0x343b40)
   trim.add(seq(15),[0,1],(f,k)=>sidePoint(side,front+.419+.076*f+.047*k,.291+.385*f,.019),0x161b20)
   for(const z of [front,rear])parts.box(side*(W-.014),.354,z+.132,.041,.195,.065,0xd41e20)
  }
  for(const x of [-.65,-.485,-.315,.315,.485,.65]){
   const z=face(true,.5+x/(2*W),.071)[2]
   dark.box(x,.233,z-.056,.022,.074,.151,0x0b1014)
  }
  trim.add(seq(44),[0,.4,1],(u,k)=>face(false,.015+.97*u,.002+k*.051,.035),carbonBlack)
  trim.add(seq(42),[0,1],(u,k)=>face(false,.016+.968*u,.019+k*.009,.04),special?0xe62527:0x53575a)
 }
 if(ford){
  if(!tier)tips=[[-.489,.247,.052,1.19]]
  const raceTint=special?0xc2ff10:tier===2?0x1ba3e9:tier===1?0xdc1728:0x77818a
  for(const s of sides){
   trim.add(seq(28),[0,1],(q,r)=>sidePoint(s,avg(front+.395,rear-.39,q),.158+.018*r+.025*q*q,.044),raceTint)
   if(tier===2||special)for(const z of [front,rear]){
    trim.add(seq(26),[0,.47,1],(q,k)=>{
     const a=PI*q,r=arch+.026+k*.019
     return sidePoint(s,z+cos(a)*r,.335+sin(a)*r,.016+.009*sin(k*PI))
    },special?0x171b20:0x252c35)
   }
  }
  if(tier===2||special){
   for(const s of sides)for(const i of [0,1,2]){
    trim.add(seq(8),[0,1],(q,k)=>face(false,.5+s*(.359+.081*q),.27+i*.042+.014*k+.026*q,.026),0x0a1016)
   }
   trim.add(seq(38),[0,1],(q,k)=>face(false,.05+.90*q,.01+.018*k,.06),special?0xedf1e9:0x0e141b)
  }
 }
 if(golf&&!tier){
  // The R-Line uses integrated black trim. The GTI and R have real tips.
  for(const side of sides){
   const rocker=(f,k)=>sidePoint(side,avg(front+.382,rear-.382,f),.151+k*.044,.019+sin(f*PI)*.012)
   trim.add(seq(20),[0,.35,1],rocker,0x1c2227)
   trim.add(seq(20),[0,1],(f,k)=>rocker(f,.83+.17*k),0x90999f)
  }
  trim.add(seq(32),[0,1],(u,k)=>face(false,.05+.9*u,.002+k*.035,.019),0x121820)
 }
 if(tier&&!civic){
  if(golf){
   if(tier===1)tips=[[-.556,.247,.058,1.06],[.556,.247,.058,1.06]]
   else if(tier===2)tips=[[-.625,.248,.048],[-.497,.248,.048],[.497,.248,.048],[.625,.248,.048]]
   for(const side of sides){
    // Gloss-black side skirt with a fine GTI red / R blue insert.
    const sill=(f,k)=>sidePoint(side,avg(front+.388,rear-.388,f),.145+k*.054,.032+.01*sin(f*PI))
    trim.add(seq(22),[0,.34,.72,1],sill,0x141a21)
    trim.add(seq(20),[0,1],(f,k)=>sill(f,.71+k*.16),tier===2?GOLF_ART.sky:tier===1?GOLF_ART.red:0x7c8892)
   }
   const diffuser=(u,v)=>face(true,.5+u*.39,.012+.112*v,.016)
   trim.add(seq(28).map(u=>2*u-1),[0,.2,1],diffuser,0x121820)
   for(const x of [-.3,-.15,0,.15,.3]){
    const zz=face(true,.5+x/(2*W),.055)[2]
    dark.box(x,.21,zz-.012,.024,.105,.152,0x0d1218)
   }
   const splitter=(u,k)=>face(false,.04+.92*u,.002+k*.046,.022+.014*tier)
   trim.add(seq(32),[0,1],splitter,0x121820)
   if(tier===1)trim.add(seq(28).map(u=>.07+.86*u),[0,1],(u,k)=>face(false,u,.003+k*.012,.034),GOLF_ART.red)
   else if(tier===2)trim.add(seq(28).map(u=>.07+.86*u),[0,1],(u,k)=>face(false,u,.003+k*.012,.034),GOLF_ART.sky)
  }else{
   const centre=oneM?.498:ford?(tier===2?.585:.553):m2?.46:cla?.603:tiny?.49:tour?.588:sedan?.58:.555
   tips=[]
   for(const side of sides){
    if(spec.exhaust==='quad'){
     const spacing=oneM?.068:m2?.073:.064
     for(const x of [-spacing,spacing])tips.push([side*(centre+x),oneM?.252:m2?.267:.248,oneM?.054:m2?.061:.052])
    }else{
     const stretch=spec.exhaust==='oval'?1.78:1
     tips.push([side*centre,.249,tier===2?.069:.057,stretch])
    }
    const sill=(f,k)=>sidePoint(side,avg(front+.382,rear-.38,f),.145+k*.049,.03+.009*sin(f*PI))
    trim.add(seq(18),[0,.65,1],sill,0x19212a)
    trim.add(seq(18),[0,1],(f,k)=>sill(f,.15+k*.13),greenA45?champagne:tier===2?0x67717b:0xa8bac1)
    for(const z of [front,rear]){
     parts.box(side*(W-.018),.337,z+.126,.034,.184,.067,ford&&tier===2?0x168de0:spec.brand===1?0x1a61ba:tour&&special?0xb5cd2e:0xb01620)
    }
   }
   const diffuser=(u,v)=>face(true,.5+u*.397,.012+.109*v,.015)
   trim.add(seq(28).map(u=>2*u-1),[0,.18,1],diffuser,0x141920)
   for(const x of [-.316,-.16,0,.16,.316]){
    const z=face(true,.5+x/(2*W),.05)[2]
    dark.box(x,.209,z-.012,.022,.097,.153,0x13171c)
   }
   const splitter=(u,k)=>face(false,.039+.922*u,.002+k*.044,.022+.016*tier)
   trim.add(seq(32),[0,1],splitter,0x151b21)
  }
 }
 for(const [x,y,radius,stretch=1] of tips){
  const z=face(true,.5+x/(2*W),tiny?.049:.086)[2]
  const at=(q,r,d)=>{
   const a=cos(q*2*PI),b=sin(q*2*PI)
   return [x+a*r*stretch,y+b*r,z+d+(tier&&!civic?.014:0)]
  }
  const circle=seq(28)
  trim.add(circle,[0,1],(q,k)=>at(q,radius-.002+.002*k,-.068+.111*k),0x30343b)
  trim.add(circle,[0,.38,1],(q,k)=>at(q,radius-.0075*k,.043+sin(k*PI)*.003),0xd7dbda)
  trim.add(circle,[0,1],(q,k)=>at(q,(radius-.0075)*(1-k),.042-k*.006),0x07090c)
 }
 // Continuous cabin roof, windscreen, hatch glazing, side glass and pillars.
 const rearY=hoodY(end)
 const roofStations=[
  [start,hoodY(start)-.017],[start+.06,hoodY(start)+.049],
  ...body.roof.map(([z,h])=>[peak+z,H-h]),[.13,H],[crown*.56,H-.44*body.fall*.5],
  [crown-.157,H-.52*body.fall],[crown-.062,H-.83*body.fall],[crown,H-body.fall],
  [crown+(end-crown)*.093,H-body.fall-(sedan?.023:.039)],
  [crown+(end-crown)*.38,avg(H-body.fall,rearY,sedan?.294:.35)],
  [crown+(end-crown)*.74,avg(H-body.fall,rearY,sedan?.696:.737)],
  [end-.059,rearY+(sedan?.023:.057)],[end,rearY-.002]]
 const roofZ=[...new Set([start,start+.058,start+.082,start+.18,peak-.136,peak-.005,peak,peak+.086,body.b,body.b+.078,body.pane,body.c,...roofStations.map(v=>v[0]),...seq(31).map(x=>avg(start,end,x))])].filter(z=>z>=start&&z<=end).sort((a,b)=>a-b)
 const roofH=z=>curve(roofStations,z)
 const roofW=z=>curve([[start,W*.894],[peak,W*(body.rail+.004)],[.21,W*(body.rail+.029)],[crown,W*body.rail],[end,W*body.tip]],z)
 const top=(z,r,bias=0)=>[roofW(z)*r,roofH(z)-body.top*(.653*r*r+.347*r**6)+bias,z]
 const rail=(s,z,k,off=0)=>{
   const b=sidePoint(s,min(z,Z),belt(z));b[2]=z
   const a=mix(b,top(z,s),k);a[0]+=s*(off+.019*sin(k*PI));return a
 }
 if(ford&&special)focusWindows(g,rail,cache)
 const topU=[-1,-.97,-.935,-.862,-.72,-.52,-.31,0,.31,.52,.72,.862,.935,.97,1]
 for(let i=1;i<roofZ.length;i++){
  const a=roofZ[i-1],b=roofZ[i],mid=(a+b)/2
  const isGlass=mid<peak||mid>crown,section=[a,b]
  const darkRoof=(ford&&tier===2&&!special||m2||blackA1||greenA45||golf&&tier>0&&!golfSpecial)&&!isGlass
  ;(isGlass?glass:darkRoof||ego?trim:paint).add(topU,section,(u,z)=>top(z,u),darkRoof?carbonBlack:ego?egoWhite:0xffffff)
  for(const s of sides){
   if(isGlass)trim.add([.938,1],section,(r,z)=>top(z,r*s,.003),0x101822)
   if(!isGlass){
    trim.add([.944,.962],section,(r,z)=>top(z,r*s,.002),0x18222b)
    if(tour)trim.add([.922,.936],section,(r,z)=>top(z,r*s,.004),0x222529)
    if((id===2||id===0||tour)&&!golf&&mid<crown-(tour?.33:.212))glass.add([0,.37,.58,.8],section,(r,z)=>top(z,r*s,.005),0x505964)
    if(ego){
     trim.add([.841,.91,.956,1],section,(r,z)=>top(z,r*s,.009),0xf6f8fa)
     trim.add([.819,.843],section,(r,z)=>top(z,r*s,.01),0xe4c688)
    }
   }
   const cabinEnd=body.c,B=mid>=body.b&&mid<body.b+.078
   const window=mid>start+.082&&mid<cabinEnd
   const hi=z=>{
    const x=clamp((z-start-.08)/(body.pill[0]+.025),0,1),q=clamp((cabinEnd-z)/body.pill[2],0,1)
    const rise=oneM?.069+.84*Math.pow(q,.42):golf?.042+.905*Math.pow(q,.74):tiny?.11+.825*Math.sqrt(q):tour?.085+.823*Math.pow(q,.632):id===1?.095+.833*Math.pow(q,.54):sedan?.058+.84*Math.sqrt(q):.04+.884*q
    return clamp(min(x*.94,rise-.005),.071,.908)
   }
   const band=(z,u)=>rail(s,z,avg(.055,hi(z),u))
   if(window){
    ;(B?trim:glass).add(section,[0,.16,.55,.94,1],band,B?0x0b1019:0xf5f7fa)
    trim.add(section,[0,1],(z,q)=>rail(s,z,avg(hi(z)-.032,hi(z)+.019,q),.006),0x0d141c)
    if(sedan||tour||sport||golf||ford)trim.add(section,[0,1],(z,q)=>rail(s,z,avg(hi(z)+.016,hi(z)+.032,q),.008),golf?(tier>0?0x171e26:0xc6cdd3):m2||cla||civic?0x171e26:0xc6cdd3)
    trim.add(section,[0,1],(z,q)=>rail(s,z,.015+q*.047,.009),id===1?0x090c12:0x77848b)
    ;(blackA1||ego?trim:paint).add(section,[0,1],(z,u)=>rail(s,z,avg(hi(z),1,u)),ego?egoWhite:blackA1?carbonBlack:0xffffff)
    paint.add(section,[0,1],(z,u)=>rail(s,z,.055*u))
   }else{
    ;(blackA1||ego?trim:paint).add(section,[0,.28,.7,1],(z,u)=>rail(s,z,u),ego?0xe3e9ec:blackA1?0x171c25:0xffffff)
   }
  }
 }
 for(const s of sides){
  if(!tiny&&!coupe)trim.add(seq(18),[-.014,.014],(k,d)=>rail(s,avg(body.pane,body.pane-body.pill[1],k)+d,.047+k*(sedan?.627:golf?.796:.819),.012),0x0c1016)
  if(id===1||id===3)trim.add(seq(12),[-.018,.018],(k,d)=>{
   const z=body.c-.076-.07*k+.098*sin(k*PI)
   return rail(s,z+d,.033+k*.42,.014)
  },0x151b24)
  const mirrorZ=oneM?-.704:[-.843,-.653,-.894,-.815,-.926,-.794,-.798,-.888,-.822][id],mirrorY=tour?.948:id===1?.962:golf?.958:.969
  dark.box(s*(W-.036),mirrorY-.052,mirrorZ-.009,.266,.046,.109,carbon)
  // A folded black triangle joins the mirror stalk to the window sill.
  for(const f of [0,.012])dark.tri(sidePoint(s,mirrorZ-.12,belt(mirrorZ)-.034,.009+f),[s*(W+.012+f),mirrorY-.031,mirrorZ+.04],rail(s,mirrorZ-.071,.33,.016+f),carbon,[s,0,0])
  if(ego){
   const gold=0xdec185,ivory=egoWhite
   const ribbon=(z0,z1,height,gap,thickness,hue,dx=0,off=.016)=>{
    trim.add(seq(54),[0,.34,.67,1],(u,v)=>{
     const z=avg(z0,z1,u)+v*dx,lo=min(height+gap*u,belt(z)-.061)
     return sidePoint(s,z,lo+v*thickness,off)
    },hue)
   }
   // Long shoulder stripe, broken into parallelograms over the rear haunch.
   ribbon(-1.54,1.555,.662,.091,.087,ivory,.026)
   ribbon(-1.54,1.54,.642,.091,.013,gold,.02,.018)
   // White rocker growing into the rear arch, gold keyline at its edge.
   const wave=(u,k,dy)=>{const z=avg(front+.406,rear-.398,u),h=.263+.036*u+.18*u**4
    return sidePoint(s,z,avg(.206,h,k)+dy,.029+.005*sin(PI*u))}
   trim.add(seq(34),[0,.35,.72,1],(u,k)=>wave(u,k,0),ivory)
   trim.add(seq(34),[0,1],(u,k)=>wave(u,1,.002+.012*k),gold)
   for(let i=0;i<4;i++){
    const z=.4+i*.242
    ribbon(z,z+.157,.717+i*.019,.008,.082,i===1?ivory:gold,.116,.022)
   }
   // Project a slanted A and a raised numeral on each long front door.
   const patch=(points,hue,offset=.022)=>{
    const scale=.91
    const at=(u,v)=>{
     const a=mix(points[0],points[1],u),b=mix(points[3],points[2],u),[x,h]=mix(a,b,v)
     return sidePoint(s,-.23-s*x*scale,.315+h*scale,offset)
    }
    trim.add(seq(6),seq(6),at,hue)
   }
   patch([[-.246,0],[-.135,0],[.049,.337],[-.048,.337]],ivory)
   patch([[.108,0],[.229,0],[.049,.337],[-.042,.337]],ivory)
   patch([[-.142,.069],[.135,.069],[.109,.137],[-.108,.137]],ivory)
   patch([[.065,.292],[.235,.292],[.269,.347],[.104,.347]],gold)
   patch([[.164,.16],[.249,.16],[.253,.32],[.168,.32]],ivory)
   patch([[.115,.161],[.297,.161],[.297,.207],[.115,.207]],gold)
   trim.add(seq(19),[0,1],(u,v)=>rail(s,1.365+u*.179-v*.172,.091+.854*v,.012),0xe2c486)
   trim.add(seq(18),[0,1],(u,v)=>rail(s,1.549+u*.025-v*.172,.091+.854*v,.015),0xfbfcf7)
  }
  if(!sedan)trim.add(seq(16),[0,1],(u,v)=>{
   const z=avg(crown+.053,end-.018,u)
   return rail(s,z,body.screen+v*(1-body.screen),.008)
  },0x0b1119)
  const mx=W+.096
  for(let i=0;i<10;i++){
   const p=(u,q)=>[s*(mx+.123*cos(u)*cos(q)),mirrorY+.064*sin(q),mirrorZ+.089*sin(u)*cos(q)]
   for(let j=0;j<5;j++){
    const a=i*PI/5,b=a+PI/5,u=(j/5-.5)*PI,v=u+PI/5
    const cap=ford&&special?0xc7fc14:ford&&tier?carbonBlack:civic?(special?0xe22323:0x14191f):yellowS1||greenA45?carbonBlack:m140?0xcccac7:golf?(golfSpecial?GOLF_ART.bluePaint:tier>0?0x121820:hardwareColor):ego?egoWhite:sport||tour&&!special&&!tier?0x181e23:hardwareColor
    parts.quad(p(a,u),p(a,v),p(b,v),p(b,u),j<2?carbon:cap,[s*cos(a)*cos(u),sin(u),sin(a)*cos(u)])
   }
  }
  if(tour&&special||greenA45){
   trim.add(seq(24),[0,1],(f,k)=>[s*(mx+.124*cos(f*PI*2)),mirrorY-.012+k*.013,mirrorZ+.09*sin(f*PI*2)],greenA45?champagne:0x008c83)
  }
  bright.disk(mx*s,mirrorY-.002,mirrorZ+.09,.106,.052,0x10171e,0,24);bright.disk(mx*s,mirrorY-.001,mirrorZ+.092,.095,.043,0x78909a,0,24)
 }
 for(const [z,back] of [[start,false],[end,true]]){
  const deck=back?min(Z,end-.032):start+.05
  paint.add(topU,[0,1],(r,k)=>mix(top(z,r),[r*width(deck,belt(deck)),hoodY(deck)-shoulderDrop(deck)*abs(r)**6,deck],k))
  for(const s of sides){
   const a=rail(s,z,0),b=rail(s,z,1),e=sidePoint(s,deck,belt(deck))
   paint.add([0,1],[0,1],(i,j)=>mix(mix(a,b,i),e,j))
  }
 }
 // Ceramic frit and unheated perimeter on the rear screen.
 for(const [z0,z1] of [[crown,crown+.052],[end-.075,end],[start,start+.041],[peak-.048,peak]]){
  trim.add(topU,[z0,z1],(u,z)=>top(z,u,.004),0x101418)
 }
 for(let i=1;i<=9;i++){
  const z=avg(crown+.022,end-.03,i/10)
  trim.add(topU,[z,z+.0025],(r,z)=>top(z,r*.919,.004),0x3b4147)
 }
 if(!sedan){
  const lipZ=crown+body.lip
  const lip=(u,k,q)=>[u*(roofW(crown)+.022)*(1-.033*k),H-body.fall+.021*sin(k*PI)-body.top*.82*u*u+q,crown-.08+k*(body.lip+.08-.042*u*u)]
  if(golf){
   // Hatch spoiler lip. Normal GTI/R wear a gloss-black roof and spoiler;
   // the Motorsport edition keeps the painted lip so its livery continues.
   const darkLip=golf&&tier>0&&!golfSpecial
   const lipBatch=darkLip?trim:paint,lipCol=darkLip?0x121820:0xffffff
   lipBatch.add(topU,[0,.17,.37,.62,.81,1],(u,k)=>lip(u,k,0),lipCol)
   trim.add(topU,[0,.5,1],(u,k)=>lip(u,k,-.045),0x0e141b)
   lipBatch.add(topU,[0,-.025,-.041],(u,q)=>lip(u,1,q),lipCol)
   for(const s of sides)lipBatch.add([0,.3,.6,1],[0,-.044],(k,q)=>lip(s,k,q),lipCol)
   if(tier){
    trim.add(topU,[0,1],(u,k)=>lip(u,.784+.227*k,-.012*k),0x0a0f15)
    // A taller trailing lip and end plates distinguish the GTI and R aero.
    const ext=tier===2?.02:.01
    const aero=(u,v,h)=>[u*(roofW(crown)+.012+ext)*(1-.018*v),H-body.fall+.016+.022*v+ext*.4*Math.sin(v*PI)-body.top*.5*u*u+h,
      lipZ-.12+v*(.16+ext)-.034*u*u]
    trim.add(topU,[0,.36,.77,1],(u,v)=>aero(u,v,0),tier===2?0x171d25:0x141a21)
    trim.add(topU,[0,-.022],(u,h)=>aero(u,1,h),0x0a1016)
    for(const s of sides)dark.box(s*(roofW(crown)+.012+ext),H-body.fall+.004+ext*.25,lipZ-.035,.022,.038,.098,0x111820)
   }
  }else{
   const blackLip=blackA1||greenA45,lipSheet=blackLip||ego?trim:paint,lipTone=blackLip?carbonBlack:ego?egoWhite:0xffffff
   lipSheet.add(topU,[0,.17,.37,.62,.81,1],(u,k)=>lip(u,k,0),lipTone)
   trim.add(topU,[0,.5,1],(u,k)=>lip(u,k,-.045),0x10131c)
   lipSheet.add(topU,[0,-.025,-.041],(u,q)=>lip(u,1,q),lipTone)
   for(const s of sides)lipSheet.add([0,.3,.6,1],[0,-.044],(k,q)=>lip(s,k,q),lipTone)
   if(sport||tier){
    trim.add(topU,[0,1],(u,k)=>lip(u,.784+.227*k,-.012*k),0x0b1218)
   }
   if(ford&&(tier>0||special)){
    const rally=tier===2||special
    const length=rally?.281:.151,rise=rally?.128:.047
    const wing=(u,k,h=0)=>[u*(W-.127-.04*(1-k)),H-body.fall+rise-.043*u*u+.013*sin(k*PI)+k*.028+h,lipZ-.168+k*length-.053*u*u]
    trim.add(topU,[0,.2,.56,.86,1],(u,k)=>wing(u,k),0x11191f)
    trim.add(topU,[0,.5,1],(u,k)=>wing(u,k,-.034),0x151b20)
    trim.add(topU,[0,-.034],(u,h)=>wing(u,1,h),special?0xbff314:0x10161c)
    trim.add(topU,[0,-.034],(u,h)=>wing(u,0,h),0x212a30)
    for(const s of sides){
     const endplate=special?0xcaff1c:rally?hardwareColor:0x212831
     trim.add([0,.24,.73,1],[0,.23,.72,1],(k,v)=>wing(s,k,-rise-.068+.016*k+v*(rise+.073+.027*k)),endplate)
     trim.add([0,1],[0,.25,.63,1],(k,v)=>wing(s*(.966+k*.034),.997,-rise-.052+v*(rise+.1)),endplate)
     trim.add([0,.35,.7,1],[0,1],(k,v)=>wing(s*(.83+.155*v),k,-rise-.064+.058*v),0x171d22)
     dark.box(.51*s,H-body.fall+rise*.4,lipZ-.104,.05,rise+.049,.134,0x12191f)
    }
   }
   if(yellowS1){
    const bridge=(u,k,h)=>[u*(W-.159),H-body.fall+.086-.038*u*u+.013*k+h,lipZ-.151+k*.165-.03*u*u]
    trim.add(topU,[0,.5,1],(u,k)=>bridge(u,k,0),carbonBlack)
    trim.add(topU,[0,-.025],(u,h)=>bridge(u,1,h),carbonBlack)
    for(const s of sides)trim.add([0,1],[0,1],(k,v)=>bridge(s*(.94-.12*(1-v)),k,-.073*(1-v)),carbonBlack)
   }
   if(tier===2&&(tour||tiny)){
    const aero=(u,v,h)=>[u*(W-.159),H-body.fall+.086-.032*u*u+.024*v+h,lipZ-.17+.19*v-.036*u*u]
    trim.add(topU,[0,.35,.77,1],(u,v)=>aero(u,v,0),ego?egoWhite:0x232a30)
    trim.add(topU,[0,-.024],(u,h)=>aero(u,1,h),0x11181e)
    for(const s of sides){
     dark.box(.47*s,H-body.fall+.041,lipZ-.114,.037,.103,.104,0x141921)
     trim.add([0,1],[0,1],(v,k)=>aero(s,v,-.053+k*.084),0x1d242b)
    }
   }
  }
  dark.box(0,H-body.fall-.029,lipZ+.001,golf?(tier===2?.52:.45):id===1?.548:.427,.019,.009,0x80101c)
  const wipe=(u,d)=>top(end-.051-.04*u+d,u,.014)
  trim.add([-.061,.662],[-.011,.011],wipe,0x080d13)
  trim.add([-.04,.183],[-.017,.017],(u,v)=>top(end-.025-.24*u+v,u,.012),0x14181d)
  trim.add([.055,.713],[-.006,.006],(u,v)=>top(end-.07-.057*u+v,u,.024),0x0a1016)

 }else{
  const z=Z-.014
  // Subtle rolled deck edge on the sedans, no roof spoiler or wiper.
  sheetPaint(5,topU,[0,.33,.7,1],(r,k)=>{
   const pt=face(true,.5+.424*r,1)
   pt[2]-=.088*(1-k);pt[1]+=body.lip*(.37+.52*sin(k*2.14))*(1-r*r)
   return pt
  })
  trim.add(topU,[0,1],(r,q)=>top(id===2?crown+.054+q*.019:end-.089+q*.014,r*.294,.01),0x920f12)
  if(typeR){
   // Wing feet trace the liftback. Tall tapered stays carry the cambered
   // airfoil and two black end plates, clear of the glass and rear lamps.
   const wing=(u,v,dy=0)=>[u*(special?.935:.874),1.292-.042*u*u+.021*Math.sin(v*PI)+.037*v+dy+(special?.044:0),1.951+v*(special?.328:.262)-.077*u*u]
   trim.add(topU,seq(6),(u,v)=>wing(u,v),0x161b21)
   trim.add(topU,seq(5),(u,v)=>wing(u,v,-.025),0x0b0d11)
   trim.add(topU,[0,-.025],(u,h)=>wing(u,1,h),0x202831)
   trim.add(topU,[0,-.025],(u,h)=>wing(u,0,h),0x0d1217)
   for(const side of sides){
    const stay=(v,k,f=0)=>{
     const high=wing(side*(.55+f),.07+.62*v,-.015),low=[side*(.546+f),.984,1.916+v*.15]
     return mix(low,high,k)
    }
    for(const f of [-.015,.015])trim.add([0,.5,1],[0,.6,1],(v,k)=>stay(v,k,f),0x10151a)
    for(const end of [0,1])trim.add([-.015,.015],[0,1],(f,k)=>stay(end,k,f),0x282f36)
    trim.add(seq(9),[0,.48,1],(v,k)=>wing(side*(.986+k*.014),v,(k-.55)*(special?.144:.084)),0x11161c)
    if(special)trim.add(seq(9),[0,1],(v,k)=>wing(side*1.003,v,.029+.011*k),0xcf171f)
   }
  }
  if(oneM){
   // Body-colour deck extension with a fine dark underside, no roof wing.
   const duck=(r,k,h=0)=>{
    const p=face(true,.5+.421*r,1)
    p[1]+=.019+.038*k-.024*r*r+h
    p[2]+=-.092+.13*k+.009*r*r
    return p
   }
   paint.add(topU,[0,.12,.6,1],(r,k)=>duck(r,k))
   paint.add(topU,[0,-.035],(r,h)=>duck(r,1,h),0xdddddd)
   trim.add(topU,[0,1],(r,k)=>duck(r,k,-.036),0x191c20)
  }else if(si||tier&&(coupe||cla)){
   const spoiler=(r,k,h)=>{
    const p=face(true,.5+.422*r,1)
    p[1]+=h+.031+(tier===2?.023+.03*k:.014+.016*k)*(1-r*r*.79)
    p[2]+=-.062+k*.088
    return p
   }
   trim.add(topU,[0,.4,1],(r,k)=>spoiler(r,k,0),0x1b2028)
   trim.add(topU,[0,-.038],(r,h)=>spoiler(r,1,h),0x10161c)
  }
 }
 const antenna=golf?crown-.33:crown-(sedan?.139:.277)
 for(let s of sides){
  const at=(u,k)=>[s*(.026+.009*sin(PI*u))*(1-k*.88),roofH(antenna)-.003+(.063-.018*abs(u-.71))*k,antenna+avg(-.119+u*.213,.049+u*.016,k)]
  const darkFin=blackA1||ego||civic||greenA45||(golf&&(golfSpecial||tier>0))
  ;(darkFin?trim:paint).add(seq(8),[0,.14,.56,.89,1],at,darkFin?0x0f1720:0xffffff)
  for(const h of [0,1])trim.add([0,1],[0,1],(u,k)=>mix(at(h,k),[0,at(h,k)[1],at(h,k)[2]],u),darkFin?0x111922:hardwareColor)
 }
 const highStop=new THREE.Mesh(new THREE.BoxGeometry(sedan?.364:id===1?.528:golf?.46:.401,.015,.012),new THREE.MeshBasicMaterial({color:0xff3925}))
 if(sedan){const u=civic?crown+.058:id===2?crown+.061:end-.078;highStop.position.set(0,roofH(u)+.013,u)}
 else highStop.position.set(0,H-body.fall-.028,crown+body.lip+.006)
 g.add(highStop)
 const paintMat=surface(color,false,weather),glassMat=surface(0x0a1522,true,weather,crown,end)
 if(ego){
  paintMat.specular.setHex(0x552e28)
  paintMat.emissive.setHex(0x430000)
 }
 if(special&&!tiny)finishEdition(paintMat,spec,cache)
 if(special)decorateCar({spec,trim,paint,dark,bright,parts,top,roofH,front,rear,W,H,L,crown,end,peak,start,g,cache})
 if(customPaint){
  g.userData.setCustomPaint=finishCustomPaint(paintMat,[W,H,L])
  g.userData.setCustomPaint(customPaint)
 }
 const paintMesh=paint.mesh(paintMat,true),glassMesh=glass.mesh(glassMat,true)
 g.add(paintMesh,glassMesh,trim.mesh(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:34,specular:0x29282a})),
   dark.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:7,specular:0x10151b})),bright.mesh(new THREE.MeshBasicMaterial({vertexColors:true})),
   parts.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:45,specular:0x35353a})))
 // Roll the corners of the bumper, wrap the glazing around the pillars,
 // and give the hatch a bowed upper edge instead of a flat vertical slab.
 const rearSweep=oneM?.083:[.112,.102,.132,.107,.138,.094,.098,.125,.111][id]
 for(const child of g.children){
  const geo=child.geometry
  if(!geo||child===highStop)continue
  const pos=geo.attributes.position
  for(let j=0;j<pos.count;j++){
   const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j),xx=abs(x)
   const edge=fade(xx,W*.62,W*1.02),weight=fade(y,.59,1.19)
   const rr=fade(z,L-.62,L-.075),ff=fade(-z,L-.65,L-.129)
   const pull=(rr*(.071+.019*weight)+ff*.074)*edge
   const sweep=rearSweep*pow(clamp(xx/W,0,1),2.32)*fade(z,crown-.21,crown+.32)*weight
   const frontSweep=.118*pow(clamp(xx/W,0,1),2.5)*fade(-z,-peak,-start)*weight
   pos.setXYZ(j,x-Math.sign(x)*pull,y-.022*edge*(rr+ff)+.013*edge*fade(y,.23,.59)*(1-weight),z-sweep+frontSweep)
  }
  if(geo.index)geo.computeVertexNormals()
  if(child===paintMesh||child===glassMesh)smoothNormals(geo)
 }
 if(golf){
  const cal=tier===2?0x1767d6:tier===1?0xd7182a:golfSpecial?0x1767d6:0
  if(cal){
   // Brake calipers sit behind the spokes and stay fixed while the wheel
   // rolls: red for GTI, blue for R (and for the Motorsport edition's base car).
   const cbatch=new Batch()
   for(const s of sides)for(const z of [front,rear]){
    const cx=s*(W-.15)+s*.133,r0=.146,r1=.207,a0=.42,a1=1.08,n=8
    const p=(a,r,x)=>[x,.331+Math.cos(a)*r,z+Math.sin(a)*r]
    for(let i=0;i<n;i++){
     const A=avg(a0,a1,i/n),B=avg(a0,a1,(i+1)/n),cx2=cx+s*.004,cx3=cx+s*.009
     cbatch.quad(p(A,r0,cx),p(B,r0,cx),p(B,r1,cx),p(A,r1,cx),cal,[s,0,0])
     cbatch.quad(p(A,r0+.014,cx2),p(B,r0+.014,cx2),p(B,r1-.012,cx2),p(A,r1-.012,cx2),cal,[s,0,0])
     cbatch.quad(p(A,r1-.022,cx3),p(B,r1-.022,cx3),p(B,r1-.006,cx3),p(A,r1-.006,cx3),0xeef3f5,[s,0,0])
    }
   }
   g.add(cbatch.mesh(new THREE.MeshPhongMaterial({vertexColors:true,shininess:64,specular:0x3a3f45})))
  }
 }
 const wheels=[]
 for(const s of sides){
  const proto=buildWheel(s,id,ego,tier,special)
  const ws=oneM?.987:civic?[.964,.981,1.014][tier]:golf?([.968,.974,.982][tier]||.968):tiny?.937:.97
  for(const z of [front,rear]){
   const wheel=proto.clone();wheel.position.set(s*(W-.15),.331,z);wheel.scale.set(1,ws,ws);wheel.rotation.order='YXZ'
   g.add(wheel);wheels.push(wheel)
  }
 }
 // Two layered cones per outlet. Taper and length respond to boost time.
 const jets=new THREE.Group()
 jets.name='Exhaust flames'
 const jet=new THREE.ConeGeometry(.084,1,10,1,true),flare=new THREE.ConeGeometry(.065,.55,10,1,true)
 const jetMat=new THREE.MeshBasicMaterial({color:0x0974ff,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})
 const flareMat=jetMat.clone();flareMat.color.set(0x70ecff);flareMat.opacity=.68
 const vents=tips.length?tips:sides.map(s=>[s*W*(tour?.593:.644),.259,.063])
 for(const [x,y,r] of vents){
  for(let i=0;i<2;i++){
   const a=new THREE.Mesh(i?flare:jet,i?flareMat:jetMat)
   a.rotation.x=PI/2;a.scale.set(r/.063,1,r/.063);a.position.set(x,y,i?.258:.49);jets.add(a)
  }
 }
 jets.position.z=L-.063;g.add(jets)
 if(rival)setRivalDetail(g)
 let redFlame=false
 g.userData.update=(roll,steer,brake,nitro=0,miniBoost=0)=>{
  for(const w of wheels){w.rotation.x=-roll;w.rotation.y=w.position.z<0?-steer:0}
  g.userData.rear.map=g.userData.stops[brake?1:0];highStop.visible=!!brake
  const driftFlame=nitro<=0&&miniBoost>0
  jets.visible=nitro>0||driftFlame
  if(driftFlame!==redFlame){
   redFlame=driftFlame
   jetMat.color.setHex(redFlame?0xff3110:0x0974ff)
   flareMat.color.setHex(redFlame?0xffa238:0x70ecff)
  }
  if(driftFlame){
   const fade=min(1,miniBoost/driftFlameTime)
   jets.scale.z=.38*fade*(.86+.14*sin(miniBoost*70))
  }else if(nitro>0){
   jets.scale.z=(1.04+.27*sin(nitro*48)+.08*sin(nitro*140))*min(1,nitro*3.4)
  }
 }
 g.userData.update(0,0,false)
 return g
}
