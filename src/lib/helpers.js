const UI = require('sketch/ui') // eslint-disable-line import/no-unresolved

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
  } else if (layer.name.includes('🌈')) {
    UI.message("🌈 ⚠️ Couldn't parse the layer name. Setting defaults.")
  } else {
    UI.message('No 🌈 in layer name. Setting defaults.')
  }

  // Sketch's own color mixing setting wins when the two disagree: it's what
  // the Fill panel shows, and you may have changed it since the plugin last
  // ran. Classic only overrides oklab and oklch, which it can't stand for.
  const interpolation = getInterpolation(gradientFill)
  if (
    interpolation !== undefined &&
    interpolation !== interpolationFor(colorSpace)
  ) {
    const previous = colorSpace
    colorSpace = colorSpaceFor(interpolation) || 'rgb'
    if (gradientParams.length >= 2) {
      UI.message(
        `🌈 Using ${colorSpace}, to match the gradient's setting in Sketch (was ${previous})`
      )
    }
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

export function getSelectedLayerMaybe(selection) {
  if (selection?.length === 1 && selection?.layers?.length > 0) {
    return selection.layers[0]
  }
  return null
}
