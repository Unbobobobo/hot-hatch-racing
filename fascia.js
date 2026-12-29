import {civicFascia} from './civic-art.js'
import {nose} from './front.js'
import {optics} from './optics.js'
import {bodyTrim} from './rear.js'
// Vehicle trim is drawn directly on the curved panels. No imported meshes or photographs.
import * as T from 'three'
export function fascia(m,id,front=false,lit=false,ego=false,special=false,tier=0,pixels=1024){
 if(id===7)return civicFascia(m,front,lit,special,pixels)
 const canvas=document.createElement('canvas');canvas.width=pixels;canvas.height=pixels/2
 const g=canvas.getContext('2d')
 g.scale(pixels/1000,pixels/1000)
 const dark='#11161c',silver='#c5cdd2',glass='#293440',bright='#f8ffff'
 function grad(a,b,...colors){let o=g.createLinearGradient(0,a,0,b);colors.forEach((c,i)=>o.addColorStop(i/(colors.length-1),c));return o}
 const aluminum=(y,h)=>grad(y,y+h,'#6e747b','#fbffff','#909ca6','#cfd8df','#465059')
 const p=(v,fill,line,weight=2)=>{
  g.beginPath()
  for(let i=0;i<v.length;i+=2)i?g.lineTo(v[i],v[i+1]):g.moveTo(v[i],v[i+1])
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(line){g.strokeStyle=line;g.lineWidth=weight;g.lineCap='round';g.lineJoin='round';g.stroke()}
 }
 const rect=(x,y,w,h,fill,r=0)=>{g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 const ellipse=(x,y,w,h,fill,line,l=2)=>{
  g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2)
  if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=l;g.stroke()}
 }
 const text=(v,x,y,font,col,align='center')=>{g.font=font;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(v,x,y)}
 function badge(x,y,q){
  g.save();g.translate(x,y);g.scale(q,q)
  const width=[43,31,34,26][m.brand]??27
  const height=m.brand===3?15:12
  p([-width,-height,width*.56,-height*.8,width,height*.34,width*.48,height,
   -width*.73,height*.72],grad(-height,height,'#4e5960','#65727a','#39434a'))
  const sheen=g.createRadialGradient(-width*.12,-height*.35,0,-width*.12,-height*.35,width*.66)
  sheen.addColorStop(0,'#d7dee244');sheen.addColorStop(1,'#d7dee200')
  ellipse(-width*.12,-height*.35,width*.63,height*.52,sheen)
  g.restore()
 }
 function side(draw){for(const s of [-1,1]){g.save();if(s<0){g.translate(1000,0);g.scale(-1,1)}draw(s);g.restore()}}
 function plate(y){
  rect(345,y-7,310,86,'#070d14a8',10);rect(350,y-3,300,76,'#10151c',7)
  rect(355,y,290,68,'#535e65',5);rect(358,y+3,284,62,grad(y,y+64,'#e3e3da','#faffff','#d6dde3'),4)
  rect(358,y+3,25,62,'#234693',3);text('D',370,y+49,'bold 15px Arial',bright)
  for(let i=0;i<10;i++)ellipse(370+7*Math.sin(i*.628),y+19+7*Math.cos(i*.628),1.35,1.35,'#f9d862')
  text(m.plate||['IN  A  326','M  BH  125','S  CL  200','M  SE  225','S  HA  200','IN  A  130','GOF'][id],511,y+36,'bold 39px Arial',dark)
  for(let x of [394,631])ellipse(x,y+32,3.2,3.2,'#545c62')
 }
 const tools={p,rect,ellipse,text,badge,plate,aluminum,grad,side}
 const mm=m.tier===tier?m:{...m,tier}
 if(front){
  g.translate(1000,0);g.scale(-1,1)
  nose(g,id,tools,ego,mm,special)
 }else{
  bodyTrim(g,id,mm,tools,ego,special)
  optics(g,id,lit,tools,mm,special)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
