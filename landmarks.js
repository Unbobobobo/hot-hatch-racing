// Route-specific trackside construction. Gateways, bracing, work lamps and
// sandstone mosaics share the road's geometry batches and follow its grade.
const {abs,sin,cos,PI,max,min,floor}=Math

const markers={
 reflectors:{radius:.45,extra:3.4,w:.31,h:1.45,d:.34,body:0x515d63,cap:0xffdb92},
 'yard-lights':{radius:1.25,extra:4.1,w:.85,h:4.6,d:.48,body:0x4a5864,cap:0xf0dbad},
 'factory-frame':{radius:3.8,extra:6.8,w:4.6,h:5.5,d:2.6,body:0x4b5256,cap:0xe3b347,door:0x252b30},
 'village-wall':{radius:3.4,extra:6.2,w:4.6,h:4.6,d:2.4,body:0xcfc8bb,cap:0x40688f,door:0x2b4d64},
 'city-door':{radius:1.9,extra:4.6,w:2.8,h:4.2,d:1.4,body:0x73605a,cap:0xe4aa68,door:0x5b332a},
 'mine-frame':{radius:9,extra:13,prop:'headframe',scale:.81},
 columns:{radius:4,extra:7.2,prop:'stele',scale:1.03},
 windmill:{radius:17,extra:39,wind:true}
}

export function streetLandmarks({t,tools,props,air,clear,reserve}){
 const {block}=tools,placed=[]
 for(const [at,side,kind] of t.streetFlow?.landmarks??[]){
  const m=markers[kind]
  if(!m)continue
  const offsets=kind==='reflectors'?[0,16,35]:[0]
  for(const offset of offsets){
   const s=at+offset
   const p=[0,3.8,7.5,12.0].map(d=>t.at(s,side*(t.limitAt(s)+m.extra+d)))
    .find(q=>clear(q.x,q.z,m.radius))
   if(!p)continue
   reserve(p,m.radius+.5)
   if(m.wind)air.turbine(p.x,p.z,-.5,1.28,.60)
   else if(m.prop){
    const pad=.95*m.radius
    block(p.x,p.y-.72,p.z,pad,.79,pad,kind==='columns'?0xa99571:0x65584b,p.yaw)
    props.put(m.prop,p.x,p.y+.05,p.z,-p.yaw,m.scale)
   }else{
    const y=p.y-.45
    block(p.x,y,p.z,m.w,m.h,m.d,m.body,p.yaw)
    block(p.x,y+m.h-.37,p.z,m.w+.12,.42,m.d+.11,m.cap,p.yaw)
    if(m.door){
     const face=m.d*.5+.06
     block(p.x-p.rz*face,y+.1,p.z+p.rx*face,m.w*.67,m.h*.70,.16,m.door,p.yaw)
    }
   }
   placed.push({kind,s})
  }
 }
 return placed
}

