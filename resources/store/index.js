import Vue from 'vue'
import Vuex from 'vuex'
import pluginCall from 'sketch-module-web-view/client'
import easingCoordinates from 'easing-coordinates'
import chroma from 'chroma-js'
import { easeMap, easeMapAdvanced } from '../components/helpers/ease-map'
import { colorSpacesWithoutPostcss } from '../components/helpers/color-spaces'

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

// Send an edit to the plugin, tagged with the layer it was made for
function send(state, action, value) {
  if (!muted && state.targetId) pluginCall(action, value, state.targetId)
}

function isCSSShorthand(state) {
  if (
    state.timingFunction == 'ease' ||
    state.timingFunction == 'ease-in-out' ||
    state.timingFunction == 'ease-in' ||
    state.timingFunction == 'ease-out'
  ) {
    if (!state.timingFunctionAdvanced) {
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

function updateColorStops(state) {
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
  const cssArray = colorCoordinates.map(
    obj => `${chroma(obj.color).css('hsl')} ${rounded(obj.position * 100)}%`
  )
  const fallbackCSS = `background-image: linear-gradient(
    /* Gradient direction goes here */
    ${cssArray.join(',\n    ')}
  );`
  const futureCSS = `background-image: linear-gradient(
    /* Gradient direction goes here */
    ${chroma(state.startColor).css('hsl')},
    ${timingString},
    ${chroma(state.stopColor).css('hsl')}
  );`
  const fallbackBlock = `/*
* Fallback CSS
*/
.forNow {
  ${fallbackCSS}
}
`
  if (colorSpacesWithoutPostcss.includes(state.colorSpace)) {
    state.css = `/*
* postCSS-easing-gradients doesn't support the ${
      state.colorSpace
    } color space, so use these color stops (mixed in ${state.colorSpace})
*/
${fallbackBlock}`
  } else {
    state.css = `/*
* Future CSS (use it today with postCSS-easing-gradients - note your settings colorMode: '${
      state.colorSpace
    }' and colorStops: ${state.colorStops})
*/
.future {
  ${futureCSS}
}

${fallbackBlock}`
  }
  const sketchArray = colorCoordinates.map(obj => ({
    position: obj.position,
    color: chroma(obj.color).hex('rgba'),
  }))
  send(state, 'updateGradient', JSON.stringify(sketchArray))
}

function updateLayerName(state) {
  if (
    state.timingFunction.includes('cubic-bezier') ||
    (state.timingFunction.includes('ease-') && state.timingFunctionAdvanced)
  ) {
    const bezierFunc = `cubic-bezier(${xyxyString(state)})`
    send(
      state,
      'updateName',
      `${bezierFunc};${state.colorSpace};${state.colorStops}`
    )
  } else if (
    state.timingFunction.includes('ease') ||
    state.timingFunction.includes('linear')
  ) {
    send(
      state,
      'updateName',
      `${state.timingFunction};${state.colorSpace};${state.colorStops}`
    )
  } else if (state.timingFunction.includes('steps')) {
    send(
      state,
      'updateName',
      `${state.timingFunction}(${state.gradient.steps.number}, ${
        state.gradient.steps.skip
      });${state.colorSpace}`
    )
  }
  updateColorStops(state)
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

function updateTimingFunction(state) {
  const xyxy = xyxyString(state)
  // TODO: Add some array.find logic here...
  state.timingFunction = easeMap[xyxy] ? easeMap[xyxy] : 'cubic-bezier'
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
    css: '',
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
