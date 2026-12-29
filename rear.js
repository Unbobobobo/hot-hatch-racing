// Per-model stampings, relief shadows, reflectors, exhausts and badging.
// They are projected onto the non-planar vehicle-specific sheet in car.js.
import {golfTier,GOLF_ART} from './golf-art.js'
export function bodyTrim(g,id,m,tools,ego=false,special=false){
 const {p,rect,ellipse,text,badge,plate,aluminum,grad,side}=tools
 const m2=m.series==='G87',cla=m.series==='C118'
 const path=(s,fill,stroke,w=2)=>{
  const a=new Path2D(s)
  g.lineJoin='round';g.lineCap='round'
  if(fill){g.fillStyle=fill;g.fill(a)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(a)}
 }
 function seam(a,w=3.8){
  g.save();g.translate(1,4);path(a,null,'#e0f4ff46',2.8);g.restore()
  path(a,null,'#060b13ad',w)
 }
 function lettering(str,x,y,size=24,align='left',italic=true){
  const f=(italic?'italic ':'')+'bold '+size+'px "Helvetica Neue",Arial,"PingFang SC",sans-serif'
  text(str,x+1.7,y+2.5,f,'#0b1118db',align)
  text(str,x,y,f,aluminum(y-size*.5,size),align)
 }
 const rim=aluminum(387,82),shadow=grad(39,216,'#0306106e','#0c111c1c','#c8d8e011')
 const coal=grad(292,497,'#42454b','#1b2229','#0b1017','#20252c')
 const ref=(d)=>{path(d,'#790916','#2f1620',3);g.save();g.translate(0,-1.8);path(d,grad(296,403,'#79101c','#de251e','#951328'));g.restore()}
 const recess=(d)=>{path(d,shadow);g.save();g.translate(0,4);path(d,null,'#d7e8ec3e',2.5);g.restore()}
 const pl=(y,scale=1)=>{
  g.save();g.translate(500,y);g.scale(scale,scale);g.translate(-500,0);plate(0);g.restore()
 }
 if(id===6){
  // Golf Mk8.5 tailgate and bumper-mounted plate. The hatch seam wraps around
  // the shoulder, VW roundel sits between the split tail lamps and the version
  // script (GOLF / GTI / R) is centred below it. GTI and R receive a full
  // gloss-black diffuser with their respective red or blue signature.
  const gt=golfTier(m)
  const coalDiff=grad(398,500,'#2c333c','#121820','#070b10','#161c23')
  side(()=>{
   // Hatch opening seam, quarter shoulder crease and soft tailgate shadow.
   seam('M888 -4 Q886 34 875 78 L857 158 Q843 228 796 252 Q772 260 728 260 H500',4.2)
   path('M500 52 Q712 50 862 40 Q882 38 888 18',null,'#101a2442',2.4)
   path('M500 76 Q712 78 846 66',null,'#fbffff45',2.8)
   path('M500 238 Q716 242 842 232',null,'#0a131c4a',3.2)
   path('M500 260 Q744 264 826 246 Q870 232 893 196',null,'#f3fbff40',2.4)
   // Bumper shoulder seam.
   path('M500 279 Q722 281 848 268 Q886 264 916 250',null,'#0a111a55',3.4)
   path('M500 291 Q730 294 862 280',null,'#f6fcff38',2.2)
   if(gt===0){
    // R-Line valance, angular black pockets and concealed exhaust.
    ref('M862 389 Q904 381 949 386 L951 401 Q906 404 865 404Z')
    path('M500 425 H670 L712 414 H900 Q929 414 948 438 L986 489 V500 H500Z',coalDiff,'#0d1219',4)
    path('M500 432 H664 L714 422 H906 L945 467 L921 474 H762 L698 449 H500Z','#12171a','#37434c',3)
    path('M703 441 L747 425 H907 L936 468 H762Z','#080e13',aluminum(420,51),5)
    path('M737 440 H902 L911 454 H773Z','#242b33')
    for(const x of [549,611,673])path('M'+x+' 455 l9 0 6 39 -19 0Z','#0a0f15','#303940',2)
   }else if(gt===1){
    // GTI: dark smoked reflector, black diffuser, red centre accent, dual
    // round outlets and vertical strakes.
    path('M856 390 Q900 382 947 386 L951 402 Q906 405 860 405Z','#3a0c14','#1a070c',2.5)
    path('M872 391 Q906 386 940 389 L942 398 Q908 400 875 400Z','#a81820')
    path('M500 404 H826 Q898 402 942 436 L985 486 V500 H500Z',coalDiff,'#0b1117',4.5)
    path('M500 424 H808 Q868 424 912 452 L944 484 H500Z',grad(424,486,'#202832','#0a0f16','#131a22'))
    path('M500 408 H819 Q888 408 932 438',null,GOLF_ART.red,3.4)
    for(const x of [576,636,696,756]){
     path('M'+(x-7)+' 430 L'+(x+8)+' 430 L'+(x+13)+' 488 L'+(x-12)+' 488Z',grad(430,488,'#1a222c','#070b10'),'#05090d',1.8)
    }
    ellipse(827,467,51,31,'#05090e','#111820',3)
    ellipse(827,467,39,24,null,aluminum(442,49),3.6)
   }else{
    // R: quad outlet cut-outs, deeper diffuser, blue accent line.
    path('M858 389 Q902 381 948 385 L952 401 Q906 405 862 405Z','#351018','#18070c',2.5)
    path('M874 390 Q906 385 941 388 L943 397 Q908 400 876 400Z','#b21a22')
    path('M500 398 H828 Q902 396 946 432 L986 486 V500 H500Z',coalDiff,'#0a1016',4.8)
    path('M500 418 H810 Q874 418 918 448 L950 484 H500Z',grad(418,486,'#1f2731','#090e15','#121920'))
    path('M500 403 H821 Q894 402 939 434',null,GOLF_ART.sky,3.4)
    path('M500 410 H818 Q888 409 931 438',null,'#0b55b8',2)
    for(const x of [574,632,690,748]){
     path('M'+(x-6)+' 425 L'+(x+8)+' 425 L'+(x+12)+' 488 L'+(x-11)+' 488Z',grad(425,488,'#1a222c','#060a0f'),'#04080c',1.8)
    }
    for(const x of [792,868]){
     ellipse(x,467,33,27,'#05090e','#0f161e',3)
     ellipse(x,467,26,21,null,aluminum(444,46),3.1)
    }
   }
  })
  // VW roundel and centred model script.
  ellipse(500,177,4.2,4.2,'#0a1017');ellipse(500,177,1.6,1.6,'#33414d')
  badge(500,126,1.44)
  if(gt===1){
   lettering('GTI',500,194,25,'center',true)
   path('M462 205 H538',null,GOLF_ART.red,3)
   path('M470 209 H530',null,'#6d0e18',1.4)
  }else if(gt===2){
   lettering('R',500,194,28,'center',true)
   path('M486 206 H514',null,GOLF_ART.sky,3)
   path('M491 210 H509',null,'#0b3e8a',1.4)
  }else{
   lettering('GOF',500,194,21,'center',false)
  }
  // Number plate recessed in the bumper.
  pl(300,.963)
  // Small tow-eye cover on the right of the bumper.
  ellipse(912,330,11,7,'#0d131a55','#0a101699',1.4)
 }
 else if(id===0){
  // 8Y Sportback, Chinese 35 TFSI: narrow ledge under the rings, high
  // plate, wide satin-silver lower trapezoid with offset blade inlays.
  side(()=>{
   seam('M893 0 Q887 37 872 74 L854 135 L835 179 Q822 220 773 225 L500 225')
   path('M500 74 L697 76 L785 73 L897 59 L869 80 L704 96 L500 96Z','#0e151c99')
   path('M500 73 L691 72 L848 63 L967 41',null,'#e7eef357',3.2)
   recess('M499 92 L682 92 L708 123 L695 188 L661 204 L499 204Z')
   path('M500 236 H765 Q820 232 852 218 L990 209',null,'#18232a4d',4)
   path('M500 262 H781 Q872 260 908 245 L1000 239',null,'#ffffff55',3)
   if(m.tier){
    const sport=m.tier===2
    path('M499 329 H739 L805 303 L931 304 L991 423 L981 483 L882 500 H499Z',grad(300,500,'#29333c','#0c1018','#242a31'),'#121923',4)
    path('M500 345 H746 L816 323 L926 322 L976 426 L948 467 H499Z','#0c1116')
    for(let row=0;row<3;row++)for(let i=0;i<9;i++){
     const x=504+i*33+(row%2)*16
     path('M'+x+' '+(352+row*20)+' l8 0 5 8 -5 8 -8 0 -5 -8Z',null,'#3c444c',2.1)
    }
    path('M500 334 H739 L805 308 H935 L986 414',null,sport?'#1d2026':'#a1aab0',7)
    path('M880 249 L944 252 L985 393 L966 409 L932 336Z','#151a21')
    ref('M910 272 L935 278 L969 383 L952 375Z')
    if(sport)ellipse(810,446,92,47,'#080b11','#3e4854',6)
    else path('M710 424 Q719 398 748 398 H881 Q914 404 916 449 L895 486 H718Z','#080a0f')
    return
   }
   path('M499 272 H807 Q879 272 922 333 L984 441 L986 487 L499 500Z',coal,'#1f2933',4)
   path('M499 302 H804 Q835 302 858 330 L940 426 L937 437 L732 436 L679 409 H499Z','#161d25','#070c12',6)
   path('M500 312 H801 Q827 312 842 335 L912 406 H764 L705 391 H500Z',grad(312,412,'#1b222a','#333942','#121a24'))
   for(let row=0;row<3;row++)for(let i=0;i<6;i++){
    const x=501+i*59+(row%2)*25,y=318+row*23
    if(x>790+row*19)continue
    path('M'+x+' '+y+'l27 0 12 -10 10 0 -15 16 -34 0Z',aluminum(y-12,23))
   }
   path('M500 284 H798 Q842 284 869 315 L974 421 L960 449 L782 441 L717 410 L751 410 L797 424 L925 421 L850 328 Q833 305 802 305 H500Z',grad(273,447,'#3a4049','#cdd2d4','#66717b','#e3ebef','#888d90'))
   path('M499 451 H690 L764 479 H942 L993 466 V501 H499Z','#0b1015')
   path('M889 267 Q937 246 960 284 L991 408 L962 415 L932 385Z','#151a21','#262f34',4)
   ref('M929 278 L947 287 L974 390 L958 382Z')
   path('M936 291 L963 378',null,'#f34725',3)
   path('M735 411 L786 429 L927 429',null,'#e5f2f7',4)
  })
  badge(500,43,1.14)
  p([198,168,225,168,217,187,189,187],'#da1828','#e0e5e2',1.5)
  lettering(m.mark,222,178,24)
  if(m.tier)lettering('4uattro',807,178,17,'right')
  pl(108,.943)
 }else if(m.series==='E82'){
  // A separate trunk with a high roundel and deeply inset plate, broad
  // body-coloured bumper, corner reliefs and compact twin-pair diffuser.
  side(()=>{
   seam('M873 -3 Q843 24 821 57 L837 189 L819 232 Q813 259 765 263 H499',4.3)
   path('M499 22 Q725 22 884 16 L828 38 L499 47Z','#f3f5f75d')
   path('M499 99 L674 96 L735 126 L700 196 Q681 234 643 235 H499Z',grad(100,229,'#0b182882','#15232e2f','#d4e1e92b'))
   path('M499 97 H661 Q710 104 724 137',null,'#0b141cb4',4)
   path('M499 263 L783 262 Q819 257 836 232 Q830 272 792 277 L499 280Z','#12192280')
   path('M499 290 Q842 299 994 239',null,'#e2f2ff5b',4)
   path('M499 402 Q682 393 846 380 L957 325 Q948 396 909 423 L797 489 H499Z',grad(377,477,'#09121a5a','#16252d82','#18242b50'))
   ref('M804 345 Q911 338 955 314 L951 335 Q902 354 808 363Z')
   path('M946 274 L968 264 L982 381 L958 400Z','#141820','#383e43',3.5)
   path('M499 401 H674 Q709 390 750 398 L908 392 L934 431 L891 500 H499Z',coal,'#0b1319',4)
   path('M499 414 H695 L742 408 L897 404',null,'#80878e',3.5)
   path('M645 500 L673 431 Q685 405 720 408 L849 415 L866 484 L853 500Z','#090c12')
   for(let j=0;j<2;j++)path('M'+(543+62*j)+' 425l13 2 12 74 -18 0Z','#495159')
  })
  badge(500,65,1.08);pl(132,1.025)
  for(const [j,col] of ['#58bdf1','#1c4899','#d72037'].entries()){
   const x=662+9*j
   p([x+8,53,x+16,53,x+7,76,x-1,76],col)
  }
  lettering('B',695,65,29)
 }else if(id===1){
  // F20: sculpted upper tailgate and bumper-mounted number plate.
  side(()=>{
   seam('M859 -5 Q849 19 839 54 L854 143 Q847 206 798 222 Q779 229 746 229 H499',4.4)
   path('M499 31 Q741 29 881 53 L817 52 Q684 38 499 44Z','#f8ffff70')
   path('M499 167 Q669 168 844 166 L809 176 L499 177Z','#b0d5eb43')
   path('M499 225 H780 Q807 222 831 201 Q811 239 784 242 H499Z','#0e182453')
   path('M500 257 Q743 258 913 246 L987 238',null,'#eef5ff62',3.7)
   path('M499 272 H642 Q686 274 698 302 L722 366 Q732 390 797 392 L500 395Z',grad(266,395,'#060d16b5','#08162247','#ffffff16','#e3f0ff59'))
   path('M499 270 H647 Q692 269 706 314 L721 355',null,'#1a244265',4)
   ref('M767 280 Q777 303 813 304 L947 304 Q941 280 911 280Z')
   path('M787 285 L922 285 L935 295 L804 294Z','#d84121')
   path('M500 389 H794 Q844 389 857 408 L698 410 H500Z','#18202991')
   path('M500 397 H810 L841 407 H704 L677 414 H500Z','#0c1119','#24282e',1.8)
   path('M500 418 H680 L707 411 H852',null,'#f2f8ff5a',3.7)
   path('M500 446 L776 447 L900 458 Q937 478 954 500 H499Z',coal)
   path('M499 475 L768 471 L890 487 L941 500 H499Z','#070c10')
  })
  path('M765 331 L813 331 L821 366 L772 366Z',null,'#111a234b',2.7)
  badge(500,99,1.215);lettering(m.mark,702,135,23,'right')
  if(!m.tier)ellipse(210,460,42,39,'#0b0c11')
  pl(291,1)
 }else if(id===2){
  side(()=>{
   if(cla){
    seam('M921 -5 L903 36 L867 132 Q852 231 781 258 Q722 281 499 279',4)
    path('M499 18 Q766 31 946 5 L904 23 Q755 42 499 34Z','#ecf8ff68')
    path('M499 107 L666 99 L823 73 L723 105 L499 123Z','#121c2770')
    recess('M499 118 Q634 114 708 103 L679 197 Q668 227 632 229 H499Z')
    path('M499 281 Q767 292 842 233 L990 203 Q902 229 812 273 Q739 308 499 305Z','#10141c45')
    path('M499 304 Q795 318 968 230',null,'#e5f5fc6b',3.8)
    if(!m.tier){
     ref('M768 353 L925 319 L927 333 L782 365Z')
     path('M499 427 L704 425 L949 384 L995 480 V502 H499Z',coal)
     path('M499 453 H692 L913 407 L956 409 L946 442 L781 472 H499Z',rim)
     path('M788 446 L938 416 L926 435 L793 459Z','#111820')
     return
    }
    path('M919 252 L960 244 L989 390 L944 410 L928 316Z','#121822')
    for(let j=0;j<3;j++)path('M'+(935+j*5)+' '+(299+j*24)+' l36 -11 -1 10 -34 10Z','#464c58')
    ref('M761 349 L918 309 L925 323 L779 362Z')
    path('M499 374 H657 Q736 374 795 355 L932 336 L996 456 V501 H499Z',coal)
    path('M499 392 L683 391 L775 374 L926 358 L964 406 L970 463 L872 469 L713 474 L661 455 H499Z','#0a0e15')
    path('M499 388 Q684 389 764 372 L925 354',null,'#666f7a',4)
    for(const x of [528,590,652])path('M'+x+' 413 l8 -4 8 92 -11 0Z','#444b53')
    return
   }
   seam('M919 0 L904 27 L888 58 L865 153 Q840 273 785 293 Q727 314 500 314',4.7)
   path('M499 103 L741 100 L870 75 L774 111 L500 117Z','#0c111481')
   recess('M499 110 L739 103 Q722 207 673 236 Q635 252 499 251Z')
   path('M499 245 Q666 245 688 223 L730 122 Q717 239 663 253 H499Z','#d6ecf439')
   path('M500 311 Q770 313 825 247 Q805 334 757 338 L499 341Z','#0307144f')
   path('M500 342 H782 L933 314 L987 294',null,'#ecf4fc54',3.5)
   ref('M789 360 L939 341 Q947 350 932 357 L811 375Z')
   path('M961 300 Q1003 366 976 424 L968 379 L946 308Z','#1d252a')
   path('M499 442 Q697 432 769 414 L913 404 Q969 401 998 429 L1001 501 H499Z',coal)
   if(m.tier)return
   path('M500 472 L701 469 L771 458 L816 471 L708 482 H499Z',rim)
   path('M762 458 Q773 442 791 441 L944 428 L930 466 L890 481 L804 478Z','#0c131b',rim,7)
   path('M787 454 L927 441 L915 457 L883 468 L809 466Z','#070c11','#5c656e',2)
   path('M499 492 L630 486 L741 490 L761 499 H499Z','#080c12')
  })
  badge(500,cla?69:61,.89)
  lettering(m.tier?'4fantic':m.mark,cla?189:174,65,m.tier?19:23,'left',false)
  if(m.tier)lettering(m.mark,cla?777:823,61,22,'right',false)
  pl(cla?132:130,.985)
 }else if(id===3){
  side(()=>{
   if(m2){
    seam('M882 0 L866 24 L849 92 L833 176 L788 243 L499 248',4.2)
    path('M499 19 H707 L897 6 L875 20 L726 31 H499Z','#eff7ff68')
    path('M499 89 H708 L764 80 L713 107 L499 110Z','#070e1761')
    recess('M499 105 H696 L679 213 L499 218Z')
    path('M499 248 L788 243 L837 209 L997 193 L981 210 L852 225 L792 269 H499Z','#151b263a')
    path('M499 269 H794 L854 226 L989 211',null,'#f0fbff60',3.2)
    path('M848 246 L967 227 L992 411 L960 473 L871 441 L828 391Z',coal,'#0c1621',4)
    path('M884 259 L955 248 L974 377 L910 362Z','#070e15')
    ref('M904 268 L939 261 L954 357 L924 355Z')
    path('M499 373 H665 L739 337 H829 L853 386 L971 448 L991 501 H499Z',coal,'#151b24',4)
    path('M499 403 H657 L694 376 H826 L859 449 L917 489 L499 502Z','#080e15')
    path('M499 385 H651 L734 348 H821 L851 391',null,'#5e6871',5)
    for(const x of [527,603,653])path('M'+x+' 419 l11 -3 10 85 -13 0Z','#323942')
    return
   }
   seam('M883 -3 L862 32 L837 171 L794 235 L499 239',4.1)
   path('M499 20 L696 19 L880 8 L856 23 L702 33 H499Z','#f2f7fa67')
   path('M499 92 H696 L770 74 L734 100 L499 111Z','#0c11195e')
   recess('M499 105 H692 L679 213 L499 219Z')
   path('M499 242 L792 238 L867 206 L994 188 L985 209 L861 229 L796 268 H499Z','#161d263d')
   path('M499 268 L794 267 L861 228 L985 207',null,'#f7fcff5e',3.5)
   path('M903 257 L969 239 L975 379 L940 368Z',coal)
   ref('M926 269 L956 262 L967 356 L949 352Z')
   path('M499 387 H659 L692 365 L799 354 L930 382 L985 495 L499 501Z',coal,'#161e27',4)
   path('M499 405 H666 L691 382 H829 L937 422 L943 488 H499Z','#0b1017')
   path('M499 396 H662 L692 375 L805 369 L931 402',null,m.tier?'#58626c':'#828b91',4)
   for(const x of [534,619])path('M'+x+' 437 l8 -2 7 67 -12 0Z','#434c56')
  })
  badge(500,51,.981)
  lettering(m.mark,m2?813:797,57,m2?29:24,'right')
  pl(120,.993)
 }else if(id===4){
  // W177 hatch. A high tailgate crease, low plate and satin lower surround.
  side(()=>{
   seam('M901 -4 Q891 35 871 72 L854 148 Q834 277 787 298 Q762 309 699 311 L499 311',4.2)
   path('M499 87 L705 92 L815 79 L702 107 H499Z','#36505d3f')
   path('M500 106 L707 105 L792 92 L697 132 L500 132Z','#11172491')
   recess('M499 124 H732 L693 218 Q676 246 643 248 H499Z')
   path('M499 241 L643 241 Q682 237 693 214 Q682 250 648 252 H499Z','#d5ebf644')
   path('M499 310 H745 Q805 305 823 269 Q808 334 745 335 H499Z','#1b22295c')
   path('M499 344 Q796 352 980 311',null,'#eaffff6b',3)
   path('M915 259 Q957 240 965 280 L991 402 L968 417 L938 353Z','#171b21')
   ref('M791 355 L928 334 L938 344 L917 354 L817 369Z')
   path('M499 419 H747 L877 397 Q954 386 993 431 L1001 503 H499Z',coal)
   path('M499 445 H692 L762 427 H917 L923 449 L731 475 H499Z','#0c1217')
   path('M499 476 H723 L760 458 L831 484 H499Z',rim)
   path('M750 447 Q760 426 791 425 L912 418 L931 432 L909 461 L855 472 L780 469Z','#151a20',rim,8)
   path('M778 447 L796 437 L905 431 L893 449 L858 456 L788 456Z','#070b10','#58616a',2)
   for(const x of [540,594,648])path('M'+x+' 431 l16 0 6 42 -19 0Z','#343b40')
  })
  badge(500,66,.957)
  lettering(m.tier?'4fantic':m.mark,165,62,m.tier?19:23,'left',false)
  pl(147,.972)
  if(m.tier)lettering(m.mark,840,62,24,'right',false)
 }else{
  // 8X clamshell boot. Only the selected Ego livery carries the contrast
  // panel and the angled A1 monogram. The plate is mounted above the bumper.
  side(()=>{
   seam('M909 -1 Q970 26 976 77 L989 181 Q984 221 937 229 Q872 234 500 234',4.6)
   path('M499 91 H761 L972 87 L983 180 Q984 213 952 224 Q937 233 840 231 H499Z',ego?grad(92,230,'#c4cdd2','#f8fafc','#ffffff','#ebeff0'):m.signature?grad(89,231,'#16191e','#0b0e12','#1a1d20','#101215'):'#131b241c')
   path('M500 86 H734 L955 69 L966 83 L740 103 H499Z','#130c11a6')
   path('M500 94 H723 L754 105 L741 123 L698 122 L681 202 L499 203Z',m.signature?grad(96,204,'#08090c','#0e1115','#171b20'):grad(96,204,'#12162386','#08223914','#e6efef28'))
   if(ego){
    path('M498 374 H755 Q867 371 983 333 L995 403 L969 493 H859 L820 421 H498Z',grad(338,478,'#fcfdfc','#e4e9ee','#f5f5f2'))
    path('M498 368 H752 Q857 368 985 327',null,'#dec185',5)
   }
   path('M500 248 H840 Q962 250 997 236',null,'#f8fffe59',3.9)
   path('M500 323 H878 Q948 317 997 296',null,'#111c2521',3.3)
   path('M499 414 H807 Q864 414 881 439 L921 501 H499Z',coal,'#17171b',5)
   path('M500 437 H800 L863 454 L881 501 H499Z','#070c10')
   ref('M796 422 Q805 443 825 443 L869 441 L856 423Z')
   path('M500 412 H813 Q859 412 884 441',null,'#1113168a',4)
  })
  if(ego){
   path('M774 228 L806 157 L824 161 L855 229 L834 229 L828 215 L799 215 L794 228Z M805 202 H822 L813 180Z','#9b241e')
   path('M827 171 L853 172 L863 195 L850 195 L845 181 L832 181Z','#9b241e')
   path('M822 188 L872 188 L875 196 L831 196Z','#9b241e')
  }else{
   if(m.signature){
    path('M151 182 H190 L181 206 H142Z','#de1120','#f3f6fc',1.5)
    lettering('S1',161,195,28)
   }else{
    lettering(m.tier===1?'S1':'A1',104,207,25);if(m.tier)lettering('4uattro',888,207,21,'right')
   }
  }
  badge(500,51,1.134);pl(109,.974)
 }
 if(m.tier&&m.brand===1&&m.series!=='E82'){
  const x=id===1?603:m2?747:689,y=id===1?123:45
  if(m.mark.startsWith('M'))for(const [i,color] of ['#43b8ee','#244b95','#db1a38'].entries()){
   p([x+i*8,y,x+7+i*8,y,x-2+i*8,y+20,x-9+i*8,y+20],color)
  }
  if(id===1)side(()=>{
   const y=417
   path('M499 '+y+' H712 L766 '+(y-13)+' H939 L998 500 H499Z',coal,'#121923',3)
   path('M505 '+(y+7)+' H717 L777 '+(y-5)+' H931',null,m.tier===2?'#596475':'#a3b2bd',4)
   ellipse(810,453,62,45,'#0b0e15')
  })
 }
 if(m.tier&&m.brand===2&&!cla){
  side(()=>{
   path('M499 416 L656 414 Q694 405 755 405 L918 397 L988 456 V500 H499Z',coal,'#191e24',5)
   path('M499 433 H704 L757 411 H912',null,m.tier===2?'#4a5159':'#bdc6cd',5)
   path('M704 474 L741 425 H910 L938 473 L901 499 H725Z','#0b1013')
   for(let i=0;i<3;i++)rect(523+i*49,442,7,55,'#505864',2)
  })
 }
 // Cover the shared centerline of the two sides where stroked paths meet.
 if(id!==6){
  const scale=g.canvas.width/1024
  g.save();g.setTransform(scale,0,0,scale,0,0);g.clearRect(508,280,8,232)
  g.drawImage(g.canvas,504*scale,280*scale,2*scale,232*scale,508,280,8,232);g.restore()
 }
 for(const x of [145,335,665,855]){
  const y=[254,255,350,307,359,295,332][id]
  ellipse(x,y,5.1,5.3,'#20252d23','#0a0e1344',1.9)
 }
}
