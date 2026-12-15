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

  const coordinates = easingCoordinates(
    timingString,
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
        // Custom (cubic-bezier) has no preset: it keeps the current curve
        if (!xy) {
          updateLayerName(state)
          return
        }
        state.gradient.ease1.x = xy.x1
        state.gradient.ease1.y = xy.y1
        state.gradient.ease2.x = xy.x2
        state.gradient.ease2.y = xy.y2
      }
      updateLayerName(state)
    },
    updateLayerName(state) {
      updateLayerName(state)
    },
  },
})
