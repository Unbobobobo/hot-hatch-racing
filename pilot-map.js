import {clamp,angle,wrap} from './track.js'
const white='#eff6f6',lime='#ffd23c',navy='#081520'
function marker(ui,c,x,y,rot,s=1){
 c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s)
 ui.line([[0,-9],[7.5,7],[0,4.3],[-7.5,7]],navy,0,true)
 ui.line([[0,-6.8],[5.4,5.1],[0,3.1],[-5.4,5.1]],lime,0,true)
 c.restore()
}
// Heading-up, local view. A parallel main has the same stroke as the
// original route. No route has turn-by-turn arrows or a suggested line.
export function navigatorMap(ui,r,x,y,w,h,full){
 const c=ui.c,t=r.track,m=r.me,scale=clamp(h/98,.8,1.28)
 ui.box(x,y,w,h,'#07121cd2',10)
 c.save();c.beginPath();c.roundRect(x+1,y+1,w-2,h-2,9);c.clip()
 const local=t.source===13||t.source===14
 if(full&&!local){
  const {X,Y}=ui.outline(t,x+10,y+9,w-20,h-18,true)
  for(const a of r.cars.slice(1))if(!a.finish)ui.dot(X(a.x),Y(a.z),3.2,'#fc8d68','#411e1a',1)
  marker(ui,c,X(m.x),Y(m.z),m.yaw,scale)
 }else{
  const yaw=m.route?m.route.at(m.u).yaw:t.at(m.s).yaw
  if(ui.navTrack!==t||ui.navTime>r.time){ui.navYaw=yaw;ui.navTrack=t}
  const dt=Math.min(.12,Math.max(0,r.time-(ui.navTime||0)))
  ui.navYaw+=angle(yaw-ui.navYaw)*(1-Math.exp(-dt*9));ui.navTime=r.time
  const co=Math.cos(ui.navYaw),si=Math.sin(ui.navYaw)
  const sc=h/(full&&local?590:245+Math.min(85,Math.abs(m.v)*1.3)),cx=x+w*.5,cy=y+h*.718
  const X=p=>cx+((p.x-m.x)*co+(p.z-m.z)*si)*sc
  const Y=p=>cy+((p.z-m.z)*co-(p.x-m.x)*si)*sc
  const left=m.s-200,right=m.s+(full&&local?780:480)
  const paths=[]
  const trace=(route,a,b,branch)=>{
   const pts=new Path2D()
   for(let s=a;s<=b+4;s+=4){
    const p=route.at(Math.min(b,s))
    if(s===a)pts.moveTo(X(p),Y(p));else pts.lineTo(X(p),Y(p))
   }
   paths.push([pts,branch])
  }
  trace(t,t.open?Math.max(0,left):left,t.open?Math.min(right,t.len):right,false)
  for(const road of t.cuts){
   const local=t.open?m.s:wrap(m.s-road.from+t.len*.5,t.len)-t.len*.5+road.from
   if(road!==m.route&&(road.to<local-225||road.from>local+485))continue
   trace(road,0,road.len,!road.parallel)
  }
  c.lineJoin='round';c.lineCap='round'
  for(const outer of [true,false])for(const [line,branch] of paths){
   c.strokeStyle=outer?'#061018':branch?'#a9bfc7':white
   c.lineWidth=(outer?9:branch?3.6:5.3)*scale;c.stroke(line)
  }
  for(const a of r.cars.slice(1)){
   if(a.finish||Math.abs(r.gap(a,m))>470)continue
   ui.dot(X(a),Y(a),3.1*scale,'#ff8252','#521f16',1.05)
  }
  for(const f of t.open?[0,t.len]:[0]){
   const p=t.at(f);ui.dot(X(p),Y(p),3.25*scale,t.open&&!f?'#f5fbe3':'#f7c750','#192029',1.05)
  }
  marker(ui,c,cx,cy,m.yaw-ui.navYaw,1.22*scale)
 }
 c.restore()
 ui.hit('mapZoom',x,y,w,h)
 const px=x+w-14,py=y+h-14
 ui.dot(px,py,9,'#07131eda','#96b5c676',1)
 ui.line([[px-4,py],[px+4,py]],white,1.5)
 if(full)ui.line([[px,py-4],[px,py+4]],white,1.5)
}
