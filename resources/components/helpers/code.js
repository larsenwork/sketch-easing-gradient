import chroma from 'chroma-js'
import { colorSpacesWithoutPostcss } from './color-spaces.js'

// The gradient as code, for the copy menu: CSS, PostCSS, SwiftUI, UIKit in
// Swift and Objective-C, and Jetpack Compose.
//
// stops: [{ position, color: [r, g, b, a] }] with r, g, b from 0 to 255,
// as the editor mixed them. shape: the layer's gradient, from Sketch:
// { type, from, to, width, height, aspectRatio, p3 }, with from and to in
// Sketch's 0 to 1 points over the layer, y down. The stops' numbers are in
// the document's color profile, as Sketch reads them, so a P3 document's
// colors are written as P3 rather than converted.

const num = (value, digits = 3) => {
  const n = +value.toFixed(digits)
  return Object.is(n, -0) ? '0' : String(n)
}
const channels = ([r, g, b]) => [r, g, b].map(c => num(c / 255))
const opaque = color => color[3] === undefined || color[3] >= 1

function points(shape) {
  const fallback = { from: { x: 0.5, y: 0 }, to: { x: 0.5, y: 1 } }
  const { from, to } = shape && shape.from && shape.to ? shape : fallback
  return { from, to }
}

// CSS has no start and end points: it takes an angle, and runs the
// gradient through the box's center, from corner to corner. So the angle
// comes from the points in the layer's own size, and the stops move to
// where Sketch's start and end fall on CSS's line.
function cssLine(shape) {
  const { from, to } = points(shape)
  const width = (shape && shape.width) || 1
  const height = (shape && shape.height) || 1
  const dx = (to.x - from.x) * width
  const dy = (to.y - from.y) * height
  if (dx === 0 && dy === 0) return { angle: 180, at: p => p }
  const angle = Math.atan2(dx, -dy)
  const ux = Math.sin(angle)
  const uy = -Math.cos(angle)
  const length = Math.abs(width * ux) + Math.abs(height * uy)
  const along = point =>
    ((point.x * width - width / 2) * ux + (point.y * height - height / 2) * uy) /
      length +
    0.5
  const start = along(from)
  const end = along(to)
  const degrees = ((angle * 180) / Math.PI + 360) % 360
  return { angle: +degrees.toFixed(1), at: p => start + p * (end - start) }
}

// Sketch's radial gradient is an ellipse centered on its start. The
// distance to its end, in the layer's own pixels, is one radius, along that
// line; the other is that times aspectRatio (0 for a circle). cx and cy are
// the center, 0 to 1; rx and ry the radii in pixels, flat or upright: when
// the line is slanted the axis is snapped to the nearer of the two, and
// slant says how far it was turned, in degrees, clockwise (y is down), from
// -90 to 90 since an ellipse looks the same turned half a circle. angle is
// the line's own turn before snapping, and ratio the aspect, for the formats
// that can turn it. along is the radius along the line, Sketch's handle.
function radial(shape) {
  const { from, to } = points(shape)
  const width = (shape && shape.width) || 1
  const height = (shape && shape.height) || 1
  const dx = (to.x - from.x) * width
  const dy = (to.y - from.y) * height
  const r = Math.hypot(dx, dy)
  const aspect = shape && shape.aspectRatio > 0 ? shape.aspectRatio : 1
  const circle = r === 0 || Math.abs(aspect - 1) < 0.001
  const angle = r === 0 ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI || 0
  const flat = Math.abs(dx) >= Math.abs(dy)
  const turned = Math.abs(angle - 90 * Math.round(angle / 90)) > 0.05
  const half = angle > 90 ? angle - 180 : angle <= -90 ? angle + 180 : angle
  return {
    cx: from.x,
    cy: from.y,
    rx: circle || flat ? r : r * aspect,
    ry: circle ? r : flat ? r * aspect : r,
    circle,
    along: r,
    flat,
    slant: !circle && turned ? half : 0,
    angle,
    ratio: circle ? 1 : aspect,
  }
}

// The lines saying a slanted ellipse isn't written turned, for the code of
// formats that can't turn it
function slantLines(shape, format) {
  const { slant, flat } = radial(shape)
  if (!slant) return []
  const way = slant > 0 ? 'clockwise' : 'counterclockwise'
  return [
    `Sketch's ellipse is turned ${num(Math.abs(slant), 1)}° ${way}, which ${format} can't show:`,
    `this one is drawn ${flat ? 'level' : 'upright'}.`,
  ]
}
const slantNote = (shape, comment, format) =>
  slantLines(shape, format)
    .map(line => `${comment} ${line}\n`)
    .join('')

