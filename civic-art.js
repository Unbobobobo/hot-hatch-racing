// Original vector artwork for the Civic Sport, Si, Type R and TCR edition.
// The fascia sheet uses the same 1000x500 drawing space and 1024x512 canvas
// as fascia.js. Body stickers are drawn in the exact panel coordinates used
// by liveries.js; no external textures or assets are used.
import * as THREE from 'three'

const FONT='Arial Black, Helvetica Neue, Arial, sans-serif'
const WHITE='#f7f8f4',WHITE2='#ecefeb',INK='#10151b',INK2='#1a2129'
const CARBON='#0c0f14',CARBON2='#252d35',RED='#d41d2b',RED2='#961321',RED3='#ff4d34'
const SILVER='#c8d0d4'

function makePath(data){
 if(typeof data==='string')return new Path2D(data)
 const p=new Path2D()
 if(!data.length)return p
 if(Array.isArray(data[0])){
  p.moveTo(data[0][0],data[0][1])
  for(let i=1;i<data.length;i++)p.lineTo(data[i][0],data[i][1])
 }else{
  p.moveTo(data[0],data[1])
  for(let i=2;i<data.length;i+=2)p.lineTo(data[i],data[i+1])
 }
 p.closePath();return p
}
function path(g,data,fill=null,stroke=null,lw=2){
 if(Array.isArray(fill))[data,fill]=[fill,data]
 const p=makePath(data)
 g.lineCap='round';g.lineJoin='round'
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke(p)}
 return p
}
function line(g,data,stroke,lw=2){
 const p=typeof data==='string'?new Path2D(data):makePath(data)
 g.save();g.strokeStyle=stroke;g.lineWidth=lw;g.lineCap='round';g.lineJoin='round';g.stroke(p);g.restore()
}
function grad(g,x0,y0,x1,y1,...cols){
 if(typeof x1==='string')return grad(g,0,x0,0,y0,x1,y1,...cols)
 const o=g.createLinearGradient(x0,y0,x1,y1)
 cols.forEach((c,i)=>o.addColorStop(i/(cols.length-1),c))
 return o
}
function roundRect(g,x,y,w,h,r,fill,stroke,lw=2){
 g.beginPath();g.roundRect(x,y,w,h,r)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
}
function ellipse(g,x,y,rx,ry,fill,stroke,lw=2){
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
}
function fitText(g,input,fill,x,y,w,h,lean=.13,font=FONT,align='center'){
 const parts=Array.isArray(input)?input:[[input,fill]]
 g.save()
 g.font='900 144px '+font;g.textAlign='center';g.textBaseline='alphabetic'
 let total=0,a=0,d=0
 const measured=parts.map(([str,col])=>{
  const m=g.measureText(str),ww=m.width||1,aa=m.actualBoundingBoxAscent||108,dd=m.actualBoundingBoxDescent||0
  total+=ww;a=Math.max(a,aa);d=Math.max(d,dd);return [str,col,ww]
 })
 const shift=align==='left'?w/2:align==='right'?-w/2:0
 g.translate(x+shift,y)
 g.transform(w/total,0,-h*lean/(a+d),h/(a+d),0,0)
 let cur=-total/2
 for(const [str,col,ww] of measured){
  g.fillStyle=col;g.fillText(str,cur+ww/2,(a-d)/2);cur+=ww
 }
 g.restore()
}
function weave(g,bounds,step,stroke,alpha=.3,lw=.9){
 const [x0,y0,x1,y1]=bounds,w=x1-x0,h=y1-y0
 g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip()
 g.globalAlpha=alpha;g.strokeStyle=stroke;g.lineWidth=lw
 for(let k=-h;k<=w+h;k+=step){
  g.beginPath();g.moveTo(x0+k,y0);g.lineTo(x0+k+h,y1);g.stroke()
  g.beginPath();g.moveTo(x1-k,y0);g.lineTo(x1-k-h,y1);g.stroke()
 }
 g.restore()
}
function carbon(g,data,bounds,{base=CARBON,stroke=CARBON2,step=8,alpha=.3,lw=.9}={}){
 const p=makePath(data)
 g.save();g.fillStyle=base;g.fill(p);g.clip(p)
 weave(g,bounds,step,stroke,alpha,lw)
 g.restore();return p
}
function honey(g,clipData,bounds,size,stroke='#3b444e',fill='#0b1016',lw=1.7){
 const p=makePath(clipData)
 g.save();g.fillStyle=fill;g.fill(p);g.clip(p)
 const [x0,y0,x1,y1]=bounds,dx=size,dy=size*.866,r=size*.56
 let row=0
 for(let y=y0;y<=y1+size;y+=dy,row++){
  for(let x=x0+(row&1?dx*.5:0);x<=x1+dx;x+=dx){
   g.beginPath()
   for(let k=0;k<6;k++){
    const a=Math.PI/3*k+Math.PI/6,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r
    if(k)g.lineTo(px,py);else g.moveTo(px,py)
   }
   g.closePath();g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()
  }
 }
 g.restore();return p
}
function trimBadge(g,cx,cy,s=1,red=true){
 g.save();g.translate(cx,cy);g.scale(s,s)
 const color=red?'#554248':'#46525a'
 path(g,'M-27 -7 L-8 -14 L23 -11 L27 2 L15 9 L-22 7Z',grad(g,0,-14,0,9,'#68757c',color,'#273038'))
 const sheen=g.createRadialGradient(-5,-6,0,-5,-6,23)
 sheen.addColorStop(0,'#c4d1da47');sheen.addColorStop(1,'#c4d1da00')
 ellipse(g,-5,-6,23,5,sheen)
 g.restore()
}
function plate(g,cx,cy,w,h,text,special=false){
 const x=cx-w/2,y=cy-h/2
 roundRect(g,x-9,y-8,w+18,h+16,10,'#030609b8')
 roundRect(g,x-5,y-5,w+10,h+10,7,'#0b1016','#4b555f',2.2)
 roundRect(g,x,y,w,h,4,grad(g,0,y,0,y+h,'#fefefa','#f2f4ef','#dfe4df'),'#7d868d',1.4)
 if(special){
  path(g,[x+3,y+3,x+w*.13,y+3,x+w*.16,y+h-3,x+3,y+h-3],RED)
  path(g,[x+w*.045,y+5,x+w*.075,y+5,x+w*.10,y+h-5,x+w*.07,y+h-5],'#11161c')
  roundRect(g,x+w*.18,y+4,w*.76,h-8,2,null,'#1a2129',1)
 }else{
  roundRect(g,x+5,y+5,w*.11,h-10,2,'#2b3e56')
  line(g,`M ${x+w*.104} ${y+10} V ${y+h-10}`,'#dce3e5aa',1.2)
 }
 const tx=special?x+w*.56:x+w*.54,tw=special?w*.66:w*.70
 fitText(g,special?[['SIBIK ','#10151b'],['TC','#10151b'],['R',RED]]:[[text.replaceAll('CIVIC','SIBIK'),'#10151b']],null,tx,cy+1,tw,h*.42,.08,FONT)
 for(const px of [x+w*.07,x+w*.93])for(const py of [y+h*.5])ellipse(g,px,py,2.3,2.3,'#555f66','#20262c',.8)
}
function typeRBadge(g,cx,cy,w,h){
 roundRect(g,cx-w/2-4,cy-h/2-4,w+8,h+8,5,'#080c11','#3c454f',1.8)
 roundRect(g,cx-w/2-1,cy-h/2-1,3,h+2,1.5,RED)
 fitText(g,[['TYPE ','#f2f4f4'],['R',RED3]],null,cx+2,cy+1,w-4,h*.64,.17,FONT)
}
function redFillRear(g,data,lit,core=false){
 const p=makePath(data)
 g.save()
 g.shadowColor=lit?'#ff2814':'#8d0b16'
 g.shadowBlur=lit?16:3
 g.fillStyle=lit?grad(g,0,64,0,166,'#ff8f55','#ff351f','#ce121d'):grad(g,0,64,0,166,'#e4322b','#b51620','#780a14')
 g.fill(p)
 g.restore()
 return p
}
function ledStrip(g,data,width,lit,front=false){
 const p=typeof data==='string'?new Path2D(data):makePath(data)
 g.save()
 if(front){
  g.shadowColor=lit?'#c5f1ff':'#8ac8e6';g.shadowBlur=lit?15:6
  g.strokeStyle='#dff8ff';g.lineWidth=width;g.lineCap='round';g.stroke(p)
  g.shadowBlur=0;g.strokeStyle='#ffffff';g.lineWidth=width*.34;g.stroke(p)
 }else if(lit){
  g.shadowColor='#ff2b14';g.shadowBlur=20
  g.strokeStyle='#ff4c28';g.lineWidth=width+3;g.lineCap='round';g.stroke(p)
  g.shadowBlur=9;g.strokeStyle='#ffae76';g.lineWidth=width*.62;g.stroke(p)
  g.shadowBlur=0;g.strokeStyle='#fff0d4';g.lineWidth=width*.24;g.stroke(p)
 }else{
  g.shadowColor='#a80d18';g.shadowBlur=4
  g.strokeStyle='#d51b24';g.lineWidth=width;g.lineCap='round';g.stroke(p)
  g.shadowBlur=0;g.strokeStyle='#ff7058';g.lineWidth=width*.34;g.stroke(p)
 }
 g.restore()
}

