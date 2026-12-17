import {
  colorSpaceFor,
  getInterpolation,
  interpolationFor,
} from './color-interpolation'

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

// The params the page loads one of a layer's ramps with. Runs four times a
// second while the editor shows a layer, and after every edit, so it reads
// the end stops' colors from Sketch's own gradient: the API's stops wraps
// every stop, which takes most of the time. settings is that ramp's group of
// the layer's name, or null. A gradient's is easing;color space;stops, and
// the others' easing;stops. fill is the gradient fill, for the gradient only.
// With no settings the plugin hasn't eased the ramp: the params say so, and
// give the layer's own stops, so the panel shows what the layer has.
export function rampParams(layer, ramp, gradient, settings, document, fill) {
  const items = settings ? settings.split(';').map(item => item.trim()) : []
  const stops = gradient.sketchObject.stops()
  const uneased = items.length === 0
  const stopFirst = colorString(stops.firstObject().color())
  const stopLast = colorString(stops.lastObject().color())
  let timing = 'linear'
  let colorSpace = ramp === 'gradient' ? 'lrgb' : 'rgb'
  let colorStops = uneased ? Number(stops.count()) : 15

  if (ramp === 'gradient') {
    if (items.length === 3) {
      ;[timing, colorSpace, colorStops] = items
    } else if (items.length === 2) {
      ;[timing, colorSpace] = items
    }
  } else if (items.length === 2) {
    ;[timing, colorStops] = items
  } else if (items.length === 1) {
    ;[timing] = items
  }

  // Sketch's own color mixing setting wins when the two disagree: it's what
  // the Fill panel shows, and you may have changed it since the plugin last
  // ran. Classic only overrides oklab and oklch, which it can't stand for.
  // Only a gradient fill has the setting.
  if (fill) {
    const interpolation = getInterpolation(fill)
    if (
      interpolation !== undefined &&
      interpolation !== interpolationFor(colorSpace)
    ) {
      colorSpace = colorSpaceFor(interpolation) || 'rgb'
    }
  }

  return JSON.stringify([
    stopFirst,
    timing,
    stopLast,
    colorSpace,
    colorStops,
    gradientShape(layer, gradient, document),
    uneased,
  ])
}

export function getGradientFillMaybe(layer) {
  return layer?.style?.fills.find(
    fill => fill.fill === 'Gradient' && fill.enabled
  )
}
