// The page's store, run under Node with the plugin bridge stubbed (see
// store-hooks.mjs): what switching tabs and reloading a layer keep.
import test from 'node:test'
import assert from 'node:assert/strict'
import './store-hooks.mjs'
import { calls } from './plugin-call-stub.mjs'

const {
  default: store,
  whileMuted,
  whileDeferred,
  tabOf,
} = await import('../resources/store/index.js')
const {
  easeMapAdvanced,
} = await import('../resources/components/helpers/ease-map.js')

const { state } = store
const gradient = ['#ff0000ff', 'ease-in', '#0000ffff', 'lrgb', 15, null]
const fade = ['#000000ff', 'ease-out', '#00000000', 'rgb', 15, null]
const params = array => JSON.stringify(array)

let layers = 0
// A new layer with a gradient and a Fade, shown on its Gradient tab
function loadNewLayer(ramps = { gradient, fade }) {
  layers += 1
  state.lastRamp = 'gradient'
  whileMuted(() =>
    store.commit('loadLayer', {
      ramps: {
        gradient: ramps.gradient ? params(ramps.gradient) : null,
        fade: ramps.fade ? params(ramps.fade) : null,
        blur: null,
      },
      blurUniform: false,
      layerId: `layer-${layers}`,
    })
  )
  calls.length = 0
}

// The same layer again, as the plugin sends it after Sketch changed it
function reloadLayer(ramps, changed) {
  whileMuted(() =>
    store.commit('loadLayer', {
      ramps: {
        gradient: params(ramps.gradient),
        fade: params(ramps.fade),
        blur: null,
      },
      blurUniform: false,
      changed,
      layerId: state.targetId,
    })
  )
}

const lastEdit = () => {
  const edits = calls.filter(([action]) => action === 'updateLayer')
  return JSON.parse(edits[edits.length - 1][1])
}

const handles = () => {
  const { ease1, ease2 } = state.gradient
  return [ease1.x, ease1.y, ease2.x, ease2.y]
}

test('a ramp on Linear is still on Linear after a tab round trip', () => {
  loadNewLayer()
  store.commit('setRamp', 'fade')
  store.commit('setTab', 'linear')
  store.commit('setRamp', 'gradient')
  store.commit('setRamp', 'fade')
  assert.equal(state.timingFunction, 'linear')
  assert.equal(tabOf(state), 'linear')

  // The next edit saves Linear and spaces the stops evenly
  state.colorStops = 5
  store.commit('updateLayerName')
  const edit = lastEdit()
  assert.equal(edit.ramp, 'fade')
  assert.equal(edit.settings, 'linear;5')
  edit.stops.forEach((stop, i) => {
    assert.ok(Math.abs(stop.position - i / 4) < 0.001, `stop ${i}`)
  })
})

test('a typed preset keeps its type after a tab round trip', () => {
  loadNewLayer()
  store.commit('setTiming', {
    timingFunction: 'ease-in',
    timingFunctionAdvanced: 'sine',
  })
  store.commit('setRamp', 'fade')
  assert.equal(state.timingFunction, 'ease-out')
  store.commit('setRamp', 'gradient')
  assert.equal(state.timingFunction, 'ease-in')
  assert.equal(state.timingFunctionAdvanced, 'sine')
  const { x1, y1, x2, y2 } = easeMapAdvanced['ease-in-sine']
  assert.deepEqual(handles(), [x1, y1, x2, y2])
})

test('the Curve tab still goes back to its curve after a tab round trip', () => {
  loadNewLayer()
  const params = { x1: 0.1, y1: 0.2, x2: 0.3, y2: 0.9 }
  store.commit('setTiming', { timingFunction: 'cubic-bezier', params })
  store.commit('setTab', 'steps')
  store.commit('setRamp', 'fade')
  store.commit('setRamp', 'gradient')
  assert.equal(tabOf(state), 'steps')
  store.commit('setTab', 'curve')
  assert.equal(state.timingFunction, 'cubic-bezier')
  assert.deepEqual(handles(), [0.1, 0.2, 0.3, 0.9])
})

