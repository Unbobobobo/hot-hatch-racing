import { angle } from '../math/angle.ts'

export const MAX = 3200
export const HZ = 120
const STRIDE = 14
const SNAP = 0x8000
const BRAKE = 0x4000
const NITRO = 0x2000
const HEADING = 0x1fff

export interface ShadowPose {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  bank: number
  brake: boolean
  nitro: boolean
}

export interface ShadowFrame extends ShadowPose {
  tick: number
  snap: boolean
}

export interface ShadowTrace {
  points: readonly ShadowFrame[]
  ms: number
}

type EncodableFrame = Omit<ShadowFrame, 'brake' | 'nitro' | 'snap'> &
  Partial<Pick<ShadowFrame, 'brake' | 'nitro' | 'snap'>>

function base64url(bytes: Uint8Array): string {
  let str = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    str += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(str).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

// g1 stores x and z as signed little-endian centimetres in three bytes each.
function put24(data: DataView, offset: number, x: number): void {
  const v = Math.round(x * 100)
  if (!Number.isFinite(v) || Math.abs(v) > 8388607) throw Error('range')
  data.setUint16(offset, v, true)
  data.setInt8(offset + 2, v >> 16)
}

function get24(data: DataView, offset: number): number {
  return (data.getUint16(offset, true) + (data.getInt8(offset + 2) << 16)) / 100
}

function tilt(radians: number): number {
  return Math.min(127, Math.max(-127, Math.round(radians * 90)))
}

function hasValidFrameCount(points: unknown): boolean {
  return Array.isArray(points) && points.length >= 2 && points.length <= MAX
}

export function encodeShadow(points: readonly EncodableFrame[]): string | null {
  if (!hasValidFrameCount(points)) return null
  const bytes = new Uint8Array(points.length * STRIDE)
  const data = new DataView(bytes.buffer)
  let tick = 0
  for (const [i, p] of points.entries()) {
    const offset = i * STRIDE
    const delta = p.tick - tick
    if (!Number.isSafeInteger(delta) || delta > 65535 || (i ? delta < 1 : delta !== 0) ||
        ![p.x, p.y, p.z, p.yaw, p.pitch, p.bank].every(Number.isFinite) || Math.abs(p.y) > 655) {
      return null
    }
    tick = p.tick
    data.setUint16(offset, delta, true)
    put24(data, offset + 2, p.x)
    put24(data, offset + 5, p.z)
    data.setInt16(offset + 8, Math.round(p.y * 50), true)
    const flags = (p.snap ? SNAP : 0) | (p.brake ? BRAKE : 0) | (p.nitro ? NITRO : 0)
    data.setUint16(offset + 10, flags | (Math.round(p.yaw * 4096 / Math.PI) & HEADING), true)
    data.setInt8(offset + 12, tilt(p.pitch))
    data.setInt8(offset + 13, tilt(p.bank))
  }
  return 'g1.' + base64url(bytes)
}

// Treat network and cached bytes as untrusted. Validate once, before playback.
export function decodeShadow(code: unknown, expectedMs?: number | null): ShadowTrace | null {
  try {
    if (typeof code !== 'string' || code.length > 60003 || !/^g1\.[\w-]+$/.test(code)) return null
    const str = atob(code.slice(3).replaceAll('-', '+').replaceAll('_', '/'))
    if (str.length % STRIDE || str.length < STRIDE * 2 || str.length > MAX * STRIDE) return null
    const data = new DataView(Uint8Array.from(str, c => c.charCodeAt(0)).buffer)
    const points: ShadowFrame[] = []
    let tick = 0
    for (let offset = 0; offset < str.length; offset += STRIDE) {
      const dt = data.getUint16(offset, true)
      const bits = data.getUint16(offset + 10, true)
      if (offset ? dt === 0 : dt !== 0) return null
      tick += dt
      const x = get24(data, offset + 2)
      const z = get24(data, offset + 5)
      const y = data.getInt16(offset + 8, true) / 50
      const prev = points.at(-1)
      const snap = !!(bits & SNAP)
      if (Math.abs(x) > 40000 || Math.abs(z) > 40000 || Math.abs(y) > 655 ||
          (prev && !snap && Math.hypot(x - prev.x, z - prev.z, y - prev.y) > dt * 1.6 + 8)) {
        return null
      }
      points.push({
        tick, x, y, z,
        yaw: angle((bits & HEADING) * Math.PI / 4096),
        pitch: data.getInt8(offset + 12) / 90,
        bank: data.getInt8(offset + 13) / 90,
        snap,
        brake: !!(bits & BRAKE),
        nitro: !!(bits & NITRO),
      })
    }
    const ms = Math.round(tick * 1000 / HZ)
    if (ms <= 0 || ms > 86400000 || (expectedMs != null && ms !== expectedMs)) return null
    return { points, ms }
  } catch {
    return null
  }
}
