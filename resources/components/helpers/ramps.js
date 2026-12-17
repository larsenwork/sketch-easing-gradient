// The rules for the panel's Gradient / Fade / Blur tabs, kept free of Vue
// and Vuex (and of imports) so they can be tested on their own.

export const RAMPS = ['gradient', 'fade', 'blur']

// Which tab the panel shows. A reload of the same layer keeps the tab the
// user is on, so the panel doesn't jump while they edit. Only if that tab
// is empty and the layer just got a ramp it lacked, such as a Fade added
// in Sketch, does it go to the new one. A Layer Blur counts once it's
// progressive: a new one starts uniform, with nothing to ease yet. A
// different layer shows the tab they last clicked if the layer has it,
// else the first it has, else Gradient. There a uniform Layer Blur counts,
// because there is something to tell the user about; on a reload it's as
// empty as a missing ramp, so a ramp added meanwhile takes over. before is
// the layer's ramps as last shown.
export function rampToShow({
  ramps,
  blurUniform,
  current,
  lastClicked,
  layerChanged,
  before,
}) {
  const has = ramp => !!ramps[ramp] || (ramp === 'blur' && !!blurUniform)
  if (!layerChanged) {
    if (ramps[current] || !before) return current
    const added = ramp => !!ramps[ramp] && !before.ramps[ramp]
    return RAMPS.find(added) || current
  }
  if (has(lastClicked)) return lastClicked
  return RAMPS.find(has) || 'gradient'
}

// What the panel says when the tab it shows has nothing to edit, or null
// when the layer has that ramp.
export function missingMessage(ramp, ramps, blurUniform) {
  if (ramps[ramp]) return null
  if (ramp === 'fade') return 'This layer has no Fade'
  if (ramp === 'blur') {
    return blurUniform
      ? 'This Layer Blur is uniform'
      : 'This layer has no Layer Blur'
  }
  return 'This layer has no gradient fill'
}

// The settings a ramp's part of the layer name keeps: easing;color space;stops.
// Fade and Blur have no color space, so theirs is easing;stops. Steps have no
// stops count, since the steps are the stops. xyxy is the curve's four numbers
// as "x1, y1, x2, y2".
export function nameSettings({
  ramp,
  timingFunction,
  timingFunctionAdvanced,
  xyxy,
  colorSpace,
  colorStops,
  steps,
}) {
  // Only a gradient has a color space to name
  const space = ramp === 'gradient' ? `;${colorSpace}` : ''
  if (
    timingFunction.includes('cubic-bezier') ||
    (timingFunction.includes('ease-') && timingFunctionAdvanced)
  ) {
    return `cubic-bezier(${xyxy})${space};${colorStops}`
  }
  if (timingFunction.includes('ease') || timingFunction.includes('linear')) {
    return `${timingFunction}${space};${colorStops}`
  }
  if (timingFunction.includes('steps')) {
    return `${timingFunction}(${steps.number}, ${steps.skip})${space}`
  }
  return null
}

// What the editor holds for one ramp, copied, so that a tab you come back
// to is as you left it: the easing as picked (Linear, a preset and its
// type, or your own handles), the curve the Curve tab goes back to, and the
// stops. Params rebuilt from it would lose that: Linear and a preset's type
// are both saved as cubic-bezier. The shape isn't kept: the plugin's params
// have the current one.
export function editorSnapshot(state) {
  const copy = value => JSON.parse(JSON.stringify(value))
  return {
    startColor: state.startColor,
    stopColor: state.stopColor,
    timingFunction: state.timingFunction,
    timingFunctionAdvanced: state.timingFunctionAdvanced,
    curveMemory: state.curveMemory ? copy(state.curveMemory) : null,
    colorSpace: state.colorSpace,
    colorStops: state.colorStops,
    uneased: state.uneased,
    gradient: copy(state.gradient),
  }
}

// Puts a ramp's snapshot back into the editor. The handles and steps are
// set one by one, so whatever watches them sees the change.
export function restoreSnapshot(state, snapshot) {
  state.startColor = snapshot.startColor
  state.stopColor = snapshot.stopColor
  state.timingFunction = snapshot.timingFunction
  state.timingFunctionAdvanced = snapshot.timingFunctionAdvanced
  state.curveMemory = snapshot.curveMemory
    ? JSON.parse(JSON.stringify(snapshot.curveMemory))
    : null
  state.colorSpace = snapshot.colorSpace
  state.colorStops = snapshot.colorStops
  state.uneased = snapshot.uneased
  const { ease1, ease2, steps } = snapshot.gradient
  Object.assign(state.gradient.ease1, ease1)
  Object.assign(state.gradient.ease2, ease2)
  Object.assign(state.gradient.steps, steps)
}

// The shape in a ramp's params, as the plugin sends them, or null
export function shapeOf(params) {
  return (params && JSON.parse(params)[5]) || null
}

// The same params with another shape (a layer resized, or its gradient
// turned, doesn't send them again). Null params stay null.
export function withShape(params, shape) {
  if (!params) return params
  const array = JSON.parse(params)
  array[5] = shape || null
  return JSON.stringify(array)
}

// The preview strip's Fade: the stops as a left-to-right CSS gradient of
// black at each stop's alpha, laid over a checkerboard. Alpha is the
// opacity, so it shows how much of the layer is left.
export function fadeGradient(stops) {
  if (stops.length < 2) return 'none'
  const parts = stops.map(({ position, color }) => {
    const alpha = Math.round(color[3] * 1000) / 1000
    const at = Math.round(position * 10000) / 100
    return `rgba(0, 0, 0, ${alpha}) ${at}%`
  })
  return `linear-gradient(90deg, ${parts.join(', ')})`
}
