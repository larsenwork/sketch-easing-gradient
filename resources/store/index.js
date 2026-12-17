import Vue from 'vue'
import Vuex from 'vuex'
import pluginCall from 'sketch-module-web-view/client'
import easingCoordinates from 'easing-coordinates'
import chroma from 'chroma-js'
import { easeMap, easeMapAdvanced } from '../components/helpers/ease-map'
import {
  RAMPS,
  editorSnapshot,
  missingMessage,
  nameSettings as rampNameSettings,
  rampToShow,
  restoreSnapshot,
  shapeOf,
} from '../components/helpers/ramps'
import {
  colorSpaces,
  defaultColorSpace,
} from '../components/helpers/color-spaces'

Vue.use(Vuex)

const rounded = (number, precission = 2) => +number.toFixed(precission)

// Loading a layer into the editor sets the same state an edit does: muted,
// so that only your own edits are written back to the layer. A load inside
// another stays muted until the outer one ends.
let muted = false
export function whileMuted(fn) {
  const was = muted
  muted = true
  try {
    fn()
  } finally {
    muted = was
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
  // A ramp the layer lacks has nothing to write to
  if (missingMessage(state.ramp, state.ramps, state.blurUniform)) return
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
  // The ramp goes in the body when the edit is queued, so an edit held back
  // by whileDeferred still lands on the ramp it was made for
  send(
    state,
    'updateLayer',
    JSON.stringify({ ramp: state.ramp, settings, stops: sketchArray })
  )
}

// The settings the layer's name keeps for the ramp being edited
function nameSettings(state) {
  return rampNameSettings({
    ramp: state.ramp,
    timingFunction: state.timingFunction,
    timingFunctionAdvanced: state.timingFunctionAdvanced,
    xyxy: xyxyString(state),
    colorSpace: state.colorSpace,
    colorStops: state.colorStops,
    steps: state.gradient.steps,
  })
}

// A ramp the plugin hasn't eased shows the layer's own stops, often just
// two. The first edit that isn't to the stops themselves eases it with the
// usual 15, so the curve has stops to show it. Loads don't count: they're
// muted.
export const DEFAULT_STOPS = 15
function updateLayerName(state) {
  if (state.uneased && !muted) {
    state.uneased = false
    state.colorStops = DEFAULT_STOPS
  }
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

const getParensInsides = str => str.match(/\(([^)]+)\)/)[1].split(',')

// Puts a ramp's params, as the plugin sends them, into the editor. Call it
// inside whileMuted: it is a load, not an edit.
export function loadParams(state, paramsAsString) {
  const [
    startColor,
    timingFunction,
    stopColor,
    colorSpace,
    colorStops,
    shape,
    uneased,
  ] = JSON.parse(paramsAsString)
  state.shape = shape || null
  state.uneased = !!uneased
  state.startColor = startColor
  state.stopColor = stopColor
  if (colorSpaces.includes(colorSpace)) {
    state.colorSpace = colorSpace
  } else {
    state.colorSpace = defaultColorSpace
    pluginCall(
      'showMessage',
      `⚠️ Unknown color space "${colorSpace}". Using ${defaultColorSpace}.`
    )
  }
  state.colorStops = colorStops
  // A new layer or ramp: the Curve tab starts from its own curve
  state.curveMemory = null

  if (timingFunction.includes('cubic-bezier')) {
    const bezierParams = getParensInsides(timingFunction)
    setTiming(state, {
      timingFunction: 'cubic-bezier',
      params:
        bezierParams.length === 4
          ? {
              x1: parseFloat(bezierParams[0]),
              y1: parseFloat(bezierParams[1]),
              x2: parseFloat(bezierParams[2]),
              y2: parseFloat(bezierParams[3]),
            }
          : undefined,
    })
  } else if (timingFunction.includes('steps')) {
    setTiming(state, {
      timingFunction: 'steps',
      steps: parseInt(getParensInsides(timingFunction)[0], 10),
    })
  } else {
    setTiming(state, { timingFunction })
  }
}

// What the editor shows with nothing to edit: a tab the layer lacks, or no
// layer. Its dimmed rows show the panel's defaults, not what another layer
// or tab had. A load, not an edit.
const BLANK_PARAMS = JSON.stringify([
  '#000000ff',
  'ease-in-out',
  '#00000000',
  defaultColorSpace,
  DEFAULT_STOPS,
  null,
  false,
])
function showBlank(state) {
  whileMuted(() => loadParams(state, BLANK_PARAMS))
}

// Shows a ramp the layer has: as you left it, if you have been on its tab
// since the layer was loaded and Sketch hasn't changed it since, or else as
// the plugin last sent it. A load, not an edit.
function showRamp(state, ramp) {
  const snapshot = state.snapshots[ramp]
  whileMuted(() => {
    if (snapshot) {
      restoreSnapshot(state, snapshot)
      state.shape = shapeOf(state.ramps[ramp])
      // The stops, curve and code the editor draws from its settings
      updateLayerName(state)
    } else {
      loadParams(state, state.ramps[ramp])
    }
  })
}

export default new Vuex.Store({
  state: {
    // The layer being edited, or why there's none ('none', 'multiple')
    targetId: null,
    empty: 'none',
    // The tab being edited: 'gradient', 'fade' or 'blur'
    ramp: 'gradient',
    // The layer's ramps, each null or its params as the plugin last sent
    // them
    ramps: { gradient: null, fade: null, blur: null },
    // Each ramp's editor as you left its tab (see editorSnapshot), or null
    // for one you haven't left since it was loaded
    snapshots: { gradient: null, fade: null, blur: null },
    // Whether the layer has a Layer Blur that isn't progressive
    blurUniform: false,
    // The tab last clicked in this Sketch session
    lastRamp: 'gradient',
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
    // Whether the ramp shown has no easing from the plugin yet: colorStops
    // is then the layer's own count, until the first edit
    uneased: false,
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
  getters: {
    // Why the tab has nothing to edit, or null when it has something
    missing: state =>
      state.empty
        ? null
        : missingMessage(state.ramp, state.ramps, state.blurUniform),
  },
  mutations: {
    // A click on a tab
    setRamp(state, ramp) {
      // Edits held back were made for the old ramp: send them first
      flushDeferred()
      state.lastRamp = ramp
      pluginCall('rememberRamp', ramp)
      // Already there: reloading would undo what's on screen
      if (ramp === state.ramp) return
      // Keep the tab you leave as it is, to come back to. A ramp the layer
      // lacks has nothing on screen to keep.
      if (!missingMessage(state.ramp, state.ramps, state.blurUniform)) {
        state.snapshots[state.ramp] = Object.freeze(editorSnapshot(state))
      }
      state.ramp = ramp
      if (missingMessage(ramp, state.ramps, state.blurUniform)) {
        showBlank(state)
      } else {
        showRamp(state, ramp)
      }
    },
    // No layer to edit, and why: 'none' or 'multiple'
    showEmpty(state, reason) {
      flushDeferred()
      state.targetId = null
      state.empty = reason
      showBlank(state)
    },
    // The layer's ramps, from the plugin: { ramps, blurUniform, changed,
    // layerId }. changed lists the ramps Sketch changed since the plugin
    // last sent them; the editor's own edits aren't changes. Another layer
    // picks a tab (see rampToShow) and loads it. The same layer keeps the
    // tab and what's on screen, unless Sketch changed that ramp: a typed
    // preset or the Curve tab's memory would be lost to a reload. A tab
    // you left whose ramp Sketch changed loads Sketch's when you come back.
    loadLayer(state, { ramps, blurUniform, changed, layerId }) {
      const layerChanged = layerId !== state.targetId
      const stale = layerChanged || !changed ? RAMPS : changed
      const before = { ramps: state.ramps, blurUniform: state.blurUniform }
      const shown = state.ramp
      state.targetId = layerId
      state.empty = null
      state.ramps = ramps
      state.blurUniform = !!blurUniform
      stale.forEach(ramp => {
        state.snapshots[ramp] = null
      })
      state.ramp = rampToShow({
        ramps,
        blurUniform: state.blurUniform,
        current: shown,
        lastClicked: state.lastRamp,
        layerChanged,
        before,
      })
      // A ramp the layer lacks has nothing to load: the editor is dimmed,
      // with the defaults
      if (!ramps[state.ramp]) {
        showBlank(state)
        return
      }
      if (stale.includes(state.ramp) || state.ramp !== shown) {
        whileMuted(() => loadParams(state, ramps[state.ramp]))
      } else {
        // Sketch changed another ramp, and maybe this one's shape with it
        state.shape = shapeOf(ramps[state.ramp])
      }
    },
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