function frontFace(g,lit,special,spec){
 const black=grad(g,0,70,0,450,'#070b10','#161c24','#0a0f15','#1b2128')
 const trim=grad(g,0,86,0,206,'#6d7680','#eef4f5','#99a6af','#4a545e')
 // Wide lower honeycomb intake.
 const typeR=spec.series==='FL5',si=spec.series==='FE'
 const intake=!typeR?'M 201 317 Q 213 294 259 291 Q 500 281 741 291 Q 787 294 799 317 L 835 425 Q 836 451 805 457 H 195 Q 164 451 165 425 Z':'M 150 302 Q 168 266 226 258 Q 500 243 774 258 Q 832 266 850 302 L 878 414 Q 884 454 832 470 Q 500 494 168 470 Q 116 454 122 414 Z'
 path(g,intake,'#070b10','#04070a',5)
 honey(g,intake,[104,238,896,498],26,'#3c454e','#0b1016',1.8)
 path(g,intake,null,'#141b22',3.2)
 line(g,'M 170 288 Q 500 270 830 288','#5a6570',1.5)
 // Slim upper grille between the headlamps.
 const upper='M 286 130 Q 308 112 362 110 H 638 Q 692 112 714 130 L 704 184 Q 696 202 664 205 H 336 Q 304 202 296 184 Z'
 path(g,upper,grad(g,0,108,0,206,'#080c11','#151b23','#070b10','#11171e'),'#04070b',5)
 honey(g,upper,[278,104,722,212],15,'#343d46','#0a0f15',1.25)
 line(g,'M 308 121 Q 500 113 692 121','#626d7733',1.4)
 // Sharp black headlamp eyes and slim LED DRLs.
 const side=(fn)=>{
  for(const s of [-1,1]){
   g.save();if(s<0){g.translate(1000,0);g.scale(-1,1)}
   fn(s);g.restore()
  }
 }
 side(()=>{
  const lens='M 682 108 Q 754 96 842 87 L 950 71 Q 976 67 989 81 L 995 135 Q 991 158 958 167 L 846 177 L 760 181 Q 716 179 687 161 Z'
  path(g,lens,grad(g,42,186,'#0b0e14','#354654','#16232e','#52616c','#090b10'),'#04060a',5)
  g.save();g.clip(makePath(lens))
  path(g,'M 704 148 Q 780 136 862 128 L 986 112 L 994 136 Q 968 156 932 160 L 824 169 L 744 166 Z',grad(g,72,172,'#152431','#889aa4','#12212b'))
  for(const [x,y,r] of [[771,144,14],[818,139,16],[873,129,18],[930,119,19]]){
   ellipse(g,x,y,r+4,r+3.6,'#080b10',trim,2.8)
   ellipse(g,x,y,r,r,grad(g,y-r,y+r,'#8ca3b4','#263747','#061018','#5b7081'))
   ellipse(g,x,y-1.5,r*.76,r*.66,'#16283a','#94a8b7',1.8)
   ellipse(g,x-r*.22,y-r*.3,r*.5,r*.22,'#daf4ffcc')
   ellipse(g,x+r*.22,y+r*.27,r*.15,r*.08,'#c1d9dfbb')
  }
  line(g,'M 698 156 L 832 146 L 924 130 L 982 119','#98abb6',2.8)
  ledStrip(g,'M 691 123 Q 752 106 836 96 L 946 78 L 984 81',5.2,lit,true)
  ledStrip(g,'M 706 149 L 844 140 L 932 129',2.8,lit,true)
  line(g,'M 698 112 Q 782 100 942 81','#c3e5f450',7)
  g.restore()
  // Gloss black eyelid over the lamp, sweeping to a sharp inner point.
  const lid='M 660 116 Q 714 95 790 88 L 862 81 L 950 65 Q 978 61 994 76 L 996 88 L 942 94 L 836 105 L 738 118 L 680 131 Z'
  path(g,lid,grad(g,61,132,'#030508','#1b222b','#080c11','#121820'),'#030507',3)
  line(g,'M 686 113 Q 762 97 858 86 L 948 70','#eef9ff45',1.6)
  ledStrip(g,'M 699 137 L 726 129 L 930 101 L 980 94 L 986 108',7.3,lit,true)
  if(special){
   path(g,'M 670 116 Q 742 98 842 88 L 950 70',null,RED,7)
   line(g,'M 672 110 Q 742 92 842 82 L 950 64','#ff8d78',2)
  }
 })
 // Black carbon side air deflectors.
 side(()=>{
  const vent='M 42 292 Q 58 279 96 278 L 132 285 L 148 434 Q 142 462 116 468 L 78 464 Q 48 442 42 292 Z'
  carbon(g,vent,[30,266,160,482],{base:'#090c11',stroke:'#343d46',step:8,alpha:.34,lw:1})
  path(g,vent,null,'#04070a',3.8)
  path(g,'M 70 307 L 90 303 L 102 430 L 82 435 Z',grad(g,302,438,'#2a323b','#0b0f15','#1a2028'),'#0d1116',2)
  path(g,'M 103 301 L 124 299 L 132 414 L 112 420 Z','#151b22','#333b44',2)
  path(g,'M 51 300 Q 68 284 107 284','#131920',3)
  if(special)path(g,'M 49 298 Q 67 281 108 281',null,RED,3.2)
 })
 trimBadge(g,500,153,1.26,typeR)
 if(typeR)typeRBadge(g,620,154,92,25)
 if(si)fitText(g,'Si',RED,620,155,49,31,.22)
 // Front lip / splitter and special red TCR trim.
 const lip='M 28 456 Q 500 484 972 456 L 956 496 Q 500 514 44 496 Z'
 carbon(g,lip,[20,445,980,512],{base:'#090c11',stroke:'#343d46',step:9,alpha:.36,lw:1.05})
 path(g,lip,null,'#04070a',3.4)
 line(g,'M 42 468 Q 500 494 958 468','#5f6b76',1.7)
 if(special){
  path(g,'M 34 460 Q 500 488 966 460',null,RED,7)
  line(g,'M 36 456 Q 500 484 964 456','#ff8d78',2)
  path(g,'M 28 464 L 68 456 L 88 500 L 50 492 Z',RED,'#740c16',2.2)
  path(g,'M 972 464 L 932 456 L 912 500 L 950 492 Z',RED,'#740c16',2.2)
  path(g,'M 50 466 L 68 462 L 79 490 L 61 488 Z','#ff7a62')
  path(g,'M 950 466 L 932 462 L 921 490 L 939 488 Z','#ff7a62')
  // Red forged tow hook on the bumper corner.
  path(g,'M 838 406 L 902 400 L 913 448 L 850 455 Z',grad(g,398,458,'#171d25','#070a0f','#121820'),'#05080c',3)
  ellipse(g,876,428,14,11,null,RED,9)
  ellipse(g,876,428,14,11,null,'#ff8a72',2.4)
  path(g,'M 865 438 L 844 456 L 853 462 L 873 445 Z',RED,'#7e0c16',2)
  path(g,'M 852 449 L 862 446 L 856 456 Z','#ff8a72')
 }
 plate(g,500,special?426:424,special?270:244,special?58:54,special?'SIBIK TCR':(spec?.plate||'SIBIK TYPE R'),special)
}

