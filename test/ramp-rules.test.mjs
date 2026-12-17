import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RAMPS,
  blurRamp,
  readRamp,
  READ_FAILED,
  changedRamps,
} from '../src/lib/ramp-rules.js'

test('RAMPS lists the tabs in order', () => {
  assert.deepEqual(RAMPS, ['gradient', 'fade', 'blur'])
})

test('blurRamp is the gradient of a progressive blur only', () => {
  const gradient = { stops: [] }
  assert.equal(blurRamp({ progressive: true, gradient }), gradient)
  // Made uniform again, a blur keeps its gradient
  assert.equal(blurRamp({ progressive: false, gradient }), null)
  // A Sketch without progressive blurs
  assert.equal(blurRamp({ gradient }), null)
  assert.equal(blurRamp({ progressive: true }), null)
  assert.equal(blurRamp(null), null)
})

test('readRamp gives null for a ramp Sketch fails to read', () => {
  assert.equal(readRamp(() => 'params'), 'params')
  assert.equal(
    readRamp(() => {
      throw new Error('mid-change')
    }),
    null
  )
  // The poll passes the ramp's last value, so a failed read keeps it
  assert.equal(
    readRamp(() => {
      throw new Error('mid-change')
    }, 'last params'),
    'last params'
  )
})

test('readRamp tells a failed read from a ramp that is gone', () => {
  const fail = () => {
    throw new Error('mid-change')
  }
  // After an edit, a failed read must not read as the ramp removed
  assert.equal(readRamp(fail, READ_FAILED), READ_FAILED)
  assert.equal(readRamp(() => null, READ_FAILED), null)
  // undefined gives the default, which is why READ_FAILED exists
  assert.equal(readRamp(fail, undefined), null)
})

const params = (start, shape = null) =>
  JSON.stringify([start, 'linear', '#00000000', 'rgb', 15, shape])
const load = (ramps, blurUniform = false) => ({
  ramps: { gradient: null, fade: null, blur: null, ...ramps },
  blurUniform,
})

test('changedRamps lists the ramps whose colors or settings changed', () => {
  const before = load({
    gradient: params('#ff0000ff'),
    fade: params('#000000ff'),
  })
  const after = load({
    gradient: params('#ff0000ff'),
    fade: params('#00000080'),
  })
  assert.deepEqual(changedRamps(before, after), ['fade'])
  assert.deepEqual(changedRamps(before, before), [])
})

test('changedRamps leaves out a ramp whose shape alone changed', () => {
  const before = load({ fade: params('#000000ff', { w: 1 }) })
  const after = load({ fade: params('#000000ff', { w: 2 }) })
  assert.deepEqual(changedRamps(before, after), [])
})

test('changedRamps counts a ramp added, removed, or a blur made uniform', () => {
  const before = load({ fade: params('#000000ff') })
  assert.deepEqual(changedRamps(before, load({})), ['fade'])
  assert.deepEqual(changedRamps(load({}), before), ['fade'])
  assert.deepEqual(changedRamps(load({}), load({}, true)), ['blur'])
})

test('changedRamps counts a ramp eased for the first time', () => {
  const before = '["#000000ff","linear","#00000000","rgb",2,null,true]'
  const after = '["#000000ff","linear","#00000000","rgb",2,null,false]'
  assert.deepEqual(
    changedRamps(
      { ramps: { gradient: null, fade: before, blur: null } },
      { ramps: { gradient: null, fade: after, blur: null } }
    ),
    ['fade']
  )
})