test('a tab not left since the layer loaded comes from the plugin', () => {
  loadNewLayer()
  store.commit('setRamp', 'fade')
  assert.equal(state.timingFunction, 'ease-out')
  assert.equal(state.startColor, '#000000ff')
  assert.equal(state.colorSpace, 'rgb')
})

test('another layer forgets the tabs left on the one before', () => {
  loadNewLayer()
  store.commit('setRamp', 'fade')
  store.commit('setTab', 'linear')
  store.commit('setRamp', 'gradient')
  loadNewLayer()
  store.commit('setRamp', 'fade')
  assert.equal(state.timingFunction, 'ease-out')
})

test('a click on the tab already shown still remembers it', () => {
  loadNewLayer()
  state.lastRamp = 'blur'
  store.commit('setRamp', 'gradient')
  assert.equal(state.lastRamp, 'gradient')
  assert.deepEqual(calls, [['rememberRamp', 'gradient']])
})

test('Sketch changing another ramp leaves the tab on screen alone', () => {
  loadNewLayer()
  store.commit('setTiming', {
    timingFunction: 'ease-in',
    timingFunctionAdvanced: 'sine',
  })
  const changedFade = fade.slice()
  changedFade[0] = '#00000080'
  reloadLayer({ gradient, fade: changedFade }, ['fade'])
  assert.equal(state.timingFunction, 'ease-in')
  assert.equal(state.timingFunctionAdvanced, 'sine')
  // The Fade's tab loads what Sketch has now
  store.commit('setRamp', 'fade')
  assert.equal(state.startColor, '#00000080')
})

test('Sketch changing a tab you left drops what you left it as', () => {
  loadNewLayer()
  store.commit('setRamp', 'fade')
  store.commit('setTab', 'linear')
  store.commit('setRamp', 'gradient')
  const changedFade = fade.slice()
  changedFade[2] = '#00000040'
  reloadLayer({ gradient, fade: changedFade }, ['fade'])
  store.commit('setRamp', 'fade')
  assert.equal(state.timingFunction, 'ease-out')
  assert.equal(state.stopColor, '#00000040')
})

test("a tab you left that Sketch didn't change comes back as you left it", () => {
  loadNewLayer()
  store.commit('setRamp', 'fade')
  store.commit('setTab', 'linear')
  store.commit('setRamp', 'gradient')
  const changedGradient = gradient.slice()
  changedGradient[0] = '#00ff00ff'
  reloadLayer({ gradient: changedGradient, fade }, ['gradient'])
  // The tab on screen was changed in Sketch: it reloads
  assert.equal(state.startColor, '#00ff00ff')
  store.commit('setRamp', 'fade')
  assert.equal(state.timingFunction, 'linear')
})

test('Sketch changing the ramp on screen reloads it', () => {
  loadNewLayer()
  store.commit('setTab', 'linear')
  const changedGradient = gradient.slice()
  changedGradient[1] = 'ease-in-out'
  reloadLayer({ gradient: changedGradient, fade }, ['gradient'])
  assert.equal(state.timingFunction, 'ease-in-out')
})

test('a held-back edit still lands on its ramp after a tab switch', () => {
  loadNewLayer()
  store.commit('setRamp', 'fade')
  calls.length = 0
  whileDeferred(10000, () => store.commit('setTab', 'linear'))
  assert.equal(calls.length, 0)
  store.commit('setRamp', 'gradient')
  assert.equal(calls[0][0], 'updateLayer')
  assert.equal(JSON.parse(calls[0][1]).ramp, 'fade')
})

