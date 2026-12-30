import test from 'node:test'
import assert from 'node:assert/strict'
import {FrameClock, frameRates} from '../src/rendering/frame-clock.ts'
import {RenderBudget, isQuality} from '../src/rendering/render-budget.ts'

test('render deadlines preserve driving time across display refresh rates', () => {
  assert.deepEqual(frameRates(true), [30, 60])
  for (const hz of [30, 60, 90, 120, 144, 165, 240]) {
    for (const cap of frameRates(false)) {
      const clock = new FrameClock()
      const start = 700
      clock.start(start)
      let seconds = 0, frames = 0
      for (let i = 1; i <= 10 * hz; i++) {
        const step = clock.step(start + i * 1000 / hz, cap)
        if (step > 0) frames++
        seconds += step
      }
      assert.ok(Math.abs(seconds - 10) < .04)
      assert.ok(Math.abs(frames - 10 * Math.min(hz, cap)) <= 2, hz + ' Hz at ' + cap)
      clock.start(30000)
      assert.equal(clock.step(30000, cap), 0)
      assert.equal(clock.step(30010, cap), .01)
    }
  }
})

test('adaptive resolution reduces sustained load, ignores pauses and recovers gradually', () => {
  for (const mobile of [false, true]) {
    const budget = new RenderBudget(mobile)
    function run(seconds, fps) {
      for (let i = 0; i < fps * seconds; i++) budget.sample(1 / fps)
    }
    run(12, 30)
    const floor = mobile ? .69 : .72
    assert.equal(budget.scale, floor)
    assert.equal(budget.sample(4), false)
    run(3, 60)
    assert.equal(budget.scale, floor)
    run(6, 60)
    assert.ok(budget.scale > floor && budget.scale < 1)
    run(40, 60)
    assert.equal(budget.scale, 1)
  }
})

test('manual presets respect pixel budgets and invalid stored values reset to auto', () => {
  const budget = new RenderBudget(true, 'high')
  const ratio = budget.ratio(2560, 1440, 3)
  assert.ok(2560 * 1440 * ratio ** 2 <= 930001)
  for (let i = 0; i < 600; i++) assert.equal(budget.sample(1 / 20), false)
  assert.equal(budget.scale, 1)
  for (const value of ['constructor', '__proto__', null, ['high'], 'unknown']) {
    assert.equal(isQuality(value), false)
    budget.set(value)
    assert.equal(budget.mode, 'auto')
  }
})
