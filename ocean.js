import * as T from 'three'

const {sin,cos,PI,abs,min,max,floor,ceil}=Math
const clamp=x=>min(1,max(0,x))
const A=(p,x=0,y=0,z=0)=>[p.x+p.rx*x+p.rz*z,p.y+y,p.z+p.rz*x-p.rx*z]
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)
const tint=(color,scale)=>new T.Color(color).multiplyScalar(scale)
const bound=(route,s)=>route.limitAt?.(s)??route.limit
// All the way from the grid to the second chequered flag, including
// the return straight, the air outside the vault is water.
export const oceanDepth=()=>1

// A low-cost dome rendered only over unoccupied depth. The refracted sun,
// luminous ceiling and tilted shafts stay in world space as the car turns.
function waterDome(scene,time){
 const depth={value:0}
 const material=new T.ShaderMaterial({
  transparent:true,side:T.BackSide,depthWrite:false,uniforms:{clock:time,depth},
  vertexShader:`varying vec3 direction;
   void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec3 direction;
   uniform float clock,depth;
   void main(){
    vec3 ray=normalize(direction);
    vec3 sun=normalize(vec3(-.34,.83,-.45));
    float h=ray.y;
    vec3 col=mix(vec3(.003,.038,.085),vec3(.008,.196,.293),smoothstep(-.26,.22,h));
    col=mix(col,vec3(.055,.532,.642),smoothstep(.12,.93,h));
    float glint=max(0.,dot(ray,sun));
    vec2 q=ray.xz/(.28+max(h,0.))*12.;
    float sw=sin(q.x*1.64+sin(q.y*1.17+clock*.31)+clock*.33)
            +sin(q.y*2.16+sin(q.x*.83-clock*.46))-cos(q.x+q.y+clock*.27);
    float ripple=pow(max(0.,1.-abs(sw)*.48),6.);
    col+=vec3(.17,.35,.34)*ripple*smoothstep(.29,.85,h);
    col+=vec3(.52,.79,.68)*(pow(glint,8.)*.28+pow(glint,65.)*.76);
    vec3 p=normalize(ray-sun*dot(sun,ray)+vec3(.0001));
    float v=dot(p,vec3(.85,.11,.53));
    float shafts=sin(v*35.+clock*.14)*.27+sin(v*64.-clock*.22)*.2+sin(v*18.+clock*.13)*.27;
    col+=vec3(.045,.215,.17)*pow(max(.0,shafts+.24),2.)*smoothstep(-.27,.55,h)*(.32+glint*.68);
    gl_FragColor=vec4(col,depth);
    #include <colorspace_fragment>
   }`
 })
 const shell=new T.Mesh(new T.SphereGeometry(1090,28,16),material)
 shell.name='Ocean light field';shell.renderOrder=-50;shell.frustumCulled=false
 scene.add(shell)
 return {shell,depth}
}

// Index all active routes once. A roof strut, concrete haunch or pane must
// never cross the swept volume of a neighbouring leg, even on a tight hairpin.
function routeClearance(t){
 const cell=22,index=new Map(),key=(x,z)=>x*65536+z
 let widest=0
 for(const route of [t,...t.cuts]){
  const n=ceil(route.len/2.65)
  for(let i=0;i<=n;i++){
   const s=route.len*i/n,p=route.at(s),w=bound(route,s)
   const k=key(floor(p.x/cell),floor(p.z/cell))
   if(!index.has(k))index.set(k,[])
   index.get(k).push({route,s,p,w});widest=max(widest,w)
  }
 }
 return (route,s,point,margin)=>{
  const [x,y,z]=point,r=widest+margin
  for(let a=floor((x-r)/cell);a<=floor((x+r)/cell);a++)for(let b=floor((z-r)/cell);b<=floor((z+r)/cell);b++){
   const entries=index.get(key(a,b))
   if(!entries)continue
   for(const q of entries){
    const d=abs(q.s-s)
    if(q.route===route&&(d<48||route===t&&!t.open&&t.len-d<48))continue
    if(q.p.y+6.1<y||q.p.y-2.2>y)continue
    if((q.p.x-x)**2+(q.p.z-z)**2<(q.w+margin)**2)return false
   }
  }
  return true
 }
}

