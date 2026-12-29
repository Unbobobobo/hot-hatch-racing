import {rallyNumber} from './fleet.js'
import {focusFlank,focusTop,focusFace} from './ford-art.js'
import {civicFlank,civicTop,civicFace} from './civic-art.js'
import * as T from 'three'
import {GOLF_ART,drawTrimDisc} from './golf-art.js'

// Paint is projected in the car's own coordinate system. Both flanks have
// their own atlas tile so the lettering reads left to right on either side.
// Each design uses one texture, shared between all cars of the same model.
const GRAPHITE='#12171b',SILVER='#b8c3ca',TEAL='#008982'
const WHITE='#f6f6f2', INK='#101723', RED='#e01826', BLUE='#163268', ICE='#269dea'
const atlasKeys=['rally','clubsport','safety','power','track','ego','golf','civic','focus']
function artwork(id,mark) {
 const cv=document.createElement('canvas');cv.width=1536;cv.height=1024
 const c=cv.getContext('2d')
 function poly(fill,...p){
  c.beginPath();c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath();c.fillStyle=fill;c.fill()
 }
 function strip(fill,x0,z0,x1,z1,h){
  poly(fill,x0,z0,x1,z1,x1,z1+h,x0,z0+h)
 }
 function rect(fill,x,y,w,h){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function type(text,fill,x,y,w,h,lean=.13,font='Arial Black, Helvetica Neue, Arial, sans-serif'){
  c.save();c.translate(x,y);c.fillStyle=fill
  c.font='900 144px '+font;c.textAlign='center';c.textBaseline='alphabetic'
  const m=c.measureText(text),a=m.actualBoundingBoxAscent||108,d=m.actualBoundingBoxDescent||0
  c.transform(w/m.width,0,-h*lean/(a+d),h/(a+d),0,0)
  c.fillText(text,0,(a-d)/2);c.restore()
 }
 function clip(x,y,w,h){
  c.save();c.beginPath();c.rect(x+1,y+1,w-2,h-2);c.clip()
 }
 function chinese(fill,x,y,w,h){
  const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
  type('飞奔人生',fill,x,y,w*.96,h,.242,font)
 }
 function power(x,y,w,h){
  for(const [k,col] of [ICE,BLUE,RED].entries()){
   const a=x-w*.5+w*.065*k
   poly(col,a,y+h*.5,a+w*.061,y+h*.5,a+w*.121,y-h*.5,a+w*.06,y-h*.5)
  }
  type('B',WHITE,x-w*.169,y,w*.175,h,.248)
  type('POWER',WHITE,x+w*.225,y+.006,w*.539,h*.776,.147)
 }
 function number(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  poly(INK,-.218,-.197,.227,-.197,.197,.199,-.248,.199)
  poly(WHITE,-.211,-.145,.215,-.145,.19,.19,-.237,.19)
  type('RALLY   /   BAYANBULAK',WHITE,.003,-.172,.349,.026,.102)
  type('20','#0b1017',-.022,.019,.356,.236,.13)
  c.restore()
 }
 function official(x,y,w,h,base=WHITE){
  type('SAFETY CAR',base,x,y,w,h,.142)
 }
 function flag(x,y,size,fill){
  for(let j=0;j<3;j++)for(let i=0;i<6;i++)if((i+j)%2===0){
   const u=x+(i-j*.22)*size,v=y+j*size
   poly(fill,u,v,u+size,v,u+size*.78,v+size,u-size*.22,v+size)
  }
 }
 // The second projection flips the physical position of the design, while
 // the pen used for all text remains in reading order.
 for(const side of [1,-1]){
  const row=side>0?0:300
  clip(0,row,1120,300)
  c.translate(560,row+298);c.scale(233.333,233.333)
  c.save();c.scale(side,-1)
  if(id===8)focusFlank(c,side)
  if(id===7)civicFlank(c,side)
  if(id===0){
   // Rally white, a torn red sweep rising over the rear axle, and a dark
   // narrow companion stripe pointing towards the door number.
   poly('#c41020',-2.48,.125,-2.48,1.51,-1.74,1.43,-1.13,.773,.06,.274,1.75,.195,1.85,.105)
   poly('#f02724',-2.44,.26,-2.44,1.4,-1.96,1.53,-1.193,.717,-.57,.43,-1.242,.549)
   poly(INK,-2.44,.153,-2.44,.675,-1.085,.441,-.167,.246,1.283,.155)
   poly('#bd101a',-1.033,.206,-.21,.257,2.358,.353,2.458,.122)
   poly(RED,1.96,.23,2.43,.202,2.43,.83,1.6,.715,1.329,.683,1.78,.51)
   poly('#971921',-.984,.775,-1.415,1.183,-1.351,1.165,-.87,.777)
   poly(RED,-1.23,.982,-1.118,1.034,-.945,.918,-.333,.732,-.884,.79)
   strip(RED,-1.51,1.038,-.345,.703,.022)
   strip(INK,-1.192,.836,-.594,.701,.014)
   for(let k=0;k<5;k++)strip(WHITE,-1.74+.17*k,.713-k*.042,-1.64+.17*k,.669-k*.042,.014)
   poly(RED,.94,.722,1.93,.755,1.98,.927,1.042,.792)
   strip(INK,1.056,.716,1.92,.743,.019)
   for(let k=0;k<3;k++)poly('#e11621',-.153+k*.111,.288,-.009+k*.111,.365,.051+k*.111,.365,-.065+k*.111,.288)
  }else if(id===1){
   // Three parallel ribbons, pulled up onto the rear quarter panel.
   const cols=[RED,'#182e5a','#137bce']
   for(let j=0;j<3;j++){
    const a=j*.103
    poly(cols[j],-2.6,.54+a*1.7,-1.71,.77+a*1.7,-.37,.229+a,.52,.18+a*.77,1.28,.128+a*.52,2.5,.42+a*1.65,2.5,.547+a*1.65,1.284,.179+a*.52,.527,.251+a*.77,-.362,.325+a,-1.71,.932+a*1.7,-2.6,.7+a*1.7)
   }
   poly('#183061',-2.25,.179,-2.25,.5,-1.705,.632,-1.102,.373,-.671,.215)
   poly('#167fc2',-.36,.888,-.486,.895,-1.37,1.323,-1.205,1.4)
   for(let k=0;k<5;k++)strip('#152852',-.799+k*.091,.267,-.769+k*.091,.306,.018)
   flag(1.168,.758,.043,BLUE)
  }else if(id===3){
   // Satin graphite and a tricolour ribbon. Broken diagonal slashes reveal
   // the base coat instead of filling in the negative space between them.
   poly('#263345',-2.4,.171,-2.4,1.153,-1.344,.938,-.207,.321,1.02,.197)
   poly('#11141b',-2.41,.193,-2.41,.824,-1.568,.591,-.43,.238)
   for(const [i,ink] of [ICE,'#234194',RED].entries()){
    const a=-1.764+i*.238,b=-.636+i*.202
    poly(ink,a,1.286,a+.21,1.286,b+.175,.344,b,.344)
    poly(ink,b,.344,b+.175,.344,.114+i*.209,.177,-.098+i*.219,.177)
    poly(ink,1.129+i*.21,.232,1.235+i*.21,.232,2.6,.504+i*.159,2.6,.633+i*.16)
   }
   strip('#c4cdd9',-.29,.208,.966,.199,.011)
   strip('#697683',-.347,.233,1.123,.221,.009)
   flag(1.046,.746,.045,'#808795')
  }else if(id===4){
   // The turquoise wave rises over the rear arch and thins at the nose.
   // Project only on metal, leaving the silver door and shoulder unbroken.
   const sweep=(col,top,bottom)=>{
    c.beginPath();c.moveTo(-2.45,top+.34)
    c.bezierCurveTo(-2.11,top+.38,-1.84,top+.51,-1.49,top+.49)
    c.bezierCurveTo(-.99,top+.47,-.84,top+.16,-.33,top+.076)
    c.bezierCurveTo(.27,top-.011,1.09,top-.008,1.62,top+.026)
    c.lineTo(1.66,bottom-.016);c.lineTo(.16,bottom)
    c.bezierCurveTo(-.86,bottom+.025,-1.22,bottom+.19,-1.71,bottom+.157)
    c.lineTo(-2.45,bottom+.087);c.closePath();c.fillStyle=col;c.fill()
   }
   sweep(GRAPHITE,.347,.084)
   sweep('#e1e9e9',.326,.166)
   const teal=c.createLinearGradient(-1.7,.62,.73,.21)
   teal.addColorStop(0,'#00625f');teal.addColorStop(.5,TEAL);teal.addColorStop(1,'#00a69a')
   sweep(teal,.316,.185)
   sweep(GRAPHITE,.197,.072)
   strip('#444e55',-.95,.166,1.06,.147,.018)
   poly(GRAPHITE,1.69,.11,2.49,.11,2.49,.252,2.03,.234)
  }else if(id===2){
   // A laurel of three-pointed sparks over the rear wheel. The white
   // strokes on the rocker panel pick up the chevrons on the trunk.
   poly('#8b9ca6',-2.52,.071,-2.44,1.44,-1.142,.768,.63,.238,1.334,.174)
   poly('#364449',-2.45,.134,-2.47,.561,-.876,.306,-.057,.211,1.632,.156)
   strip('#c5dcdb',-1.073,.226,1.077,.222,.012)
   strip(WHITE,-1.176,.26,.965,.247,.021)
   for(let j=0;j<6;j++)for(let k=0;k<5;k++){
    const x=-2.024+j*.233+k*.062,y=.358+k*.183+j*.026,r=.065+.014*Math.cos(k-j)
    if(x>-.78&&y<.91)continue
    for(let arm=0;arm<3;arm++){
     const t=arm*2*Math.PI/3
     poly(j%2?'#9bb7b3':'#638c84',x-r*.22*Math.cos(t),y+r*.22*Math.sin(t),x+r*Math.sin(t),y+r*Math.cos(t),x+r*.22*Math.cos(t),y-r*.22*Math.sin(t))
    }
   }
  }else if(id===6){
   // Volkswagen Motorsport: deep navy lower wedge with royal and sky sweep
   // bands, a checkered flag strip, front-wing slashes and hexagonal crest.
   const edge=[[-2.26,.885],[-1.92,.945],[-1.48,.855],[-.92,.725],[-.32,.59],[.32,.495],[.96,.43],[1.52,.39],[2.12,.35]]
   const topY=x=>{
    let i=1
    while(i<edge.length-1&&x>edge[i][0])i++
    const a=edge[i-1],b=edge[i],t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])))
    return a[1]+(b[1]-a[1])*t
   }
   const N=72,x0=-2.32,x1=2.18
   c.beginPath();c.moveTo(x0,.07);c.lineTo(x1,.07);c.lineTo(x1,topY(x1))
   for(let i=0;i<=N;i++){const x=x1+(x0-x1)*i/N;c.lineTo(x,topY(x))}
   c.closePath();c.fillStyle=GOLF_ART.navy;c.fill()
   const band=(o0,o1,fill)=>{
    c.beginPath()
    for(let i=0;i<=N;i++){const x=x0+(x1-x0)*i/N;const y=topY(x)-o0;i?c.lineTo(x,y):c.moveTo(x,y)}
    for(let i=N;i>=0;i--){const x=x0+(x1-x0)*i/N;c.lineTo(x,topY(x)-o1)}
    c.closePath();c.fillStyle=fill;c.fill()
   }
   band(.030,.096,GOLF_ART.blue)
   band(.110,.142,GOLF_ART.sky)
   band(.158,.170,GOLF_ART.ice)
   // Checkered flag on the rear haunch above the rocker.
   for(let i=0;i<9;i++)for(let j=0;j<2;j++)if((i+j)%2===0){
    const xx=-2.17+i*.052,yy=.175+j*.05
    poly('#e6f6ff',xx,yy,xx+.05,yy,xx+.05,yy+.048,xx,yy+.048)
   }
   for(let i=0;i<3;i++){
    const xx=-2.09+i*.145
    poly(i===1?GOLF_ART.sky:'#e6f6ff',xx,.29,xx+.045,.29,xx+.10,.07,xx+.055,.07)
   }
   // Forward-leaning speed slashes on the front wing.
   poly(GOLF_ART.blue,1.26,.45,1.37,.45,1.67,.87,1.56,.87)
   poly(GOLF_ART.sky,1.40,.45,1.46,.45,1.76,.87,1.70,.87)
   poly('#f4fbff',1.50,.45,1.53,.45,1.83,.87,1.80,.87)
   // Swept slashes climbing the thick C-pillar towards the roof spoiler.
   poly(GOLF_ART.blue,-1.18,.955,-1.07,.955,-1.33,1.39,-1.44,1.39)
   poly(GOLF_ART.sky,-1.30,.955,-1.24,.955,-1.50,1.39,-1.56,1.39)
   poly('#f4fbff',-1.39,.955,-1.355,.955,-1.615,1.39,-1.65,1.39)
   // Motorsport blue rocker strip with a pale upper edge.
   strip(GOLF_ART.blue,x0,.115,x1,.115,.036)
   strip(GOLF_ART.sky,x0,.158,x1,.158,.012)
  }
  c.restore()
  if(id===0){
   number(.529*side,-.539,1.046)
   chinese(INK,-.263*side,-.582,.938,.154)
   type('SPRINT   /   RALLY TEAM',INK,-.263*side,-.45,.659,.039)
   type('SPORT',WHITE,.44*side,-.226,.27,.036)
   type('20',WHITE,-1.461*side,-.872,.193,.118)
   flag(.823*side,-.698,.03,INK)
  }else if(id===1){
   type(mark,INK,.278*side,-.578,.579,.179,.176)
   type('B PERFORMANCE','#1b375c',.346*side,-.441,.693,.047,.139)
  }else if(id===3){
   power(.283*side,-.55,1.113,.179)
   type('B PERFORMANCE',WHITE,.344*side,-.388,.743,.043,.1)
  }else if(id===4){
   type('4fantic','#e5eeed',.695*side,-.192,.292,.041,.16)
  }else if(id===2){
   official(.097*side,-.553,1.478,.161)
   type('P1',WHITE,.526*side,-.708,.211,.082,.143)
   type('MOTORSPORT',WHITE,.085*side,-.357,.699,.048)
  }else if(id===6){
   // Crest on the front door and readable lettering on both flanks.
   c.beginPath();c.arc(.48*side,-.735,.158,0,Math.PI*2);c.fillStyle='#f4fbff';c.fill()
   c.beginPath();c.arc(.48*side,-.735,.158,0,Math.PI*2);c.lineWidth=.012;c.strokeStyle=GOLF_ART.sky;c.stroke()
   drawTrimDisc(c,.48*side,-.735,.142,{bg:GOLF_ART.navy,field:GOLF_ART.blue,mono:'#f4fbff'})
   type('MOTORSPORT',WHITE,.04*side,-.292,1.12,.108,.165)
   type(String(mark||'GOF').toUpperCase(),'#08215a',-.48*side,-.742,.33,.112,.2)
   type('TAICONG',GOLF_ART.blue,.48*side,-.905,.37,.032,.14)
  }
  c.restore()
 }
 // Horizontal body panels, drawn as viewed from above, nose pointing up.
 clip(0,600,1120,424)
 c.setTransform(0,212,-233.333,0,560,812)
 if(id===8)focusTop(c)
 if(id===7)civicTop(c)
 const hood=[-1.628,-1.554,-1.731,-1.664,-1.628,-1.628,-1.34][id]
 if(id===0){
  for(const s of [-1,1]){
   c.save();c.scale(s,1)
   poly(RED,.771,-2.5,1.09,-2.5,1.09,-1.047,.435,-1.138)
   poly(INK,.784,-2.383,.524,-1.191,.479,-1.157,.711,-2.316)
   poly(RED,.52,-2.43,.562,-2.421,.439,-1.814)
   c.restore()
  }
  c.save();c.translate(0,hood);c.rotate(Math.PI)
  chinese(INK,0,0,1.029,.261)
  type('20  /  RALLY TEAM',RED,0,.232,.651,.069)
  c.restore()
  rect(RED,-1,.823,2,1.7)
  type('20',WHITE,.026,1.249,.344,.183,.124)
  strip(INK,-.84,1.465,.84,1.465,.039)
 }else if(id===1){
  for(const [j,col] of [RED,'#172f67','#187ecd'].entries()){
   const x=-.485+.115*j
   poly(col,x,-2.6,x+.113,-2.6,x+.415,2.6,x+.302,2.6)
  }
  type(mark,BLUE,.329,.619,.451,.193,.139)
  flag(.217,1.079,.048,BLUE)
 }else if(id===3){
  for(const [j,col] of [ICE,'#253f92',RED].entries()){
   const x=.117+.109*j
   poly(col,x-.657,-2.45,x-.532,-2.45,x+.606,-.667,x+.47,-.667)
   poly(col,x-.968,-.408,x-.871,-.408,x+.048,.951,x-.062,.951)
   poly(col,x-.026,1.283,x+.068,1.283,x+.326,2.49,x+.208,2.49)
  }
  c.save();c.translate(.005,-1.61);c.rotate(Math.PI);power(-.344,0,.542,.116);c.restore()
  power(-.121,1.816,.812,.127)
 }else if(id===4){
  // A single offset bonnet stripe, two black rails and fine silver gaps.
  const stripe=(center,from,to,span)=>{
   for(const [x,w,col] of [[-.134,.268,GRAPHITE],[-.099,.209,'#dbe2e4'],[-.088,.183,TEAL],[.064,.02,'#00635f']]){
    poly(col,center+x,from,center+x+w,from,center+span+x+w,to,center+span+x,to)
   }
  }
  stripe(-.302,-2.41,-.89,-.044)
  stripe(-.344,-.47,1.38,.036)
  for(const s of [-1,1]){
   c.save();c.scale(s,1)
   poly(GRAPHITE,.545,.03,.783,.03,.79,1.52,.508,1.52)
   c.restore()
  }
 }else if(id===2){
  c.save();c.translate(0,hood);c.rotate(Math.PI)
  type('P1',WHITE,0,-.104,.368,.187,.184)
  official(0,.123,1.043,.14)
  c.restore()
  for(const s of [-1,1]){
   c.save();c.scale(s,1)
   poly('#a1afb7',.478,-1.119,.776,-2.465,.919,-2.465,.745,-1.12)
   strip(WHITE,.5,-1.17,.811,-2.46,.037);c.restore()
  }
  strip(SILVER,-.9,1.87,.9,1.87,.045)
  strip('#3a7369',-.9,1.933,.9,1.933,.017)
 }else if(id===6){
  // Navy roof panel carrying the white Motorsport wordmark, VW crest and
  // sky-blue rails; bonnet has twin navy/royal/sky stripes and checkered wings.
  rect(GOLF_ART.navy,-.74,-.315,1.48,1.9)
  rect(GOLF_ART.blue,-.63,-.315,.075,1.9);rect(GOLF_ART.blue,.555,-.315,.075,1.9)
  rect(GOLF_ART.sky,-.52,-.315,.04,1.9);rect(GOLF_ART.sky,.48,-.315,.04,1.9)
  rect(GOLF_ART.ice,-.74,-.315,1.48,.032);rect(GOLF_ART.ice,-.74,1.555,1.48,.03)
  strip(GOLF_ART.sky,-.74,.03,0.74,.03,.024)
  strip(GOLF_ART.sky,-.74,1.06,0.74,1.06,.024)
  type('MOTORSPORT',WHITE,0,.15,1.05,.15,.172)
  type('TAICONG',GOLF_ART.ice,0,.42,.56,.052,.14)
  c.beginPath();c.arc(0,.722,.15,0,Math.PI*2);c.fillStyle='#f4fbff';c.fill()
  c.beginPath();c.arc(0,.722,.15,0,Math.PI*2);c.lineWidth=.012;c.strokeStyle=GOLF_ART.sky;c.stroke()
  drawTrimDisc(c,0,.722,.134,{bg:GOLF_ART.navy,field:GOLF_ART.blue,mono:'#f4fbff'})
  // Bonnet twin stripes, a pinstripe halo and the nose crest.
  rect(GOLF_ART.navy,-.148,-2.18,.296,1.21)
  rect(GOLF_ART.blue,-.228,-2.18,.035,1.21);rect(GOLF_ART.blue,.193,-2.18,.035,1.21)
  rect(GOLF_ART.sky,-.266,-2.18,.036,1.21);rect(GOLF_ART.sky,.23,-2.18,.036,1.21)
  strip(GOLF_ART.ice,-.266,-1.98,.266,-1.98,.018)
  for(const s of [-1,1]){
   for(let i=0;i<7;i++)for(let j=0;j<2;j++){
    const xx=s*(.495+i*.047),yy=-1.83+j*.045
    if((i+j)%2===0)rect(GOLF_ART.blue,Math.min(xx,xx+s*.044),yy,.044,.043)
   }
   rect(GOLF_ART.sky,s*.475-.012,-2.04,.024,1.0)
  }
  drawTrimDisc(c,0,-1.30,.128,{bg:'#f4fbff',field:GOLF_ART.blue,mono:'#f6fcff'})
  // Small sky/royal bar linking the bonnet stripes to the windscreen.
  for(const s of [-1,1])rect(GOLF_ART.blue,s*.36-.03,-1.16,.06,.18)
 }
 c.restore()
 // Back and front faces, including the visible painted areas around the
 // factory badge and lights. Those separate detail layers remain intact.
 for(const rear of [true,false]){
  const y=rear?0:248
  clip(1120,y,416,248)
  c.setTransform(204,0,0,-204,1328,y+243)
  if(id===8)focusFace(c,rear)
  if(id===7)civicFace(c,rear)
  const badge=(fn)=>{c.save();c.scale(1,-1);fn();c.restore()}
  if(id===0){
   for(const s of [-1,1]){
    c.save();c.scale(s,1)
    poly(RED,.547,1.35,1.35,1.24,1.35,.115,.782,.118,.641,.449,.447,.676)
    poly('#ba1121',.289,1.23,1.26,1.21,1.34,.85,.491,.898)
    poly(INK,.684,.601,1.26,.491,1.31,.121,.85,.249)
    strip(RED,.398,.834,.804,1.24,.039)
    c.restore()
   }
   if(rear){
    badge(()=>{chinese(INK,0,-.617,.604,.056);type('20',WHITE,.601,-.664,.145,.078)})
   }
  }else if(id===1){
   for(const [j,col] of [RED,'#172f67','#187ecd'].entries()){
    const x=rear?-.208+j*.115:.506-j*.115
    poly(col,x,1.37,x+.111,1.37,x+.157,.084,x+.044,.084)
   }
  }else if(id===3){
   for(const [j,col] of [ICE,'#253f92',RED].entries()){
    const x=rear?.299+j*.109:.451-j*.118
    poly(col,x,1.27,x+.11,1.27,x+.347,.117,x+.234,.117)
   }
   if(rear)badge(()=>power(-.169,-.506,.613,.081))
  }else if(id===4){
   for(const f of [-1,1]){
    c.save();c.scale(f,1)
    if(rear){
     poly(GRAPHITE,.394,.268,.757,.407,1.04,.76,1.04,.08,.56,.08)
     poly(TEAL,.423,.287,.753,.385,1.05,.713,1.05,.515,.797,.32,.49,.244)
     strip(TEAL,0,.225,.505,.253,.022)
    }else{
     poly(GRAPHITE,.405,.106,1.07,.09,1.07,.329,.706,.219)
     strip(TEAL,.45,.171,.88,.213,.017)
    }
    c.restore()
   }
  }else if(id===2){
   for(const f of [-1,1]){
    c.save();c.scale(f,1)
    poly(SILVER,.423,.342,.744,.284,1.111,.281,1.083,.558,.824,.412)
    c.restore()
   }
   if(rear){
    badge(()=>official(0,-.562,.891,.079))
    for(let i=0;i<4;i++)for(const s of [-1,1]){
     c.save();c.scale(s,1)
     const x=i*.18
     poly('#cad4d6',x,.341,x+.089,.341,x+.194,.41,x+.106,.41)
     c.restore()
    }
   }
  }else if(id===6){
   // Centre spine on both fascias, with angled navy panels at the corners so
   // the livery wraps continuously from the flanks over the bumpers.
   if(rear){
    rect(GOLF_ART.navy,-.245,.14,.49,1.02)
    rect(GOLF_ART.blue,-.282,.14,.037,1.02);rect(GOLF_ART.blue,.245,.14,.037,1.02)
    rect(GOLF_ART.sky,-.318,.14,.036,1.02);rect(GOLF_ART.sky,.282,.14,.036,1.02)
    for(const s of [-1,1]){
     c.save();c.scale(s,1)
     poly(GOLF_ART.blue,.44,.50,.64,.50,.95,.78,1.0,.96,.73,.96,.51,.70)
     poly(GOLF_ART.sky,.45,.52,.50,.52,.74,.82,.69,.82)
     poly(GOLF_ART.ice,.74,.965,1.0,.965,1.0,1.02,.8,1.02)
     c.restore()
    }
   }else{
    rect(GOLF_ART.navy,-.245,.12,.49,1.04)
    rect(GOLF_ART.blue,-.282,.12,.037,1.04);rect(GOLF_ART.blue,.245,.12,.037,1.04)
    rect(GOLF_ART.sky,-.318,.12,.036,1.04);rect(GOLF_ART.sky,.282,.12,.036,1.04)
    for(const s of [-1,1]){
     c.save();c.scale(s,1)
     poly(GOLF_ART.blue,.45,.24,.64,.24,.95,.47,1.0,.64,.74,.64,.51,.42)
     poly(GOLF_ART.sky,.46,.255,.52,.258,.76,.48,.71,.48)
     poly(GOLF_ART.ice,.75,.645,1.0,.645,1.0,.69,.81,.69)
     c.restore()
    }
   }
  }
  c.restore()
 }
 // A separate reserved tile for the upper rear windscreen.
 clip(1120,519,416,100)
 c.setTransform(300,0,0,300,1328,570)
 if(id===8){
  rect('#101417',-.71,-.15,1.42,.3);type(rallyNumber,'#f39b19',-.426,0,.24,.201);type('RALLY SPORT',WHITE,.14,0,.746,.112,.16)
 }else if(id===7){
  rect('#0e141b',-.71,-.15,1.42,.3);type('SIBIK  TC',WHITE,-.085,0,.68,.113);type('R',RED,.344,0,.153,.133,.21)
 }else if(id===0){
  rect('#be111c',-.71,-.15,1.42,.3)
  chinese(WHITE,0,0,1.04,.177)
 }else if(id===2){
  rect('#062d2b',-.71,-.15,1.42,.3)
  official(0,0,1.123,.144)
 }else if(id===3){
  rect('#151b23',-.71,-.15,1.42,.3);power(0,0,1.013,.161)
 }else if(id===6){
  rect(GOLF_ART.navy,-.72,-.17,1.44,.34)
  rect(GOLF_ART.blue,-.72,-.17,1.44,.04)
  rect(GOLF_ART.sky,-.72,.13,1.44,.04)
  type('GOF MOTORSPORT',WHITE,0,.002,1.17,.104,.12)
 }
 c.restore()
 // Reserved tile for the front windscreen sun strip on the Golf edition.
 clip(1120,634,416,84)
 c.save()
 c.setTransform(1,0,0,1,1328,676)
 if(id===8){
  rect('#101417',-208,-42,416,84)
  type(rallyNumber,'#ffae2d',0,0,91,58,.16)
 }else if(id===7){
  rect('#0c1117',-208,-42,416,84);rect(RED,-208,-42,416,7);type('SIBIK   TC',WHITE,-18,0,249,40,.12);type('R',RED,136,0,50,47,.19)
 }else{
 rect(GOLF_ART.navy,-208,-42,416,84)
 rect(GOLF_ART.blue,-208,-42,416,10)
 rect(GOLF_ART.sky,-208,32,416,10)
 rect(GOLF_ART.ice,-208,-26,416,3)
 type('GOF MOTORSPORT',WHITE,8,0,292,32,.12)
 drawTrimDisc(c,-178,0,16,{bg:GOLF_ART.blue,field:GOLF_ART.blue,mono:'#f8feff'})
 }
 c.restore()
 c.restore()
 const tex=new T.CanvasTexture(cv)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
