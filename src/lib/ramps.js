import * as helpers from './helpers'
import { parseLayerName } from './layer-name'
import { blurRamp, readRamp } from './ramp-rules'

const sketch = require('sketch') // eslint-disable-line import/no-unresolved

// The layer's Fade, or null. Sketch versions without Fade have no such
// property, so it reads as none there.
export function findFade(layer) {
  return layer?.style?.progressiveAlpha || null
}

// The Layer Blur the plugin edits: the first blur that's on and is a plain
// (Gaussian) Layer Blur. Motion, Zoom, Background and Glass blurs aren't ramps.
export function findLayerBlur(layer) {
  const blurs = layer?.style?.blurs
  if (!blurs) return null
  return (
    blurs.find(
      blur => blur.enabled && blur.blurType === sketch.Style.BlurType.Gaussian
    ) || null
  )
}

// One ramp's params, with the settings its group of the layer's name keeps.
// fill is the gradient fill, for the gradient only.
export function rampParamsOf(layer, ramp, gradient, fill, document) {
  const settings = parseLayerName(layer.name)[ramp]
  return helpers.rampParams(layer, ramp, gradient, settings, document, fill)
}

// What the page loads a layer with: each ramp's params, or null when the
// layer has none. A Layer Blur that's the same everywhere has no ramp to edit,
// so it's null with blurUniform set, for the page to say so. Each ramp is
// read on its own, so one Sketch fails to read doesn't stop the others. That
// one keeps its value from previous, the last load of the same layer: a
// failed read isn't the ramp removed. With no previous, it's null.
export function layerRamps(layer, document, previous) {
  const before = (previous && previous.ramps) || {}
  let blurUniform = previous ? !!previous.blurUniform : false
  const params = (ramp, gradient, fill) =>
    gradient ? rampParamsOf(layer, ramp, gradient, fill, document) : null
  return {
    ramps: {
      gradient: readRamp(() => {
        const fill = helpers.getGradientFillMaybe(layer)
        return params('gradient', fill && fill.gradient, fill)
      }, before.gradient || null),
      fade: readRamp(
        () => params('fade', findFade(layer)),
        before.fade || null
      ),
      blur: readRamp(() => {
        const blur = findLayerBlur(layer)
        const gradient = blurRamp(blur)
        blurUniform = !!blur && !gradient
        return params('blur', gradient)
      }, before.blur || null),
    },
    // After the ramps, so it's the one the blur's read set
    blurUniform,
  }
}
