import { pointOn, type Road, type TrackPosition } from '../track/point-on.ts'
import { encodeShadow, HZ, MAX, type ShadowFrame } from './codec.ts'

export interface RecordingCar extends TrackPosition {
  x: number
  z: number
  yaw: number
  brake: boolean
  nitro: number
  finish: number
}

export interface RecordingRace {
  me: RecordingCar
  track: Road & { practice?: boolean }
  time: number
}

export class Recorder {
  points: ShadowFrame[] = []
  interval = 6
  readonly car: RecordingCar
  invalid = false

  constructor(race: RecordingRace) {
    this.car = race.me
    this.capture(race, true)
  }

  capture(race: RecordingRace, force = false, reset = false): void {
    if (this.invalid || this.car !== race.me || race.track.practice) return
    const car = race.me
    const tick = Math.round(race.time * HZ)
    const points = this.points
    const last = points.at(-1)
    if (last && tick < last.tick) {
      this.invalid = true
      return
    }
    if (!force && last && tick - last.tick < this.interval && !car.finish && !reset) return
    const surface = pointOn(race.track, car)
    const y = car.jump ? car.airY : surface.y
    const jump = last && Math.hypot(car.x - last.x, car.z - last.z, y - last.y) > 8 + 1.6 * (tick - last.tick)
    const frame: ShadowFrame = {
      tick, x: car.x, y, z: car.z, yaw: car.yaw,
      pitch: car.jump ? car.airPitch : Math.atan(surface.slope),
      bank: Math.atan(surface.bank),
      brake: car.brake,
      nitro: car.nitro > 0,
      snap: !!(jump || reset),
    }
    if (last && tick === last.tick) {
      if (tick) points[points.length - 1] = frame
      return
    }
    if (last && tick - last.tick > Math.max(this.interval * 2, 120)) {
      this.invalid = true
      return
    }
    points.push(frame)
    if (points.length > MAX) {
      // Keep both endpoints and both sides of every reset as long runs are thinned.
      this.interval *= 2
      this.points = points.filter((p, i) => i % 2 === 0 || p.snap || points[i + 1]?.snap || i === points.length - 1)
      if (this.points.length > MAX - 10) this.invalid = true
    }
  }

  seal(race: RecordingRace): (() => string | null) | null {
    if (this.invalid || race.me !== this.car || !race.me.finish || race.track.practice) return null
    try {
      this.capture(race, true)
      if (this.invalid) return null
      // Only poses are retained while waiting for the leaderboard to request a replay.
      const frames = this.points
      return () => encodeShadow(frames)
    } catch {
      return null
    }
  }

  finish(race: RecordingRace): string | null {
    const pack = this.seal(race)
    return pack ? pack() : null
  }
}
