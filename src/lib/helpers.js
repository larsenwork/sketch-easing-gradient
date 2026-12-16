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
// CSS's angle, a radial gradient's ellipse (aspectRatio, 0 for a circle),
// and whether the document's colors are Display P3
function gradientShape(layer, gradient, document) {
  return {
    type: gradient.gradientType,
    from: { x: gradient.from.x, y: gradient.from.y },
    to: { x: gradient.to.x, y: gradient.to.y },
    width: layer.frame.width,
    height: layer.frame.height,
    aspectRatio: gradient.aspectRatio || 0,
    p3: !!document && document.colorSpace === dom.Document.ColorSpace.P3,
  }
}

// A stop's color as the API's stops give it, #rrggbbaa
function colorString(color) {
  const hex = value => (256 | Math.round(255 * value)).toString(16).slice(1) // eslint-disable-line no-bitwise
  return `#${hex(color.red())}${hex(color.green())}${hex(color.blue())}${hex(
    color.alpha()
  )}`
}

// The params the page loads a layer with. Runs four times a second while
// the editor shows a layer, and after every edit, so it reads the end stops'
// colors from Sketch's own gradient: the API's stops wraps every stop,
// which takes most of the time.
export function getLayerParams(layer, gradientFill, document) {
  const { settings } = splitLayerName(layer.name)
  const gradientParams = settings
    ? settings.split(';').map(item => item.trim())
    : []
  const { gradient } = gradientFill
  const gradientStops = gradient.sketchObject.stops()
  const gradientStopFirst = colorString(gradientStops.firstObject().color())
  const gradientStopLast = colorString(gradientStops.lastObject().color())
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
    gradientStopFirst,
    timing,
    gradientStopLast,
    colorSpace,
    colorStops,
    gradientShape(layer, gradient, document),
  ])

  return paramsAsString
}

export function getGradientFillMaybe(layer) {
  return layer?.style?.fills.find(
    fill => fill.fill === 'Gradient' && fill.enabled
  )
}
