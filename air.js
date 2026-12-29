import * as T from 'three'
const {cos,sin,PI,min,max,abs}=Math
const skies={
 gp:[0xe1edf2,0x83b9df,0x1f5898,0xbeccd4,0xfffcf3,0x285272,0x599074,0x69806b,.00218],
 nord:[0xd4dee0,0x8cb9d3,0x386b99,0xafc1ce,0xfff5e2,0x224337,0x456959,0xbdced4,.00412],
 ocean:[0xd9eff4,0x67b9dc,0x1c5482,0xb1ccdd,0xfffff4,0x064766,0x18a6b4,0x447989,.00224],
 kowloon:[0xe6c8b4,0x8b9caf,0x414e70,0x8e8394,0xffdbaf,0x313b47,0x46505a,0x676472,.0054],
 space:[0xe2f2f4,0x89c6e9,0x275f9a,0xb0c9dc,0xfffff2,0x186a7c,0x419b9c,0x5f9188,.00176],
 dam:[0xd5e5df,0x8fb7c0,0x416383,0xe5e3d4,0xfff0ce,0x134a4d,0x389c91,0x40665f,.00245],
 falls:[0xe3f0ee,0x96cce5,0x417ec1,0xb7ceda,0xfffae9,0x175954,0x6bb597,0x658b77,.00295],
 factory:[0x414963,0x1e2449,0x080e22,0x20263f,0x506181,0x08182b,0x153953,0x18253b,.00387],
 runway:[0xc4e2ed,0x79b3dc,0x2e699d,0xadbac4,0xfffcf1,0x1b7180,0x429eae,0x829c9d,.0021],
 santorini:[0xdaf1f9,0x73c4ee,0x1065b0,0xc7d9e2,0xfffdf1,0x0854a7,0x1ba1bb,0x718ba8,.00215],
 mine:[0xf6c293,0xd58863,0x534769,0x775c62,0xffcd8e,0x263f52,0x56737d,0x724d48,.00239],
 gold:[0xffe8bf,0x8bc4d6,0x26799e,0xcdcbb6,0xfff3d3,0x0f625d,0x2b9987,0xa07f56,.00243],
 storm:[0xb7c7cd,0x708491,0x314556,0x334656,0xb4bdc1,0x244956,0x526e7c,0x6a8186,.00375],
 cliff:[0xdce8eb,0x91b6d6,0x345f91,0xa0afbd,0xf5eeeb,0x215766,0x5f8891,0x738587,.00238],
 wind: [0xd8e9ef,0x75b5e3,0x305f92,0xbbcdde,0xfffaf0,0x106d80,0x2d9eaa,0x77999e,.00217],
 sun:  [0xe3f5f9,0x80c3ee,0x226fa8,0xb1cce1,0xfffdfa,0x117a92,0x3cabb0,0x849f9f,.00240],
 dusk: [0xf5c099,0xe89076,0x5b5589,0x854f67,0xffc799,0x4d5676,0x895e6c,0x805f74,.00287]
}
const color=x=>({value:new T.Color(x)})
// Seamless, filtered noise shared by the sky and sea. A small texture keeps
// clouds economical even on a high-DPI display.
function noiseMap(rand){
 const a=new Uint8Array(256*256*4)
 for(let i=0;i<a.length;i++)a[i]=rand()*255
 const tex=new T.DataTexture(a,256,256,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
 return tex
}
const fbm=`
 uniform sampler2D grit;
 float n(vec2 p){return texture2D(grit,p/256.).r;}
 float fb(vec2 p){
  mat2 a=mat2(1.697,1.084,-1.084,1.697);
  float u=.50*n(p);p=a*p+vec2(3.65,5.14);
  u+=.26*n(p);p=a*p+vec2(19.,4.51);
  u+=.14*n(p);p=a*p;
  u+=.067*n(p);p=a*p;
  return u+.033*n(p);
 }
`
export function atmosphere(scene,t,rand){
 const night=t.theme==='factory',storm=t.theme==='storm',dusk=t.theme==='dusk'||t.theme==='mine'||t.theme==='kowloon',cliff=t.theme==='cliff',wind=t.theme==='wind'
 const [h,m,s,c,l,deep,shall,ridge,density]=skies[t.theme]||skies.sun
 const noise=noiseMap(rand),time={value:0}
 const light=night?new T.Vector3(.92,.27,-.34).normalize():new T.Vector3(t.theme==='mine'?-.97:-.49,dusk?.185:storm?.36:.53,t.theme==='mine'?.19:-.81).normalize()
 scene.background=new T.Color(h);scene.fog=new T.FogExp2(h,density)
 const uniforms={grit:{value:noise},time,low:color(h),mid:color(m),high:color(s),base:color(c),tops:color(l),hill:color(ridge),
   sun:{value:light},night:{value:+night},storm:{value:+storm},dusk:{value:+dusk},height:{value:t.theme==='nord'?.045:t.theme==='space'?.055:t.theme==='dam'?.46:t.theme==='mine'?.39:t.theme==='gold'?.186:cliff?.29:wind?.061:storm?.123:.15}}
 const sky=new T.Mesh(new T.SphereGeometry(1260,38,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,uniforms,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;uniform vec3 low,mid,high,base,tops,sun,hill;uniform float storm,dusk,time,height,night;
  ${fbm}
  void main(){
   vec3 d=normalize(dir);float h=max(.001,d.y);
   float glow=max(0.,dot(sun,d));
   vec3 col=mix(low,mid,smoothstep(.005,.27,h));
   col=mix(col,high,smoothstep(.19,.94,h));
   vec3 sunlight=mix(vec3(1.,.91,.75),vec3(1.,.52,.20),dusk);
   if(night>.5){
    vec2 stars=d.xz/(.21+h)*260.;
    float a=n(floor(stars)+.5);
    float dotStar=(1.-smoothstep(.018,.26,length(fract(stars)-.5)))*step(.972,a);
    col+=vec3(.56,.76,1.)*(dotStar*.64*smoothstep(.06,.37,h)+.042*pow(glow,22.)+.106*pow(glow,197.)+1.52*smoothstep(.99925,.99947,glow));
    col+=vec3(.048,.017,.006)*pow(1.-h,8.)*(.48+.52*sin(d.x*10.));
   }else col+=sunlight*(.27*pow(glow,9.)+.63*pow(glow,154.)+2.8*smoothstep(.99965,.99991,glow))*(1.-storm*.68);
   vec2 uv=d.xz/(h+.077)*vec2(1.81,2.41)+vec2(time*.026,10.12);
   float cloud=fb(uv);
   float cvr=smoothstep(.50-.24*storm,.76-.22*storm,cloud);
   float shine=smoothstep(.12,.78,cloud-.15*n(uv*2.4+vec2(.33,.13)));
   vec3 white=mix(base,tops,shine*.94+.06);
   white+=sunlight*pow(glow,9.)*(.42-.35*storm)*(1.-night);
   col=mix(col,white,cvr*smoothstep(.008,.119,h));
   col=mix(col,low,(1.-smoothstep(-.025,.055,h))*.79);
   // Three distant coastlines, each with a different phase and silhouette.
   vec2 u=normalize(d.xz+vec2(.0001));
   for(int j=0;j<3;j++){
    float a=float(j),k=9.+a*4.;
    vec2 p=u*k+vec2(73.85*a,6.);
    float mtn=fb(p)*.68+.28*n(p*.32)+.04*n(p*3.5);
    float y=height*(1.14-a*.29)*max(0.,mtn-.17)+.002;
    vec3 rock=mix(low,hill,.29+.235*a+.10*n(p*3.6));
    rock*=.91+.10*fb(p*vec2(3.65,.67)+vec2(h*7.));
    col=mix(col,rock,1.-smoothstep(y-.0004,y+.0015,d.y));
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`}))
 // Render the expensive sky and water after opaque objects have filled depth.
 sky.renderOrder=90;scene.add(sky)
 const sea=new T.Mesh(new T.PlaneGeometry(3600,3600),new T.ShaderMaterial({
  uniforms:{...uniforms,deep:color(deep),shall:color(shall)},
  vertexShader:'varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}',
  fragmentShader:`varying vec3 pos;uniform vec3 sun,deep,shall,low;uniform float time,storm,dusk,night;
  ${fbm}
  void main(){
   vec3 view=cameraPosition-pos;
   float dist=length(view);view/=dist;
   vec2 q=pos.xz;
   vec2 p=vec2(q.x*.29+q.y*.13,q.y*1.56)+vec2(time*.41,-time*.96);
   float rip=.56*n(p)+.29*n(p*2.19+time*.8)+.15*n(p*6.3+time*.53);
   float sw=n(q*.097-vec2(.25,.4)*time);
   float crest=.64*rip+.36*sw;
   vec3 col=mix(deep,shall,smoothstep(.23,.86,crest));
   float f=pow(1.-max(0.,view.y),4.);
   col=mix(col,low,(.47+.11*storm)*f);
   float sunline=max(dot(normalize(view.xz),normalize(-sun.xz)),0.);
   float spec=pow(sunline,28.)*smoothstep(.58,.77,rip+sw*.08);
   col+=mix(vec3(1.,.98,.9),vec3(1.,.61,.31),dusk)*spec*(1.44-.93*storm)*(1.-night*.82);
   float foam=smoothstep(.637-.04*storm,.707-.032*storm,crest+.034*sin(q.y*.97-time*1.2));
   col=mix(col,low*1.3,foam*(.42+storm*.37)*(1.-smoothstep(80.,300.,dist)));
   if(night>.5){
    float light=n(vec2(floor((q.x*.31+q.y*.21)+rip*1.6),.5))*.85+.15*rip;
    col+=mix(vec3(.085,.42,.51),vec3(.71,.32,.09),step(.55,sw))*smoothstep(.75,.98,light)*rip*.46;
   }
   col=mix(col,low,.94*smoothstep(96.,610.,dist));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`}))
 const waterline=t.crossings?min(-.32,...t.pts.map(p=>p.y-3.1),...t.cuts.flatMap(c=>c.pts.map(p=>p.y-2.1))):-.32
 sea.rotation.x=-PI/2;sea.position.y=waterline;sea.renderOrder=91;scene.add(sea)
 if(['kowloon','gp','nord'].includes(t.theme))sea.visible=false
 const rotors=[]
 function turbine(x,z,y,sc,angle){
  const white=new T.MeshLambertMaterial({color:0xe9eeec}), base=new T.Group()
  const pole=new T.Mesh(new T.CylinderGeometry(.86,1.64,44,10),white)
  pole.position.y=21.2;base.add(pole)
  const head=new T.Mesh(new T.BoxGeometry(2.5,2.3,5.36),white)
  head.position.set(0,43.5,-.71);base.add(head)
  const blades=new T.Group(),wing=new T.BufferGeometry(),pts=[]
  const tip=new T.Mesh(new T.SphereGeometry(1.6,10,8),white)
  blades.add(tip);blades.position.set(0,43.5,2.47)
  for(let j=0;j<3;j++){
   const a=2*PI*j/3,p=(x,y,z)=>[x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z]
   const edge=[[-.42,0,.4],[-1.63,7,.31],[-.96,16,.16],[.38,24,0],[.75,24.12,0],[.7,7,-.17],[.53,0,0]]
   for(let i=2;i<edge.length;i++)pts.push(...p(...edge[0]),...p(...edge[i-1]),...p(...edge[i]))
  }
  wing.setAttribute('position',new T.Float32BufferAttribute(pts,3));wing.computeVertexNormals()
  const blade=new T.Mesh(wing,new T.MeshLambertMaterial({color:0xf3f6fa,side:T.DoubleSide}))
  blades.add(blade);base.add(blades);base.position.set(x,y,z);base.scale.setScalar(sc);base.rotation.y=angle
  blades.rotation.z=rand()*PI*2
  rotors.push(blades);scene.add(base)
 }
 let rain=null
 if(storm){
  const geom=new T.BufferGeometry(),arr=new Float32Array(3*2*850)
  for(let i=0;i<arr.length;i+=6){
   let x=rand()*48-24,y=rand()*21-4,z=rand()*48-24
   arr.set([x,y,z,x+.038,y-.31-rand()*.27,z+.033],i)
  }
  geom.setAttribute('position',new T.BufferAttribute(arr,3))
  rain=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xe0efff,transparent:true,opacity:.20,depthWrite:false}))
  rain.frustumCulled=false;scene.add(rain)
 }
 function updateSky(cam,dt=0,elapsed=0,car){
  if(t.theme==='ocean')sky.visible=sea.visible=false
  time.value+=Math.min(.08,dt)
  sky.position.copy(cam.position);sea.position.x=cam.position.x;sea.position.z=cam.position.z
  for(const r of rotors)r.rotation.z-=.74*dt
  if(rain){
   rain.position.copy(cam.position);rain.visible=dt>0||elapsed>0
   const pos=rain.geometry.attributes.position,a=pos.array
   for(let i=0;i<a.length;i+=6){
    let dy=-17*dt,dx=2*dt,dz=dt*1.28
    if(a[i+1]+dy< -4)dy+=21
    if(a[i]+dx>24)dx-=48;if(a[i+2]+dz>24)dz-=48
    a[i]+=dx;a[i+3]+=dx;a[i+1]+=dy;a[i+4]+=dy;a[i+2]+=dz;a[i+5]+=dz
   }
   pos.needsUpdate=true
  }
 }
 return {updateSky,turbine,noise,light}
}
