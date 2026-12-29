import * as T from 'three'

function fill(ctx,path,style){
 const shape=new Path2D(path)
 ctx.fillStyle=style
 ctx.fill(shape)
 return shape
}

function stroke(ctx,path,color,width){
 ctx.strokeStyle=color
 ctx.lineWidth=width
 ctx.stroke(new Path2D(path))
}

function shade(ctx,top,bottom,stops){
 const color=ctx.createLinearGradient(0,top,0,bottom)
 for(const [at,hex] of stops)color.addColorStop(at,hex)
 return color
}

function label(ctx,text,x,y,size,color,weight=650){
 ctx.fillStyle=color
 ctx.font=weight+' '+size+'px system-ui, sans-serif'
 ctx.textAlign='center'
 ctx.textBaseline='middle'
 ctx.fillText(text,x,y)
}

function plate(ctx,text,x,y,width){
 ctx.fillStyle='#11151a'
 ctx.fillRect(x-3,y-3,width+6,52)
 ctx.fillStyle=shade(ctx,y,y+46,[[0,'#fcfcf6'],[1,'#bac4ca']])
 ctx.fillRect(x,y,width,46)
 ctx.fillStyle='#274972'
 ctx.fillRect(x,y,21,46)
 label(ctx,text,x+width/2+9,y+24,26,'#161d23',720)
}

function trimBadge(ctx,x,y,tier){
 ctx.save();ctx.translate(x,y)
 const trim=shade(ctx,-10,9,[[0,'#9ca6ac'],[.42,tier===2?'#434950':'#657079'],[1,'#283039']])
 fill(ctx,'M-23 -7 Q-13 -11 12 -9 L24 -2 L13 8 L-19 5Z',trim)
 ctx.restore()
}

function headlamp(ctx,x,tier){
 ctx.save()
 ctx.translate(x,121)
 ctx.rotate((x<500?-1:1)*.11)
 ctx.scale(1,.92)
 const oval='M0 -111C59 -111 105 -62 105 0S63 111 0 111S-105 62 -105 0S-59 -111 0 -111Z'
 fill(ctx,oval,'#151a20')
 const bezel=shade(ctx,-109,102,[[0,'#e5ebed'],[.22,'#778d99'],[.55,'#252e35'],[.78,'#80909a'],[1,'#c2cacf']])
 ctx.scale(.95,.95)
 fill(ctx,oval,bezel)
 ctx.scale(.91,.91)
 const lens=ctx.createRadialGradient(-22,-39,8,5,9,117)
 lens.addColorStop(0,'#374955');lens.addColorStop(.66,'#17222d')
 lens.addColorStop(.88,'#536c83');lens.addColorStop(1,'#171e27')
 fill(ctx,oval,lens)
 stroke(ctx,'M-73 -48C-51 -88 16 -108 60 -72', 'rgba(220,242,255,.66)',7)
 stroke(ctx,'M-60 65C-27 87 34 88 65 60', 'rgba(135,171,196,.75)',8)
 const bulb=ctx.createRadialGradient(-16,-16,3,0,0,52)
 bulb.addColorStop(0,'#e6f7ff');bulb.addColorStop(.21,'#617d92')
 bulb.addColorStop(.50,'#222f3b');bulb.addColorStop(.78,'#121e28');bulb.addColorStop(1,'#536069')
 fill(ctx,'M0 -46A48 46 0 1 1 0 46A48 46 0 1 1 0 -46Z',bulb)
 ctx.lineCap='round'
 const signature=tier===2?'M-57 -52L-37 -44H40L57 -50M-54 47H54':'M-55 -47H55M-59 48H59'
 stroke(ctx,signature,'#769cb5',15)
 stroke(ctx,signature,'#edfaff',8)
 ctx.restore()
}