function rearFace(g,lit,special,spec){
 // Tailgate seam and bumper crease.
 const hatch='M 884 -6 Q 880 36 864 86 L 844 150 Q 826 206 786 230 Q 758 242 716 244 H 500'
 for(const s of [-1,1]){
  g.save();if(s<0){g.translate(1000,0);g.scale(-1,1)}
  line(g,hatch,'#05090eb8',4.1)
  g.save();g.translate(-1.3,-2);line(g,hatch,'#e8f3f73d',1.7);g.restore()
  g.restore()
 }
 line(g,'M 116 334 Q 310 343 500 343 Q 690 343 884 334','#05090ea8',3.2)
 line(g,'M 130 329 Q 316 337 500 337 Q 684 337 870 329','#eef7fb36',1.5)
 line(g,'M 152 58 Q 500 48 848 58','#eef7fb2d',2)
 const typeR=spec.series==='FL5',si=spec.series==='FE'
 if(si){
  // The sedan's two separate lamps sweep up towards the fenders.
  for(const side of [-1,1]){
   g.save();if(side<0){g.translate(1000,0);g.scale(-1,1)}
   const lens='M 692 112 Q 794 89 898 77 L 989 63 L 996 146 L 945 171 L 842 161 L 787 131 L 712 130 Z'
   path(g,lens,grad(g,70,168,'#0d0f16','#48141c','#210d17','#74151f'),'#080b0e',4)
   g.save();g.clip(makePath(lens))
   path(g,'M 726 118 L 878 96 L 875 119 L 817 134 L 728 127 Z',grad(g,99,132,'#7d8c98','#e8eff4','#55616e'))
   redFillRear(g,'M 845 110 L 975 84 L 980 136 L 949 151 L 877 144 L 839 133 Z',lit)
   ledStrip(g,'M 705 114 L 858 88 L 981 73 L 985 139 L 949 160 L 861 152 L 821 133',7.8,lit)
   line(g,'M 860 75 L 849 165','#080e14',4)
   g.restore();g.restore()
  }
 }else{
 // Full-width gloss-black tail lamp bar.
 const bar='M 184 84 Q 500 73 816 84 L 834 95 L 822 124 Q 500 114 178 124 L 166 95 Z'
 path(g,bar,grad(g,0,76,0,126,'#04070b','#171d25','#070b10','#1c232b'),'#030508',3)
 line(g,'M 192 87 Q 500 77 808 87','#5d6a74',1.7)
 line(g,'M 186 119 Q 500 111 814 119','#242c34',1.6)
 // Continuous thin red light strip.
 if(typeR)ledStrip(g,'M 220 102 Q 500 94 780 102',7.2,lit)
 else line(g,'M 220 102 Q 500 94 780 102','#5a1922',4.8)
 // Outer left/right new C-hook lamps, outer vertical edge y=64..166.
 for(const s of [-1,1]){
  g.save();if(s<0){g.translate(1000,0);g.scale(-1,1)}
  const lens='M 984 64 L 930 64.5 Q 864 67 814 73 L 766 83 Q 746 88 744 97 L 752 105 L 794 114 L 826 122 L 836 142 L 848 160 L 884 166 L 984 166 Q 990 158 990 146 L 990 82 Q 988 67 984 64 Z'
  path(g,lens,grad(g,60,170,'#080a10','#231017','#3a1119','#100c13'),'#030508',4.2)
  g.save();g.clip(makePath(lens))
  path(g,'M 800 96 L 862 88 L 958 86 L 970 95 L 966 140 L 902 142 L 852 146 L 824 132 L 804 116 Z',grad(g,86,146,'#170a10','#3a0e17','#100a10'),'#3c0e17',1.8)
  redFillRear(g,'M 974 72 L 908 74 L 834 81 L 786 89 L 750 97 L 800 99 L 874 91 L 940 88 L 974 87 Z',lit)
  redFillRear(g,'M 974 84 L 986 86 L 986 145 L 973 152 L 962 146 L 964 90 Z',lit)
  redFillRear(g,'M 974 144 L 934 148 L 874 151 L 842 159 L 824 153 L 804 133 L 824 128 L 850 139 L 902 142 L 964 138 Z',lit)
  // Dark red mid-lens reflector and bright LED cores.
  path(g,'M 816 103 L 882 96 L 956 96 L 958 126 L 904 132 L 854 135 L 830 124 Z',lit?'#d6161e':'#7b0c16','#360810',1.4)
  path(g,'M 970 72 L 908 74 L 834 81 L 786 89 L 750 97 L 800 99 L 874 91 L 940 88 L 974 87 Z',null,lit?'#ffce9d':'#ff8068',lit?2.2:1.4)
  line(g,'M 978 92 L 978 140',lit?'#ffe1b6':'#ff8771',lit?3:1.8)
  line(g,'M 962 146 L 904 149 L 854 153',lit?'#ffd2a2':'#ff7963',lit?2.4:1.5)
  line(g,'M 764 91 Q 838 78 950 72','#fff0ea1f',2.6)
  if(lit){
   g.save();g.globalCompositeOperation='lighter'
   g.fillStyle='#ff210d16';g.fill(makePath(lens))
   g.restore()
  }
  g.restore()
  g.restore()
 }
 }
 trimBadge(g,500,si?105:149,1.06,typeR)
 // The red H and Type R script are exclusive to the FL5.
 const badgeFill=grad(g,0,176,0,218,'#0a0f15','#2b343e','#0b1016')
 fitText(g,[['SIBIK',badgeFill]],null,500,193,226,25,.07,FONT)
 if(typeR){
  fitText(g,[['Type ',badgeFill],['R',RED]],null,806,207,130,22,.11,FONT)
  line(g,'M 742 222 H 872','#10151b55',1.3)
 }else if(si)fitText(g,'Si',RED,796,202,54,30,.2)
 else fitText(g,'SPORT',badgeFill,798,202,99,17,.12)
 // High mounted white plate.
 plate(g,500,278,330,68,special?'SIBIK TCR':(spec?.plate||'SIBIK TYPE R'),special)
 // Lower red reflectors.
 for(const s of [-1,1]){
  g.save();if(s<0){g.translate(1000,0);g.scale(-1,1)}
  const rl='M 742 354 L 862 348 L 878 354 L 874 370 L 752 375 Z'
  path(g,rl,grad(g,348,375,'#f24a35','#d11a26','#8b0e19'),'#3a0a10',2.4)
  path(g,'M 758 356 L 860 351 L 868 355 L 864 363 L 760 367 Z','#ff8b6f88')
  g.restore()
 }
 if(!typeR){
  const valance='M 70 501 L 96 443 L 179 405 Q 500 390 821 405 L 904 443 L 930 501 Z'
  path(g,valance,grad(g,398,500,'#222930','#11171d','#080e14'),'#10161c',3)
  line(g,'M 109 441 L 187 415 Q 500 399 813 415 L 891 441',si?'#525c65':'#777f88',3)
  for(const x of si?[184,816]:[196])ellipse(g,x,454,47,41,'#03070a','#333b44',3)
  return
 }
 // Black carbon rear diffuser with central triple recess only.
 const diff='M 92 500 L 108 438 Q 124 398 188 388 L 360 380 Q 500 376 640 380 L 812 388 Q 876 398 892 438 L 908 500 Z'
 carbon(g,diff,[82,370,918,505],{base:'#080b10',stroke:'#303943',step:10,alpha:.36,lw:1.1})
 path(g,diff,null,'#030609',4)
 line(g,'M 116 434 Q 136 402 194 394 L 500 388 L 806 394 Q 866 402 884 434','#4b5660',2.1)
 // Fins away from the centre exhaust recess.
 for(const x of [166,220,274,328,672,726,780,834]){
  const lean=x<500?1:-1
  path(g,[[x-5,410],[x+6,410],[x+6+lean*7,488],[x-9+lean*7,488]],grad(g,410,488,'#1b222a','#080c11'),'#04070a',1.6)
 }
 // Three-pipe recess: dark cavity only; the three tips are added in 3D.
 const recess='M 410 422 Q 500 415 590 422 L 602 470 Q 500 488 398 470 Z'
 path(g,recess,grad(g,0,416,0,488,'#020406','#080b10','#131920'),'#1c232b',2.4)
 g.save();g.clip(makePath(recess))
 for(const cx of [458,500,542]){
  ellipse(g,cx,454,16,15,'#010203','#182027',2)
  ellipse(g,cx-4,449,8,6,'#0c1117')
 }
 line(g,'M 416 426 Q 500 420 584 426','#000000aa',3)
 g.restore()
 // Lower valance shadow line.
 line(g,'M 116 489 Q 500 505 884 489','#1c232b',2)
}

