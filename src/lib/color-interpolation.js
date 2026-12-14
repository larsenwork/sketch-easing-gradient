// Sketch 2026 gradients have their own color mixing setting (Classic,
// Perceptual or Vibrant: RGB, Oklab or Oklch in the API). Sketch uses it to
// blend between neighboring stops, so it should agree with the color space
// the plugin computed the stops in.

const sketch = require('sketch') // eslint-disable-line import/no-unresolved

const { GradientColorInterpolation } = sketch.Style

// Sketch has no hsl, lab, lch or linear RGB mixing: those use Classic.
export function interpolationFor(colorSpace) {
  if (!GradientColorInterpolation) return undefined
  if (colorSpace === 'oklab') return GradientColorInterpolation.Oklab
  if (colorSpace === 'oklch') return GradientColorInterpolation.Oklch
  return GradientColorInterpolation.RGB
}

// The plugin's color space that matches Sketch's setting
export function colorSpaceFor(interpolation) {
  if (interpolation === 'Oklab') return 'oklab'
  if (interpolation === 'Oklch') return 'oklch'
  return null
}

// Undefined on Sketch versions without the setting
export function getInterpolation(gradientFill) {
  if (!GradientColorInterpolation) return undefined
  return gradientFill.gradient.colorInterpolation
}

export function setInterpolation(gradientFill, colorSpace) {
  const interpolation = interpolationFor(colorSpace)
  if (interpolation === undefined) return
  const { gradient } = gradientFill
  if (gradient.colorInterpolation !== interpolation) {
    gradient.colorInterpolation = interpolation
  }
}
