import {
  colorSpaceFor,
  getInterpolation,
  interpolationFor,
} from './color-interpolation'
import { splitLayerName } from './layer-name'

const dom = require('sketch/dom') // eslint-disable-line import/no-unresolved

export function openUrl(url) {
  return NSWorkspace.sharedWorkspace().openURL(NSURL.URLWithString(url)) // eslint-disable-line no-undef, max-len
}

// What the copy menu needs to write the gradient as code: its kind, its
// start and end (0 to 1 over the layer, y down), the layer's size, for
// CSS's angle, and whether the document's colors are Display P3
function gradientShape(layer, gradientFill) {
  const { gradient } = gradientFill
  const document = dom.getSelectedDocument()
  return {
    type: gradient.gradientType,
    from: { x: gradient.from.x, y: gradient.from.y },
    to: { x: gradient.to.x, y: gradient.to.y },
    width: layer.frame.width,
    height: layer.frame.height,
    p3: !!document && document.colorSpace === dom.Document.ColorSpace.P3,
  }
}

export function getLayerParams(layer, gradientFill) {
  const { settings } = splitLayerName(layer.name)
  const gradientParams = settings
    ? settings.split(';').map(item => item.trim())
    : []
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
    gradientShape(layer, gradientFill),
  ])

  return paramsAsString
}

export function getGradientFillMaybe(layer) {
  return layer?.style?.fills.find(
    fill => fill.fill === 'Gradient' && fill.enabled
  )
}
