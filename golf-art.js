// Volkswagen Golf Mk8.5 shared trim descriptors and original vector helpers.
// Kept separate so the 3D coachwork, lamps, fascias and Motorsport livery all
// agree on the same tier rules and hand-drawn roundel.
export const GOLF_ART={
  navy:'#06173f', deep:'#0a2a72', blue:'#0d47b4', royal:'#1766d6',
  sky:'#35aef1', ice:'#bfeaff', pale:'#e6f6ff', white:'#e9eef2', ink:'#071021',
  red:'#d7182a', redDark:'#7d0e1d', bluePaint:0x0d47b4
}

export const isGolf=spec=>!!spec&&(spec.shape===6||spec.series==='Mk8.5')

// The slot carries tier 0/1/2 and the marks R-Line / GTI / R. Fall back to the
// exhaust descriptor if a saved/spec object has not been promoted yet.
export function golfTier(spec){
  if(!isGolf(spec))return 0
  if(spec.tier===2||spec.mark==='R'||spec.exhaust==='quad')return 2
  if(spec.tier===1||spec.mark==='GTI'||spec.exhaust==='dual')return 1
  return 0
}

export function golfMark(spec){
  const t=golfTier(spec)
  return t===2?'R':t===1?'GTI':'R-Line'
}

// Small neutral discs used on the blue-and-white livery.

export function drawTrimDisc(g,x,y,r,{bg='#0b1726',field='#466278',mono='#aeb9bc'}={}){
 g.save();g.translate(x,y)
 const sheen=g.createLinearGradient(0,-r,0,r)
 sheen.addColorStop(0,mono);sheen.addColorStop(.45,field);sheen.addColorStop(1,bg)
 g.beginPath();g.arc(0,0,r*.88,0,Math.PI*2)
 g.fillStyle=sheen;g.fill()
 g.restore()
}