export function civicFascia(spec,front,lit,special,pixels=1024){
 const canvas=document.createElement('canvas')
 canvas.width=pixels;canvas.height=pixels/2
 const g=canvas.getContext('2d')
 g.scale(pixels/1000,pixels/1000)
 if(front){
  g.translate(1000,0);g.scale(-1,1)
  frontFace(g,lit,special,spec)
 }else{
  rearFace(g,lit,special,spec)
 }
 const map=new THREE.CanvasTexture(canvas)
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4
 return map
}

function flankText(c,parts,x,y,w,h,lean,side){
 c.save();c.translate(x,y);c.scale(side,-1)
 fitText(c,parts,null,0,0,w,h,lean,FONT)
 c.restore()
}
function liveryCarbon(c,data,bounds,opt={}){
 carbon(c,data,bounds,{base:'#0c1015',stroke:'#343d47',step:.045,alpha:.32,lw:.006,...opt})
}

export function civicFlank(c,side){
 c.save()
 c.beginPath();c.rect(-2.30,.18,4.60,.74);c.clip()
 // Large white base coat.
 c.fillStyle=grad(c,0,.18,0,.92,'#fbfbf7','#f4f6f2','#e8ece9')
 c.fillRect(-2.30,.18,4.60,.74)
 // Black carbon rocker with pointed red tips.
 const rocker=[[-2.18,.18],[2.14,.18],[2.13,.235],[1.86,.285],[.92,.252],[.10,.232],[-.72,.255],[-1.54,.292],[-2.02,.258],[-2.18,.22]]
 liveryCarbon(c,rocker,[-2.30,.17,2.30,.31])
 path(c,RED,[[1.55,.18],[2.17,.18],[2.10,.226],[1.75,.262],[1.42,.205]])
 path(c,'#ff7a62',[[1.63,.185],[2.05,.185],[1.98,.214],[1.73,.232]])
 path(c,RED,[[-2.19,.18],[-1.62,.18],[-1.88,.236],[-2.10,.266]])
 // Rear fender red/black diagonal cut.
 const rearRed=[[-2.30,.18],[-1.36,.92],[-1.08,.92],[-2.04,.18]]
 path(c,RED,rearRed)
 const rearBlack=[[-2.30,.18],[-1.44,.92],[-1.25,.92],[-2.12,.18]]
 liveryCarbon(c,rearBlack,[-2.30,.18,-1.2,.92])
 // Small broken red accent on the rear quarter.
 path(c,RED,[[-2.23,.58],[-1.74,.92],[-1.58,.92],[-2.23,.68]])
 // Front fender / door diagonal red-black sweep rising rearward.
 const frontRed=[[2.30,.18],[.90,.92],[.60,.92],[2.04,.18]]
 path(c,RED,frontRed)
 const frontBlack=[[2.30,.18],[.90,.92],[.72,.92],[2.14,.18]]
 liveryCarbon(c,frontBlack,[.70,.18,2.30,.92])
 path(c,RED,[[2.24,.26],[1.37,.82],[1.22,.82],[2.09,.26]])
 // Clean white door panel and readable SIBIK TCR lettering.
 const doorText=[['SIBIK ','#12171d'],['TC','#12171d'],['R',RED]]
 flankText(c,doorText,-.03,.535,1.36,.125,.12,side)
 line(c,'M -.66 .452 H .62','#12171d55',.012)
 c.restore()
}

