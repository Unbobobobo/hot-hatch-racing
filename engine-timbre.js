import {miniIndex} from './fleet.js'

// A profile belongs to a particular model and tier, never to its paint.
// Pulse count follows one 720-degree engine cycle. The remaining parameters
// are a musical tuning for the game and do not claim measured exhaust SPL.
function make(name,cyl,litres,limit,body,harmonics,air,turbo,spool,dump,rasp,rough,runout,delay) {
 return Object.freeze({name,cyl,litres,limit,body,harmonics:Object.freeze(harmonics),air,turbo,spool,dump,rasp,rough,runout,delay})
}
const catalog=[
 [
  make('A1',4,1.4,6450,126,[1,.68,.21,.15,.09,.06],.65,.56,1670,.34,.16,.14,.03,.105),
  make('S1',4,2,6870,114,[1,.53,.39,.22,.17,.10],.94,.82,1860,.76,.45,.23,.28,.142),
  make('A1 quattro',4,2,6820,100,[1,.83,.41,.18,.12,.16],1.03,.92,1540,.91,.56,.31,.34,.2)
 ],[
  make('A3',4,1.5,6470,142,[1,.43,.22,.12,.055,.031],.55,.43,2100,.28,.10,.085,.02,.112),
  make('S3',4,2,6950,112,[1,.78,.28,.23,.14,.08],.93,.86,2000,.73,.36,.17,.39,.132),
  make('RS3',5,2.5,7160,104,[1,.72,.49,.29,.12,.17],1.09,.92,1760,.8,.52,.28,.62,.17)
 ],[
  make('125i',4,2,6650,120,[1,.64,.29,.21,.11,.064],.79,.65,1680,.56,.29,.16,.16,.14),
  make('M140i',6,3,7060,85,[1,.67,.24,.13,.064,.03],1.04,.88,1290,.84,.29,.16,.51,.145),
  make('1M',6,3,7000,103,[1,.78,.34,.21,.13,.069],1.09,.96,1560,.91,.49,.21,.61,.185)
 ],[
  make('225i',4,2,6720,114,[1,.59,.34,.18,.14,.072],.86,.73,1740,.63,.33,.18,.23,.147),
  make('M240i',6,3,6920,103,[1,.57,.32,.18,.11,.06],.99,.82,1490,.74,.26,.157,.45,.17),
  make('M2',6,3,7250,93,[1,.81,.44,.26,.24,.16],1.14,1.04,1730,.94,.64,.29,.7,.157)
 ],[
  make('A200',4,1.33,6500,143,[1,.49,.18,.18,.082,.04],.63,.61,2200,.38,.135,.11,.04,.128),
  make('A35',4,2,6760,121,[1,.65,.45,.19,.22,.097],.87,.91,2080,.73,.5,.19,.48,.154),
  make('A45 S',4,2,7220,113,[1,.88,.57,.37,.33,.18],1.18,1.2,2510,1.08,.81,.29,.84,.206)
 ],[
  make('CLA200',4,1.33,6310,158,[1,.37,.21,.12,.05,.032],.48,.39,2320,.18,.083,.09,.01,.108),
  make('CLA35',4,2,6770,107,[1,.57,.41,.16,.135,.088],.82,.87,2030,.67,.4,.17,.39,.15),
  make('CLA45 S',4,2,7200,98,[1,.83,.46,.32,.2,.12],1.1,1.12,2410,.99,.7,.27,.76,.193)
 ],[
  make('R-Line',4,1.5,6480,138,[1,.55,.23,.19,.083,.055],.71,.6,1940,.41,.16,.119,.06,.122),
  make('GTI',4,2,6800,117,[1,.86,.31,.18,.165,.084],1.04,.79,1800,.7,.4,.25,.4,.138),
  make('R',4,2,7020,96,[1,.61,.49,.31,.15,.098],.98,.96,2130,.89,.58,.233,.58,.166)
 ],[
  make('Civic Sport',4,2,6690,145,[1,.53,.35,.25,.17,.11],.89,0,0,0,.22,.13,.13,.133),
  make('Civic Si',4,1.5,6540,137,[1,.7,.43,.2,.14,.07],.97,.79,1860,.6,.35,.19,.25,.139),
  make('Civic Type R',4,2,7040,151,[1,.58,.36,.42,.23,.20],1.31,1.01,2340,1.14,.57,.15,.18,.152)
 ],[
  make('Focus',3,1.5,6540,131,[1,.64,.43,.22,.14,.06],.75,.57,1620,.43,.16,.34,.08,.117),
  make('Focus ST',4,2.3,6810,102,[1,.78,.49,.25,.21,.11],1.08,.97,1920,.82,.47,.27,.42,.151),
  make('Focus RS',4,2.3,6940,89,[1,.92,.37,.53,.19,.27],1.21,1.13,2140,1.05,.76,.3,.86,.205)
 ]
]
export function timbreFor(model=1,tier=0){
 const row=model===miniIndex?miniVoices:catalog[model]||catalog[1]
 return row[tier]||row[0]
}
const miniVoices=[catalog[8][0],catalog[2][0],catalog[4][1]]
export const timbres=catalog.flat()