export function landmarks({t,wp,box,metal,sign,shade,place,props,near,rand,under,bridge,upper,lowerClear,isSlip,edge}){
 const mine=t.theme==='mine'
 const wall=(s,e,x0,h0,x1,h1,col)=>metal.quad(wp(s,x0,h0),wp(s,x1,h1),wp(e,x1,h1),wp(e,x0,h0),col)
 const sidePanel=(s,x,y,w,h,color)=>sign.quad(wp(s,x-w/2,y-h/2),wp(s,x+w/2,y-h/2),wp(s,x+w/2,y+h/2),wp(s,x-w/2,y+h/2),color)
 const crossbar=(s,x,y,X,Y,width,depth,col)=>{
  const d=max(.01,Math.hypot(X-x,Y-y)),a=(Y-y)/d*width/2,b=(x-X)/d*width/2
  const p=(z,k,i)=>wp(s+z,i?X+k*a:x+k*a,i?Y+k*b:y+k*b)
  for(const z of [-depth*.5,depth*.5])metal.quad(p(z,1,0),p(z,-1,0),p(z,-1,1),p(z,1,1),col)
  for(const k of [-1,1])metal.quad(p(-depth*.5,k,0),p(depth*.5,k,0),p(depth*.5,k,1),p(-depth*.5,k,1),col)
 }
 const bridgeShadow=(s,width)=>{
  const a=-9.5,b=9.5
  shade.quad(wp(s,a,.047),wp(s+1.45,b,.047),wp(s+1.45+width,b,.047),wp(s+width,a,.047),0x0e182b)
 }
 function yard(kind,s,x,scale,rot=0,clear=17,y=0,variant=0){
  const p=t.at(s),[X,Y,Z]=edge(p,x,y)
  if(near(X,Z).dist<clear||t.inCut(X,Z,clear-8))return
  props.put(kind,X,Y,Z,-p.yaw+rot,scale,variant)
 }
 if(mine){
  for(const s of [42,214,593,1182,1800,2122,2591,3160,3592,4310,4740,5160]){
   const x=s===42||s===1182||s===2591||s===3160?-22.6:22
   // A timber loading deck supports the headframe and the cart rails,
   // including the downhill side where the ground falls away from the road.
   const loc=t.at(s,x),side=Math.sign(x)
   if(near(loc.x,loc.z).dist>17&&!t.inCut(loc.x,loc.z,10)){
    const base=t.at(s).y
    box(s,side*19,-.84,17.12,1.61,15.75,0x58473b)
    box(s,side*19,-.28,17.19,.47,16,0x897464)
    for(const ds of [-5,5])for(const off of [15,24]){
     box(s+ds,off*side,-base/2-.62,1.68,base+.5,1.9,0x51463e)
    }
    yard('headframe',s,x,1.03,0,18,-.17)
   }
   for(let j=0;j<5;j++){
    const u=s+13+j*5.82
    if(isSlip(u,side)||under(u))continue
    const q=t.at(u,side*12.06)
    if(near(q.x,q.z).dist<11.3||t.inCut(q.x,q.z,3.85))continue
    box(u,12.14*side,-.46,4.44,.88,6.23,0x624d40)
    for(const a of [-.68,.68])box(u,12.07*side+a,.065,.09,.123,5.91,0x554c46)
    place('oreCart',u,side*12.07,.91,.09)
   }
  }
  for(const s of [5250,5710,5950,6160,6410,6725,7060,7405,7522]){
   const p=t.at(s),side=s===5710||s===6725||s===7522?-1:1
   const loc=edge(p,side*24,0)
   if(near(loc[0],loc[2]).dist>20){
    props.put('crane',loc[0],loc[1]-.55,loc[2],-p.yaw+(side>0?0:PI),.92)
    box(s,side*21,-p.y/2-.6,20,p.y,25,0x665d5c)
    box(s,side*21,-.58,20,1.04,25,0x978a7e)
   }
   const a=t.at(s,-65)
   if(near(a.x,a.z).dist>55)props.put('oreShip',a.x,-.45,a.z,-p.yaw+.16,.91)
  }
  for(const [begin,end] of [[260,440],[750,1110],[2180,2440],[2650,3060],[4380,4650]]){
   const step=5,count=Math.ceil((end-begin)/step)
   for(const [s,f] of [[begin,1],[end,-1]]){
    const wood=0x573d31,iron=0x343234
    for(const side of [-1,1]){
     const x=side*10.21
     box(s,x,4.51,1.44,9.37,2.06,wood);box(s-1.061*f,x,4.12,.99,8.57,.15,iron)
     crossbar(s,side*10.27,5.08,side*6.42,8.3,1.06,1.92,wood)
     for(let j=0;j<7;j++)box(s-1.21*f,x,1+j*.59,.85,.6,.08,j%2?0x272a2e:0xf5a538)
     for(let j=0;j<4;j++)place('rock',s+f*(j*4+2),side*(18+rand()*3),3.14,-.4,rand()*PI)
    }
    box(s,0,8.56,22.74,1.95,2.54,wood)
    box(s-f*1.29,0,8.91,22.67,.44,.16,0x372c2b)
    box(s-f*1.29,0,7.82,22.18,.29,.18,0xe0a348)
    for(let i=-7;i<=7;i++)box(s-f*1.39,i*1.48,8.37,.13,.14,.06,0xad9b86)
    for(const x of [-5.3,0,5.3])box(s-f*1.42,x,7.67,1.61,.32,.23,0xffdc89)
    bridgeShadow(s,5)
   }
   for(let k=0;k<count;k++){
    const a=begin+k*step,b=min(a+step,end),bright=k%2===0
    const roof=0x3b3333
    wall(a,b,-7.42,8.26,7.42,8.26,roof)
    wall(a,b,-11.6,10.1,11.6,10.1,0x775947)
    for(const f of [-1,1]){
     const r=f*(10.85+sin(k*3.01)*.27),tint=[0x57463d,0x53433e,0x493e3b,0x3f3633][k%4]
     wall(a,b,f*10.12,-.4,f*10.12,5.11,tint)
     wall(a,b,f*10.12,5.11,f*7.39,8.27,0x463a36)
     wall(a,b,f*10.11,5.03,f*10.11,10.12,0x48352f)
     wall(a,b,f*9.89,.73,f*9.89,1.3,0x252328)
     wall(a,b,f*9.88,1.16,f*9.88,1.32,0xe09440)
     wall(a,b,f*9.81,3.65,f*9.81,3.81,0x161d23)
     wall(a,b,f*9.79,3.8,f*9.79,3.87,0xb46a37)
     wall(a,b,f*4.74,8.1,f*5.79,8.1,0x171619)
     if(bright){
      box(a,f*9.86,2.77,.51,5.8,.69,0x382c29)
      crossbar(a,f*9.95,5.14,f*7.03,8.06,.54,.69,0x573e2c)
      for(const y of [1.73,4.58])box(a,f*9.81,y,.66,.32,.77,0x242328)
      box(a,f*9.51,2.56,.24,.24,.73,0xffb751)
      box(a,f*9.44,2.56,.22,.14,.48,0xffedc0)
      wall(a+.64,a+4.1,f*4.94,8.03,f*5.52,8.03,0xffc56a)
      wall(a+.79,a+3.99,f*5.01,8.01,f*5.43,8.01,0xfff1bf)
     }
     if(k%3===0){
      const pos=t.at(a,r*2.09)
      if(!t.inCut(pos.x,pos.z,10)&&near(pos.x,pos.z).dist>20)props.put('rock',pos.x,t.at(a).y+3.67,pos.z,rand()*PI,3.66)
     }
    }
    if(bright)box(a,0,8.08,15.09,.49,.76,0x503f35)
   }
  }
  return
 }
 const green=0x145852,gold=0xffcc5d,sand=0xc59254,light=0xf3c883
 function arch(s){
  for(const f of [-1,1]){
   const x=11.42*f
   box(s,x,5.61,3.31,11.6,3.62,sand)
   for(let i=0;i<4;i++)box(s,x,1+i*.59,4.85-i*.39,.58,4.68-i*.39,light)
   box(s,x,6.24,3.52,5.56,3.73,green)
   for(let y of [3.35,9.1,10.4,11.6])box(s,x,y,3.76,.34,3.92,y===9.1?gold:light)
   for(let y=4;y<9;y+=1.46){
    sidePanel(s-1.884,x,y,1.71,.46,gold)
    sidePanel(s-1.891,x+.69*f,y+.53,.33,.68,gold)
   }
   for(let i=0;i<4;i++)box(s,f*(9.87-i*.85),7.83+i*.81,1.83,.9,3.7,light)
   for(let i=0;i<4;i++)box(s,x,13.01+i*.72,4.29-i*.97,.78,4.34-i*.98,i===3?gold:light)
  }
  box(s,0,11.2,27.2,2.4,3.98,green)
  box(s,0,10.1,27.4,.57,4.12,light)
  box(s,0,12.57,28.2,.64,4.56,light)
  for(let k=-11;k<=11;k++)box(s-2.012,k,11.26,.66,1.02,.12,k%3?0xe3aa53:gold)
  const point=(u,r,d=2.21)=>wp(s-d,r*cos(u),11.78+r*sin(u))
  for(let k=0;k<24;k++){
   const a=k*PI/12,b=a+PI/12
   sign.quad(point(a,0),point(a,1.76),point(b,1.76),point(b,0),k%2?0xb77a2f:0xdf9b2f)
   sign.quad(point(a,1.73),point(a,k%2?2.51:2.13),point(b,2.1),point(b,1.73),gold)
   sign.quad(point(a,.41,2.3),point(a,.75,2.3),point(b,.75,2.3),point(b,.41,2.3),0xffe279)
  }
  bridgeShadow(s-1.34,4.22)
 }
 for(const s of [115,471,945,1575,1908,2454,2725,3444,4023,4411,5187,5806,6472]){
  if(isSlip(s,1)||isSlip(s,-1))continue
  arch(s)
 }
 for(let s=57;s<t.len-40;s+=34.7+rand()*14){
  if(isSlip(s,-1)||isSlip(s,1))continue
  for(const f of [-1,1]){
   if(upper(s)){
    if(rand()<.51)continue
    // Small stone light towers on independent corbels along the raised route.
    const x=11.65*f
    box(s,x,-.5,4.48,1.36,5.1,0xa88153);box(s,x,-1.41,3.61,.54,4.58,green)
    place('stele',s,x,.58,.1)
   }else if(rand()<.45)place('stele',s,12.64*f,.81,-.2)
  }
  if(s>3450&&rand()<.34)yard('ruins',s,17.77,.95,PI/2,16,-.52,rand()<.44?1:0)
 }
 for(const [s,x,scale] of [[23,-99,1.65],[372,-67,1.21],[604,87,1.31],[964,-80,1.1],[1710,-93,1.4],[1935,-67,1.62],[2480,92,1.56],[3022,96,1.39],[3630,76,1.62],[3930,84,1.53],[4083,-104,1.91],[4280,78,1.31],[4660,-83,1.4],[5090,-72,1.17],[5358,73,1.8],[5791,67,1],[6220,-71,1.35],[6455,106,1.63]]){
  const p=t.at(s,x)
  if(near(p.x,p.z).dist<scale*29+10||t.inCut(p.x,p.z,scale*24+6))continue
  const y=upper(s)?11.5:1.34
  props.put('temple',p.x,y,p.z,-t.at(s).yaw+PI/2,scale)
  if(y>3){
   const r=scale*22.3
   for(const f of [-1,1]){
    const v=(i,j,k)=>[p.x+i*r,k,p.z+j*r]
    metal.quad(v(-1,f,-2),v(1,f,-2),v(1,f,y),v(-1,f,y),0xa07847)
    metal.quad(v(f,-1,-2),v(f,1,-2),v(f,1,y),v(f,-1,y),0x92643e)
   }
  }
 }
}
