import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RAMPS,
  rampToShow,
  missingMessage,
  nameSettings,
  editorSnapshot,
  restoreSnapshot,
  shapeOf,
  withShape,
  fadeGradient,
} from '../resources/components/helpers/ramps.js'

const P = ['#000000ff', 'linear', '#00000000', 'rgb', 15, null]
const all = { gradient: P, fade: P, blur: P }
const none = { gradient: null, fade: null, blur: null }

test('RAMPS lists the tabs in order', () => {
  assert.deepEqual(RAMPS, ['gradient', 'fade', 'blur'])
})

test('rampToShow keeps the current ramp on a reload of the same layer', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: P, fade: null, blur: null },
      current: 'fade',
      lastClicked: 'fade',
      layerChanged: false,
    }),
    'fade'
  )
})

test('rampToShow goes to a ramp the layer just got, from an empty tab', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: null, fade: P, blur: null },
      current: 'gradient',
      lastClicked: 'gradient',
      layerChanged: false,
      before: { ramps: none, blurUniform: false },
    }),
    'fade'
  )
})

test('rampToShow stays put for a Layer Blur added uniform', () => {
  assert.equal(
    rampToShow({
      ramps: none,
      blurUniform: true,
      current: 'gradient',
      lastClicked: 'gradient',
      layerChanged: false,
      before: { ramps: none, blurUniform: false },
    }),
    'gradient'
  )
})

test('rampToShow goes from a uniform Layer Blur to a Fade just added', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: null, fade: P, blur: null },
      blurUniform: true,
      current: 'blur',
      lastClicked: 'blur',
      layerChanged: false,
      before: { ramps: none, blurUniform: true },
    }),
    'fade'
  )
})

test('rampToShow stays on a uniform Layer Blur made progressive', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: null, fade: null, blur: P },
      blurUniform: false,
      current: 'blur',
      lastClicked: 'blur',
      layerChanged: false,
      before: { ramps: none, blurUniform: true },
    }),
    'blur'
  )
})

test('rampToShow goes to a Layer Blur once it is made progressive', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: null, fade: null, blur: P },
      blurUniform: false,
      current: 'gradient',
      lastClicked: 'gradient',
      layerChanged: false,
      before: { ramps: none, blurUniform: true },
    }),
    'blur'
  )
})

test('rampToShow stays on a tab with a ramp when another appears', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: P, fade: P, blur: null },
      current: 'gradient',
      lastClicked: 'gradient',
      layerChanged: false,
      before: { ramps: { gradient: P, fade: null, blur: null } },
    }),
    'gradient'
  )
})

test('rampToShow stays on an empty tab when nothing new appears', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: null, fade: P, blur: null },
      current: 'gradient',
      lastClicked: 'gradient',
      layerChanged: false,
      before: { ramps: { gradient: null, fade: P, blur: null } },
    }),
    'gradient'
  )
})

test('rampToShow picks the last clicked ramp on a new layer if it has it', () => {
  assert.equal(
    rampToShow({
      ramps: all,
      current: 'gradient',
      lastClicked: 'blur',
      layerChanged: true,
    }),
    'blur'
  )
})

test('rampToShow otherwise picks the first ramp the layer has', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: null, fade: P, blur: P },
      current: 'gradient',
      lastClicked: 'gradient',
      layerChanged: true,
    }),
    'fade'
  )
})

test('rampToShow counts a uniform blur as having Blur', () => {
  assert.equal(
    rampToShow({
      ramps: none,
      blurUniform: true,
      current: 'gradient',
      lastClicked: 'fade',
      layerChanged: true,
    }),
    'blur'
  )
})

test('rampToShow falls back to Gradient when the layer has none', () => {
  assert.equal(
    rampToShow({
      ramps: none,
      current: 'blur',
      lastClicked: 'blur',
      layerChanged: true,
    }),
    'gradient'
  )
})

test('missingMessage says what the layer lacks', () => {
  assert.equal(
    missingMessage('gradient', { gradient: null }, false),
    'This layer has no gradient fill'
  )
  assert.equal(
    missingMessage('fade', { fade: null }, false),
    'This layer has no Fade'
  )
  assert.equal(
    missingMessage('blur', { blur: null }, false),
    'This layer has no Layer Blur'
  )
  assert.equal(
    missingMessage('blur', { blur: null }, true),
    'This Layer Blur is uniform'
  )
})

test('missingMessage is null when the layer has the ramp', () => {
  assert.equal(missingMessage('fade', { fade: P }, false), null)
})

test('nameSettings keeps the color space for a gradient', () => {
  assert.equal(
    nameSettings({
      ramp: 'gradient',
      timingFunction: 'ease-in',
      colorSpace: 'lrgb',
      colorStops: 15,
    }),
    'ease-in;lrgb;15'
  )
})

test('nameSettings drops the color space for Fade and Blur', () => {
  assert.equal(
    nameSettings({
      ramp: 'fade',
      timingFunction: 'ease-in',
      colorSpace: 'rgb',
      colorStops: 15,
    }),
    'ease-in;15'
  )
  assert.equal(
    nameSettings({
      ramp: 'blur',
      timingFunction: 'cubic-bezier',
      xyxy: '0.42, 0, 1, 1',
      colorStops: 9,
    }),
    'cubic-bezier(0.42, 0, 1, 1);9'
  )
})

