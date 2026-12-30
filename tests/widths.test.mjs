import test from 'node:test'
import assert from 'node:assert/strict'
import { widthProfile, streetWidth, shortcutWidth } from '../src/track/widths.ts'

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} vs ${expected}`)

test('missing stops or zero length use the default and one stop sets a constant', () => {
  for (const stops of [undefined, null, []]) assert.equal(widthProfile(stops, 100, true, 5)(30), 5)
  assert.equal(widthProfile([[0, 8]], 0, true, 5)(0), 5)
  assert.equal(widthProfile([[.6, 8]], 100, false, 5)(-50), 8)
})

test('open profiles sort stops, ease both sides and preserve short segment cores', () => {
  const stops = [[.5, 6], [0, 4]]
  const width = widthProfile(stops, 100, false, 5)
  assert.deepEqual([-100, 34, 42, 50, 58, 66, 150].map(width), [4, 4, 4.3125, 5, 5.6875, 6, 6])
  assert.equal(stops[0][0], .5)
  const short = widthProfile([[0, 4], [.4, 8], [.5, 4]], 100, false, 5)
  close(short(42.3), 7.375)
  assert.equal(short(45), 8)
  close(short(47.7), 7.375)
})

test('closed profiles ease across the seam and use the last segment before the first stop', () => {
  const width = widthProfile([[0, 4], [.5, 6]], 100, true, 5)
  assert.deepEqual([-108, -8, 0, 8, 92, 100, 208].map(width), [5.6875, 5.6875, 5, 4.3125, 5.6875, 5, 4.3125])
  const offset = widthProfile([[.25, 4], [.75, 6]], 100, true, 5)
  assert.equal(offset(1), 6)
  assert.equal(offset(25), 5)
})

test('street bands taper, overlap, wrap independently of the base and clamp combined widths', () => {
  const base = s => 5 + s / 100
  assert.equal(streetWidth(base, [], 100, true), base)
  const width = streetWidth(base, [[10, 20, 40, 50, 2], [20, 25, 35, 40, -1]], 100, true)
  for (const [s, delta] of [[10, 0], [15, 1], [20, 2], [30, 1], [45, 1], [50, 0], [-85, 1], [130, 1]]) {
    close(width(s), base(s) + delta)
  }
  const clamped = streetWidth(() => 5, [[0, 10, 20, 30, -10], [30, 40, 50, 60, 20]], 100, false)
  assert.deepEqual([15, 45, 115].map(clamped), [2.5, 15, 5])
})

function branch({theme = 'forest', k = 0, parallel = false, len = 100} = {}) {
  return {
    track: {theme, w: 5, limitAt: () => 6},
    len, ds: 1, entryEnd: 5, exitStart: len - 5, parallel,
    pts: Array.from({length: len + 1}, (_, d) => ({d, nearest: d, gap: 30, other: 30, k})),
  }
}

test('shortcut widths depend on curvature, alley theme and parallel lanes', () => {
  for (const [options, expected] of [
    [{}, 6.06], [{k: -.017}, 5.67], [{theme: 'factory'}, 4.21],
    [{theme: 'falls', k: .02}, 4.54], [{theme: 'kowloon', parallel: true}, 6.1],
  ]) {
    const width = shortcutWidth(branch(options), () => 5, 0)
    assert.deepEqual([0, 10, 11, 90, 100].map(width), [5, 5, 5, 5, 5])
    close(width(50), expected)
  }
})

test('bridges, adjacent roads, shoulders and stretches under 21 m retain the original width', () => {
  const base = () => 5
  for (const obstruction of [{bridge: true}, {gap: 14}, {other: 15}]) {
    const road = branch()
    for (const point of road.pts) if (point.d >= 30 && point.d <= 70) Object.assign(point, obstruction)
    assert.equal(shortcutWidth(road, base, 1), base)
  }
  const road = branch()
  for (const point of road.pts) point.gap = 14
  close(shortcutWidth(road, base, 0)(50), 6.06)
  assert.equal(shortcutWidth(road, base, 1), base)
  close(shortcutWidth(branch({len: 42}), base, 0)(21), 6.06)
})

test('long shortcuts have a second band in the middle except on parallel lanes', () => {
  for (const [options, expected] of [[{}, 5.31], [{theme: 'santorini'}, 5.12], [{parallel: true}, 6.1]]) {
    const width = shortcutWidth(branch({...options, len: 200}), () => 5, 0)
    close(width(100), expected)
  }
})
