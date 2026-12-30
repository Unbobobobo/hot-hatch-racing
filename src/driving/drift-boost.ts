import {angle} from '../math/angle.ts'
import type {GarageSlot, GarageTable, Tier, TrimRow} from './catalog.ts'
import type {Transmission} from './transmission.ts'

type Slide = readonly [kmh: number, hold: number, brakeRelief?: number]
type Recovery = readonly [release: number, heading: number, slip: number]
export interface DriftSetup {
  readonly gain: number
  readonly hold: number
  readonly brakeRelief: number
  readonly release: number
  readonly heading: number
  readonly slip: number
}
interface Path {
  widthAt(distance: number): number
  at(distance: number): { yaw: number }
}
interface DriftRace {
  readonly track: Path
  readonly manual: boolean
  readonly needsReset: boolean
  readonly penaltyLeft: number
}
interface DriftInput {
  up?: boolean
  hand?: boolean
  down?: boolean
  brake?: boolean
}
export interface DriftState {
  readonly spec: Pick<Transmission, 'limits'> & {
    readonly speed: number
    readonly miniBoost: DriftSetup | null
  }
  route: (Path & {parallel: boolean}) | null
  jump: object | null
  off: boolean
  v: number
  vy: number
  turn: number
  yaw: number
  nitro: number
  chase: number
  forwardGear: number
  s: number
  u: number
  d: number
  driftTime: number
  driftStart: number
  driftExit: number
  driftPower: number
  driftBoost: number
  driftLock: number
}

// One row per garage family, in normal upgrade order. Values are the exit
// gain in km/h, qualifying slide time, and optional handbrake drag relief.
const trims: GarageTable<TrimRow<Slide> | null> = [
 [[1.6,.23],[1.8,.25],[2,.28]],
 [[1.7,.25],[1.9,.28],[2.2,.31]],
 [[1,.22,.08],[1.2,.24,.10],[1.3,.25,.12]],
 [[.9,.22,.08],[1.2,.24,.04],[1.4,.26,.11]],
 [[1.1,.20],[1.4,.21],[1.7,.23]],
 [[1,.21],[1.3,.22],[1.6,.24]],
 [[1.2,.24],[1.5,.21],[1.7,.23]],
 [[1.1,.22],[1.5,.24],[1.8,.28]],
 null,
 [[1.2,.23],[1.4,.24],[1.6,.25]]
]
// Power delivery time, allowable heading error (radians) and residual slip.
const recovery: readonly (Recovery | null)[] = [
 [.15,.30,.22],[.22,.37,.26],[.26,.42,.29],[.22,.36,.24],[.20,.29,.19],null,[.20,.32,.21]
]
export const driftFlameTime=.20

export function driftSetup(model: GarageSlot, tier: Tier, brand: number): DriftSetup | null {
 const trim=trims[model]?.[tier]
 if(!trim)return null
 const [kmh,hold,brakeRelief=0]=trim
 const tuning = recovery[brand]
 if (!tuning) throw new TypeError('Missing drift recovery for garage family')
 const [release,heading,slip]=tuning
 const cla=model===5
 const sport=model===7&&tier===2
 return Object.freeze({gain:kmh/3.6,hold,brakeRelief,release:cla ? .31 : release,
  heading:sport ? .25 : heading,slip:sport ? .15 : slip})
}

export function cancelMiniBoost(car: DriftState, lock = 0): void {
 if(!car.spec.miniBoost)return
 car.driftTime=car.driftExit=car.driftPower=car.driftBoost=0
 car.driftLock=Math.max(car.driftLock,lock)
}

// Called after the movement and collision passes. A contact on the release
// tick invalidates that drift before it can award any power.
export function advanceMiniBoost(
  race: DriftRace, car: DriftState, dt: number, keys: DriftInput | null | undefined
): void {
 const tune=car.spec.miniBoost
 if(!keys||!tune)return
 car.driftLock=Math.max(0,car.driftLock-dt)
 if(car.driftLock<1e-9)car.driftLock=0
 car.driftBoost=Math.max(0,car.driftBoost-dt)
 if(!keys.hand&&!car.driftTime&&!car.driftExit&&!car.driftPower&&!car.driftBoost)return
 if(car.v<12||keys.down||keys.brake||car.off||car.jump||car.nitro>0||race.needsReset||race.penaltyLeft>0){
  cancelMiniBoost(car);return
 }
 const width=car.route?car.route.widthAt(car.u)+(car.route.parallel ? .22 : -.7):race.track.widthAt(car.s)+.22
 if(Math.abs(car.d)>width){cancelMiniBoost(car);return}
 if(keys.hand){
  car.driftExit=car.driftPower=car.driftBoost=0
  const sideways=Math.abs(car.vy)
  if(car.driftLock||sideways<Math.max(1.6,car.v*.078)||sideways>car.v*.63||Math.abs(car.turn)<.12){
   car.driftTime=0;return
  }
  if(!car.driftTime)car.driftStart=car.s
  car.driftTime+=dt
  return
 }
 if(car.driftTime){
  if(car.driftTime+1e-9>=tune.hold&&car.s-car.driftStart>=2)car.driftExit=.38
  car.driftTime=0
 }
 if(car.driftExit>0){
  car.driftExit=Math.max(0,car.driftExit-dt)
  if(keys.up&&Math.abs(car.vy)<=car.v*tune.slip){
   const road=car.route?car.route.at(car.u):race.track.at(car.s)
   if(Math.abs(angle(car.yaw-road.yaw))<=tune.heading){
    car.driftExit=0;car.driftPower=tune.release;car.driftBoost=driftFlameTime;car.driftLock=1.4
   }
  }
 }
 if(car.driftPower<=0)return
 if(!keys.up){car.driftPower=car.driftBoost=0;return}
 const spec=car.spec,elapsed=Math.min(car.driftPower,dt)
 const top=62*spec.speed*(1+car.chase)
 // The gearbox keeps forwardGear within the current transmission's limits,
 // even while coasting or shifting. Neutral occupies the unused index zero.
 const cap=race.manual?Math.min(top,spec.limits[car.forwardGear]!*spec.speed*(1+car.chase*.92)):top
 car.v+=Math.min(Math.max(0,cap-car.v),tune.gain*elapsed/tune.release)
 car.driftPower-=elapsed
}