export function civicTop(c){
 c.save()
 c.beginPath();c.rect(-.92,-2.30,1.84,4.36);c.clip()
 // White base across bonnet, roof and rear deck.
 c.fillStyle=grad(c,0,-2.30,0,2.06,'#fbfbf7','#f5f7f3','#ecefeb')
 c.fillRect(-.92,-2.30,1.84,4.36)
 // Roof graphic continues the angle at the top of the screen.
 path(c,[[-.47,-.49],[.21,-.49],[.44,.09],[.12,.36],[-.28,.24]],'#e51b20')
 liveryCarbon(c,[[-.33,-.49],[.22,-.49],[.43,.045],[.12,.28],[-.17,.177]],[-.35,-.5,.46,.32])
 // Front fender top slashes, mirrored.
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  path(c,RED,[[.89,-2.24],[.71,-1.35],[.54,-1.41],[.76,-2.26]])
  liveryCarbon(c,[[.87,-2.24],[.70,-1.40],[.61,-1.44],[.79,-2.25]],[.55,-2.30,.95,-1.3])
  c.restore()
 }
 // Rear quarter / rear deck red-black diagonal cuts, mirrored.
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  path(c,RED,[[.86,1.16],[.88,1.44],[.62,2.06],[.45,2.06],[.72,1.38],[.70,1.18]])
  liveryCarbon(c,[[.84,1.20],[.85,1.41],[.64,2.04],[.54,2.04],[.76,1.38],[.74,1.22]],[.43,1.14,.92,2.08])
  path(c,RED,[[.58,1.76],[.77,1.69],[.80,1.86],[.62,2.04]])
  c.restore()
 }
 // Chamfered charcoal bonnet panel and the folding red lower stripe.
 const ventRed=[[-.465,-1.04],[.424,-1.04],[.373,-1.715],[.208,-1.885],[-.215,-1.885],[-.417,-1.724]]
 path(c,ventRed,grad(c,0,-1.88,0,-1.04,'#fe221a','#f31818','#c20d18'))
 const ventBlack=[[-.394,-1.045],[.329,-1.045],[.314,-1.703],[.181,-1.85],[-.164,-1.85],[.057,-1.712],[-.36,-1.691]]
 liveryCarbon(c,ventBlack,[-.42,-1.92,.42,-1.02],{step:.029,alpha:.4})
 c.save();c.clip(makePath(ventBlack))
 for(let i=0;i<4;i++){
  const z=-1.315-i*.04
  line(c,[[-.215,z],[.215,z]],'#080c11',.028)
  line(c,[[-.215,z+.013],[.215,z+.013]],'#404753',.009)
 }
 c.restore()
 // White nose edge lettering, facing forward; only the final R is red.
 c.save();c.translate(0,-2.015);c.rotate(Math.PI)
 fitText(c,[['SIBIK ','#10151b'],['TC','#10151b'],['R',RED]],null,0,0,.932,.077,.13,FONT)
 c.restore()
 c.restore()
}