function cssColor(color, p3) {
  if (p3) {
    const alpha = opaque(color) ? '' : ` / ${num(color[3])}`
    return `color(display-p3 ${channels(color).join(' ')}${alpha})`
  }
  return chroma(color).hex(opaque(color) ? 'rgb' : 'rgba')
}

const percent = value => `${num(value * 100, 2)}%`

// What goes first in the CSS function, by kind. at maps a stop's position
// to where it is written: linear moves them to CSS's line, the others write
// them as they are.
function cssGradient(shape) {
  const type = shape && shape.type
  if (type === 'Radial') {
    const r = radial(shape)
    const size = r.circle
      ? `circle ${num(r.rx, 2)}px`
      : `${num(r.rx, 2)}px ${num(r.ry, 2)}px`
    return {
      name: 'radial-gradient',
      first: `${size} at ${percent(r.cx)} ${percent(r.cy)}`,
      at: p => p,
      note: slantLines(shape, 'CSS').length
        ? `/*\n${slantNote(shape, ' *', 'CSS')} */\n`
        : '',
    }
  }
  if (type === 'Angular') {
    // conic-gradient starts at 12 o'clock; Sketch's at 3
    return {
      name: 'conic-gradient',
      first: 'from 90deg at 50% 50%',
      at: p => p,
      note: '',
    }
  }
  const line = cssLine(shape)
  return {
    name: 'linear-gradient',
    first: `${line.angle}deg`,
    at: line.at,
    note: '',
    line,
  }
}

function css({ stops, shape }) {
  const gradient = cssGradient(shape)
  const p3 = shape && shape.p3
  const list = stops.map(
    stop => `  ${cssColor(stop.color, p3)} ${percent(gradient.at(stop.position))}`
  )
  return `${gradient.note}background-image: ${gradient.name}(
  ${gradient.first},
${list.join(',\n')}
);`
}

// A Fade is Sketch's mask: each stop's alpha is the opacity, its color
// unused. So it copies as a CSS mask-image of the same kind and shape as
// the gradient would: linear, radial or conic.
export function fadeCss({ stops, shape }) {
  const gradient = cssGradient(shape)
  const list = stops.map(
    stop =>
      `  rgb(0 0 0 / ${num(
        stop.color[3] === undefined ? 1 : stop.color[3]
      )}) ${percent(gradient.at(stop.position))}`
  )
  return `${gradient.note}mask-image: ${gradient.name}(
  ${gradient.first},
${list.join(',\n')}
);`
}

// hsl() is always sRGB, so a P3 document's colors are converted to sRGB
// for it, clipped to sRGB where they fall outside it
const fromP3 = [
  [1.2249401, -0.2249404, 0],
  [-0.0420569, 1.0420571, 0],
  [-0.0196376, -0.0786361, 1.0982735],
]
function srgb(color, p3) {
  if (!p3) return { color, clipped: false }
  const toLinear = c =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  const toGamma = c =>
    c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
  const linear = color.slice(0, 3).map(c => toLinear(c / 255))
  const mixed = fromP3.map(row => row.reduce((sum, m, i) => sum + m * linear[i], 0))
  const clipped = mixed.some(c => c < -0.0005 || c > 1.0005)
  const rgb = mixed.map(c => Math.round(toGamma(Math.min(1, Math.max(0, c))) * 255))
  return { color: [...rgb, color[3] === undefined ? 1 : color[3]], clipped }
}