function mapFor(spec,cache){
 const key='edition-'+atlasKeys[spec.shape]+([1,6].includes(spec.shape)?'-'+spec.mark:'')
 if(!cache.has(key))cache.set(key,artwork(spec.shape,spec.mark))
 return cache.get(key)
}

export function finishEdition(mat,spec,cache){
 const id=spec.shape
 if(id===5)return
 const original=mat.onBeforeCompile,previous=mat.customProgramCacheKey()
 const atlas=mapFor(spec,cache)
 mat.customProgramCacheKey=()=>previous+'|vinyl'
 mat.onBeforeCompile=(shader,renderer)=>{
  original.call(mat,shader,renderer)
  shader.uniforms.raceWrap={value:atlas}
  shader.vertexShader='varying vec3 wrapPos; varying vec3 wrapNormal; varying float wrapPanel;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n wrapPos=position; wrapNormal=normal; wrapPanel=uv.x;')
  shader.fragmentShader='varying vec3 wrapPos; varying vec3 wrapNormal; varying float wrapPanel;\nuniform sampler2D raceWrap;\n'+shader.fragmentShader
  // The paint tint is replaced before direct lighting, specular response
  // and the world-space horizon reflection supplied by the base material.
  const design=`
    vec3 wn=abs(normalize(wrapNormal));
    vec2 uvL;
    if(abs(wrapPanel-5.)<.25||(wrapPanel<3.5&&wn.y>max(wn.x,wn.z)&&wrapPos.y>.575)) {
      uvL=vec2(560.-wrapPos.z*233.333,812.+wrapPos.x*212.);
    }else if(abs(wrapPanel-4.)<.25){
      uvL=vec2(1328.+sign(wrapPos.z)*wrapPos.x*204.,243.-wrapPos.y*204.+(wrapPos.z<0.?248.:0.));
    }else{
      uvL=vec2(560.-sign(wrapPos.x)*wrapPos.z*233.333,298.-min(1.266,wrapPos.y)*233.333+(wrapPos.x<0.?300.:0.));
    }
    vec4 sheet=texture2D(raceWrap,vec2(uvL.x/1536.,1.-uvL.y/1024.));
    diffuseColor.rgb=mix(diffuseColor.rgb,sheet.rgb*vColor.rgb,sheet.a);
  `
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+design)
 }
}

