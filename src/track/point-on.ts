// The navigator and the replay recorder must sample exactly the same surface.
export interface SurfacePoint {
  y: number
  bank: number
  slope: number
}

export interface Road<P extends SurfacePoint = SurfacePoint> {
  at(distance: number, offset: number): P
}

export interface TrackPosition<P extends SurfacePoint = SurfacePoint> {
  s: number
  d: number
  u: number
  route: Road<P> | null
  airY: number
  airPitch: number
  jump: null | { isDrop?: false } | { isDrop: true, s: number, d: number, blend: number }
}

export function pointOn<P extends SurfacePoint>(
  track: Road<P>, car: TrackPosition<P>, ds = 0, d = car.d,
): P {
  const jump = car.jump
  if (jump?.isDrop) {
    const p = track.at(jump.s + ds, jump.d + d - car.d)
    return {
      ...p,
      y: car.airY + ds * p.slope,
      bank: p.bank * jump.blend,
      slope: Math.tan(car.airPitch),
    }
  }
  return car.route ? car.route.at(car.u + ds, d) : track.at(car.s + ds, d)
}