// For postcss-easing-gradients: the two colors and the easing, which the
// plugin turns into stops at build time, then the stops themselves for
// where it isn't used. As the plugin wrote it before, with the direction.
function postcss(state) {
  const { stops, shape, colorSpace, colorStops, timingString } = state
  const gradient = cssGradient(shape)
  const p3 = shape && shape.p3
  const fallback = `.forNow {
  background-image: ${gradient.name}(
    ${gradient.first},
${stops
  .map(
    stop =>
      `    ${p3 ? cssColor(stop.color, true) : chroma(stop.color).css('hsl')} ${percent(
        gradient.at(stop.position)
      )}`
  )
  .join(',\n')}
  );
}`
  const slant = slantNote(shape, ' *', 'CSS').replace(/\n$/, '')
  const without = colorSpacesWithoutPostcss.includes(colorSpace)
    ? `the ${colorSpace} color space`
    : gradient.name === 'conic-gradient' && 'conic-gradient'
  if (without) {
    return `/*
 * postcss-easing-gradients doesn't support ${without},
 * so use these color stops (mixed in ${colorSpace})${slant ? `\n *\n${slant}` : ''}
 */
${fallback}`
  }
  const ends = [stops[0], stops[stops.length - 1]].map(stop => srgb(stop.color, p3))
  const notes = []
  if (p3) {
    notes.push(
      ends.some(end => end.clipped)
        ? " * The colors are converted from Display P3 to sRGB, which hsl() is\n * in, and clipped where sRGB can't show them."
        : " * The colors are converted from Display P3 to sRGB, which hsl() is in."
    )
  }
  if (gradient.line) {
    const [start, end] = [gradient.at(0), gradient.at(1)]
    if (Math.abs(start) > 0.0005 || Math.abs(end - 1) > 0.0005) {
      notes.push(
        ` * Sketch's gradient runs from ${percent(start)} to ${percent(end)} of CSS's line, and\n * the plugin spreads it from 0% to 100%: .forNow keeps Sketch's ends.`
      )
    }
  }
  if (slant) notes.push(slant)
  return `/*
 * Use with postcss-easing-gradients, set to colorMode: '${colorSpace}'
 * and colorStops: ${colorStops}${notes.length ? `\n *\n${notes.join('\n *\n')}` : ''}
 */
.future {
  background-image: ${gradient.name}(
    ${gradient.first},
    ${chroma(ends[0].color).css('hsl')},
    ${timingString},
    ${chroma(ends[1].color).css('hsl')}
  );
}

/*
 * Without the plugin
 */
${fallback}`
}

// SwiftUI's start and end are the same 0 to 1 points as Sketch's, top left
// first, so they carry over as they are
const unitNames = {
  '0,0': '.topLeading',
  '0.5,0': '.top',
  '1,0': '.topTrailing',
  '0,0.5': '.leading',
  '0.5,0.5': '.center',
  '1,0.5': '.trailing',
  '0,1': '.bottomLeading',
  '0.5,1': '.bottom',
  '1,1': '.bottomTrailing',
}
const unitPoint = ({ x, y }) =>
  unitNames[`${num(x)},${num(y)}`] || `UnitPoint(x: ${num(x)}, y: ${num(y)})`

function swiftUIColor(color, p3) {
  const [r, g, b] = channels(color)
  const space = p3 ? '.displayP3, ' : ''
  const alpha = opaque(color) ? '' : `, opacity: ${num(color[3])}`
  return `Color(${space}red: ${r}, green: ${g}, blue: ${b}${alpha})`
}

// SwiftUI draws a radial gradient as a circle (RadialGradient) or as an
// ellipse sized by fractions of the layer (EllipticalGradient), neither
// turned. An ellipse that isn't the layer's own proportions has no
// SwiftUI gradient: it is written as the circle whose radius is the distance
// to Sketch's handle. A radius of 0 fills with the start color, where the
// others fill with the end one, so it is kept just above 0.
const swiftRadius = value => (+value.toFixed(2) === 0 ? '0.01' : num(value, 2))
function swiftUIRadial(shape, width, height) {
  const r = radial(shape)
  if (r.circle) {
    return {
      name: 'RadialGradient',
      note: '',
      args: `center: ${unitPoint({ x: r.cx, y: r.cy })},\n  startRadius: 0,\n  endRadius: ${swiftRadius(r.rx)}`,
    }
  }
  const fx = r.rx / width
  const fy = r.ry / height
  if (Math.abs(fx - fy) < 0.001) {
    return {
      name: 'EllipticalGradient',
      note: slantNote(shape, '//', 'SwiftUI'),
      args: `center: ${unitPoint({ x: r.cx, y: r.cy })},\n  startRadiusFraction: 0,\n  endRadiusFraction: ${num(fx)}`,
    }
  }
  return {
    name: 'RadialGradient',
    note: `// SwiftUI's gradients can't draw a ${num(r.rx, 2)} × ${num(r.ry, 2)} ellipse on this layer;\n// this is a circle of radius ${num(r.along, 2)}, the distance to Sketch's handle.\n${slantNote(shape, '//', 'SwiftUI')}`,
    args: `center: ${unitPoint({ x: r.cx, y: r.cy })},\n  startRadius: 0,\n  endRadius: ${swiftRadius(r.along)}`,
  }
}

