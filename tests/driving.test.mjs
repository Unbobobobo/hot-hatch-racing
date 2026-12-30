import test from 'node:test'
import assert from 'node:assert/strict'
import { transmission } from '../src/driving/transmission.ts'
import { driveSetup, clearAxles, driveForce, axleBalance } from '../src/driving/driveline.ts'
import { driftSetup, advanceMiniBoost, cancelMiniBoost, driftFlameTime } from '../src/driving/drift-boost.ts'
import { focusIndex, miniIndex } from '../src/driving/catalog.ts'

const dt = 1 / 120
const dimensions = { base: 2.63, long: 4.354 }
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`)

test('gear counts, drivetrain layouts and shift timing cover every stored garage slot', () => {
  // Retired entries keep their positions for compatibility with older saves.
  const gearCounts = ['766', '777', '886', '888', '788', '788', '777', '766', '866', '777']
  const drives = ['FAA', 'FAA', 'RRR', 'RAR', 'FAA', 'FAA', 'FFA', 'FFF', 'FFA', 'FFF']
  for (const [model, gears] of gearCounts.entries()) {
    for (const tier of [0, 1, 2]) {
      const box = transmission(model, tier)
      const setup = driveSetup(model, tier, dimensions)
      assert.equal(box.gearCount, Number(gears[tier]))
      assert.equal(box.limits.length, box.gearCount + 1)
      assert.equal(box.limits[0], 0)
      assert.ok(box.limits.slice(1).every((cap, i) => cap > box.limits[i]))
      assert.ok(Object.isFrozen(box) && Object.isFrozen(box.limits))
      close(box.perfectTime, box.autoTime * .75)
      assert.equal(setup.drive[0], drives[model][tier])
      assert.equal(setup.chassis.agility, 1)
      assert.ok(Object.isFrozen(setup.chassis))
      assert.equal(setup.chassis.liftYaw, model === miniIndex ? [.06, .08, .10][tier] : undefined)
    }
    assert.equal(transmission(model, 99), transmission(model, 0))
  }
})

function carFor(model, tier) {
  const spec = driveSetup(model, tier, dimensions)
  const car = { spec, v: 32, vy: -2, steer: .95, off: false }
  clearAxles(car)
  return car
}

test('front, rear and coupled axles split torque differently and recover after countersteer', () => {
  const front = carFor(1, 0), rear = carFor(2, 2), both = carFor(1, 2)
  for (const car of [front, rear, both]) {
    for (let i = 0; i < 60; i++) {
      const force = driveForce(car, 13.5, car.steer, dt)
      close(force, car.frontForce + car.rearForce)
      axleBalance(car, car.v, false, false, dt)
    }
  }
  assert.equal(front.rearForce, 0)
  assert.equal(rear.frontForce, 0)
  assert.ok(front.frontPush > rear.frontPush)
  assert.ok(both.rearShare > both.spec.chassis.rearCruise && both.rearShare < both.spec.chassis.rearLoaded)
  assert.ok(rear.rearSlip > 0 && rear.yawAssist > 0)
  const before = rear.rearSlip
  rear.steer *= -1
  axleBalance(rear, rear.v, false, false, dt)
  assert.ok(rear.rearSlip < before)
  assert.equal(rear.yawAssist, 0)
  clearAxles(both)
  assert.equal(both.rearShare, both.spec.chassis.rearCruise)
  assert.deepEqual([both.frontForce, both.rearForce, both.frontPush, both.rearSlip, both.yawAssist, both.sideRecovery], [0, 0, 0, 0, 0, 1])
})

const road = { widthAt: () => 5, at: () => ({yaw: -Math.PI + .04}) }
const race = { track: road, manual: false, needsReset: false, penaltyLeft: 0 }

function slide() {
  const spec = { ...transmission(1, 2), miniBoost: driftSetup(1, 2, 0), speed: 1 }
  const car = {
    spec, v: 22, vy: 3, yaw: Math.PI - .04, turn: .2, jump: null, off: false,
    route: null, nitro: 0, chase: 0, forwardGear: 2, s: 10, u: 0, d: 0,
    driftBoost: 0, driftTime: 0, driftStart: 0, driftExit: 0, driftPower: 0, driftLock: 0
  }
  for (let i = 0; i < Math.ceil(spec.miniBoost.hold / dt); i++) {
    advanceMiniBoost(race, car, dt, {hand: true})
    car.s += car.v * dt
  }
  car.vy = 0
  return car
}

test('an eligible slide releases once across the heading wrap and respects the manual gear limit', () => {
  const car = slide()
  advanceMiniBoost(race, car, dt, {})
  assert.equal(car.driftBoost, 0)
  advanceMiniBoost(race, car, dt, {up: true})
  assert.equal(car.driftBoost, driftFlameTime)
  for (let i = 0; i < 80; i++) advanceMiniBoost(race, car, dt, {up: true})
  close(car.v, 22 + 2.2 / 3.6)
  assert.equal(car.driftBoost, 0)
  const manual = slide()
  manual.v = manual.spec.limits[2] - .05
  for (let i = 0; i < 60; i++) advanceMiniBoost({...race, manual: true}, manual, dt, {up: true})
  assert.equal(manual.v, manual.spec.limits[2])
})

test('contact, braking, nitro and a narrow branch interrupt a pending exit boost', () => {
  assert.equal(driftSetup(focusIndex, 2, 5), null)
  for (const [change, keys] of [
    [car => cancelMiniBoost(car, .75), {}],
    [car => { car.nitro = .1 }, {}],
    [car => { car.route = {...road, parallel: false}; car.d = 4.4 }, {}],
    [() => {}, {brake: true}]
  ]) {
    const car = slide()
    change(car)
    advanceMiniBoost(race, car, dt, {up: true, ...keys})
    assert.deepEqual([car.v, car.driftPower, car.driftBoost, car.driftExit, car.driftTime], [22, 0, 0, 0, 0])
  }
})