test('a Fade added in Sketch shows on its tab when the Gradient tab is empty', () => {
  loadNewLayer({ gradient: null, fade: null })
  assert.equal(state.ramp, 'gradient')
  whileMuted(() =>
    store.commit('loadLayer', {
      ramps: { gradient: null, fade: params(fade), blur: null },
      blurUniform: false,
      changed: ['fade'],
      layerId: state.targetId,
    })
  )
  assert.equal(state.ramp, 'fade')
  assert.equal(state.timingFunction, 'ease-out')
})

// A Fade the plugin hasn't eased: Sketch's own two stops, no settings
const newFade = ['#000000ff', 'linear', '#00000000', 'rgb', 2, null, true]

test('a ramp the plugin has not eased shows the layer’s own stops', () => {
  loadNewLayer({ gradient, fade: newFade })
  store.commit('setRamp', 'fade')
  assert.equal(state.colorStops, 2)
  assert.equal(tabOf(state), 'linear')
  assert.equal(calls.filter(([a]) => a === 'updateLayer').length, 0)
})

test('the first easing edit of a ramp not yet eased uses 15 stops', () => {
  loadNewLayer({ gradient, fade: newFade })
  store.commit('setRamp', 'fade')
  store.commit('setTiming', { timingFunction: 'ease-in' })
  assert.equal(state.colorStops, 15)
  assert.equal(lastEdit().settings, 'ease-in;15')
  assert.equal(lastEdit().stops.length, 15)
})

test('picking the stops of a ramp not yet eased keeps them', () => {
  loadNewLayer({ gradient, fade: newFade })
  store.commit('setRamp', 'fade')
  state.uneased = false
  state.colorStops = 5
  store.commit('updateLayerName')
  assert.equal(lastEdit().settings, 'linear;5')
})

test('a ramp not yet eased stays so after a tab round trip', () => {
  loadNewLayer({ gradient, fade: newFade })
  store.commit('setRamp', 'fade')
  store.commit('setRamp', 'gradient')
  store.commit('setRamp', 'fade')
  assert.equal(state.colorStops, 2)
  store.commit('setTab', 'curve')
  assert.equal(state.colorStops, 15)
})

test('a tab the layer lacks shows the defaults, not the tab you left', () => {
  loadNewLayer({
    gradient: ['#ff0000ff', 'linear', '#0000ffff', 'lrgb', 8, null],
    fade: null,
  })
  assert.equal(Number(state.colorStops), 8)
  store.commit('setRamp', 'fade')
  assert.equal(state.timingFunction, 'ease-in-out')
  assert.equal(Number(state.colorStops), 15)
  assert.equal(calls.filter(([a]) => a === 'updateLayer').length, 0)
  // The tab you left comes back as it was
  store.commit('setRamp', 'gradient')
  assert.equal(state.timingFunction, 'linear')
  assert.equal(Number(state.colorStops), 8)
})

test('another layer without the tab shown shows the defaults', () => {
  loadNewLayer({
    gradient: ['#ff0000ff', 'linear', '#0000ffff', 'lrgb', 8, null],
    fade: null,
  })
  layers += 1
  whileMuted(() =>
    store.commit('loadLayer', {
      ramps: { gradient: null, fade: params(fade), blur: null },
      blurUniform: false,
      layerId: `layer-${layers}`,
    })
  )
  // It opens on the Fade the layer has; on Gradient it'd show the defaults
  store.commit('setRamp', 'gradient')
  assert.equal(state.timingFunction, 'ease-in-out')
  assert.equal(Number(state.colorStops), 15)
})

test('no layer selected shows the defaults', () => {
  loadNewLayer({
    gradient: ['#ff0000ff', 'linear', '#0000ffff', 'lrgb', 8, null],
    fade,
  })
  store.commit('showEmpty', 'none')
  assert.equal(state.empty, 'none')
  assert.equal(state.targetId, null)
  assert.equal(state.timingFunction, 'ease-in-out')
  assert.equal(Number(state.colorStops), 15)
})
