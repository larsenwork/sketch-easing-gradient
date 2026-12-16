import Vue from 'vue'
import Vuex from 'vuex'
import pluginCall from 'sketch-module-web-view/client'
import easingCoordinates from 'easing-coordinates'
import chroma from 'chroma-js'
import { easeMap, easeMapAdvanced } from '../components/helpers/ease-map'

Vue.use(Vuex)

const rounded = (number, precission = 2) => +number.toFixed(precission)

// Loading a layer into the editor sets the same state an edit does: muted,
// so that only your own edits are written back to the layer
let muted = false
export function whileMuted(fn) {
  muted = true
  try {
    fn()
  } finally {
    muted = false
  }
}

// Whether a layer is being loaded: what the curve's motion skips for
export function isMuted() {
  return muted
}

// Edits held back by whileDeferred, in order, each with its layer
let pending = null

// Sends the held-back edits now, so a later edit can't land before them
export function flushDeferred() {
  if (!pending) return
  const { timer, edits } = pending
  pending = null
  clearTimeout(timer)
  edits.forEach(args => pluginCall(...args))
}

// Holds back the edits fn makes for delay ms. Sketch's main thread puts
// the panel's frames on screen, and an edit keeps it busy redrawing the
// layer for tens of ms: an animation started with one shows its first
// frames only once it's mostly done.
let deferring = false
export function whileDeferred(delay, fn) {
  flushDeferred()
  const edits = []
  deferring = edits
  try {
    fn()
  } finally {
    deferring = false
  }
  if (edits.length) {
    pending = { edits, timer: setTimeout(flushDeferred, delay) }
  }
}

// Send an edit to the plugin, tagged with the layer it was made for
function send(state, action, value) {
  if (muted || !state.targetId) return
  const args = [action, value, state.targetId]
  if (deferring) {
    deferring.push(args)
  } else {
    flushDeferred()
    pluginCall(...args)
  }
}

function isCSSShorthand(state) {
  if (
    state.timingFunction == 'ease' ||
    state.timingFunction == 'ease-in-out' ||
    state.timingFunction == 'ease-in' ||
    state.timingFunction == 'ease-out'
  ) {
    // Only the ease-in and ease-out presets have types: one left over from
    // them doesn't apply to plain ease
    if (
      !state.timingFunction.includes('ease-') ||
      !state.timingFunctionAdvanced
    ) {
      return true
    }
  }
  return false
}

function xyxyString(state) {
  return `${rounded(state.gradient.ease1.x)}, ${rounded(
    state.gradient.ease1.y
  )}, ${rounded(state.gradient.ease2.x)}, ${rounded(state.gradient.ease2.y)}`
}

function polyLineString(coordinates) {
  // Add potentially missing coordinates for svg rendering purposes
  return coordinates.map(obj => `${obj.x},${1 - obj.y}`).join(' ')
}

// Sends the layer its stops, with the settings its name keeps
function updateColorStops(state, settings) {
  let timingString = ''
  if (isCSSShorthand(state)) {
    timingString = state.timingFunction
  } else if (state.timingFunction == 'steps') {
    timingString = `steps(${state.gradient.steps.number}, ${
      state.gradient.steps.skip
    })`
  } else {
    timingString = `cubic-bezier(${rounded(state.gradient.ease1.x)}, ${rounded(
      state.gradient.ease1.y
    )}, ${rounded(state.gradient.ease2.x)}, ${rounded(state.gradient.ease2.y)})`
  }

  // CSS's linear is cubic-bezier(0, 0, 1, 1), but the library samples a
  // curve evenly in time, which bunches those stops at the ends. The same
  // line with its handles at a third and two thirds spaces them evenly.
  const sampled =
    state.timingFunction === 'linear'
      ? 'cubic-bezier(0.3333, 0.3333, 0.6667, 0.6667)'
      : timingString
  const coordinates = easingCoordinates(
    sampled,
    state.colorStops - 1 // -1 because it takes steps and not stops
  )

  state.polyLineString = polyLineString(coordinates)
  const colorCoordinates = coordinates.map(obj => ({
    position: obj.x,
    color: chroma
      .mix(state.startColor, state.stopColor, obj.y, state.colorSpace)
      .rgba(false),
  }))
  // For the copy menu, which writes them as code
  state.stops = colorCoordinates
  state.timingString = timingString
  const sketchArray = colorCoordinates.map(obj => ({
    position: obj.position,
    color: chroma(obj.color).hex('rgba'),
  }))
  // One message for both: the plugin handles each before the page goes on,
  // and each costs it a lookup of the layer
  send(state, 'updateLayer', JSON.stringify({ settings, stops: sketchArray }))
}

// The settings the layer's name keeps, as easing;color space;stops
function nameSettings(state) {
  if (
    state.timingFunction.includes('cubic-bezier') ||
    (state.timingFunction.includes('ease-') && state.timingFunctionAdvanced)
  ) {
    const bezierFunc = `cubic-bezier(${xyxyString(state)})`
    return `${bezierFunc};${state.colorSpace};${state.colorStops}`
  }
  if (
    state.timingFunction.includes('ease') ||
    state.timingFunction.includes('linear')
  ) {
    return `${state.timingFunction};${state.colorSpace};${state.colorStops}`
  }
  if (state.timingFunction.includes('steps')) {
    return `${state.timingFunction}(${state.gradient.steps.number}, ${
      state.gradient.steps.skip
    });${state.colorSpace}`
  }
  return null
}