export function oceanScene({scene,t,metal,land,paint,texture,Batch,rand,clear,tools,mobile=false}){
 const time={value:0},dome=waterDome(scene,time)
 const fog=scene.fog,baseFog=fog?.color.clone(),haze=fog?.density,deep=new T.Color(0x116080)
 const panels=new Batch(mobile?104:138,true),fish=new Batch(mobile?112:148,true)
 const free=routeClearance(t)
 const start=0,end=t.len
 const glassMap=texture(256,128,(g,w,h)=>{
  const f=g.createLinearGradient?.(0,0,w,0)
  if(!f)return
  f.addColorStop(0,'#8addf2');f.addColorStop(.035,'#265980');f.addColorStop(.14,'#387ea1')
  f.addColorStop(.75,'#2a8baa');f.addColorStop(.985,'#5ba5c3');f.addColorStop(1,'#b5ffff')
  g.fillStyle=f;g.fillRect(0,0,w,h)
  for(const [[a,b],opacity] of [[[.06,.12],.48],[[.145,.164],.36],[[.7,.76],.15]]){
   g.fillStyle='rgba(200,250,255,'+opacity+')'
   g.beginPath();g.moveTo(w*a,0);g.lineTo(w*b,0);g.lineTo(w*(b+.18),h);g.lineTo(w*(a+.18),h);g.fill()
  }
  g.fillStyle='#b8faff';g.fillRect(0,0,w,1.1);g.fillStyle='#225775';g.fillRect(0,h-1.6,w,1.6)
 })
 // The vertical lower glazing leaves the road shoulder and chase camera
 // unobstructed. A shallow elliptical vault then closes over the carriageway.
 const profile=[[1,.3],[1,3.45],[.967,5.56],[.883,7.01],[.71,8.24],[.47,9.04],[.22,9.47],[0,9.58]]
 // The pressure shell runs across each jump without following the
 // abrupt drop in the drivable surface. Leave headroom for the ballistic
 // crest and a chase camera behind a car at the edge of the jump.
 function ceiling(route,s){
  if(route!==t)return 0
  for(const j of t.jumps){
   const d=s<j.from?j.from-s:s>j.to?s-j.to:0
   if(d>74)continue
   const f=clamp(d/74)
   return max(0,t.at(j.from).y+1.85-route.at(s).y)*(1-f*f*(3-2*f))
  }
  return 0
 }
 function section(route,s){
  const p=route.at(s),radius=bound(route,s)+2.38,lift=ceiling(route,s)
  const ring=(side,i,thickness=0,ds=0)=>{
   const [x,y]=profile[i]
   return A(p,side*x*(radius+thickness),y+thickness*sin(i/7*PI/2)+lift*min(1,i/2),ds)
  }
  return {s,p,ring,radius}
 }
 function open(route,u,side,mid){
  if(route===t){
   if(t.clearRoad?.(u,side)||t.atCrossing?.(u,side))return true
  }else if(route.junctionAt(u)||route.unfenced&&route.pts[Math.min(route.n,Math.round(u/route.ds))]?.gap<t.limit+route.limit+4)return true
  return !free(route,u,mid.ring(side,1),2.7)||!free(route,u,mid.ring(side,2),2)
 }
 // A narrow return and a strip of light define the edge of each pressure
 // ring. All structure is batched with the existing static track furniture.
 function rib(at,side,heavy){
  const col=heavy?0x18303d:0x315263,thick=heavy?.48:.19
  const z=heavy?.46:.16
  for(let i=0;i<profile.length-1;i++){
   const P=(j,offset,d)=>at.ring(side,j,offset,d)
   const a=P(i,-thick,-z),b=P(i+1,-thick,-z),c=P(i+1,-thick,z),d=P(i,-thick,z)
   metal.quad(a,b,c,d,i<2?0x385765:col)
   metal.quad(a,b,P(i+1,.07,-z),P(i,.07,-z),heavy?0xb5d4db:0x7299a7)
   metal.quad(d,c,P(i+1,.07,z),P(i,.07,z),0x193744)
   if(heavy||i===3){
    const light=i===0?0xff9f4b:i===1?0x79ebeb:0xb6f6fa
    paint.quad(P(i,-thick-.012,-z*.52),P(i+1,-thick-.012,-z*.52),P(i+1,-thick-.012,-z*.02),P(i,-thick-.012,-z*.02),light)
   }
  }
 }
 function tunnel(route,lo,hi){
  if(hi-lo<4)return
  const step=mobile?6.5:5.2,n=ceil((hi-lo)/step),ds=(hi-lo)/n
  let a=section(route,lo)
  const bay=new Map()
  for(let i=0;i<n;i++){
   const next=lo+(i+1)*ds,b=section(route,next),middle=lo+(i+.5)*ds,m=section(route,middle)
   const blocked=side=>open(route,middle,side,m)||open(route,a.s,side,a)||open(route,b.s,side,b)
   const left=blocked(-1),right=blocked(1),full=!left&&!right
   const lock=full&&route===t&&i>3&&i<n-3&&i%65<2&&!t.atCrossing(middle)
   for(const side of [-1,1]){
    const shared=side<0?left:right
    const P=(i,t=0)=>a.ring(side,i,t),Q=(i,t=0)=>b.ring(side,i,t)
    const tall=free(route,middle,m.ring(side,5),1.7)&&free(route,middle,m.ring(side,7),1.7)
    // At junctions the upper panes widen into a continuous vaulted atrium.
    // Only omit the lateral glass around each open mouth. A narrow spur
    // below a different deck gets a shallow, glazed service soffit.
    if(shared||!tall){
     const height=tall?8.8:6.65
     const roof=(r,f)=>A(r.p,f*side*(r.radius+.35),height+.73*(1-f)+ceiling(route,r.s))
     const col=0x91d7ed
     for(const [d,e] of [[0,.5],[.5,1]]){
      panels.quad(roof(a,d),roof(a,e),roof(b,e),roof(b,d),col,d,a.s/20,e,b.s/20)
     }
     // Only close a change of profile. Additional transverse faces
     // inside an atrium would look like tinted shards against the sky.
     for(const r of [a,b]){
      const rim=tall?3:2,key=side+'@'+r.s.toFixed(3)
      if(bay.has(key)){bay.delete(key);continue}
      bay.set(key,()=>{
       for(let k=rim;k<7;k++){
        const f=profile[k][0],g=profile[k+1][0]
        const u=r.ring(side,k),v=r.ring(side,k+1)
        panels.quad(u,v,roof(r,g),roof(r,f),col)
        const low=x=>[x[0],x[1]-.105,x[2]]
        metal.quad(u,v,low(v),low(u),0x405969)
       }
      })
     }
     if(shared)continue
    }
    for(let j=0;j<(tall?profile.length-1:3);j++){
     const u=a.s/20,v=b.s/20
     if(lock)metal.quad(P(j),P(j+1),Q(j+1),Q(j),j===0?0x2f505e:j%2?0x456572:0x537683)
     else panels.quad(P(j),P(j+1),Q(j+1),Q(j),0xd0faff,0,u,1,v)
     if(j===1||j===3||j===5){
      const f=j===3?.058:.032
      metal.quad(P(j,-.055),mix(P(j,-.055),P(j+1,-.055),f),mix(Q(j,-.055),Q(j+1,-.055),f),Q(j,-.055),0x315467)
     }
     if(j===0||j===4){
      const f=j===4?.14:.038,low=j===4?.38:.245
      const strip=(r,k)=>mix(r.ring(side,j,-.106),r.ring(side,j+1,-.106),k)
      const warm=i%65<2||i<2||i>=n-2
      paint.quad(strip(a,low),strip(a,low+f),strip(b,low+f),strip(b,low),warm?0xffb44f:j===0?0x4ad2dc:0xd7faf5)
     }
    }
    const sill=(r,off,h)=>A(r.p,side*(r.radius+off),h)
    metal.quad(sill(a,-.13,-1.8),sill(a,-.13,1.02),sill(b,-.13,1.02),sill(b,-.13,-1.8),0x24404e)
    metal.quad(sill(a,-.13,1.02),sill(a,.21,1.02),sill(b,.21,1.02),sill(b,-.13,1.02),0x7094a0)
    if(full&&tall&&(i%4===0||lock))rib(a,side,lock||i%32===0)
    if(full&&tall&&i===n-1&&route!==t)rib(b,side,true)
   }
   a=b
  }
  for(const close of bay.values())close()
 }
 tunnel(t,start,end)
 for(const cut of t.cuts)tunnel(cut,0,cut.len)
 const firstCell=scene.children.length
 const glass=panels.flush(scene,{map:glassMap,transparent:true,opacity:.22,depthWrite:false,forceSinglePass:true})
 if(!glass)glassMap.dispose()

 // Broad, straight-ahead route arrows with a long stem and flared
 // shoulders. The arrows reference only the marked lanes of the main road
 // and never lead into a branch. Keep split and merge zones free of paint.
 const allowed=s=>s>46&&s<t.len-60&&!t.jumps.some(j=>s>j.from-25&&s<j.to+21)&&
  !t.cuts.some(b=>s>b.from-68&&s<b.from+52||s>b.to-30&&s<b.to+24)&&
  !t.atCrossing(s)&&abs(t.at(s).k)<.017
 function arrow(s,d,turn=0){
  // Short strips conform independently to banking and gradient.
  const vertex=(u,x)=>{
   const p=t.at(s+u,d+x+turn*max(0,u-2)*.21)
   return [p.x,p.y+.048,p.z]
  }
  const band=(u,v,w,W)=>paint.quad(vertex(u,-w),vertex(u,w),vertex(v,W),vertex(v,-W),0xf2f3e9)
  for(let i=0;i<4;i++)band(i,i+1,.214,.214)
  for(let i=0;i<3;i++)band(4+i,5+i,1.11*(1-i/3),1.11*(1-(i+1)/3))
  for(const side of [-1,1])paint.quad(vertex(3,side*.214),vertex(4,side*.214),vertex(4,side*1.105),vertex(3.94,side*1.08),0xf2f3e9)
 }
 const stamps=[]
 function stamp(s){
  if(!allowed(s)||stamps.some(v=>abs(s-v)<32))return
  const half=t.widthAt(s)
  const turn=Math.sign(t.at(s+27).k)*Number(abs(t.at(s+27).k)>.011)
  stamps.push(s)
  for(const f of [-1,1])arrow(s,f*min(half*.47,4.2),turn)
 }
 for(const x of t.flatCrossings)for(const s of [x.a,x.b])stamp(s-40)
 for(let s=80;s<t.len-48;s+=132)stamp(s)
 // Recessed observation cabins fill the free corners between the
 // passages. The four roads meet inside one glazed observation chamber.
 const cabins=[]
 for(const x of t.flatCrossings){
  const p=t.at(x.a),q=t.at(x.b)
  for(const side of [-1,1])for(const dir of [-1,1]){
   for(let gap=16;gap<=26;gap+=1.5){
    const X=p.x+gap*(side*p.rz+dir*q.rz),Z=p.z-gap*(side*p.rx+dir*q.rx)
    if(!clear(X,Z,4.3,p.y-2,p.y+10.4)||cabins.some(([a,b])=>(X-a)**2+(Z-b)**2<70))continue
    cabins.push([X,Z])
    const cylinder=(y,r,h,col,top=r)=>tools.drum(X,p.y+y,Z,r,h,col,10,top)
    cylinder(-2,3.55,3.9,0x203b4b,3.12)
    cylinder(1.9,3.17,.28,0x84adb2)
    cylinder(2.18,2.95,3.94,0x19566f,3.05)
    for(let i=0;i<10;i++){
     const u=i*PI/5
     const a=[X+2.98*sin(u),p.y+2.2,Z+2.98*cos(u)]
     tools.beam(a,[X+3.11*sin(u),p.y+6.3,Z+3.11*cos(u)],.072,0x86bec3)
    }
    cylinder(2.45,3.02,.13,0x51d8df)
    cylinder(6.12,3.28,.38,0x5a8995,3.58)
    cylinder(6.5,3.41,1.46,0x294653,3)
    cylinder(7.4,3.29,.16,0xffb349)
    cylinder(7.96,3.08,1.27,0x467689,4.1)
    break
   }
  }
 }
 // Yellow box paint follows the angle of the two streets. It only
 // appears on true at-grade junctions and never marks a shortcut.
 for(const x of t.flatCrossings){
  const p=t.at(x.a),q=t.at(x.b)
  const scale=.94/max(.62,abs(sin(p.yaw-q.yaw)))
  const a=scale*t.widthAt(x.b),b=scale*t.widthAt(x.a)
  const P=(u,v)=>[p.x+u*p.rz*a+v*q.rz*b,p.y+.044,p.z-u*p.rx*a-v*q.rx*b]
  const stripe=(v,w,half)=>{
   const dx=w[0]-v[0],dz=w[2]-v[2],normal=half/Math.hypot(dx,dz)
   const off=(p,d)=>[p[0]-dz*normal*d,p[1],p[2]+dx*normal*d]
   paint.quad(off(v,-1),off(v,1),off(w,1),off(w,-1),0xf4c74f)
  }
  for(const d of [-1,1]){
   stripe(P(d,-1),P(d,1),.085)
   stripe(P(-1,d),P(1,d),.085)
   for(let i=-4;i<=4;i++){
    const k=i*.4
    stripe(P(max(-1,k-1),d*min(1,1+k)),P(min(1,1+k),d*max(-1,k-1)),.065)
   }
  }
 }
 // Coloured strata below the glass. The bed remains below the lowest deck
 // at every overlap. Individual reef pinnacles extend up to window level.
 let lowest=Infinity
 for(const r of [t,...t.cuts])for(const p of r.pts)lowest=min(lowest,p.y)
 const floorAt=(x,z)=>lowest-6.5+1.27*sin(x*.056+z*.023)+.97*cos(z*.063-x*.026)
 function reefRock(x,y,z,r,h,k){
  const n=6,phase=rand()*PI,tilt=rand()*.48
  const ring=(i,top)=>{
   const a=phase+i*2*PI/n,rad=r*(top?.61:1)*(.83+.17*sin((i%n)*7.25+phase))
   return [x+rad*sin(a)+top*r*tilt,y+top*h*(.85+.15*cos(3*a)),z+rad*cos(a)]
  }
  const col=[0x175567,0x185973,0x1e6372,0x364e6c][k%4]
  for(let i=0;i<n;i++){
   const a=ring(i,0),b=ring(i+1,0),c=ring(i+1,1),d=ring(i,1)
   land.quad(a,b,c,d,tint(col,.56+.56*(.5+.5*cos(phase+i*PI/3))))
   land.quad(c,d,[x,y+h,z],[x,y+h,z],tint(col,1.61))
  }
 }
 function garden(p,y,scale,k){
  const [x,,z]=p
  const col=[0xff805f,0xf4b960,0xe87597,0xc17cb9,0xff9c64][k%5]
  // Sea fans branch in shallow planes. Kelp blades taper and bend into the
  // current rather than standing like poles on the bottom.
  const yaw=rand()*PI,dx=cos(yaw),dz=sin(yaw)
  const tip=(a,b,c=0)=>[x+scale*(a*dx+c*dz),y+scale*b,z+scale*(a*dz-c*dx)]
  for(const dir of [-1,1])for(let i=0;i<3;i++){
   const start=tip(0,.15+i*.32),fork=tip(dir*(.66-i*.105),.6+i*.39,.12*i),end=tip(dir*(1.02-i*.19),1.15+i*.42,.18*i)
   const stalk=(a,b,r)=>land.quad([a[0]-r,a[1],a[2]-r*.65],[a[0]+r,a[1],a[2]+r*.65],[b[0]+r*.54,b[1],b[2]+r*.31],[b[0]-r*.54,b[1],b[2]-r*.31],col)
   stalk(start,fork,.105*scale);stalk(fork,end,.077*scale)
   stalk(fork,tip(dir*(.56-.1*i),1.12+i*.4,.22*i),.065*scale)
  }
  for(let i=0;i<4;i++){
   const a=rand()*6.28,h=1.9+rand()*3.3,l=sin(a)*1.55
   const leaf=(f,d)=>tip(l+.44*sin(f*4+a)+d*(1-.84*f),f*h-.25,cos(a)*1.1+f*.47+d*.54)
   for(let j=0;j<3;j++)land.quad(leaf(j/3,-.18),leaf(j/3,.18),leaf((j+1)/3,.18),leaf((j+1)/3,-.18),j===2?0x62c79e:i%2?0x289381:0x1d796f)
  }
 }
 for(let s=start+8;s<end-8;s+=mobile?21:15){
  const p=t.at(s)
  for(const side of [-1,1]){
   const w=bound(t,s)+10+rand()*19
   const [x,,z]=A(p,w*side)
   const y=floorAt(x,z),r=2.2+rand()*4.8,h=max(2,p.y-y+rand()*6-4)
   if(!clear(x,z,1.4*r,y-3,y+h+9))continue
   reefRock(x,y-3,z,r,h+3,floor(s))
   if(rand()<.79)garden([x,0,z],y+h*.9,1.05+rand()*1.27,floor(s*side+1e6))
   if(rand()<.38)reefRock(x+r*.62,y-2,z-r*.37,r*.8,h*.78,floor(s+1))
  }
 }
 const margin=115,step=16,{minX,maxX,minZ,maxZ}=t.bounds
 for(let x=minX-margin;x<maxX+margin;x+=step)for(let z=minZ-margin;z<maxZ+margin;z+=step){
  const p=(a,b)=>[a,floorAt(a,b),b]
  land.quad(p(x,z),p(x+step,z),p(x+step,z+step),p(x,z+step),tint(0x265e72,.72+rand()*.31))
 }

 // Schools are solid low-poly surfaces. The dark dorsal plane, mirrored
 // silver belly, caudal fin and swept wings are visible from below.
 function swimmer(x,y,z,yaw,size,k,ray=false){
  const c=cos(yaw)*size,s=sin(yaw)*size
  const pt=(u,v,w)=>[x+c*u-s*w,y+size*v,z+s*u+c*w]
  const tri=(a,b,c,col)=>fish.quad(a,b,c,c,col)
  const nose=pt(.62,0,0),tail=pt(-.42,0,0),top=pt(.055,.21,0),bottom=pt(.05,-.16,0)
  if(ray){
   for(const d of [-1,1]){
    const tip=pt(-.16,.12,d*.98),wing=pt(-.28,-.044,d*.42)
    tri(nose,top,tip,0x12566c);tri(top,wing,tip,0x155669);tri(top,tail,wing,0x184b66)
    tri(nose,bottom,tip,0x88d8da);tri(bottom,wing,tip,0x59a4b3);tri(bottom,tail,wing,0x428597)
    tri(tail,pt(-1.3,.05,0),pt(-.35,0,d*.052),0x0f4559)
    tri(nose,pt(.61,-.052,d*.18),pt(.74,.028,d*.21),0x1f7385)
   }
   return
  }
  const back=[0x165177,0x275c71,0x236381,0x15465b][k%4]
  const belly=[0x9dd6d7,0xf2c264,0x78ccdf,0x519fbd][k%4]
  for(const d of [-1,1]){
   const flank=pt(.04,.008,d*.117)
   tri(nose,flank,top,back);tri(top,flank,tail,back)
   tri(nose,bottom,flank,belly);tri(flank,bottom,tail,belly)
  }
  tri(tail,pt(-.71,.22,0),pt(-.6,0,0),back)
  tri(tail,pt(-.71,-.22,0),pt(-.6,0,0),belly)
 }
 // The manta rays are deliberately wider than the shoals and cruise
 // above turns where the glazed roof comes into the camera's view.
 for(let s=88;s<t.len-50;s+=165){
  const p=t.at(s)
  const [x,y,z]=A(p,rand()*9-4.5,14.5+rand()*2.2)
  if(clear(x,z,7.5,y-3,y+3))swimmer(x,y,z,p.yaw+rand()*.85,6.2+rand()*2.1,0,true)
 }
 for(let s=start+32,k=0;s<end-25;s+=mobile?48:39,k++){
  const p=t.at(s),side=rand()<.5?1:-1,wide=bound(t,s)+10+rand()*8
  const up=k%3===0
  const count=mobile?12:18,angle=rand()*PI*2
  for(let i=0;i<count;i++){
   const [x,y,z]=A(p,(up?0:wide*side)+(rand()-.5)*12,(up?15:5)+rand()*7,(rand()-.5)*24)
   if(clear(x,z,4.6,y-2,y+2))swimmer(x,y,z,angle+rand()*.22,1.3+rand()*1.45,k)
  }
  if(k%4===0){
   const [x,y,z]=A(p,side*4.5,14.7,0)
   if(clear(x,z,6.1,y-3,y+4))swimmer(x,y,z,angle+1.24,5.2+rand()*2.3,k,true)
  }
 }
 const firstShoal=scene.children.length
 const school=fish.flush(scene)
 // Unknown course lengths should not force all translucent panels to be
 // drawn at once. The haze hides these cells before their draw cutoff.
 const cells=scene.children.slice(firstCell).map((m,i)=>{
  const fauna=i>=firstShoal-firstCell
  m.name=fauna?'Ocean shoal':'Ocean glazing'
  m.geometry.computeBoundingSphere()
  const sphere=m.geometry.boundingSphere
  return {m,fauna,centre:sphere.center,radius:sphere.radius}
 })
 if(school)school.material.onBeforeCompile=shader=>{
  shader.uniforms.oceanClock=time
  shader.vertexShader='uniform float oceanClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=dot(position.xz,vec2(.083,.094));
   transformed.xyz+=vec3(1.8*sin(.56*oceanClock+phase),.34*sin(.89*oceanClock+phase),1.37*cos(.57*oceanClock+phase));
  `)
 }
 return {arrowStations:stamps,update(dt=0,car,camera){
  time.value+=min(.09,dt)
  const f=oceanDepth(t,car?.s??0)
  if(camera){
   dome.shell.position.copy(camera.position)
   for(const {m,fauna,centre,radius} of cells){
    const reach=radius+(fauna?185:238)+(1-f)*98
    m.visible=(!fauna||f>.04)&&camera.position.distanceToSquared(centre)<reach*reach
   }
  }
  dome.shell.visible=f>0;dome.depth.value=f
  if(fog&&baseFog){
   fog.color.copy(baseFog).lerp(deep,f)
   if(Number.isFinite(haze))fog.density=haze+(.0098-haze)*f
  }
 }}
}