const tau=2*Math.PI
function random(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1}
}
// Cylinder-to-cylinder gain and exhaust path length differences supply
// the half-order components. A 5-cylinder cycle has five unevenly coloured
// pulses, a straight six has two collector triplets. No pitch-shifted V8 loop.
const pulseShapes={3:[1,.76,.9],4:[1,.74,.91,.79],5:[1,.62,.91,.76,.54],6:[1,.91,.85,.77,.86,.91]}
export function buildCycle(ctx,p,intake){
 const sr=ctx.sampleRate,cycles=20,n=Math.round(sr*cycles/20)
 const data=ctx.createBuffer(1,n,sr),a=data.getChannelData(0)
 const period=n/(cycles*p.cyl),base=20*p.cyl
 const rng=random(19+p.body*1163+p.limit+(intake?752:0))
 const amps=pulseShapes[p.cyl],h=p.harmonics
 const seedPhase=p.body*.618+p.turbo*7,pipeOrder=p.cyl===6?3:p.cyl===5?2:1
 const length=Math.min(.063,4.8/base),size=Math.round(length*sr)
 // Short resonant pulse kernels with taper at both ends. Firing intervals
 // vary by only a few crank degrees. Fundamental follows rpm*cyl/120.
 const kernel=new Float32Array(size)
 const f=p.body*(intake?2.86:1)
 for(let k=0;k<size;k++){
  const t=k/sr,ph=t*tau
  const decay=Math.exp(-t*(intake?116:66+14/p.litres))
  const carrier=Math.sin(ph*(f+f*.42*Math.exp(-311*t)))
  const edge=Math.sin(ph*f*2.06)*.34+Math.sin(ph*f*3.72)*.17
  const transient= Math.exp(-285*t)*(Math.sin(ph*(intake?1170:690))*.33+rng()*.26)
  kernel[k]=Math.min(1,t*2400)*Math.min(1,(length-t)*740)*(decay*(carrier+.58*edge)+transient*(.52+p.rasp))
 }
 for(let j=0;j<cycles*p.cyl;j++){
  const k=j%p.cyl,delta=1-amps[(k+(intake?1:0))%p.cyl]
  const start=Math.floor((j+.12+p.rough*delta*.31+rng()*p.rough*.033)*period)
  const amplitude=1-delta*(.47+p.rough*2.22)+rng()*.046
  for(let h=0;h<size;h++)a[(start+h)%n]+=kernel[h]*amplitude
 }
 // Tightly phase-locked harmonics carry the cylinder identity through
 // phone speakers. No DC and no discontinuity at the end of the buffer.
 let avg=0
 for(let i=0;i<n;i++){
  const phi=tau*i/period,cycle=phi/p.cyl
  let band=0
  for(let j=0;j<h.length;j++){
   const order=j+1
   const gain=intake?h[j]*([.28,.55,1.3,1.63,2.3,1.86][j]):h[j]
   band+=gain*Math.sin(phi*order+.31*j*j+p.body*.012*j)
  }
  const odd=p.cyl===5?.36*Math.sin(2*cycle+.2)+.26*Math.sin(3*cycle)+.19*Math.sin(7*cycle):
   p.cyl===6?.195*Math.sin(3*cycle)+.088*Math.sin(9*cycle):
   p.cyl===3?.19*Math.sin(2*cycle)+.14*Math.sin(4*cycle):.132*Math.sin(2*cycle+.12)+p.rough*.32*Math.sin(6*cycle)
  const m=Math.sin(cycle*pipeOrder+seedPhase)
  const tremor=Math.sin(cycle*.65+seedPhase)*.5+Math.sin(cycle*1.15+.66)*.25+Math.sin(cycle*.15)*.25
  const snap=Math.pow(Math.max(0,Math.cos(phi+.45*m)),5)
  const spark= Math.sin(phi*7+1.81*m)+.52*Math.sin(phi*11+2.55*tremor)
  const throat=(.12+p.rasp*.37)*snap*spark
  const noise=(.035+.08*p.rasp+snap*(.18+.41*p.rasp))*rng()
  const textured=(.49*band+.68*a[i]+1.16*odd+throat+noise)*(1+(.045+.24*p.rough)*tremor+(.035+p.rasp*.091)*m)
  a[i]=Math.tanh(textured*(.88+.38*p.rasp))
  avg+=a[i]/n
 }
 let rms=0
 for(let i=0;i<n;i++){a[i]-=avg;rms+=a[i]**2/n}
 const level=.342/Math.max(.01,Math.sqrt(rms))
 for(let i=0;i<n;i++)a[i]*=level
 return data
}