function meshPattern(ctx,shape,tier){
 ctx.save()
 ctx.clip(shape)
 if(tier===0){
  for(let y=160;y<441;y+=27){
   stroke(ctx,`M177 ${y}H823`,'#3b444d',9)
   stroke(ctx,`M177 ${y-4}H823`,'#616d74',2)
   for(let x=225;x<800;x+=69)stroke(ctx,`M${x} ${y}v24`,'#171c21',4)
  }
 }else{
  ctx.lineWidth=3.3
  ctx.strokeStyle=tier===2?'#39404a':'#4e565c'
  for(let y=137,row=0;y<451;y+=19,row++)for(let x=165+row%2*16;x<846;x+=32){
   const cell=new Path2D()
   cell.moveTo(x-15,y);cell.lineTo(x-8,y-9);cell.lineTo(x+8,y-9)
   cell.lineTo(x+15,y);cell.lineTo(x+8,y+9);cell.lineTo(x-8,y+9);cell.closePath()
   ctx.stroke(cell)
  }
 }
 ctx.restore()
}

function front(ctx,spec,tier){
 const grille=tier===2
  ?'M181 252Q187 226 255 172Q270 161 319 160H681Q730 161 745 172Q813 226 819 252L794 391Q790 431 721 458H279Q210 431 206 391Z'
  :'M185 261Q187 227 252 174Q268 160 309 158H691Q731 160 748 174Q813 227 815 261L787 407Q780 440 731 453H269Q220 440 213 407Z'
 fill(ctx,grille,shade(ctx,158,454,[[0,tier?'#697781':'#c4ced2'],[.25,'#444f57'],[.66,tier?'#192229':'#9eabb2'],[1,'#4d5b65']]))
 ctx.save()
 ctx.translate(500,307);ctx.scale(.949,.944);ctx.translate(-500,-307)
 const intake=fill(ctx,grille,shade(ctx,145,453,[[0,'#101720'],[.58,'#0c1118'],[1,'#1b232a']]))
 meshPattern(ctx,intake,tier)
 ctx.restore()
 if(!tier){
  // The painted bumper crosses the opening on the C.
  ctx.save()
  ctx.globalCompositeOperation='destination-out'
  fill(ctx,'M198 252Q500 269 802 252L788 347Q500 357 212 347Z','#fff')
  ctx.restore()
  stroke(ctx,'M200 253Q500 268 800 253','rgba(0,0,0,.58)',5)
 }else{
  fill(ctx,'M215 268Q500 278 785 268L774 337Q500 346 226 337Z',shade(ctx,265,341,[[0,'#454f59'],[.13,'#232b34'],[1,'#12181d']]))
  if(tier===1)label(ctx,'S',675,206,39,'#e83f40',860)
  if(tier===2){
   fill(ctx,'M605 181H713L705 218H597Z','#202630')
   fill(ctx,'M605 181H628L620 218H597Z','#d03037')
   label(ctx,'JCW',664,201,22,'#f5f4ef',860)
  }
 }
 plate(ctx,spec.plate,365,281,270)
 for(const right of [false,true]){
  ctx.save()
  if(right){ctx.translate(1000,0);ctx.scale(-1,1)}
  if(tier){
   fill(ctx,'M55 387Q105 372 184 381L213 447H81Z',shade(ctx,375,445,[[0,'#53606b'],[.14,'#12171d'],[1,'#080d10']]))
   stroke(ctx,'M81 399L178 396',tier===2?'#c42930':'#555e67',8)
   stroke(ctx,'M98 432L192 427','#333e48',4)
  }
  stroke(ctx,'M14 279Q95 286 186 278','rgba(22,28,33,.63)',3.5)
  ctx.restore()
 }
 fill(ctx,'M60 468Q220 452 320 462H680Q780 452 940 468L923 492H77Z',shade(ctx,454,498,[[0,'#48515a'],[.43,'#151c22'],[1,'#111417']]))
 headlamp(ctx,165,tier)
 headlamp(ctx,835,tier)
 trimBadge(ctx,500,104,tier)
}