test('nameSettings writes an advanced ease as its cubic-bezier', () => {
  assert.equal(
    nameSettings({
      ramp: 'fade',
      timingFunction: 'ease-in',
      timingFunctionAdvanced: 'cubic',
      xyxy: '0.55, 0.06, 0.68, 0.19',
      colorStops: 15,
    }),
    'cubic-bezier(0.55, 0.06, 0.68, 0.19);15'
  )
})

test('nameSettings writes steps without stops count', () => {
  assert.equal(
    nameSettings({
      ramp: 'fade',
      timingFunction: 'steps',
      steps: { number: 5, skip: 'skip-none' },
    }),
    'steps(5, skip-none)'
  )
  assert.equal(
    nameSettings({
      ramp: 'gradient',
      timingFunction: 'steps',
      steps: { number: 5, skip: 'skip-none' },
      colorSpace: 'hsl',
    }),
    'steps(5, skip-none);hsl'
  )
})

test('nameSettings gives null for an unknown easing', () => {
  assert.equal(nameSettings({ ramp: 'gradient', timingFunction: 'x' }), null)
})

const editor = () => ({
  startColor: '#ff0000ff',
  stopColor: '#0000ffff',
  timingFunction: 'ease-in',
  timingFunctionAdvanced: 'sine',
  curveMemory: null,
  colorSpace: 'oklch',
  colorStops: 9,
  shape: { w: 1 },
  gradient: {
    ease1: { x: 0.12, y: 0 },
    ease2: { x: 0.39, y: 0 },
    steps: { number: 6, skip: 'skip-none' },
  },
})

test('editorSnapshot keeps the easing as picked, not as saved', () => {
  const snapshot = editorSnapshot(editor())
  assert.equal(snapshot.timingFunction, 'ease-in')
  assert.equal(snapshot.timingFunctionAdvanced, 'sine')
  assert.equal(snapshot.colorStops, 9)
  assert.deepEqual(snapshot.gradient, editor().gradient)
  assert.equal('shape' in snapshot, false)
})

test('editorSnapshot is a copy: later edits leave it alone', () => {
  const state = editor()
  state.curveMemory = { timingFunction: 'ease', params: { x1: 0.25 } }
  const snapshot = editorSnapshot(state)
  state.gradient.ease1.x = 0.9
  state.curveMemory.params.x1 = 0.5
  assert.equal(snapshot.gradient.ease1.x, 0.12)
  assert.equal(snapshot.curveMemory.params.x1, 0.25)
})

test('restoreSnapshot puts the editor back as it was', () => {
  const snapshot = editorSnapshot({
    ...editor(),
    timingFunction: 'linear',
    timingFunctionAdvanced: '',
    curveMemory: { timingFunction: 'cubic-bezier', params: { x1: 0.3 } },
  })
  const state = editor()
  const { ease1 } = state.gradient
  restoreSnapshot(state, snapshot)
  assert.equal(state.timingFunction, 'linear')
  assert.equal(state.timingFunctionAdvanced, '')
  assert.deepEqual(state.curveMemory, snapshot.curveMemory)
  assert.notEqual(state.curveMemory, snapshot.curveMemory)
  // The same handle objects, with the snapshot's numbers
  assert.equal(state.gradient.ease1, ease1)
  assert.deepEqual(state.gradient, snapshot.gradient)
})

test('shapeOf reads the shape from params, or null', () => {
  assert.deepEqual(shapeOf(JSON.stringify([...P.slice(0, 5), { w: 2 }])), {
    w: 2,
  })
  assert.equal(shapeOf(JSON.stringify(P)), null)
  assert.equal(shapeOf(null), null)
})

test('withShape swaps the shape and leaves null params alone', () => {
  const json = JSON.stringify(P)
  assert.deepEqual(JSON.parse(withShape(json, { w: 2 }))[5], { w: 2 })
  assert.equal(JSON.parse(withShape(json, undefined))[5], null)
  assert.equal(withShape(null, { w: 2 }), null)
})

const stops = [
  { position: 0, color: [0, 0, 0, 1] },
  { position: 0.5, color: [0, 0, 0, 0.5] },
  { position: 1, color: [0, 0, 0, 0] },
]

test('fadeGradient puts each stop at its position, in black at its alpha', () => {
  assert.equal(
    fadeGradient(stops),
    'linear-gradient(90deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.5) 50%, rgba(0, 0, 0, 0) 100%)'
  )
})

test('fadeGradient rounds long positions and alphas', () => {
  const out = fadeGradient([
    { position: 1 / 3, color: [0, 0, 0, 2 / 3] },
    { position: 1, color: [0, 0, 0, 0] },
  ])
  assert.equal(
    out,
    'linear-gradient(90deg, rgba(0, 0, 0, 0.667) 33.33%, rgba(0, 0, 0, 0) 100%)'
  )
})

test('fadeGradient has nothing to draw with fewer than 2 stops', () => {
  assert.equal(fadeGradient([]), 'none')
  assert.equal(fadeGradient([stops[0]]), 'none')
})
