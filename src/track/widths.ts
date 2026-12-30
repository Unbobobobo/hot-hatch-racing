import type { WidthStop } from './identity.ts'

type WidthAt = (distance: number) => number
type WidthBand = readonly [from: number, fullFrom: number, fullTo: number, to: number, delta: number]

interface ShortcutPoint {
  readonly d: number
  readonly bridge?: boolean
  readonly gap: number
  readonly nearest: number
  readonly other: number
  readonly k: number
}

interface ShortcutRoad {
  readonly track: {
    readonly theme: string
    readonly w: number
    limitAt(distance: number): number
  }
  readonly pts: readonly ShortcutPoint[]
  readonly len: number
  readonly ds: number
  readonly entryEnd: number
  readonly exitStart: number
  readonly parallel: boolean
}

// Each authored segment owns one width. The shared eased transition occupies
// less than half of either adjacent segment, so even a short span has a core.
export function widthProfile(
  stops: readonly WidthStop[] | null | undefined, length: number, closed: boolean, defaultHalf: number,
): WidthAt {
  if (!stops?.length || !length) return () => defaultHalf
  const rows = stops.map(([u, w]) => ({s: u * length, w})).sort((a, b) => a.s - b.s)
  const first = rows[0]!
  if (rows.length === 1) return () => first.w
  const n = rows.length
  const wrap = (s: number) => ((s % length) + length) % length
  const transitions: { s: number, a: number, b: number, r: number }[] = []
  for (let i = closed ? 0 : 1; i < n; i++) {
    const p = rows[(i + n - 1) % n]!, q = rows[i]!
    if (p.w === q.w) continue
    const before = q.s - p.s + (i === 0 ? length : 0)
    const after = (rows[i + 1]?.s ?? (length + (closed ? first.s : 0))) - q.s
    const r = Math.max(.001, Math.min(.46 * before, .46 * after, 10 + Math.abs(q.w - p.w) * 3))
    transitions.push({s: q.s, a: p.w, b: q.w, r})
  }
  return distance => {
    const s = closed ? wrap(distance) : Math.min(length, Math.max(0, distance))
    for (const {s: x, a, b, r} of transitions) {
      let delta = s - x
      if (closed) delta -= Math.round(delta / length) * length
      if (Math.abs(delta) > r) continue
      const f = (delta / r + 1) / 2
      return a + (b - a) * f * f * (3 - 2 * f)
    }
    let lo = 0, hi = n
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (rows[mid]!.s <= s) lo = mid + 1
      else hi = mid
    }
    return rows[lo ? lo - 1 : closed ? n - 1 : 0]!.w
  }
}

// Local shoulders taper over the whole transition. Add them to authored
// widths so an existing narrow lane or crossroads keeps its own profile.
export function streetWidth(
  base: WidthAt, bands: readonly WidthBand[] | null | undefined, length: number, closed: boolean,
): WidthAt {
  if (!bands?.length) return base
  const ease = (a: number, b: number, s: number) => {
    const f = Math.max(0, Math.min(1, (s - a) / (b - a)))
    return f * f * (3 - 2 * f)
  }
  return s => {
    const d = closed ? ((s % length) + length) % length : s
    let width = base(s)
    for (const [from, fullFrom, fullTo, to, delta] of bands) {
      if (d > from && d < to) width += delta * ease(from, fullFrom, d) * (1 - ease(fullTo, to, d))
    }
    return Math.max(2.5, Math.min(15, width))
  }
}

// Tune unmarked side roads in their separated stretches. Endpoints, shared
// tarmac and the edge above a receiving deck keep the authored cross-section.
export function shortcutWidth(road: ShortcutRoad, base: WidthAt, shoulder: number): WidthAt {
  const {track, pts, len, entryEnd, exitStart} = road
  const alley = ['factory', 'kowloon', 'santorini', 'falls'].includes(track.theme)
  const bands: WidthBand[] = []
  const separated = (p: ShortcutPoint) => p.d > entryEnd + 5 && p.d < exitStart - 5 && !p.bridge &&
    Math.min(p.gap - track.limitAt(p.nearest), p.other - track.w - 2.27) > base(p.d) + shoulder + 2.7
  let from: number | null = null
  function fit(to: number): void {
    if (from === null) return
    const length = to - from
    if (length >= 21) {
      const ramp = Math.min(29, length * .32)
      // SlipRoad samples both endpoints and every ds along the branch.
      const mid = pts[Math.round((from + to) / (2 * road.ds))]!
      const tight = Math.abs(mid.k) > .016
      const delta = road.parallel ? 1.10 : alley ? (tight ? -.46 : -.79) : tight ? .67 : 1.06
      bands.push([from, from + ramp, to - ramp, to, delta])
      if (!road.parallel && length > 118) {
        const a = from + length * .37, b = from + length * .70, e = Math.min(22, (b - a) * .24)
        bands.push([a, a + e, b - e, b, alley ? .91 : -.75])
      }
    }
    from = null
  }
  for (const p of pts) {
    if (separated(p)) {
      if (from === null) from = p.d
    } else fit(p.d)
  }
  fit(len)
  return streetWidth(base, bands, len, false)
}