export function civicFace(c,rear){
 c.save()
 c.beginPath();c.rect(-1.03,-.02,2.06,1.22);c.clip()
 c.fillStyle=grad(c,0,0,0,1.19,'#e8ece9','#f5f7f3','#fbfbf7')
 c.fillRect(-1.03,-.02,2.06,1.22)
 // Corner red/black cuts wrap the livery onto the front and rear surfaces.
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  if(rear){
   path(c,RED,[[.99,.08],[.99,.56],[.80,.86],[.60,.80],[.78,.52],[.82,.08]])
   liveryCarbon(c,[[.99,.08],[.99,.50],[.83,.78],[.68,.75],[.82,.49],[.88,.08]],[.58,.06,1.02,.88])
   path(c,RED,[[.99,.86],[.99,1.08],[.86,1.15],[.81,1.07],[.91,.92]])
   liveryCarbon(c,[[.99,.89],[.99,1.06],[.88,1.11],[.86,1.06],[.94,.92]],[.80,.84,1.02,1.17])
  }else{
   path(c,RED,[[.99,.08],[.99,.48],[.76,.76],[.52,.72],[.70,.46],[.78,.08]])
   liveryCarbon(c,[[.99,.08],[.99,.42],[.79,.68],[.63,.65],[.78,.44],[.86,.08]],[.50,.06,1.02,.79])
   path(c,RED,[[.96,.78],[.86,.93],[.66,1.03],[.62,.97],[.79,.86],[.88,.75]])
  }
  c.restore()
 }
 c.restore()
}
