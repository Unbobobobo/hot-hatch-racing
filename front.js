// Headlamp lenses, folded LED guides, grilles and valances in the local
// coordinates of each curved bonnet. All shapes are original vector paths.
import {golfTier,GOLF_ART} from './golf-art.js'
export function nose(g,id,{p,rect,ellipse,text,badge,plate,aluminum,grad,side},ego=false,m={},special=false){
 const shape=(data,f,s,w=2)=>{
  const d=new Path2D(data)
  g.lineCap='round';g.lineJoin='round'
  if(f){g.fillStyle=f;g.fill(d)}
  if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke(d)}
  return d
 }
 const paint=(d,f=null,s=null,w=2)=>shape(d,f,s,w)
 const trim=aluminum(45,258),lower=aluminum(315,137)
 const black=grad(50,351,'#090e16','#171f28','#0b1016','#1b2026')
 const led=(d,w=9)=>{
  paint(d,null,'#9dcce085',w+5);paint(d,null,'#e9fcff',w)
  paint(d,null,'#ffffff',w*.41)
 }
 const lens=(d)=>paint(d,grad(32,197,'#111923','#4f5c6d','#0f1b27','#293340','#090e14'),'#0a1119',6)
 function beam(x,y,r){
  ellipse(x,y,r+5,r+4,'#101d29',aluminum(y-r,r*2),3)
  ellipse(x,y,r,r,grad(y-r,y+r,'#8096a8','#283745','#071017','#596b7d'))
  ellipse(x,y-2,r*.77,r*.67,'#1c2f43','#8b9eaf',2)
  ellipse(x-r*.21,y-r*.31,.51*r,.23*r,'#d7f4ffbf')
  ellipse(x+r*.24,y+.26*r,.15*r,.08*r,'#bdd8dfc9')
 }
 const mesh=(d,S=21,kind='cell',stroke='#48515b',border=3)=>{
  const path=paint(d,black,stroke,border)
  g.save();g.clip(path)
  for(let y=32,j=0;y<498;y+=S*.8,j++)for(let x=5+(j%2)*S*.5;x<1022;x+=S){
   if(kind==='cell')p([x-S*.5,y,x-S*.23,y-S*.4,x+S*.23,y-S*.4,x+S*.5,y,x+S*.23,y+S*.4,x-S*.23,y+S*.4,x-S*.5,y],null,'#414951',Math.max(1.7,S*.086))
   if(kind==='dot'){ellipse(x,y,S*.127,S*.121,'#87909a');ellipse(x,y-1,S*.096,S*.062,'#d1d9dc')}
   if(kind==='blade'){
    p([x-.44*S,y,x-.253*S,y-.24*S,x+.34*S,y-.24*S,x+.23*S,y-.162*S,x-.153*S,y-.162*S,x-.31*S,y], '#848c92')
    p([x-.44*S,y,x-.25*S,y+.205*S,x+.29*S,y+.205*S,x+.46*S,y],null,'#353d45',2.3)
   }
  }
  g.restore()
 }
 const base=(d)=>{paint(d,grad(385,495,'#4b5461','#222b34','#090e14','#141b22'),'#181f27',4)}
 const mount=(y,sc=.941)=>{
  g.save();g.translate(500,y);g.scale(sc,sc);g.translate(-500,0);plate(0);g.restore()
 }
 if(id===6){
  // Golf Mk8.5: slim upper radiator grille with the VW roundel, angular
  // IQ.Light headlamps and a broad lower intake. GTI adds the red grille lip,
  // R adds blue accents and deeper gloss-black air curtains.
  const gt=golfTier(m)
  const upper='M338 131 Q340 111 371 109 H629 Q660 111 662 131 L650 188 Q646 202 624 204 H376 Q354 202 350 188Z'
  // Upper grille
  if(gt===1)mesh(upper,17,'cell','#202830',5)
  else if(gt===2){
   paint(upper,grad(108,204,'#0b1017','#151c25','#090e15','#161d25'),'#0b1014',5)
   g.save();g.clip(new Path2D(upper))
   for(let i=0;i<5;i++)rect(348,124+i*16,304,5,'#2e3842',2)
   g.restore()
  }else{
   paint(upper,grad(108,204,'#0e141c','#1a232d','#0b1118','#131b23'),'#0b1014',5)
   g.save();g.clip(new Path2D(upper))
   rect(343,128,315,6,'#cad7dc',2)
   rect(345,138,310,5,'#28313b',2)
   rect(345,178,310,7,'#202930',2)
   g.restore()
   paint(upper,null,'#111820',4)
  }
  if(gt===1){
   paint('M351 185 Q360 199 383 202 H617 Q640 199 649 185 L645 196 Q634 207 614 208 H386 Q366 207 355 196Z','#d7182a','#7c0c18',2)
   paint('M362 191 H638',null,'#ff6a62',2.2)
  }else if(gt===2){
   paint('M351 184 Q360 199 383 202 H617 Q640 199 649 184 L645 195 Q634 206 614 207 H386 Q366 206 355 195Z','#0f5ec4','#082c65',2)
   paint('M362 190 H638',null,'#57b9ff',2.2)
  }else{
   paint('M355 196 Q368 206 392 207 H608 Q632 206 645 196',null,'#58636d',2.4)
  }
  // Headlamps, projector modules and the top LED eyebrow.
  side(()=>{
   const beam=(x,y,r)=>{
    ellipse(x,y,r+4,r+3.6,'#0a1118',gt?aluminum(y-r-4,r*2+8):'#3d4853',2.6)
    ellipse(x,y,r,r,grad(y-r,y+r,'#8ea2b4','#2b3a49','#071017','#5b6f80'))
    ellipse(x,y-1.4,r*.77,r*.68,'#1a2c3e','#96a9b8',1.8)
    ellipse(x-r*.22,y-r*.32,r*.52,r*.24,'#dcf5ffd8')
    ellipse(x+r*.22,y+r*.27,r*.16,r*.085,'#c3dbe3c8')
   }
   lens('M640 160 Q660 136 705 128 L823 108 L949 76 Q981 65 1003 71 L1006 136 Q986 158 944 168 L836 184 L720 200 Q666 204 640 185Z')
   paint('M652 154 Q680 134 722 126 L828 106 L950 76 L988 72 L976 92 L850 121 L726 143 L670 168Z',grad(72,170,'#a9b9c8','#3d4d5d','#1b2733'))
   beam(802,150,20);beam(899,120,25)
   paint('M679 177 L824 164 L912 147 L979 122',null,gt?'#3d4953':'#b9c7d0',3.2)
   led('M654 163 Q704 138 792 122 L940 86 L997 78',7.6)
   led('M652 168 L669 183 L726 191',5.4)
   if(gt===1)led('M744 187 L820 178',4.2)
   else if(gt===2)led('M744 187 L820 178',4.2)
   else paint('M758 188 L816 181 L894 169',null,'#d8e5ea',3.4)
   // Gloss black inner brow separates the lamp from the bonnet cut line.
   paint('M640 160 Q660 136 705 128 L823 108 L949 76 Q981 65 1003 71',null,'#0a1017',5)
   if(gt===1)paint('M676 172 L730 179',null,'#d7182a',3.2)
   if(gt===2)paint('M676 172 L730 179',null,'#2f86ee',3.2)
   // Vertical air curtain behind each bumper corner.
   const curtain='M70 326 Q76 305 104 303 L135 306 L139 426 Q136 456 108 459 L84 454 Q66 434 70 326Z'
   if(gt){
    paint(curtain,grad(303,459,'#141b23','#090d13','#171d25'),'#0a0f16',4)
    paint('M89 320 L101 318 L104 438 L92 442Z','#252e38')
    if(gt===2)paint('M82 324 L90 322 L93 434 L85 438Z','#0f5ec4')
   }else{
    paint(curtain,grad(303,459,'#10161d','#1d2630','#0a0f15'),'#0b1017',3.5)
    paint('M86 316 L119 318 L122 436 L88 440Z',grad(316,440,'#2c3641','#0c1219','#222b34'),'#48535e',2)
    paint('M94 325 L112 326 L114 427 L96 430Z','#0c141c')
   }
  })
  // Lower main intake and side vanes.
  const intake='M146 322 Q156 290 212 284 H788 Q844 290 854 322 L880 424 Q886 470 828 483 H172 Q114 470 120 424Z'
  if(gt===1){
   mesh(intake,23,'cell','#303943',6)
   // Honeycomb lip and the signature GTI red division above the splitter.
   paint('M126 438 Q500 462 874 438',null,'#0c1218',7)
   paint('M132 448 Q500 471 868 448',null,'#c81729',4)
  }else if(gt===2){
   paint(intake,grad(282,486,'#0e151d','#060a10','#111922'),'#0a1016',6)
   g.save();g.clip(new Path2D(intake))
   for(let i=0;i<5;i++)rect(118,310+i*33,764,9,'#05090e',4)
   paint('M214 310 L252 310 L306 480 L260 480Z',grad(310,480,'#222b36','#0a1015'),'#05090e',3)
   paint('M786 310 L748 310 L694 480 L740 480Z',grad(310,480,'#222b36','#0a1015'),'#05090e',3)
   g.restore()
   paint('M128 446 Q500 470 872 446',null,'#0d1319',7)
   paint('M134 457 Q500 480 866 457',null,'#1b73dc',4)
  }else{
   mesh('M105 327 L208 292 Q500 267 792 292 L895 327 L928 436 L861 482 H139 L72 436Z',30,'cell','#141c24',6)
   side(()=>{
    paint('M72 437 L106 324 L154 317 L260 469 L216 482 L137 375 L115 453Z',grad(311,482,'#232b31','#070b0e','#171d23'),'#0d1117',3)
    paint('M97 429 L128 344 L216 467',null,'#55616c',4)
   })
  }
  // Bumper centre blade and radar window.
  if(!gt)paint('M292 282 Q500 266 708 282 L720 296 Q500 280 280 296Z',grad(276,296,'#212832','#080f15','#1b2229'),'#10151a',2)
  else paint('M302 282 Q500 262 698 282 L712 297 Q500 278 288 297Z',grad(270,297,'#1b232c','#0b1118'),'#070b10',2)
  rect(466,216,68,13,'#0c1118',4)
  // Front splitter: subtle on Golf, deeper gloss lip on GTI and R.
  if(gt===1)paint('M92 476 Q500 500 908 476 L896 502 H104Z',grad(472,502,'#1b222a','#090d12'))
  else if(gt===2)paint('M88 472 Q500 497 912 472 L898 504 H102Z',grad(468,504,'#1a222b','#070a0f'))
  else paint('M112 482 Q500 504 888 482 L876 502 H124Z',grad(480,502,'#161c23','#0a0e13'))
  // VW roundel on the upper grille and version badge.
  badge(500,157,1.6)
  if(gt===1){
   rect(580,143,58,25,'#12171e',5)
   text('GTI',609,157,'italic 900 19px Arial',GOLF_ART.white)
   paint('M594 162 H624',null,GOLF_ART.red,2.2)
  }else if(gt===2){
   rect(584,141,52,27,'#0d131b',5)
   text('R',610,157,'italic 900 22px Arial',GOLF_ART.sky)
  }else{
   rect(558,141,88,29,'#090e14',3)
   text('R-Line',602,156,'italic 900 22px Arial','#e7edf1')
  }
  mount(262,.965)
 }
 else if(id===0){
  // A3 8Y facelift: open single-frame rim, chamfered lower lens and pixel row.
  mesh('M180 202 L269 88 Q276 79 296 79 L704 79 Q724 79 731 88 L820 202 L756 379 Q748 395 730 395 H270 Q252 395 244 379Z',m.tier===2?26:42,m.tier===2?'cell':'blade','#1a2129',9)
  if(m.tier)paint('M318 152 L355 152 L345 175 L308 175Z','#c81923','#ecedef',2)
  side(()=>{
   paint('M500 38 H711 L794 53 L968 24',null,'#141920a3',3.5)
   lens('M736 64 L858 54 L997 16 L1003 123 L961 150 L879 150 L851 189 L819 178Z')
   paint('M758 78 L858 64 L991 32 L969 75 L797 105Z',grad(30,96,'#b2bccc','#354555'))
   for(let j=0;j<9;j++){
    const x=775+j*23,y=80-(j<4?j*1.95:8+(j-4)*4.6)
    p([x,y,x+15,y-2,x+25,y+12,x+10,y+14],'#f3fdff')
   }
   beam(852,126,21);beam(930,106,26)
   led('M807 133 L835 163 L850 162 L870 137 L943 132 L984 108',5)
   paint('M817 209 L965 193 L988 379 L940 447 L766 423Z','#1d2730','#101820',4)
   mesh('M833 231 L951 219 L965 357 L917 396 L789 386Z',22)
   paint('M806 233 L813 212 L954 194 L977 209 L989 411 L948 438 L758 418 L775 386 L926 398 L949 373 L940 229Z',lower)
   paint('M942 220 L953 369 L924 402 L831 394',null,'#edf8fb',3.5)
   for(let i=0;i<3;i++)paint('M'+(829-i*9)+' '+(255+i*38)+' l113 -8 1 9 -117 7Z','#202d36')
  })
  base('M12 437 L219 445 L270 414 H730 L781 445 L988 437 L986 469 L846 474 H154 L14 469Z')
  paint('M304 417 H696 L734 442 H266Z','#080d13')
  rect(422,43,156,67,'#11171d',30);badge(500,74,1.397);mount(233)
 }else if(id===5){
  // The short 8X bonnet meets a curved singleframe above the rings.
  const frame='M231 122 Q245 74 290 73 H710 Q755 74 769 122 L790 341 Q792 394 744 409 Q500 428 256 409 Q208 394 210 341Z'
  const d=paint(frame,grad(62,433,'#141a20','#080d13','#171d21','#121920'),trim,14)
  g.save();g.clip(d)
  for(let i=0;i<12;i++){
   const y=100+i*26.4
   paint('M205 '+y+' Q500 '+(y+11)+' 795 '+y,null,i%2?'#66727a':'#414a51',5.2)
   paint('M205 '+(y+4)+' Q500 '+(y+15)+' 795 '+(y+4),null,'#080d12',4)
  }
  for(let i=0;i<13;i++)rect(241+i*43,77,3.4,331,'#161b20',.7)
  g.restore()
  paint(frame,null,aluminum(75,332),8)
  side(()=>{
   lens('M760 83 Q854 63 914 41 L981 19 Q1004 59 1000 119 Q987 167 928 181 L813 191 Q786 177 760 83Z')
   paint('M773 90 Q883 70 981 32 L982 62 Q908 103 781 122Z',aluminum(40,103))
   beam(840,130,29);beam(931,112,38)
   led('M787 113 L811 165 Q892 170 935 154 Q970 144 981 94',7.8)
   for(let i=0;i<5;i++)ellipse(812+i*18,167-i*.72,3.2,3.5,'#f7ffff')
   paint('M813 240 Q920 230 970 268 L983 367 Q975 402 927 407 L812 409 Q804 335 813 240Z',grad(244,418,'#30353d','#0d141a','#181e25'),'#151a21',5)
   for(let i=0;i<5;i++)paint('M817 '+(270+i*24)+' Q901 '+(264+i*25)+' 976 '+(286+i*23),null,'#424b51',6)
   ellipse(895,332,48,45,'#151820',aluminum(283,93),7);beam(895,332,29)
   paint('M785 422 L925 424 Q953 425 987 394 L987 431 Q958 451 833 454 L777 448Z',ego?'#e9ece4':'#283039')
  })
  base('M19 448 Q500 474 981 448 L959 484 Q500 495 41 484Z')
  if(ego){
   paint('M20 419 L282 430 Q500 444 718 430 L980 419 L963 467 Q500 504 37 467Z',grad(424,471,'#fffefa','#f9faf7','#d8dee1'))
   paint('M20 416 L282 427 Q500 441 718 427 L980 416',null,'#e7c980',5)
  }
  badge(500,156,1.715);mount(238,.996)
 }else if(m.series==='E82'){
  // E82 1M: chrome kidneys, two round corona rings under a clear eyebrow,
  // a wide deep central intake, and vertical air curtains at the corners.
  side(()=>{
   const kidney='M516 94 Q520 77 554 75 Q636 69 683 84 Q702 91 696 119 L684 179 Q679 201 651 202 L550 201 Q524 199 521 175Z'
   const mask=paint(kidney,'#070b11',trim,13)
   g.save();g.clip(mask)
   for(let k=0;k<9;k++){
    const x=532+k*18.3
    paint('M'+x+' 76 l-4 127',null,'#313942',7.4)
    paint('M'+(x-2)+' 76 l-4 125',null,'#84949f',1.55)
   }
   g.restore();paint(kidney,null,aluminum(72,139),8.8)
   const outline='M719 106 Q728 86 785 78 L950 37 Q983 31 994 67 L1003 143 Q993 183 937 186 Q860 180 792 198 Q744 208 729 168Z'
   lens(outline)
   g.save();g.clip(new Path2D(outline))
   for(const [x,y,r] of [[795,144,37],[908,125,45]]){
    beam(x,y,r*.70)
    ellipse(x,y,r,r*.92,null,'#aac3ce',11)
    ellipse(x,y,r,r*.92,null,'#fffefa',6)
    ellipse(x,y,r-4,r*.92-4,null,'#c1edf9',2.5)
   }
   paint('M711 93 L997 19 L997 59 L731 114Z',aluminum(47,65))
   led('M729 108 L968 51',5.2)
   paint('M967 60 L994 62 L1002 136 L976 153Z','#dfb377a6')
   g.restore()
   mesh('M499 309 H670 Q681 309 691 328 L750 429 Q755 444 732 445 H499Z',15,'cell','#101722',5)
   mesh('M754 321 Q802 265 911 258 L932 280 L912 383 Q887 415 782 416 L755 358Z',15,'cell','#10151c',6)
   paint('M948 236 Q973 224 984 241 L985 403 L957 411 L954 319Z','#10151c','#484f53',3)
   paint('M945 257 L936 380 Q930 417 796 434',null,'#fffbf850',4)
   paint('M711 207 Q784 249 924 192',null,'#131d2a55',3)
  })
  base('M8 440 Q180 453 293 439 L325 454 H675 L707 439 Q820 453 992 440 L988 474 Q500 502 12 474Z')
  badge(500,40,1.08);mount(222,.965)
 }else if(id===1){
  // F20 LCI — short twin kidneys, dual light rings and outboard fogs.
  side(()=>{
   const grille='M512 106 Q509 81 539 75 Q630 64 691 87 Q714 96 710 117 L694 189 Q690 215 659 217 L548 217 Q520 217 517 193Z'
   const cut=paint(grille,'#0c1117',m.tier?'#222932':trim,13)
   g.save();g.clip(cut)
   for(let j=0;j<9;j++){
    const x=533+j*19.4
    paint('M'+x+' 73 Q'+(x-8)+' 145 '+(x-4)+' 224',null,'#474f56',8)
    paint('M'+(x-2)+' 73 Q'+(x-11)+' 145 '+(x-6)+' 224',null,'#a0a6a6',2.2)
   }
   g.restore();paint(grille,null,m.tier?'#11151b':aluminum(72,147),9)
   lens('M715 121 L759 97 Q896 86 997 14 L1001 119 Q978 166 930 180 L774 192 L729 168Z')
   for(const [x,y,r] of [[809,140,34.5],[916,121,40]]){
    beam(x,y,r*.64)
    led('M'+(x-r*.85)+' '+(y-14)+' Q'+(x-r*1.22)+' '+(y+12)+' '+(x-r*.49)+' '+(y+r*.89)+' L'+(x+r*.42)+' '+(y+r*.89)+' Q'+(x+r*1.2)+' '+(y+16)+' '+(x+r*.86)+' '+(y-14),7.5)
   }
   paint('M721 121 Q868 101 991 33 L972 65 Q865 111 740 132Z',aluminum(54,83))
   led('M737 121 Q881 109 975 60',4.8)
   paint('M500 313 L698 313 Q740 314 782 365 L837 426 H499Z','#11171d','#252930',3)
   for(let j=0;j<4;j++)rect(499,335+j*23,205+j*16,5,'#464d53',2)
   paint('M772 321 Q826 268 942 262 Q982 273 982 301 L976 395 L944 413 L837 412 L772 339Z',grad(262,420,'#2a323a','#0d151c','#1b2028'),'#121a23',3.5)
   for(let j=0;j<3;j++)rect(815+j*9,329+j*21,127-j*8,5.5,'#555f64',2)
   ellipse(905,324,45,42,'#111a21','#57616b',4);beam(905,324,28)
   paint('M742 314 Q786 359 828 386 L960 386 L948 398 L824 405 Q789 393 742 314Z',aluminum(357,53))
   paint('M500 432 L808 432 L779 406 L871 437 L985 427 L982 451 H500Z','#222a33')
  })
  badge(500,40,1.052);mount(238,.965)
 }else if(id===4){
  // W177 progressive nose, swept daytime running light and single blade.
  const grille='M221 130 Q225 75 320 75 Q500 60 680 75 Q775 75 779 130 L789 210 Q787 262 737 273 Q500 300 263 273 Q213 262 211 210Z'
  mesh(grille,22,m.tier?'cell':'dot',trim,7)
  side(()=>{
   lens('M748 91 L918 49 L996 21 L1002 106 Q981 157 924 162 L845 169 L791 149Z')
   paint('M773 95 L977 43 L970 67 L807 128Z',trim)
   beam(897,110,29);beam(838,125,21)
   led('M775 101 L939 61 Q969 53 977 51 L972 90 L953 119',9)
   paint('M796 137 Q874 158 940 135',null,'#b1c5cc',3)
   paint('M499 152 L775 139 L777 162 L499 178Z',aluminum(141,36))
   paint('M579 173 L759 164',null,'#080f14',5)
   mesh('M763 304 Q844 263 959 236 L986 262 L983 401 L836 411Z',21,'cell','#181f26',4)
   for(const j of [0,1,2])paint('M'+(815+j*15)+' '+(316+j*31)+' L965 '+(284+j*37)+' l-9 11 -115 23Z','#404955')
   paint('M974 301 L971 389 L849 399',null,lower,7)
  })
  if(m.tier===2){
   g.save();g.clip(new Path2D(grille));rect(205,55,590,235,black)
   for(let i=-7;i<=7;i++){
    const x=500+38*i
    paint('M'+x+' 51 l'+(i*2.1)+' 242',null,m.signature?'#353a3f':trim,10)
    if(m.signature)paint('M'+(x-3)+' 51 l'+(i*2.1)+' 242',null,'#596166',2.5)
   }
   if(m.signature)paint('M322 52 L315 290',null,'#dbac69',8)
   g.restore()
  }
  ellipse(500,159,79,79,'#09131b',trim,4);badge(500,159,2.15)
  mesh('M160 425 L263 319 Q287 306 359 306 H641 Q713 306 737 319 L840 425Z',19)
  base('M14 418 L181 433 L257 416 H743 L819 433 L986 418 L969 467 L810 479 L718 450 H282 L190 479 L31 467Z')
  paint('M36 443 L172 456 L267 432 L733 432 L828 456 L964 443',null,m.signature?'#e1af6a':lower,8)
  mount(254,.928);ellipse(500,31,15,14,'#909bad','#222a34',2);badge(500,31,.36)
 }else if(m.series==='G87'){
  // G87: two squared kidneys with horizontal slats and low, separate inlets.
  side(()=>{
   const kidney='M513 98 L534 79 L684 79 L714 105 L698 201 L676 217 H536 L513 199Z'
   const clip=paint(kidney,'#080d14','#141923',8)
   g.save();g.clip(clip)
   for(let j=0;j<5;j++){
    const y=97+25*j
    rect(507,y,214,11,grad(y,y+11,'#68727c','#333a45','#0c1217'),2)
   }
   g.restore()
   lens('M744 101 L839 83 L984 43 L1001 81 L990 151 L946 179 H797 L758 161Z')
   paint('M759 112 L979 57 L961 87 L775 133Z',grad(61,128,'#a5b8ca','#2c3947'))
   beam(898,121,31);beam(803,141,17)
   led('M841 121 L860 157 L934 154 L957 116',10.6)
   paint('M823 169 L955 169 L989 135',null,'#c7d3e0',3.8)
   paint('M500 309 H683 L722 350 V429 H499Z','#090e14','#171d26',6)
   for(let i=0;i<5;i++)rect(499,331+i*21,185+i*8,5,'#454c51',2)
   mesh('M766 263 L960 243 L984 270 V413 L961 430 H774Z',18,'cell','#11161d',9)
   paint('M774 274 L957 258 L961 278 L798 291 L796 412 L776 416Z','#323944')
   paint('M974 258 L989 272 L992 448 L733 450 L739 425 H966Z','#0c121a')
  })
  base('M16 438 H295 L330 455 H670 L705 438 H984 L990 486 H10Z')
  badge(500,39,1.06);mount(229,.935)
 }else if(id===3){
  // G42 single outer projector and an open, triangular outboard intake.
  const rim=m.tier?'#303b44':trim
  side(()=>{
   const kidney='M513 101 Q517 81 553 79 L672 78 Q719 79 714 110 L694 183 Q689 202 657 204 H540 Q511 204 513 174Z'
   const clip=paint(kidney,'#080c11',rim,9)
   g.save();g.clip(clip)
   for(let j=0;j<8;j++){
    const x=529+j*24
    paint('M'+x+' 74 l-8 143',null,'#303942',10)
    paint('M'+(x-3)+' 78 l-8 138',null,m.tier?'#59646e':'#b7c3ca',2)
   }
   g.restore();paint(kidney,null,rim,6)
   lens('M734 100 L843 84 L989 43 L1002 119 L951 167 L794 181 L746 159Z')
   paint('M749 105 L970 57 L960 82 L765 127Z',aluminum(62,62))
   beam(896,116,32)
   led('M831 121 Q844 158 874 156 L931 150 L964 105',10)
   paint('M766 143 L819 134 L835 155 L793 160Z',lower)
   mesh('M500 310 H685 L770 434 H499Z',21)
   mesh('M754 276 L968 229 L986 408 L927 422 L836 376Z',19,'cell','#121a23',6)
   paint('M735 272 L961 220 L969 234 L779 286 L855 358 L976 403 L938 433 L818 391Z',m.tier?'#1a222b':'#343e47')
   paint('M780 289 L949 247 L945 258 L809 294 L852 343Z',rim)
  })
  base('M9 419 L180 431 L247 412 L300 431 H700 L753 412 L820 431 L991 419 L983 468 L835 472 L720 457 H280 L165 472 L17 468Z')
  badge(500,39,1.03);mount(229,.942)
 }else{
  const d='M243 128 Q250 81 321 78 Q500 64 679 78 Q750 81 757 128 L782 220 Q793 259 736 270 Q500 290 264 270 Q207 259 218 220Z'
  const cla=m.series==='C118'
  mesh(d,23,m.tier?'cell':'dot',m.tier?'#252c34':trim,8)
  if(cla&&m.tier===2){
   g.save();g.clip(new Path2D(d));rect(201,57,599,232,black)
   for(let i=-7;i<=7;i++){
    const x=500+i*34
    paint('M'+x+' 61 l'+(i*4)+' 230',null,'#343d48',15)
    paint('M'+(x-3)+' 61 l'+(i*4)+' 230',null,trim,6)
   }
   g.restore()
  }
  side(()=>{
   if(cla){
    if(m.tier<2){
     paint('M500 152 L764 143 L770 166 L500 175Z',aluminum(143,36))
     if(m.tier)paint('M500 185 L770 176 L773 188 L500 198Z',aluminum(179,22))
    }
    lens('M752 106 L929 53 L995 23 L1001 103 L954 142 L796 163Z')
    beam(917,99,26);beam(847,123,18)
    led('M774 113 L972 49 L968 87 Q953 129 858 135',8.5)
    mesh('M749 317 L952 222 L983 232 L981 416 L822 426Z',18,'cell','#101820',6)
    paint('M931 251 L974 232 L965 395 L814 412 L831 389 L936 378Z','#333a43')
    for(let i=0;i<3;i++)paint('M'+(803+12*i)+' '+(323+30*i)+' l142 -46 8 11 -146 46Z','#555d68')
    return
   }
    lens('M749 88 L928 44 L1002 11 L1001 117 Q984 149 931 160 L819 169 L777 145Z')
    paint('M780 102 L941 64 L986 41 L976 73 L804 132Z',trim)
    beam(902,113,28);beam(837,126,20)
    led('M776 101 L905 68 Q955 61 979 51 L976 96 L954 121',9)
    paint('M785 134 L827 151 L881 145',null,'#abbccd',4)
    mesh('M741 304 Q839 252 970 217 L983 391 L855 418Z',19,'cell','#151c21',5.5)
    paint('M968 222 L976 356 L951 388 L858 393 L836 367 L937 362 L951 250Z',lower)
    for(let j=0;j<2;j++)paint('M'+(793+j*35)+' '+(313+31*j)+' l148 -28 -3 12 -138 30Z','#444e58')
   paint('M500 152 L'+(764)+' 143 L'+(770)+' 166 L500 175Z',aluminum(143,36))
   paint('M577 174 L742 168',null,'#0b111b',4)
   if(m.tier)paint('M500 187 L770 178 L773 189 L500 200Z',aluminum(179,22))
  })
  ellipse(500,165,79,79,'#0c131c',trim,3)
  badge(500,165,2.141)
  mesh('M169 429 L275 325 Q311 311 370 311 H630 Q689 311 725 325 L831 429Z',22)
  base('M10 415 L175 426 L226 411 L774 411 L825 426 L990 415 L971 459 L830 479 L716 447 H284 L170 479 L29 459Z')
  paint('M27 429 L161 444 L227 426 L773 426 L839 444 L973 429',null,lower,8)
  mount(251,.926)
  ellipse(500,33,15,14,'#a1a6ad','#212934',2);badge(500,33,.356)
 }
}
