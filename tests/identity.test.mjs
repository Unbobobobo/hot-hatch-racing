import test from 'node:test'
import assert from 'node:assert/strict'
import {layoutKey, courseKey, scoreKeyFor, trackKey, winBoardKey} from '../src/track/identity.ts'
import {designs} from '../sketches.js'

const base = {points: [[0, 0, 0], [1, 10, 0], [0, 24, 1]], laps: 2}

test('only physical layout changes invalidate a geometry key', () => {
  const key = layoutKey(base)
  assert.equal(layoutKey({...base, name: 'New name'}), key)
  assert.equal(layoutKey({...base, points: structuredClone(base.points)}), key)
  for (const change of [
    {open: true}, {width: 8}, {widthStops: [[0, 3]]}, {crossings: [{upper: 'flat'}]},
    {shortcuts: [1]}, {jumps: [1]}, {manualCuts: [1]},
  ]) {
    assert.notEqual(layoutKey({...base, ...change}), key)
    assert.equal(layoutKey(base), key)
  }
})

test('laps and modes partition times, invalid courses cannot enter a board', () => {
  const key = courseKey(base)
  assert.equal(courseKey({...base, laps: 1}), key + '-one')
  assert.equal(courseKey({...base, laps: 3}), key + '-laps3')
  assert.equal(courseKey({...base, open: true, laps: 1}), layoutKey({...base, open: true}))
  assert.equal(scoreKeyFor(base), key)
  assert.equal(scoreKeyFor(base, true), key + '-solo')
  assert.equal(trackKey(base), key + '-race')
  assert.equal(trackKey({...base, solo: true}), key + '-solo')
  for (const t of [null, {points: []}, {...base, practice: true}, {...base, streetFlow: {recordKey: 'invalid'}}]) {
    assert.equal(trackKey(t), null)
  }
})

test('existing course slots retain their win totals across layout revisions', () => {
  const wins = [
    '19nr6zy', 'y81fr9-one', '88zmm7', 'khnv51', 'mn26yw', '8qojee', '1967c12-one',
    '1n6he97-laps3', '388d1i', '1n973yw', '1idmzec', '1mieemo', '1q3lqfp-one', '1p6bo2s-one',
  ]
  const keys = new Set()
  for (const [i, id] of wins.entries()) {
    const track = designs.find(t => t.source === i + 1)
    assert.ok(track, 'missing career slot ' + (i + 1))
    assert.equal(winBoardKey(track), 'times-' + id)
    const key = trackKey({...track, solo: true})
    assert.ok(key)
    keys.add(key)
  }
  assert.equal(keys.size, wins.length)
  const first = {...base, source: 14}
  const second = {...first, width: 10}
  assert.notEqual(trackKey(first), trackKey(second))
  assert.equal(winBoardKey(first), winBoardKey(second))
})