function swiftUI({ stops, shape }) {
  const { from, to } = points(shape)
  const p3 = shape && shape.p3
  const type = shape && shape.type
  const list = stops.map(
    stop =>
      `    .init(color: ${swiftUIColor(stop.color, p3)}, location: ${num(
        stop.position
      )})`
  )
  const body = `  stops: [
${list.join(',\n')}
  ],`
  if (type === 'Angular') {
    // SwiftUI's angle starts at 3 o'clock and runs clockwise, as Sketch's
    return `AngularGradient(
${body}
  center: .center
)`
  }
  if (type === 'Radial') {
    const g = swiftUIRadial(
      shape,
      (shape && shape.width) || 1,
      (shape && shape.height) || 1
    )
    return `${g.note}${g.name}(
${body}
  ${g.args}
)`
  }
  return `LinearGradient(
${body}
  startPoint: ${unitPoint(from)},
  endPoint: ${unitPoint(to)}
)`
}

// UIKit: a CAGradientLayer, whose start and end points are 0 to 1 points
// too. But it lays its gradient out in that unit square and stretches it
// with the layer, while Sketch keeps the gradient square to its line in the
// layer's own size. So a slanted gradient on a layer that isn't square needs
// its end point moved, for that shape: along the direction that is square
// to Sketch's bands once stretched, as far as Sketch's end reaches.
function caPoints(shape) {
  const { from, to } = points(shape)
  const width = (shape && shape.width) || 1
  const height = (shape && shape.height) || 1
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (dx === 0 || dy === 0 || width === height) return { from, to, sized: '' }
  const vx = dx * width * width
  const vy = dy * height * height
  const scale = (dx * vx + dy * vy) / (vx * vx + vy * vy)
  return {
    from,
    to: { x: from.x + vx * scale, y: from.y + vy * scale },
    sized: `${num(width, 1)} × ${num(height, 1)}`,
  }
}
const caNote = (sized, comment) =>
  sized
    ? `${comment} For a ${sized} layer: CAGradientLayer stretches its gradient with\n${comment} the layer, so these points keep Sketch's angle at this size.\n`
    : ''

// A radial CAGradientLayer's end point sets its radii: how far it sits from
// the start, across and down, in the layer's size. The angular (conic) one
// starts at 3 o'clock and runs clockwise from the center, as Sketch's, but
// lays its sweep out in the unit square too: on a layer that isn't square a
// stop at an angle lands at that angle stretched. So the locations are moved
// to where the stretch puts Sketch's angles, at this size.
const same = p => p
function conicAt(width, height) {
  return p => {
    if (p <= 0) return 0
    if (p >= 1) return 1
    const theta = 2 * Math.PI * p
    let phi = Math.atan2(Math.sin(theta) / height, Math.cos(theta) / width)
    if (phi < 0) phi += 2 * Math.PI
    return phi / (2 * Math.PI)
  }
}
function caGradient(shape) {
  const type = shape && shape.type
  if (type === 'Angular') {
    const width = (shape && shape.width) || 1
    const height = (shape && shape.height) || 1
    const square = width === height
    return {
      kind: 'conic',
      from: { x: 0.5, y: 0.5 },
      to: { x: 1, y: 0.5 },
      at: square ? same : conicAt(width, height),
      explain: square
        ? null
        : comment =>
            `${comment} For a ${num(width, 1)} × ${num(height, 1)} layer: CAGradientLayer stretches its sweep with\n${comment} the layer, so these locations keep Sketch's angles at this size;\n${comment} between stops it still mixes in the stretched angles.\n`,
    }
  }
  if (type === 'Radial') {
    const r = radial(shape)
    const width = (shape && shape.width) || 1
    const height = (shape && shape.height) || 1
    const sized = `${num(width, 1)} × ${num(height, 1)}`
    // Overlapping handles: the end point is kept off the start, which would
    // draw nothing, so it fills with the end color as the others do
    const tiny = r.rx / width < 0.001 && r.ry / height < 0.001
    return {
      kind: 'radial',
      from: { x: r.cx, y: r.cy },
      to: tiny
        ? { x: r.cx + 0.001, y: r.cy + 0.001 }
        : { x: r.cx + r.rx / width, y: r.cy + r.ry / height },
      at: same,
      explain: comment =>
        `${comment} For a ${sized} layer: CAGradientLayer stretches its gradient with\n${comment} the layer, so this end point makes the radii ${num(r.rx, 2)} × ${num(r.ry, 2)}.\n${slantNote(shape, comment, 'UIKit')}`,
    }
  }
  const { from, to, sized } = caPoints(shape)
  return { kind: 'linear', from, to, at: same, explain: comment => caNote(sized, comment) }
}

