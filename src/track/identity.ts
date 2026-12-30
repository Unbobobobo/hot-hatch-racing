// Keep the field order, normalization, and integer operations stable: these
// keys address historical local results, cloud saves and the public boards.
type LayoutPoint = readonly [east: number, south: number, height: number]
export type WidthStop = readonly [fraction: number, halfWidth: number]

export interface Layout {
  readonly points: readonly LayoutPoint[]
  readonly open?: boolean
  readonly width?: number
  readonly widthStops?: readonly WidthStop[]
  readonly crossings?: readonly { readonly upper?: string }[]
  readonly shortcuts?: readonly unknown[]
  readonly manualCuts?: readonly unknown[]
  readonly jumps?: readonly unknown[]
}

export interface Course extends Layout {
  readonly source?: number
  readonly laps?: number
  readonly practice?: boolean
  readonly solo?: boolean
  readonly streetFlow?: { readonly recordKey?: string }
}

interface CachedLayout {
  readonly variant: string
  readonly open: boolean
  readonly shortcuts: Layout['shortcuts']
  readonly cuts: Layout['manualCuts']
  readonly jumps: Layout['jumps']
  readonly key: string
}
const known = new WeakMap<Layout['points'], CachedLayout>()

export function layoutKey(t: Layout): string {
  const variant = t.width || t.widthStops || t.crossings?.some(x => x.upper === 'flat')
    ? JSON.stringify([t.width || 0, t.widthStops || [], t.crossings?.filter(x => x.upper === 'flat') || []])
    : ''
  const cached = known.get(t.points)
  if (cached && cached.variant === variant && cached.open === !!t.open &&
      cached.shortcuts === t.shortcuts && cached.cuts === t.manualCuts && cached.jumps === t.jumps) {
    return cached.key
  }
  let n = 2166136261
  const geometry = JSON.stringify([!!t.open, t.points, t.shortcuts || [], t.manualCuts || [], t.jumps || []])
  for (const ch of geometry + variant) n = Math.imul(n ^ ch.charCodeAt(0), 16777619)
  const key = 'times-' + (n >>> 0).toString(36)
  known.set(t.points, {key, variant, open: !!t.open, shortcuts: t.shortcuts, cuts: t.manualCuts, jumps: t.jumps})
  return key
}

export function courseKey(t: Course): string {
  const laps = t.laps ?? 0
  const distance = !t.open && laps === 1 ? '-one' : laps > 2 ? '-laps' + laps : ''
  return (t.streetFlow?.recordKey ?? layoutKey(t)) + distance
}

export function scoreKeyFor(t: Course, solo = t.solo): string {
  return courseKey(t) + (solo ? '-solo' : '')
}

// Victory totals follow career slots even when road geometry changes.
const originalWinBoards = new Map([[13, 'times-1q3lqfp-one'], [14, 'times-1p6bo2s-one']])
export function winBoardKey(t: Course): string {
  return originalWinBoards.get(t.source ?? -1) ?? courseKey(t)
}

export function trackKey(t: Course | null | undefined): string | null {
  if (!t || t.practice || !Array.isArray(t.points) || t.points.length < 2) return null
  const base = courseKey(t)
  return /^times-[a-z0-9]+(?:-one|-laps[3-9])?$/.test(base)
    ? base + (t.solo ? '-solo' : '-race') : null
}