function tailLamp(ctx,brake){
 const outline='M161 33Q170 23 183 30L245 89Q254 97 252 114L247 142L164 238Q146 249 127 226Q109 201 107 156Q108 102 126 64Q139 43 161 33Z'
 fill(ctx,outline,'#121820')
 ctx.save()
 ctx.translate(175,139);ctx.scale(.91,.91);ctx.translate(-175,-139)
 const lens=fill(ctx,outline,shade(ctx,26,242,[[0,'#fd6170'],[.12,'#a12339'],[.53,'#4b0f1d'],[.76,'#861c2e'],[1,'#370a12']]))
 ctx.clip(lens)
 fill(ctx,'M116 109L239 121L128 127ZM137 215L230 139L147 238Z','#b91b35')
 stroke(ctx,'M116 145Q122 76 165 39','rgba(255,188,191,.74)',5)
 stroke(ctx,'M137 227Q153 242 170 223L247 134','rgba(230,48,66,.70)',7)
 ctx.lineCap='butt'
 const led=brake?'#fff0ce':'#ff6269',edge=brake?'#ff3024':'#c4293b'
 for(const [x,y,dx,dy] of [[139,62,12,11],[133,100,17,0],[133,128,17,0],[131,213,11,-12]]){
  const count=dy?5:6
  for(let i=0;i<count;i++){
   const a=x+i*dx,b=y+i*dy
   stroke(ctx,`M${a} ${b}l${dx*.71} ${dy*.71}`,edge,15)
   stroke(ctx,`M${a} ${b}l${dx*.71} ${dy*.71}`,led,brake?9:7)
  }
 }
 ctx.restore()
}

function rear(ctx,spec,tier,brake){
 const band='M219 88Q500 101 781 88L788 146Q500 162 212 146Z'
 fill(ctx,band,shade(ctx,92,153,[[0,'#657580'],[.13,'#262f38'],[.62,'#161c21'],[1,'#090f13']]))
 stroke(ctx,'M232 102Q500 112 768 102','#62737e',3)
 const word='CHOPER'
 for(let i=0;i<word.length;i++)label(ctx,word.charAt(i),414+i*32,125,26,'#abb5bd',680)
 if(tier)label(ctx,tier===2?'JCW':'S',635,125,tier===2?21:29,'#f0474d',820)

 stroke(ctx,'M142 210Q154 247 228 273Q293 295 391 300H609Q707 295 772 273Q846 247 858 210','rgba(16,20,24,.80)',5)
 stroke(ctx,'M150 219Q173 248 230 268Q299 289 391 294H609Q701 289 770 268Q827 248 850 219','rgba(240,246,248,.25)',2.8)
 fill(ctx,'M357 161H643L655 225H345Z','rgba(20,25,29,.52)')
 plate(ctx,spec.plate,365,169,270)
 trimBadge(ctx,500,48,tier)
 tailLamp(ctx,brake)
 ctx.save();ctx.translate(1000,0);ctx.scale(-1,1);tailLamp(ctx,brake);ctx.restore()

 const valance=tier===2
  ?'M28 465Q134 453 171 441L232 375Q257 363 304 365L359 367L391 387L421 365H579L609 387L641 367L696 365Q743 363 768 375L829 441Q866 453 972 465L944 495H56Z'
  :'M44 456Q145 449 195 432Q235 390 286 385L714 385Q765 390 805 432Q855 449 956 456L940 492H60Z'
 fill(ctx,valance,shade(ctx,363,500,[[0,'#5d6873'],[.16,'#272e37'],[.57,'#141922'],[1,'#0b0f13']]))
 if(tier)for(const x of (tier===2?[293,392,608,707]:[317,683])){
  fill(ctx,`M${x-7} 406h14l9 68h-30Z`,'#0c1014')
  stroke(ctx,`M${x+3} 410l7 59`,'#475360',3)
 }
 for(const x of [102,898]){
  fill(ctx,`M${x-9} 362q9 -8 18 0l1 75q-10 7 -20 0Z`,'#371012')
  stroke(ctx,`M${x} 367v65`,tier===2?'#ce2a30':'#a92d33',8)
 }
}

export function miniFascia(spec,tier,back,brake,pixels){
 const canvas=document.createElement('canvas')
 canvas.width=pixels;canvas.height=pixels/2
 const ctx=canvas.getContext('2d')
 ctx.scale(pixels/1000,pixels/1000)
 ctx.lineJoin='round'
 if(back)rear(ctx,spec,tier,brake)
 else front(ctx,spec,tier)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=4
 return texture
}

export function miniRoofTexture(){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=128
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#bc1828';ctx.fillRect(0,0,256,128)
 for(let row=0;row<6;row++)for(let col=0;col<10;col++){
  ctx.fillStyle=(row+col)%2?'#191d25':'#f2efdf'
  ctx.fillRect(48+16*col,16+16*row,16,16)
 }
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 return texture
}
