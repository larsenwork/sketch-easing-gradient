import {
  colorSpaceFor,
  getInterpolation,
  interpolationFor,
} from './color-interpolation'

export function openUrl(url) {
  return NSWorkspace.sharedWorkspace().openURL(NSURL.URLWithString(url)) // eslint-disable-line no-undef, max-len
}

export function getLayerParams(layer, gradientFill) {
  const gradientParams = layer.name
    .split('🌈')
    .pop()
    .split(';')
    .map(item => item.trim())
  const gradientStops = gradientFill.gradient.stops
  const gradientStopFirst = gradientStops[0]
  const gradientStopLast = gradientStops.pop()
  let timing = 'linear'
  let colorSpace = 'lrgb'
  let colorStops = 15

  if (gradientParams.length === 3) {
    ;[timing, colorSpace, colorStops] = gradientParams
  } else if (gradientParams.length === 2) {
    ;[timing, colorSpace] = gradientParams
  }

  // Sketch's own color mixing setting wins when the two disagree: it's what
  // the Fill panel shows, and you may have changed it since the plugin last
  // ran. Classic only overrides oklab and oklch, which it can't stand for.
  const interpolation = getInterpolation(gradientFill)
  if (
    interpolation !== undefined &&
    interpolation !== interpolationFor(colorSpace)
  ) {
    colorSpace = colorSpaceFor(interpolation) || 'rgb'
  }

  const paramsAsString = JSON.stringify([
    gradientStopFirst.color,
    timing,
    gradientStopLast.color,
    colorSpace,
    colorStops,
  ])

  return paramsAsString
}

export function getGradientFillMaybe(layer) {
  return layer?.style?.fills.find(
    fill => fill.fill === 'Gradient' && fill.enabled
  )
}