function uiKitSwift({ stops, shape }) {
  const { kind, from, to, at, explain } = caGradient(shape)
  const p3 = shape && shape.p3
  const init = p3 ? 'UIColor(displayP3Red:' : 'UIColor(red:'
  const colors = stops.map(stop => {
    const [r, g, b] = channels(stop.color)
    const a = opaque(stop.color) ? '1' : num(stop.color[3])
    return `  ${init} ${r}, green: ${g}, blue: ${b}, alpha: ${a}).cgColor`
  })
  const type = kind === 'linear' ? '' : `gradient.type = .${kind}\n`
  return `${explain ? explain('//') : ''}let gradient = CAGradientLayer()
${type}gradient.colors = [
${colors.join(',\n')}
]
gradient.locations = [${stops.map(s => num(at(s.position))).join(', ')}]
gradient.startPoint = CGPoint(x: ${num(from.x)}, y: ${num(from.y)})
gradient.endPoint = CGPoint(x: ${num(to.x)}, y: ${num(to.y)})`
}

function uiKitObjC({ stops, shape }) {
  const { kind, from, to, at, explain } = caGradient(shape)
  const p3 = shape && shape.p3
  const init = p3 ? 'colorWithDisplayP3Red:' : 'colorWithRed:'
  const colors = stops.map(stop => {
    const [r, g, b] = channels(stop.color)
    const a = opaque(stop.color) ? '1' : num(stop.color[3])
    return `  (id)[UIColor ${init}${r} green:${g} blue:${b} alpha:${a}].CGColor`
  })
  const type =
    kind === 'linear'
      ? ''
      : `gradient.type = kCAGradientLayer${kind === 'conic' ? 'Conic' : 'Radial'};\n`
  return `${explain ? explain('//') : ''}CAGradientLayer *gradient = [CAGradientLayer layer];
${type}gradient.colors = @[
${colors.join(',\n')}
];
gradient.locations = @[${stops.map(s => `@${num(at(s.position))}`).join(', ')}];
gradient.startPoint = CGPointMake(${num(from.x)}, ${num(from.y)});
gradient.endPoint = CGPointMake(${num(to.x)}, ${num(to.y)});`
}

function composeColor(color, p3) {
  if (p3) {
    const [r, g, b] = channels(color)
    const a = opaque(color) ? '1' : num(color[3])
    return `Color(red = ${r}f, green = ${g}f, blue = ${b}f, alpha = ${a}f, colorSpace = ColorSpaces.DisplayP3)`
  }
  const hex = chroma(color).hex('rgba').slice(1).toUpperCase()
  return `Color(0x${hex.slice(6)}${hex.slice(0, 6)})`
}

// A radial one is a ShaderBrush: its radius and turn are worked out in the
// Kotlin from the size, so it keeps Sketch's proportions at any size. The
// turn is a matrix on the shader, which Compose does exactly.
function composeRadial(shape, colors, positions) {
  const r = radial(shape)
  const { from, to } = points(shape)
  const is = (a, b) => num(a) === num(b)
  const dx = to.x - from.x
  const dy = to.y - from.y
  const flat = is(dy, 0)
  const upright = is(dx, 0)
  const lines = [
    `    val center = Offset(size.width * ${num(r.cx)}f, size.height * ${num(r.cy)}f)`,
  ]
  let radius
  if (flat && upright) {
    // No distance: Android's RadialGradient refuses a radius of 0
    radius = '0.01f'
  } else if (flat) {
    radius = `size.width * ${num(Math.abs(dx))}f`
  } else if (upright) {
    radius = `size.height * ${num(Math.abs(dy))}f`
  } else {
    lines.push(`    val dx = ${num(dx)}f`, `    val dy = ${num(dy)}f`)
    radius = 'hypot(size.width * dx, size.height * dy)'
  }
  // An ellipse looks the same turned half a circle, so flat is no turn and
  // upright is one angle
  const rotation = flat
    ? ''
    : upright
    ? '90f'
    : 'Math.toDegrees(atan2(size.height * dy, size.width * dx).toDouble()).toFloat()'
  const matrix = r.circle
    ? ''
    : `.apply {
      setLocalMatrix(android.graphics.Matrix().apply {
        setScale(1f, ${num(Math.max(r.ratio, 0.001))}f, center.x, center.y)${
          rotation ? `\n        postRotate(${rotation}, center.x, center.y)` : ''
        }
      })
    }`
  return `object : ShaderBrush() {
  override fun createShader(size: Size): Shader {
${lines.join('\n')}
    return RadialGradientShader(
      center = center,
      radius = ${radius},
      colors = listOf(
${colors.join(',\n')}
      ),
      colorStops = listOf(${positions})
    )${matrix}
  }
}`
}

