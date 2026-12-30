export type Quality = 'low' | 'medium' | 'auto' | 'high'
type Limits = readonly [pixelRatio: number, longEdge: number, pixels: number]
type Presets = Readonly<Record<Quality, Limits>>

const desktop: Presets = {
  low: [.85, 1120, 720000], medium: [1.35, 1440, 1250000],
  auto: [1.6, 1620, 1560000], high: [2, 2240, 2850000],
}
const mobile: Presets = {
  low: [.9, 800, 340000], medium: [1.15, 960, 480000],
  auto: [1.22, 1080, 560000], high: [1.55, 1360, 930000],
}

export function isQuality(value: unknown): value is Quality {
  return typeof value === 'string' && Object.hasOwn(desktop, value)
}

// Only scale the 3D canvas. The HUD and touch controls retain native resolution.
export class RenderBudget {
  readonly mobile: boolean
  mode: Quality = 'auto'
  scale = 1
  private elapsed = 0
  private frames = 0
  private stable = 0
  private late = 0
  private target = 0
  private warmup = .9

  constructor(isMobile: boolean, mode: unknown = 'auto') {
    this.mobile = isMobile
    this.set(mode)
  }

  set(mode: unknown): void {
    this.mode = isQuality(mode) ? mode : 'auto'
    this.scale = 1
    this.reset()
  }

  reset(): void {
    this.elapsed = this.frames = this.stable = this.late = this.target = 0
    this.warmup = .9
  }

  ratio(w: number, h: number, dpr = 1): number {
    const [density, edge, area] = (this.mobile ? mobile : desktop)[this.mode]
    const native = Math.max(this.mode === 'high' ? 1.4 : 1, dpr || 1)
    return Math.min(native, density, edge / Math.max(w, h), Math.sqrt(area / (w * h))) * this.scale
  }

  sample(dt: number, target = 60): boolean {
    if (this.mode !== 'auto') return false
    // Ignore app switches, pauses and isolated long stalls.
    if (!Number.isFinite(dt) || dt <= 0 || dt > .75) {
      this.reset()
      return false
    }
    const fps = Math.max(24, Math.min(120, target || 60))
    if (Math.abs(this.target - fps) > 3) {
      this.reset()
      this.target = fps
    }
    dt = Math.min(.12, dt)
    if (this.warmup > 0) {
      this.warmup -= dt
      return false
    }
    this.elapsed += dt
    this.frames++
    if (dt * fps > 1.34) this.late++
    if (this.elapsed < 1.5) return false
    const rate = this.frames / this.elapsed / fps
    const miss = this.late / this.frames
    this.stable = rate > .95 && miss < .07 ? this.stable + this.elapsed : 0
    this.elapsed = this.frames = this.late = 0
    const old = this.scale
    if (rate < .84 && miss > .13) {
      this.scale = Math.max(this.mobile ? .69 : .72, this.scale - (rate < .62 ? .14 : .08))
    } else if (this.stable >= 6) {
      this.scale = Math.min(1, this.scale + .06)
      this.stable = 0
    }
    return old !== this.scale
  }
}
