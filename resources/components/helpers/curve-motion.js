// The math for the curve's motion between shapes: Linear, Curve and Steps.
// Pure functions, no drawing. A motion is asked "what shows at this many
// milliseconds?" and answers with the shape to draw and whether it is done.

// Exact at both ends, so a motion starts and ends on its shapes
const lerp = (a, b, p) => a * (1 - p) + b * p

const key = ({ x, side }) => `${x.toFixed(9)}:${side}`

// Where the curve is sampled while it moves between curve and steps: an
// even grid, plus both sides of every riser of the given step counts (k/n),
// so the corners stay crisp at any count, plus any samples given. Sorted
// by x, then side, and frozen: Vue needn't watch it.
export function samplesFor(counts, extra = []) {
  const found = new Map()
  const add = sample => found.set(key(sample), sample)
  extra.forEach(add)
  for (let i = 0; i <= 200; i++) add({ x: i / 200, side: 0 })
  counts.forEach(n => {
    for (let k = 1; k < n; k++) {
      add({ x: k / n, side: -1 })
      add({ x: k / n, side: 1 })
    }
  })
  return Object.freeze(
    [...found.values()].sort((a, b) => a.x - b.x || a.side - b.side)
  )
}

// Ys sampled at xs, read at the samples onto: the same y where onto has the
// same sample, otherwise the line between the samples either side
function resample(xs, ys, onto) {
  const at = new Map(xs.map((sample, i) => [key(sample), ys[i]]))
  return onto.map(sample => {
    const y = at.get(key(sample))
    if (y !== undefined) return y
    const high = xs.findIndex(s => s.x >= sample.x)
    if (high === -1) return ys[ys.length - 1]
    if (high === 0 || xs[high].x === sample.x) return ys[high]
    const low = high - 1
    const p = (sample.x - xs[low].x) / (xs[high].x - xs[low].x)
    return lerp(ys[low], ys[high], p)
  })
}

// The y of a cubic Bézier easing at x. The curve is given by x, so t is
// found by bisection (x always rises with t).
export function bezierY({ x1, y1, x2, y2 }, x) {
  const at = (t, a, b) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
  let low = 0
  let high = 1
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2
    if (at(mid, x1, x2) < x) low = mid
    else high = mid
  }
  return at((low + high) / 2, y1, y2)
}

// The plugin's steps(n): n flats and n - 1 risers, risers at x = k/n and
// flats at k/(n - 1). Width 0 is the exact staircase, and at a riser side -1
// reads the lower flat and side 1 the upper. A width above 0 turns each riser
// into a smoothstep of that width, centred on k/n, for the melt.
export function stairsY(n, width, x, side) {
  let y = 0
  for (let k = 1; k < n; k++) {
    const riser = k / n
    let p
    if (width > 0) {
      const u = Math.min(1, Math.max(0, (x - (riser - width / 2)) / width))
      p = u * u * (3 - 2 * u)
    } else if (x === riser) {
      p = side >= 0 ? 1 : 0
    } else {
      p = x > riser ? 1 : 0
    }
    y += p / (n - 1)
  }
  return y
}

// The motion's ease: fast start, long soft landing
const easeHandles = { x1: 0.2, y1: 0.8, x2: 0.2, y2: 1 }
// Exact at 0 and 1, which the bisection only nearly is
export const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : bezierY(easeHandles, t))

// The spring for curve to curve: 14 rad/s, with 4% overshoot. Its step
// response runs from 0 toward 1.
const omega = 14
const zeta = -Math.log(0.04) / Math.sqrt(Math.PI ** 2 + Math.log(0.04) ** 2)
export function spring(seconds) {
  const root = Math.sqrt(1 - zeta * zeta)
  const damped = omega * root
  return 1 - Math.exp(-zeta * omega * seconds) *
    (Math.cos(damped * seconds) + (zeta / root) * Math.sin(damped * seconds))
}

// Whether a shape can take part in the melt. A layer's name can carry any
// step count: one step has no riser to melt into, and past 100 the risers
// are closer than a few points and each frame gets costly. Those switch at
// once.
export const meltable = shape =>
  shape.kind !== 'steps' || (shape.n >= 2 && shape.n <= 100)