function updateLayerName(state) {
  updateColorStops(state, nameSettings(state))
}

// The editor's tabs: a straight line, a curve, or steps
export function tabOf(state) {
  if (state.timingFunction === 'steps') return 'steps'
  if (state.timingFunction === 'linear') return 'linear'
  return 'curve'
}

// Moves the handles to the easing function's curve: the given numbers, or
// the preset's. Custom (cubic-bezier) has no preset: it keeps the current
// curve.
function setCurve(state, bezierParams) {
  if (!state.timingFunction.includes('steps')) {
    let xy
    if (bezierParams) {
      xy = bezierParams
    } else if (
      state.timingFunction.includes('ease-') &&
      state.timingFunctionAdvanced
    ) {
      xy =
        easeMapAdvanced[
          `${state.timingFunction}-${state.timingFunctionAdvanced}`
        ]
    } else {
      xy = easeMap[state.timingFunction]
    }
    if (xy) {
      state.gradient.ease1.x = xy.x1
      state.gradient.ease1.y = xy.y1
      state.gradient.ease2.x = xy.x2
      state.gradient.ease2.y = xy.y2
    }
  }
  updateLayerName(state)
}

// Sets the whole easing at once, as a layer's name or the easing field
// gives it: { timingFunction, timingFunctionAdvanced, params, steps }
function setTiming(state, timing) {
  state.timingFunction = timing.timingFunction
  if (timing.timingFunction === 'steps') {
    if (timing.steps !== undefined) state.gradient.steps.number = timing.steps
    updateLayerName(state)
    return
  }
  state.timingFunctionAdvanced = timing.timingFunctionAdvanced || ''
  setCurve(state, timing.params)
}

// After a drag: the preset whose curve the handles are on, as the layer
// name rounds them, or Custom. Linear is left out: it has its own tab, and
// landing on it would switch tabs in the middle of the drag.
function updateTimingFunction(state) {
  const { ease1, ease2 } = state.gradient
  const handles = [ease1.x, ease1.y, ease2.x, ease2.y].map(n => rounded(n))
  const preset = Object.keys(easeMap).find(name => {
    const { x1, y1, x2, y2 } = easeMap[name]
    return (
      name !== 'linear' &&
      [x1, y1, x2, y2].every((n, i) => rounded(n) === handles[i])
    )
  })
  if (preset) {
    state.timingFunction = preset
    // The plain preset, not one of its types
    state.timingFunctionAdvanced = ''
  } else {
    state.timingFunction = 'cubic-bezier'
  }
  updateLayerName(state)
}

export default new Vuex.Store({
  state: {
    // The layer being edited, or why there's none ('none', 'multiple',
    // 'noGradient')
    targetId: null,
    empty: 'none',
    startColor: '',
    stopColor: '',
    timingFunction: '',
    timingFunctionAdvanced: '',
    // The curve you had before you switched to Linear or Steps, to go back
    // to on the Curve tab
    curveMemory: null,
    colorSpace: 'lrgb',
    polyLineString: [],
    parentBounding: {},
    mouseElement: '',
    // What the copy menu writes: the stops as mixed, the easing as CSS
    // writes it, and the layer's gradient (see helpers/code.js)
    stops: [],
    timingString: '',
    shape: null,
    colorStops: 15,
    gradient: {
      ease1: {
        x: 0.42,
        y: 0,
      },
      ease2: {
        x: 0.58,
        y: 1,
      },
      steps: {
        number: 4,
        skip: 'skip-none',
      },
    },
  },
  mutations: {
    mouseDown(state, element) {
      state.mouseElement = element
    },
    mouseUp(state) {
      state.mouseElement = ''
    },
    parentBounding(state, obj) {
      state.parentBounding = obj
    },
    updateXY(state, obj) {
      state.gradient[`${state.mouseElement}`].x = obj.x
      state.gradient[`${state.mouseElement}`].y = obj.y
      updateTimingFunction(state)
    },
    updateXYXY(state, bezierParams) {
      setCurve(state, bezierParams)
    },
    setTiming(state, timing) {
      setTiming(state, timing)
    },
    setSteps(state, number) {
      state.gradient.steps.number = number
      updateLayerName(state)
    },
    setTab(state, tab) {
      const current = tabOf(state)
      if (tab === current) return
      const { ease1, ease2 } = state.gradient
      if (current === 'curve') {
        state.curveMemory = {
          timingFunction: state.timingFunction,
          timingFunctionAdvanced: state.timingFunctionAdvanced,
          params: { x1: ease1.x, y1: ease1.y, x2: ease2.x, y2: ease2.y },
        }
      }
      if (tab === 'curve') {
        setTiming(
          state,
          state.curveMemory || {
            timingFunction: 'ease-in-out',
            params: easeMap['ease-in-out'],
          }
        )
      } else {
        setTiming(state, { timingFunction: tab })
      }
    },
    updateLayerName(state) {
      updateLayerName(state)
    },
  },
})
