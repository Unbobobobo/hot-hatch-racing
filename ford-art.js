// Three original Forks fascias in the same bowed UV space as the body panels.
// Positive X is the car's right, positive Z the tail. Glass decals are drawn
// on their own curved panels so neither opaque paint nor lamps bleed into them.
import * as T from 'three'
import {rallyNumber} from './fleet.js'
const black='#0d1115',silver='#c2cbd0',white='#f8faf8',lime='#c3f313'
function oval(c,x,y,rx,ry,fill,edge=null,lw=2){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill()
 if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke()}
}
function path(c,d,fill,edge,lw=2){
 const p=new Path2D(d)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.lineJoin='round';c.lineCap='round';c.stroke(p)}
 return p
}
function tint(c,y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a))
 return g
}
function word(c,s,x,y,w,h,color,skew=0,font='900 100px Arial'){
 c.save();c.translate(x,y);c.font=font;c.textAlign='center';c.textBaseline='alphabetic'
 const m=c.measureText(s),a=m.actualBoundingBoxAscent||72,d=m.actualBoundingBoxDescent||0
 c.transform(w/Math.max(1,m.width),0,-skew*h/(a+d),h/(a+d),0,0)
 c.fillStyle=color;c.fillText(s,0,(a-d)/2);c.restore()
}
function ovalTrim(c,x,y,w){
 c.save();c.translate(x,y);c.scale(w/100,w/100)
 path(c,'M-43 -10 Q-36 -14 30 -12 L43 1 Q33 13 -31 11Z',tint(c,-14,28,'#606a71','#343e46','#222a30'))
 const sheen=c.createRadialGradient(-8,-4,0,-8,-4,28)
 sheen.addColorStop(0,'#c6d0d443');sheen.addColorStop(1,'#c6d0d400')
 oval(c,-8,-4,28,5,sheen)
 c.restore()
}
function label(c,tier,x,y,w){
 if(!tier)return
 const text=tier===2?'RS':'ST'
 word(c,text,x,y,w+6,w*.55,white,.32)
 word(c,text,x,y,w,w*.49,tier===2?'#0489df':'#e51a21',.32)
}
function plate(c,y,text){
 c.fillStyle='#0c131b';c.beginPath();c.roundRect(340,y-6,320,78,9);c.fill()
 c.fillStyle=tint(c,y,66,'#afb8be','#f9fbf6','#d3dadb')
 c.beginPath();c.roundRect(347,y,306,66,5);c.fill()
 c.fillStyle='#10439a';c.fillRect(348,y+1,27,64)
 for(let i=0;i<12;i++)oval(c,361+8*Math.cos(i*.524),y+16+8*Math.sin(i*.524),1.3,1.3,'#ffee95')
 word(c,'D',361,y+49,12,14,white)
 word(c,text,514,y+34,229,37,'#162128')
}
function mesh(c,d,stroke){
 const clip=path(c,d,tint(c,90,300,'#111820','#05090c','#12191d'),stroke,6)
 c.save();c.clip(clip)
 const p=new Path2D()
 for(let j=0;j<29;j++)for(let i=0;i<46;i++){
  const x=19*i+(j%2)*9+59,y=64+j*13
  p.moveTo(x-9,y);p.lineTo(x-4,y-7);p.lineTo(x+4,y-7);p.lineTo(x+9,y);p.lineTo(x+4,y+6);p.lineTo(x-4,y+6);p.closePath()
 }
 c.lineWidth=1.8;c.strokeStyle='#43515b';c.stroke(p);c.restore()
}
function frontPanel(c,m,tier,special){
 const rs=tier===2
 c.save();c.translate(1000,0);c.scale(-1,1)
 const grille=rs?'M282 155 L718 155 793 291 713 416 287 416 207 291Z':
  tier?'M241 109 Q504 72 759 109 L795 165 704 307 Q502 333 296 307 L205 165Z':
  'M264 104 Q500 77 736 104 L792 169 687 298 Q500 320 313 298 L208 169Z'
 mesh(c,grille,tier?'#1f2730':silver)
 if(!tier)for(let i=0;i<5;i++)path(c,'M'+(244+i*16)+' '+(165+i*27)+' Q500 '+(178+i*27)+' '+(756-i*16)+' '+(165+i*27),null,'#7e8a93',4)
 for(const f of [0,1]){
  c.save();if(f){c.translate(1000,0);c.scale(-1,1)}
  const lens=rs?'M732 114 Q807 83 939 30 L991 37 984 121 928 171 812 178Z':
   'M745 105 Q807 65 985 57 L998 94 956 143 Q894 167 795 158Z'
  path(c,lens,tint(c,50,125,'#0f1721','#596976','#0c1923','#313c48'),black,6)
  const glass=tint(c,80,65,'#e5f3ff','#597b94','#122634','#ccdfef')
  for(const [x,y,r] of [[857,118,22],[915,105,26]]){
   oval(c,x,y,r+5,r+5,black);oval(c,x,y,r,r,glass);oval(c,x-2,y-2,r*.64,r*.62,'#0d2534','#90bfd5',2)
   oval(c,x-6,y-7,7,5,white)
  }
  path(c,rs?'M762 117 L813 156 928 150 981 101':'M766 109 Q829 76 979 74 L943 94',null,'#d9f9ff',10)
  path(c,'M964 92 L990 80 978 116 949 127Z','#fd8b20')
  const well=rs?'M800 238 942 186 983 270 954 430 803 433 769 391 836 293Z':
   'M826 225 960 194 980 370 941 422 767 422 808 369 857 285Z'
  path(c,well,tint(c,225,201,'#26343e','#0a0e13','#1c242d'),black,6)
  for(let j=0;j<4;j++)path(c,'M842 '+(282+24*j)+' L949 '+(253+24*j),null,'#47535c',4)
  if(!rs)oval(c,910,338,26,22,glass,black,6)
  path(c,'M811 412 L927 401 973 361',null,special?lime:rs?'#228dda':silver,7)
  c.restore()
 }
 if(rs){
  path(c,'M281 112 Q500 151 719 112 L687 130 312 130Z',black)
  ovalTrim(c,500,85,104)
  path(c,'M220 275 L780 275 742 345 257 345Z','#1b2228')
 }else{
  ovalTrim(c,500,157,111)
  mesh(c,'M333 351 Q501 363 667 351 L753 430 H247Z',black)
 }
 label(c,tier,665,rs?204:191,58)
 plate(c,rs?278:230,m.plate)
 path(c,'M23 426 Q95 447 210 439 L790 439 Q907 447 977 426 L986 476 Q501 496 14 476Z',special?'#f7f9f2':'#101519')
 if(tier||special)path(c,'M43 466 Q500 493 957 466',null,special?lime:rs?'#156fbc':'#343f46',6)
 c.restore()
}
function rearPanel(c,m,tier,lit,special){
 const rs=tier===2
 path(c,'M173 6 Q187 125 173 183 L204 309 Q232 337 275 337 H725 Q768 337 796 309 L827 183 Q813 125 827 6',null,'#131c2580',4)
 path(c,'M202 182 Q500 167 798 182 L715 288 Q500 325 285 288Z',tint(c,168,136,'#040c165b','#12162209','#e1f2ff29'))
 path(c,'M256 174 Q500 164 744 174',null,'#0a141997',5)
 ovalTrim(c,500,75,99)
 if(!special){
  if(rs)word(c,'Forks',260,192,98,28,white,.21,'italic bold 100px Georgia')
  else word(c,'F  O  R  K  S',500,137,234,24,'#dce4ea')
 }
 label(c,tier,744,rs?202:283,64)
 plate(c,203,m.plate)
 const trim=rs?'M64 375 L254 373 306 409 H694 L746 373 936 375 981 484 Q509 503 19 484Z':
  'M35 404 Q158 391 213 399 L319 418 H681 L787 399 Q842 391 965 404 L988 494 H12Z'
 path(c,trim,tint(c,379,118,'#28313c','#0b0e12','#272e33'),'#1c242a',4)
 for(const f of [0,1]){
  c.save();if(f){c.translate(1000,0);c.scale(-1,1)}
  const housing=rs?'M755 95 Q851 82 879 34 L992 12 1004 115 956 160 927 242 875 228 884 143 789 149Z':
   'M665 119 Q721 106 778 73 L872 57 992 31 1004 123 981 162 867 155 833 126 741 147 698 143Z'
  const core=lit?'#fff2bc':'#ff513d',edge=lit?'#ff2c14':'#db1522'
  path(c,housing,tint(c,38,150,'#24131e','#74111f','#240b13','#7d1b25'),black,6)
  c.save();c.clip(new Path2D(housing))
  const optic=rs?'M779 112 875 93 904 51 976 36 982 90 935 146 911 216':
   'M688 122 777 87 870 81 983 53 979 110 931 131 880 126 856 104'
  c.shadowColor=edge;c.shadowBlur=lit?20:6
  path(c,optic,null,edge,lit?24:17);c.shadowBlur=0
  path(c,optic,null,core,lit?10:5)
  if(rs){
   path(c,'M788 125 L910 105 934 124 882 138Z','#d4e5ec')
   for(let j=0;j<4;j++)path(c,'M903 '+(72+9*j)+' L963 '+(59+9*j),null,lit?'#ff8963':'#a12829',4)
  }else{
   path(c,'M714 129 793 100 835 104 767 128Z','#ced5db')
   for(let j=0;j<4;j++)path(c,'M'+(898+j*17)+' 90 l11 -4 -2 21 -13 4Z',lit?'#ff9759':'#b71524')
   path(c,'M831 55 L846 153',null,'#101419',5)
  }
  if(lit)path(c,housing,'#ff250e39')
  c.restore()
  path(c,'M786 357 L947 336 943 373 848 390 797 380Z',black)
  path(c,'M810 362 Q866 361 936 348 L927 365 843 378Z',lit?'#ff4e32':'#af1722')
  if(tier)path(c,'M787 419 907 399 951 436',null,rs?'#526373':'#82919b',5)
  c.restore()
 }
 if(special){
  path(c,'M205 219 H324 L299 300 H180Z',white)
  path(c,'M205 219 H324 L321 230 H202Z',lime)
  word(c,rallyNumber,251,264,83,50,black,.18)
  word(c,'RALLY  SPORT',505,371,292,30,lime,.12)
 }
}
export function focusFascia(m,front,lit,special,tier,pixels=1024){
 const cv=document.createElement('canvas');cv.width=pixels;cv.height=pixels/2
 const c=cv.getContext('2d');c.scale(pixels/1000,pixels/1000)
 if(front)frontPanel(c,m,tier,special)
 else rearPanel(c,m,tier,lit,special)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
// Two parallel track edges converge into one sweeping hairpin. The same
// bend appears on the bonnet in plan view, with a small, solid apex marker.
function routeLine(c,d,width,color){
 const p=new Path2D(d)
 c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='butt';c.stroke(p)
}
function hairpin(c,d,scale=1){
 routeLine(c,d,.208*scale,black)
 routeLine(c,d,.161*scale,white)
 routeLine(c,d,.093*scale,black)
 routeLine(c,d,.049*scale,lime)
}
export function focusFlank(c,side){
 c.save()
 c.fillStyle=black;c.fillRect(-2.5,0,5,1.5)
 // A split white field runs from the front wing through the lower door.
 // Fore and aft sills meet the painted return on each bumper.
 path(c,'M2.45 .17 L2.45 .95 1.28 .92 .287 .836 -.057 .317 -.95 .246 -2.45 .246 -2.45 .145 .04 .145 .138 .17Z',white)
 path(c,'M2.45 .862 L1.51 .878 .777 .83 .813 .779 1.55 .826 2.45 .821Z',lime)
 path(c,'M-2.44 .80 L-1.69 .995 -1.07 .912 -.22 .358 -.411 .358 -1.27 .799 -1.75 .856Z','#374045')
 // The long return climbs over the rear arch. The negative space inside
 // the bend leaves the black door handle legible on both sides.
 hairpin(c,'M-2.42 .588 L-1.37 .89 C-.883 1.028 -.691 .425 -.395 .425 C-.183 .425 -.149 .718 -.35 .762 L-.902 .871')
 path(c,'M-.374 .658 Q-.282 .642 -.33 .544 Q-.36 .508 -.436 .537 L-.672 .721Z',lime)
 path(c,'M.242 .794 L.212 .75 -.089 .288 -.289 .273 -.27 .296 -.136 .327Z',lime)
 path(c,'M.057 .16 L.534 .16 .568 .215 .093 .215Z',black)
 // Flip only the lettering, not the underlying graphics.
 c.translate(0,.55);c.scale(side,-1)
 word(c,rallyNumber,side*.474,0,.442,.284,black,.18)
 word(c,'RALLY   SPORT',side*.479,.207,.427,.042,black,.08)
 c.restore()
}
export function focusTop(c){
 c.save();c.fillStyle=black;c.fillRect(-1.1,-2.5,2.2,5)
 // An asymmetric white shoulder develops into the roof number board.
 path(c,'M-1.07 -2.39 L-.585 -2.39 -.267 -1.052 -.364 -.5 -.655 -.42 -.846 -1.08Z',white)
 path(c,'M.65 -2.42 L1.05 -2.42 1.05 -1.012 .819 -1.04Z',white)
 hairpin(c,'M-.572 -2.32 L-.419 -1.525 C-.359 -1.199 .135 -1.163 .19 -1.52 C.221 -1.746 -.014 -1.883 -.167 -1.728 L-.3 -1.591',.94)
 path(c,'M-.36 -1.464 Q-.185 -1.207 -.014 -1.443 L-.079 -1.587Z',lime)
 c.save();c.rotate(Math.PI)
 word(c,'RALLY  SPORT',.015,2.002,.637,.086,white,.12)
 c.restore()
 path(c,'M-.635 -.42 L.689 -.42 .429 1.346 -.711 1.346Z',white)
 path(c,'M.565 -.42 L.692 -.42 .443 1.346 .316 1.346Z',lime)
 path(c,'M.51 -.42 L.54 -.42 .284 1.346 .254 1.346Z',black)
 word(c,rallyNumber,-.068,.448,.788,.684,black,.135)
 path(c,'M-.506 .84 L.266 .84 .26 .885 -.512 .885Z',black)
 path(c,'M-.959 1.38 L-.48 1.38 -.625 2.31 -.959 2.31Z',white)
 path(c,'M.74 1.38 L.957 1.38 .957 2.34 .627 2.34Z',white)
 c.restore()
}
export function focusFace(c,rear){
 c.save();c.fillStyle=black;c.fillRect(-1.15,0,2.3,1.32)
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  if(rear){
   path(c,'M1.06 .085 L1.06 .659 .856 .737 .634 .488 .336 .344 .269 .271 .634 .271Z',white)
   path(c,'M1.06 .733 L1.06 .794 .862 .881 .601 .602 .648 .569 .878 .813Z',lime)
  }else{
   path(c,'M.47 .136 L1.048 .136 1.048 .966 .68 .966 .591 .676 .69 .317Z',white)
   path(c,'M1.04 .771 L.672 .891 .68 .842 1.04 .713Z',lime)
  }
  c.restore()
 }
 c.restore()
}
// One transparent number tile backs both rear side windows. Keeping the
// lettering on the outward face of the glazing avoids mirrored text.
export function focusWindows(g,rail,cache){
 const key='rally-'+rallyNumber+'-rear-quarter'
 if(!cache.has(key)){
  const cv=document.createElement('canvas');cv.width=512;cv.height=192
  const c=cv.getContext('2d')
  word(c,rallyNumber,254,96,245,150,'#ffae2d',.11)
  const map=new T.CanvasTexture(cv)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  cache.set(key,map)
 }
 const xyz=[],uv=[],idx=[],cols=12
 for(const side of [-1,1]){
  for(let j=0;j<=4;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/4,z=.685+side*(.5-u)*.695
   const k=.162+.568*v
   const n=xyz.length/3
   xyz.push(...rail(side,z,k,.018));uv.push(u,v)
   if(i&&j)idx.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(idx)
 const panel=new T.Mesh(geometry,new T.MeshBasicMaterial({map:cache.get(key),alphaTest:.4,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}))
 panel.renderOrder=3;g.add(panel)
}