// The shape the store says is at rest. Points, and the xs they are at,
// are only there mid-motion. Linear keeps its handles on the
// line's thirds, and Steps keeps them out of sight on the corners.
export function restOf(state) {
  const { timingFunction, gradient } = state
  const n = Number(gradient.steps.number)
  if (timingFunction === 'linear') {
    return { kind: 'linear', n, x1: 1 / 3, y1: 1 / 3, x2: 2 / 3, y2: 2 / 3, alpha: 0, xs: null, points: null }
  }
  if (timingFunction === 'steps') {
    return { kind: 'steps', n, x1: 0, y1: 0, x2: 1, y2: 1, alpha: 0, xs: null, points: null }
  }
  const { ease1, ease2 } = gradient
  return { kind: 'curve', n, x1: ease1.x, y1: ease1.y, x2: ease2.x, y2: ease2.y, alpha: 1, xs: null, points: null }
}

const slideMs = 300
const meltMs = 420
const springMaxMs = 1500
const springMinMs = 300

// A shape's ys at the xs: the staircase, or the curve from its handles
const sample = (shape, xs) => xs.map(({ x, side }) => (
  shape.kind === 'steps' ? stairsY(shape.n, 0, x, side) : bezierY(shape, x)
))

// The handles and alpha of two shapes, mixed by p
const mixHandles = (from, to, p) => ({
  x1: lerp(from.x1, to.x1, p),
  y1: lerp(from.y1, to.y1, p),
  x2: lerp(from.x2, to.x2, p),
  y2: lerp(from.y2, to.y2, p),
  alpha: lerp(from.alpha, to.alpha, p),
})

// The shape once a motion is over: exactly the rest shape
const arrived = to => ({ shown: { ...to, xs: null, points: null }, done: true })

// Starts a motion from the shape showing now (which may be mid-motion, with
// points) to a rest shape. Returns a function from the milliseconds since the
// start to the shape to draw, and whether the motion is done. While moving,
// the shape has the kind and step count of where it is going.
export function startMotion(from, to) {
  // Points that slide from one set of ys to another at xs, over 300 ms
  const slide = (xs, fromYs, toYs) => ms => {
    if (ms >= slideMs) return arrived(to)
    const t = ms / slideMs
    const e = ease(t)
    return {
      shown: {
        ...to,
        ...mixHandles(from, to, e),
        xs,
        points: fromYs.map((y, i) => lerp(y, toYs[i], e)),
      },
      done: false,
    }
  }

  // Interrupted steps motion: carry on from where the points are, at their
  // xs and the stairs' to come
  if (from.points) {
    const xs = samplesFor(to.kind === 'steps' ? [to.n] : [], from.xs)
    return slide(xs, resample(from.xs, from.points, xs), sample(to, xs))
  }

  // Neither shape is steps: the handles move on the spring
  if (from.kind !== 'steps' && to.kind !== 'steps') {
    return ms => {
      const p = spring(ms / 1000)
      if (ms >= springMaxMs || (ms >= springMinMs && Math.abs(1 - p) < 0.0005)) return arrived(to)
      return { shown: { ...to, ...mixHandles(from, to, p), xs: null, points: null }, done: false }
    }
  }

  // Into steps (the B1 melt): the curve turns into stairs. The risers
  // sharpen early, in the first half, so the corners are crisp by halfway
  // while the curve is still on its way down.
  if (to.kind === 'steps') {
    const xs = samplesFor([to.n])
    const curveYs = sample(from, xs)
    return ms => {
      if (ms >= meltMs) return arrived(to)
      const t = ms / meltMs
      const q = ease(t)
      const sharpness = ease(Math.min(1, t / 0.5))
      const width = (1 - sharpness) * 1.1 / to.n
      const e = ease(Math.min(1, 1.4 * t))
      return {
        shown: {
          ...to,
          ...mixHandles(from, to, e),
          xs,
          points: xs.map(({ x, side }, i) => lerp(curveYs[i], stairsY(to.n, width, x, side), q)),
        },
        done: false,
      }
    }
  }

  // Out of steps: the same melt the other way. The stairs round off as the
  // curve comes back, the sharpness following the mix.
  const xs = samplesFor([from.n])
  const curveYs = sample(to, xs)
  return ms => {
    if (ms >= meltMs) return arrived(to)
    const t = ms / meltMs
    const q = 1 - ease(t)
    const width = (1 - q) * 1.1 / from.n
    const e = ease(Math.min(1, 1.4 * t))
    return {
      shown: {
        ...to,
        n: from.n,
        ...mixHandles(from, to, e),
        xs,
        points: xs.map(({ x, side }, i) => lerp(curveYs[i], stairsY(from.n, width, x, side), q)),
      },
      done: false,
    }
  }
}
