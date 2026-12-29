import * as T from 'three'

// Race, not the renderer, owns collisions. Fragments are derived entirely
// from impact time, so pause, restart and low frame rates give the same pose.
export function makeCrates(scene,race){
 if(!race.boxes?.length)return ()=>{}
 const cv=document.createElement('canvas');cv.width=cv.height=256
 const g=cv.getContext('2d')
 g.fillStyle='#603a20';g.fillRect(0,0,256,256)
 for(let j=0;j<6;j++){
  g.fillStyle=j%2?'#c8853b':'#d99c52';g.fillRect(7+j*41,6,38,245)
  g.fillStyle='#773c214b'
  for(let i=0;i<17;i++)g.fillRect(8+j*41+((7*i+13*j)%34),(i*51+j*19)%233,2,23+i%31)
 }
 function board(x0,y0,x1,y1,w){
  g.lineCap='butt'
  for(const [width,col] of [[w+5,'#684423'],[w,'#f5bb66'],[w-8,'#e4a456']]){
   g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.lineWidth=width;g.strokeStyle=col;g.stroke()
  }
 }
 board(14,14,242,242,23);board(242,14,14,242,23)
 for(const x of [14,242]){board(x,0,x,256,23);board(0,x,256,x,23)}
 for(const x of [14,242])for(const y of [14,242]){
  g.fillStyle='#544332';g.beginPath();g.arc(x,y,5.4,0,Math.PI*2);g.fill()
 }
 g.fillStyle='#382d29';g.fillRect(91,98,74,58)
 g.fillStyle='#ffcf48';g.beginPath();g.moveTo(128,101);g.lineTo(155,152);g.lineTo(101,152);g.fill()
 g.fillStyle='#302521';g.fillRect(124,117,8,18);g.fillRect(124,139,8,7)
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const material=new T.MeshBasicMaterial({map:tex}),crate=new T.BoxGeometry(1.08,1.1,1.04)
 const mark=new T.PlaneGeometry(1.38,1.32),smat=new T.MeshBasicMaterial({color:0x251a12,transparent:true,opacity:.46,depthWrite:false})
 const part=new T.BoxGeometry(1,1,1)
 const splinters=[0xffc977,0xde8b43,0xe7ae64,0xa76939].map(color=>new T.MeshBasicMaterial({color}))
 const entries=race.boxes.map(b=>{
  const a=b.cut.at(b.u,b.d),anchor=new T.Group()
  anchor.position.set(a.x,a.y+.049,a.z)
  anchor.rotation.set(Math.atan(a.slope),-a.yaw,Math.atan(a.bank),'YXZ')
  scene.add(anchor)
  const box=new T.Mesh(crate,material);box.position.y=.558
  box.rotation.y=.078*Math.sin(17*b.seed+.7);anchor.add(box)
  const shadow=new T.Mesh(mark,smat);shadow.rotation.x=-Math.PI/2;anchor.add(shadow)
  const bits=[]
  for(let j=0;j<12;j++){
   const m=new T.Mesh(part,splinters[(b.seed+j)%4])
   m.visible=false;anchor.add(m);bits.push(m)
  }
  return {anchor,box,shadow,bits}
 })
 return (car,preview=false)=>{
  entries.forEach(({anchor,box,shadow,bits},i)=>{
   const b=race.boxes[i],age=race.time-b.when
   const dx=car.x-anchor.position.x,dz=car.z-anchor.position.z
   anchor.visible=!preview&&dx*dx+dz*dz<185*185&&(!b.broken||age<1.26)
   if(!anchor.visible)return
   box.visible=shadow.visible=!b.broken
   for(let j=0;j<bits.length;j++){
    const m=bits[j];m.visible=b.broken
    if(!b.broken)continue
    const a=j*2.399+b.seed*.91,v=Math.min(24,Math.max(3,Math.abs(b.speed||0)*.57))
    const t=Math.max(0,age),near=1-Math.min(1,Math.max(0,t-.76)*2)
    const x=Math.sin(a)*(.35+t*(2.25+j%3)),z=Math.cos(a)*(.29+2.16*t)-v*(1-Math.exp(-1.55*t))*.63
    const y=.53+Math.sin(j*14)*.34+(3.4+.51*(j%7))*t-10.8*t*t
    m.position.set(x,Math.max(.08,y),z)
    m.scale.set((j%3===0?.29:.11)*near,(j%4===0?.66:.45)*near,.072*near)
    m.rotation.set(y<.06?1.57:a+t*9,a+4.9*t,y<.06?0:t*(j%2?-8:9))
   }
  })
 }
}
