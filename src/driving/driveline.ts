import {miniIndex, type GarageSlot, type GarageTable, type Tier, type TrimRow} from './catalog.ts'

export type Drive = 'FWD' | 'RWD' | 'AWD'
type AxleTune = readonly [
  drive: Drive, hint: string, rearCruise: number, rearLoaded: number,
  lock: number, bias: number, vector: number, breakaway: number
]
interface Dimensions {
  readonly base: number
  readonly long: number
}
interface Chassis {
  rearCruise: number
  rearLoaded: number
  lock: number
  bias: number
  vector: number
  breakaway: number
  lever: number
  agility: number
  rack: number
  liftYaw?: number
}
export interface DriveSetup {
  drive: Drive
  driveLabel: string
  driveHint: string
  chassis: Readonly<Chassis>
}
export interface AxleState {
  readonly spec: Pick<DriveSetup, 'chassis'>
  v: number
  vy: number
  steer: number
  off: boolean
  rearShare: number
  frontForce: number
  rearForce: number
  rearSlip: number
  yawAssist: number
  frontPush: number
  sideRecovery: number
}

// Reference drivetrain per trim, independent of the badge and the selected
// gearbox. The coefficients describe arcade handling, not OEM torque maps.
// rearCruise / rearLoaded are the simulated rear shares under cruise / high demand.
// bias controls high-speed understeer, lock is front diff assistance, vector turns
// the car under power, and breakaway shapes the onset of rear slip.
const labels={FWD:'前驱',RWD:'后驱',AWD:'四驱'}
const front=(hint: string, lock: number, bias: number): AxleTune =>['FWD',hint,0,0,lock,bias,0,0]
const rear=(hint: string, breakaway: number, bias: number): AxleTune =>['RWD',hint,1,1,0,bias,0,breakaway]
const both=(hint: string, lo: number, hi: number, vector: number, breakaway: number, bias: number): AxleTune =>['AWD',hint,lo,hi,0,bias,vector,breakaway]
const setups: GarageTable<TrimRow<AxleTune>> = [
 // 8X. Small footprint affects the steering transient, not engine output.
 [front('轻快转向',.08,.03),both('轻快稳出弯',.13,.46,.024,.19,.01),both('短轴强牵引',.17,.50,.031,.27,.008)],
 [front('顺滑易控',.15,.012),both('循迹灵活',.12,.48,.057,.26,.009),both('带油转弯',.17,.50,.096,.39,.004)],
 // F20 hatchbacks and E82 1M. The short coupe rotates more under power.
 [rear('渐进转向',.57,.006),rear('补油带尾',.82,.005),rear('短轴控尾',1,.003)],
 [rear('平顺可控',.53,.012),both('后轴主导',.64,.52,.046,.51,.004),rear('油门控尾',1,.002)],
 [front('稳定易控',.08,.038),both('稳健出弯',.07,.44,.016,.14,.019),both('弯中灵活',.14,.50,.080,.46,.004)],
 [front('高速平稳',.08,.045),both('循迹平稳',.06,.45,.015,.12,.024),both('高速弯稳',.15,.50,.068,.31,.008)],
 [front('平稳入弯',.10,.035),front('限滑咬弯',.80,.014),both('稳抓出弯',.10,.50,.043,.11,.012)],
 // The front differential helps Si / Type R find traction at corner exit.
 [front('渐进推头',.06,.079),front('收油入弯',.54,.056),front('限滑强牵引',.86,.043)],
 [front('收油灵活',.15,.018),front('限滑灵活',.78,.012),both('灵活甩尾',.28,.68,.054,.90,.003)],
 [front('收油易入弯',.12,.045),front('收油快转',.24,.040),front('收油敏捷变向',.34,.034)]
]
// Low-speed steering rack gain, separate from chassis inertia. Fade this out
// as the front tyres reach the lateral limit: it cannot raise cornering grip.
const rack: GarageTable<TrimRow<number>> = [
 [1,1.01,1.012],[1,1.012,1.018],[1.01,1.018,1.038],
 [1.032,1.04,1.065],[1,1.016,1.032],[.995,1.012,1.025],
 [1,1.022,1.012],[1.005,1.044,1.122],[1.018,1.024,1.031],
 [1.016,1.021,1.026]
]
const liftYaw: TrimRow<number> = [.06, .08, .10]

