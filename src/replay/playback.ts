import { angle } from '../math/angle.ts'
import { HZ, type ShadowPose, type ShadowTrace } from './codec.ts'

function mix(a: number, b: number, f: number): number {
  return a + (b - a) * f
}

// Replays are visual only. No recorded controls enter the driving simulation.
export function shadowAt(trace: ShadowTrace | null | undefined, seconds: number): ShadowPose | null {
  if (!trace || !Number.isFinite(seconds) || seconds < 0) return null
  const points = trace.points
  const tick = seconds * HZ
  let lo = 0
  let hi = points.length - 1
  const last = points[hi]
  if (!last || tick > last.tick + 1e-6) return null
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    const point = points[mid]
    if (!point) return null
    if (point.tick <= tick) lo = mid
    else hi = mid
  }
  const a = points[lo]
  const b = points[hi]
  if (!a || !b || a.tick === b.tick) return null
  // A reset teleports at its recorded tick, never interpolates across the track.
  if (b.snap) return tick >= b.tick ? b : a
  const f = Math.min(1, Math.max(0, (tick - a.tick) / (b.tick - a.tick)))
  const state = f < 0.5 ? a : b
  return {
    x: mix(a.x, b.x, f),
    y: mix(a.y, b.y, f),
    z: mix(a.z, b.z, f),
    yaw: a.yaw + angle(b.yaw - a.yaw) * f,
    pitch: mix(a.pitch, b.pitch, f),
    bank: mix(a.bank, b.bank, f),
    brake: state.brake,
    nitro: state.nitro,
  }
}