// Compose's linear gradients run between points in pixels, not 0 to 1. A
// gradient from one edge to the other, straight down or across, needs no
// size: verticalGradient or horizontalGradient. Any other takes the size from
// the shape it fills. An angular one is sweepGradient, which starts at 3
// o'clock and runs clockwise from the middle, as Sketch's. A radial one is
// composeRadial's.
function compose({ stops, shape }) {
  const { from, to } = points(shape)
  const p3 = shape && shape.p3
  const type = shape && shape.type
  const pairs = flip =>
    stops.map(
      stop =>
        `  ${num(flip ? 1 - stop.position : stop.position)}f to ${composeColor(
          stop.color,
          p3
        )}`
    )
  const ordered = flip => {
    const list = pairs(flip)
    return flip ? list.reverse() : list
  }
  const is = (a, b) => num(a) === num(b)
  if (type === 'Angular') {
    return `Brush.sweepGradient(\n${ordered(false).join(',\n')}\n)`
  }
  if (type === 'Radial') {
    return composeRadial(
      shape,
      stops.map(stop => `        ${composeColor(stop.color, p3)}`),
      stops.map(s => `${num(s.position)}f`).join(', ')
    )
  }
  if (is(from.x, to.x) && is(from.y, 0) && is(to.y, 1)) {
    return `Brush.verticalGradient(\n${ordered(false).join(',\n')}\n)`
  }
  if (is(from.x, to.x) && is(from.y, 1) && is(to.y, 0)) {
    return `Brush.verticalGradient(\n${ordered(true).join(',\n')}\n)`
  }
  if (is(from.y, to.y) && is(from.x, 0) && is(to.x, 1)) {
    return `Brush.horizontalGradient(\n${ordered(false).join(',\n')}\n)`
  }
  if (is(from.y, to.y) && is(from.x, 1) && is(to.x, 0)) {
    return `Brush.horizontalGradient(\n${ordered(true).join(',\n')}\n)`
  }
  const colors = stops.map(stop => `      ${composeColor(stop.color, p3)}`)
  return `object : ShaderBrush() {
  override fun createShader(size: Size) = LinearGradientShader(
    from = Offset(size.width * ${num(from.x)}f, size.height * ${num(from.y)}f),
    to = Offset(size.width * ${num(to.x)}f, size.height * ${num(to.y)}f),
    colors = listOf(
${colors.join(',\n')}
    ),
    colorStops = listOf(${stops.map(s => `${num(s.position)}f`).join(', ')})
  )
}`
}

// The menu's items, in its order. icon: Sketch's own image for it, by
// name. A group is split from the next by a separator; an item with items
// is a submenu.
export function copyMenu(state) {
  if (state.ramp === 'fade') {
    return [[{ title: 'CSS', icon: 'img-css-17', code: fadeCss(state) }]]
  }
  return [
    [
      { title: 'CSS', icon: 'img-css-17', code: css(state) },
      { title: 'PostCSS', icon: 'img-html-17', code: postcss(state) },
    ],
    [
      { title: 'SwiftUI', icon: 'img-swift-17', code: swiftUI(state) },
      {
        title: 'UIKit',
        icon: 'img-device-phone-17',
        items: [
          { title: 'Swift', code: uiKitSwift(state), copied: 'UIKit (Swift)' },
          {
            title: 'Objective-C',
            code: uiKitObjC(state),
            copied: 'UIKit (Objective-C)',
          },
        ],
      },
    ],
    [
      {
        title: 'Jetpack Compose',
        icon: 'compose-17',
        code: compose(state),
      },
    ],
  ]
}
