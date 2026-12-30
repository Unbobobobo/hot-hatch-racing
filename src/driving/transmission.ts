import type {GarageSlot, GarageTable, TrimRow} from './catalog.ts'

export type GearType = 'DCT' | 'MT' | 'AT' | 'CVT'
type SixSpeeds = readonly [number, number, number, number, number, number]
type GearSpeeds = SixSpeeds | readonly [...SixSpeeds, number] | readonly [...SixSpeeds, number, number]

export interface Transmission {
  readonly gearCount: 6 | 7 | 8
  readonly gearLabel: string
  readonly gearType: GearType
  readonly limits: readonly number[]
  readonly shiftTime: number
  readonly autoTime: number
  readonly perfectTime: number
}

// The installed hardware is a reference for gear count and spacing. Both
// control modes drive the same box, apart from the manual-only Civic Type R.
// Caps are game road speeds (m/s), not claimed manufacturer shift speeds.
function box(kind: GearType, tag: string, cap: GearSpeeds, cut: number): Transmission {
 const gearCount=cap.length
 if (![6, 7, 8].includes(gearCount) || cap.some((x, i) => {
   const prior = cap[i - 1]
   return prior !== undefined && x <= prior
 })) throw Error('Invalid gear order')
 const limits=Object.freeze([0,...cap])
 const label=gearCount+'速 '+tag
 // A perfect shift interrupts power for 75% of the automatic shift.
 return Object.freeze({gearCount,gearLabel:label,gearType:kind,limits,shiftTime:cut,autoTime:cut,perfectTime:cut*.75})
}
const sTronic=(cap: GearSpeeds,s=.075)=>box('DCT','S tronic',cap,s)
const manual=(cap: GearSpeeds)=>box('MT','手动',cap,.113)
const bmw=(cap: GearSpeeds,s=.095,m=false)=>box('AT',m?'M Steptronic':'Steptronic',cap,s)
const dct=(cap: GearSpeeds,s=.078)=>box('DCT','双离合',cap,s)
const amg=(cap: GearSpeeds)=>box('DCT','AMG DCT',cap,.066)
const dsg=(cap: GearSpeeds,s=.074)=>box('DCT','DSG',cap,s)
const boxes: GarageTable<TrimRow<Transmission>> = [
 // Audi 8X, 8Y.
 [sTronic([15.8,25.3,34.1,42.3,49.2,56.9,66.2]),manual([16.9,26.5,36.4,46.2,55.3,66.2]),manual([17.3,27,36.8,46.1,55.4,66.2])],
 [sTronic([16.35,26.05,35.1,44,50.5,56.9,66.2],.064),sTronic([16.8,26.9,35.7,43.5,50.6,57.3,66.2],.068),sTronic([17.6,27.5,36.1,43.9,51.4,58.4,66.2],.062)],
 // F20 Steptronic, E82 six-speed manual, G42 Steptronic, G87 M Steptronic.
 [bmw([14.8,22.3,29.9,36.4,43.1,49.9,57,66.2]),bmw([15.9,23.7,31.3,38.2,44.9,51,58,66.2],.079),manual([16.55,26.9,36.9,46.9,56.8,66.2])],
 [bmw([15.2,22.8,30.2,36.7,43.7,50.4,57.4,66.2],.092),bmw([16.1,24,31.8,38.6,45.2,51.4,58.3,66.2],.076,true),bmw([16.6,24.8,32.4,39.3,45.5,51.8,58.6,66.2],.071,true)],
 // W177 and C118.
 [dct([15.9,25.2,33.8,41.4,49.5,57.1,66.2],.082),amg([15.6,23.6,31,38.1,44.3,50.8,57.8,66.2]),amg([16.9,25.1,32.6,39.8,46,52.1,58.5,66.2])],
 [dct([16.1,25.4,34.1,42.1,49.6,57,66.2]),amg([15.8,23.9,31.4,38.3,44.7,51.1,58,66.2]),amg([17.1,25.3,32.9,40.1,46.2,52.4,58.8,66.2])],
 // Golf and Civic. Sport has a simulated seven-step CVT; Si has automatic assist.
 [dsg([16.1,25.6,34.5,42.9,49.9,57.4,66.2],.089),dsg([16.65,26.4,35.4,43.6,50.8,57.8,66.2],.069),dsg([17.3,27.15,36.6,44.1,51.1,58.2,66.2],.063)],
 [box('CVT','模拟 CVT',[15.4,24.9,33.8,42.6,49.3,57.4,66.2],.081),manual([16.15,26.3,35.6,45.2,55.6,66.2]),manual([16.5,26.6,36.6,46.5,56.0,66.2])],
 [box('AT','自动',[14.7,22.8,30.2,37.3,44,50.7,57.5,66.2],.092),
  manual([16.8,26.35,36.45,46.5,56.2,66.2]),manual([17.25,27.2,37.3,46.9,56.5,66.2])],
 [dct([15.7,25.4,34.3,42.7,49.6,57.2,66.2],.082),
  dct([16.3,26.1,34.9,43.2,50.4,57.8,66.2],.077),
  dct([16.8,26.8,35.6,44,51.2,58.4,66.2],.071)]
]
export function transmission(model: GarageSlot, tier = 0): Transmission {
  const row = boxes[model]
  return row[tier] ?? row[0]
}