export function finishCustomPaint(mat,dimensions){
 const original=mat.onBeforeCompile,previous=mat.customProgramCacheKey()
 const uniforms={
  paintScale:{value:new T.Vector3(...dimensions)},
  paintPattern:{value:0},paintHasLine:{value:0},
  paintBase:{value:new T.Color()},paintAccent:{value:new T.Color()},paintLine:{value:new T.Color()}
 }
 mat.customProgramCacheKey=()=>previous+'|custom-paint'
 mat.onBeforeCompile=(shader,renderer)=>{
  original.call(mat,shader,renderer)
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec3 paintPosition;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\npaintPosition=position;')
  shader.fragmentShader=`varying vec3 paintPosition;
   uniform vec3 paintScale, paintBase, paintAccent, paintLine;
   uniform float paintPattern, paintHasLine;
  `+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 panel=paintPosition/paintScale;
   float seam;
   if(paintPattern<.5){
    seam=abs(abs(panel.x)-.245)-.118;
   }else if(paintPattern<1.5){
    seam=-panel.z+.49*abs(panel.x)-.48*(panel.y-.56)-.08;
   }else{
    seam=panel.y-(.455+.12*panel.z);
   }
   float soften=max(fwidth(seam)*.72,.001);
   float block=1.-smoothstep(-soften,soften,seam);
   float line=(1.-smoothstep(.025-soften,.025+soften,abs(seam)))*paintHasLine;
   vec3 twoTone=mix(paintBase,paintAccent,block);
   diffuseColor.rgb=mix(twoTone,paintLine,line)*vColor.rgb;
  `)
 }
 return ({style,colors})=>{
  const [base,accent,line]=colors
  uniforms.paintPattern.value=style
  uniforms.paintHasLine.value=Number(line!==undefined)
  uniforms.paintBase.value.setHex(base)
  uniforms.paintAccent.value.setHex(accent)
  uniforms.paintLine.value.setHex(line??accent)
 }
}

export function decorateCar({spec,trim,dark,bright,parts,top,roofH,crown,end,peak,start,g,cache}){
 const id=spec.shape
 if(id===5||id===1||id===4)return
 if(id===2){
  // Low-profile safety-car bridge, with two banks of separate amber
  // reflector cells and a dark centre. No flashing lights in the menu.
  const z=-.013,h=roofH(z)
  for(const s of [-1,1]){
   dark.box(s*.337,h+.01,z,.118,.074,.185,0x12191e)
   parts.box(s*.337,h+.032,z,.102,.013,.172,0x788186)
  }
  dark.box(0,h+.057,z,1.017,.041,.191,0x111920)
  parts.box(0,h+.084,z,1.008,.032,.177,0x333b42)
  dark.box(0,h+.104,z,.288,.053,.182,0x0c131b)
  for(const s of [-1,1]){
   bright.box(s*.318,h+.108,z,.351,.055,.171,0xe76908)
   for(let k=0;k<6;k++){
    const x=s*(.17+k*.059)
    for(const a of [-1,1])bright.box(x,h+.111,z+a*.087,.045,.035,.006,k%2?0xffb818:0xffed70)
   }
   bright.box(s*.494,h+.106,z,.016,.052,.147,0xff9910)
  }
  parts.box(0,h+.142,z,.989,.017,.16,0x283036)
 }
 // Curved, inset banners stay attached to the glass when the body is
 // deformed around the corners. Reuse the atlas for the entire edition.
 const geo=new T.BufferGeometry(),xyz=[],uvs=[],idx=[],steps=20
 const a=crown+(id===0?.113:.062),b=a+Math.min(.154,(end-crown)*.275)
 for(let j=0;j<3;j++)for(let i=0;i<=steps;i++){
  const u=i/steps,v=j/2,index=xyz.length/3
  xyz.push(...top(a+(b-a)*v,(u*2-1)*.878,.012))
  uvs.push((1126+u*404)/1536,1-(531+v*79)/1024)
  if(i&&j)idx.push(index-steps-2,index-steps-1,index,index-steps-2,index,index-1)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(idx);geo.computeVertexNormals()
 const material=new T.MeshBasicMaterial({map:mapFor(spec,cache),side:T.DoubleSide,alphaTest:.51})
 const band=new T.Mesh(geo,material);g.add(band)
 if(id===6||id===7||id===8){
  // Curved sun strip along the top of the windscreen.
  const sun=new T.BufferGeometry(),sx=[],su=[],si=[],n=18
  const z0=(peak??crown-.22)-(id===7?.184:.108),z1=(peak??crown-.22)-.036
  for(let j=0;j<3;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/2,index=sx.length/3
   sx.push(...top(z0+(z1-z0)*v,(u*2-1)*.855,.013))
   su.push((1120+(1-u)*416)/1536,1-(634+(1-v)*84)/1024)
   if(i&&j)si.push(index-n-2,index-n-1,index,index-n-2,index,index-1)
  }
  sun.setAttribute('position',new T.Float32BufferAttribute(sx,3))
  sun.setAttribute('uv',new T.Float32BufferAttribute(su,2));sun.setIndex(si);sun.computeVertexNormals()
  const strip=new T.Mesh(sun,new T.MeshBasicMaterial({map:mapFor(spec,cache),side:T.DoubleSide,alphaTest:.51,depthWrite:false}))
  strip.renderOrder=3;g.add(strip)
 }
}
