// The road deck meets a continuous bank except where another road needs
// headroom. Build in short runs so each corner of a bank can be surveyed.
import {Color} from 'three'
const {min,max,abs,sin,cos}=Math
export function embankments({t,land,metal,tools,props,palette,bridge,clear}){
 const {grass,rockCol,earth,forest}=palette
 const {block}=tools,theme=t.theme
 const plant=theme==='factory',dam=theme==='dam',aegean=theme==='santorini',gold=theme==='gold'
 const rock=theme==='mine'||theme==='cliff'
 const tint=(c,f)=>new Color(c).multiplyScalar(f)
 const bankColor=plant?0x34465c:gold?0xc39862:aegean?0xbc9570:dam?0x788675:rock?rockCol:earth
 const step=5.65,base=-2.4
 const shoulder=(s,side,offset)=>t.at(s,side*(t.limitAt(s)+offset))
 const allow=(s,f)=>{
  const q=shoulder(s,f,.76)
  if(t.jumpAt(s)||!bridge(s)||q.y<1||t.clearRoad(s,f))return false
  if(!clear(q.x,q.z,3.8,base,q.y-3.7))return false
  return true
 }
 for(const side of [-1,1]){
  for(let i=0,s=t.open?-60:0;s<t.len+(t.open?85:0);i++,s+=step){
   const v=min(s+step,t.len+(t.open?85:0)),mid=(s+v)*.5
   if(!allow(mid,side)||!allow(s,side)||!allow(v,side))continue
   // Retaining walls on the reservoir and in the foundry, a sloping
   // apron with planted terraces at the other sites.
   const phase=sin(mid/89+side*2)+.43*cos(mid/41)
   const flat=theme==='kowloon'||plant||dam&&(s<350||phase<-.43)
   const a=shoulder(mid,side,6.38),q=shoulder(mid,side,.78)
   const back=!flat&&clear(a.x,a.z,6.1,base,q.y-1.8)
   const corner=(s,stage)=>{
    const p=shoulder(s,side,.51),width=back?4.4+1.4*sin(s/48+side)+1.2*sin(s/19):.43
    const x=stage===0?0:stage===1?width:width+(back?2.7:.4)
    const y=stage===0?p.y-.08:stage===1?p.y-(back?.83+.48*cos(s/28):1.22):base
    return [p.x+p.rx*side*x,y,p.z+p.rz*side*x]
   }
   const A=corner(s,0),B=corner(v,0),C=corner(v,1),D=corner(s,1),E=corner(v,2),F=corner(s,2)
   const sun=.84+.095*side*q.rz+.049*cos(s/42)+.026*sin(i*3.2)
   land.quad(A,B,C,D,tint(plant?0x556475:back&&!aegean&&!gold?grass:bankColor,sun+.14))
   land.quad(D,C,E,F,tint(bankColor,sun))
   if(!back){
    if(plant&&i%4!==0&&q.y>10){
     const face=(p,h)=>[p[0]+q.rx*side*.13,p[1]-h,p[2]+q.rz*side*.13]
     metal.quad(face(D,1.17),face(C,1.17),face(C,2.48),face(D,2.48),i%7?0x233849:0xbb854b)
    }
    continue
   }
   if(aegean||gold||(!dam&&!rock)||i%2===1||phase<-.52)continue
   const p=shoulder(mid,side,4.08)
   if(clear(p.x,p.z,2.02,base,p.y+12.5)){
    const type=i%6===0?'pine':i%4===0?'rock':'bush'
    props.put(type,p.x,q.y-1.18,p.z,s*.431,type==='rock'?1.05:.81+.45*abs(sin(s*.37)))
   }
  }
 }
 // Keep both banks looking occupied in the long gaps between spillways.
 if(dam)for(let s=74;s<t.len;s+=29.4){
  const side=sin(s*.051)>0?1:-1
  const p=t.at(s,side*(21+3*sin(s/23))),h=p.y
  if(s<380||h<4||!clear(p.x,p.z,8.5,base,h+10))continue
  const tall=sin(s*.013)>.69
  if(tall){
   const yaw=p.yaw,H=h+3.1+1.4*sin(s/14)
   block(p.x,base,p.z,9.1,H-base,11.4,0x9a9f94,yaw)
   block(p.x,H-.4,p.z,9.45,.72,11.75,0xc5c9bd,yaw)
   block(p.x,H-2.6,p.z,9.26,1.23,11.59,0x395659,yaw)
   block(p.x,H+.32,p.z,3.8,1.2,3.3,0x566966,yaw)
  }else{
   tools.drum(p.x,base,p.z,8.4,h-base-.6,tint(rockCol,.91),8,6.6)
   tools.drum(p.x,h-.69,p.z,6.64,.63,forest,8,6.2)
   for(const d of [-3,0,3])props.put('pine',p.x+d*p.rz,h-.21,p.z-d*p.rx,s+d,.95+.44*abs(sin(s+d)))
  }
 }
}