export function driveSetup(model: GarageSlot, tier: Tier, spec: Dimensions): DriveSetup {
 const [drive,driveHint,rearCruise,rearLoaded,lock,bias,vector,breakaway]=setups[model][tier]
 // Same size law for every trim. Wheelbase sets the steering lever, while
 // body length approximates the change in yaw inertia. No speed/grip bonus.
 const lever=2.63/spec.base
 const agility=Math.min(1.22,Math.max(.87,lever**1.45*(4.354/spec.long)**.85))
 const chassis: Chassis = {rearCruise,rearLoaded,lock,bias,vector,breakaway,lever,agility,rack:rack[model][tier]}
 if(model===miniIndex)chassis.liftYaw=liftYaw[tier]
 return {drive,driveLabel:labels[drive],driveHint,chassis:Object.freeze(chassis)}
}

const {min,max,abs,exp}=Math
const unit=(x: number)=>max(0,min(1,x))
const approach=(x: number, y: number, k: number, dt: number)=>x+(y-x)*(1-exp(-k*dt))
export function clearAxles(c: AxleState): void {
 c.rearShare=c.spec.chassis.rearCruise
 c.frontForce=c.rearForce=c.rearSlip=c.yawAssist=c.frontPush=0
 c.sideRecovery=1
}
// Acceleration demand in game m/s². Load transfer lets a driven rear axle
// launch harder than the front. A coupled AWD clutch preloads on launch,
// then varies the split with speed and steering. No change to the speed cap.
// Both main-road and branch AI use this longitudinal part of the tyre budget.
export function driveForce(c: AxleState, demand: number, steer: number, dt: number): number {
 const h=c.spec.chassis,speed=max(0,c.v),launch=unit(1-speed/16)
 const turn=unit(abs(steer))*unit((speed-3)/17)
 const load=unit(demand/13.5),preload=max(launch,turn,.26)*load
 const target=h.rearCruise+(h.rearLoaded-h.rearCruise)*preload
 c.rearShare=approach(c.rearShare,target,12+12*preload,dt)
 const rear=c.rearShare,front=1-rear,frontLoad=load*front,rearLoad=load*rear
 // A driven tyre spends grip on both propulsion and cornering. LSDs help
 // transmit torque through the loaded outside front wheel on FWD cars.
 const turning=turn*turn
 const fLoss=frontLoad*frontLoad*(launch*.115+turning*(.122-.079*h.lock))
 const rLoss=rearLoad*rearLoad*(launch*.064+turning*(.056+.082*h.breakaway))
 c.frontForce=demand*front*(1-fLoss)
 c.rearForce=demand*rear*(1-rLoss)
 return c.frontForce+c.rearForce
}
// Work in the car's local axes. Front saturation costs yaw; loaded outside
// rear wheels add yaw. Sustained rear saturation also reduces lateral damping,
// so unwinding or countersteering matters even after releasing the throttle.
export function axleBalance(
  c: AxleState, speed: number, hand: boolean | undefined, foot: boolean | undefined, dt: number
): void {
 const h=c.spec.chassis,steer=c.steer,bend=abs(steer),active=unit((speed-8)/14)
 const fast=unit((speed-15)/23),corner=active*bend
 const front=unit(c.frontForce/11.5),rear=unit(c.rearForce/11.5)
 const counter=c.vy*steer>0
 const gripLoss=front*(.101-.071*h.lock)
 c.frontPush=corner*(h.bias*fast+gripLoss*(.55+.45*fast))
 // Rear slip never builds on a straight or in reverse. It fades more
 // promptly on countersteer and braking, including phone brake taps.
 const slip=hand||foot||counter||c.off||c.v<0?0:
  h.breakaway*unit((corner-.22)/.72)*unit((rear-.095)/.81)
 c.rearSlip=approach(c.rearSlip,slip,slip>c.rearSlip?7.8:counter||foot?18:8.2,dt)
 const vector=corner*h.vector*unit(rear*2.15)
 c.yawAssist=(counter?0:vector+.143*c.rearSlip)*unit((c.v-4)/9)
 const coupled=4*c.rearShare*(1-c.rearShare)
 c.sideRecovery=(1+coupled*.10+front*h.lock*.046)*(1-.46*c.rearSlip)
 if(counter)c.sideRecovery*=1.08
}
