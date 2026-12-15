// What the curve shows while it moves between shapes. The store holds the
// shape the layer has; `shown` follows it: it jumps there for an edit that
// should land at once, and moves there for the ones that should be seen
// moving (a tab, a preset, a typed easing).
import Vue from 'vue'
import { isMuted } from './index'
import { restOf, startMotion, meltable } from '../components/helpers/curve-motion'

// How long an edit that starts a motion is held back (see whileDeferred),
// so the layer's redraw doesn't freeze the motion's first frames
export const HOLD_EDIT_MS = 150

// What the curve draws: a Shown from curve-motion.js. At rest it's the
// store's shape, and `points` is null.
export const shown = Vue.observable(restOf({
  timingFunction: '',
  gradient: { ease1: { x: 0.42, y: 0 }, ease2: { x: 0.58, y: 1 }, steps: { number: 4 } },
}))

// A drag or nudge follows the cursor or key: it never moves. Grabbing a
// handle mid-motion ends the motion where it was going, so a click that
// doesn't drag leaves the easing as picked; a drag then takes the handle to
// the cursor. A new step count redraws the stairs at once.
const jumps = ['updateXY', 'mouseDown', 'setSteps']

const near = (a, b) => Math.abs(a - b) < 1e-9
const same = (a, b) => a && b && a.kind === b.kind && a.n === b.n &&
  near(a.x1, b.x1) && near(a.y1, b.y1) && near(a.x2, b.x2) && near(a.y2, b.y2)

export function startCurveMotion(store) {
  let frame = null
  let target = restOf(store.state)
  Object.assign(shown, target)

  const stop = () => {
    if (frame !== null) cancelAnimationFrame(frame)
    frame = null
  }

  const jump = () => {
    stop()
    Object.assign(shown, target)
  }

  const move = () => {
    stop()
    const step = startMotion({ ...shown }, target)
    const started = performance.now()
    const tick = now => {
      const next = step(now - started)
      // Frozen, so Vue doesn't observe a new array every frame
      if (next.shown.points) Object.freeze(next.shown.points)
      Object.assign(shown, next.shown)
      frame = next.done ? null : requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }

  store.subscribe((mutation, state) => {
    const next = restOf(state)
    const instant =
      jumps.includes(mutation.type) ||
      isMuted() ||
      !!state.empty ||
      !meltable(next) ||
      !meltable(target) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // A drag, or a layer loaded, ends a motion even when it ends where
    // that one was going
    if (!instant && same(next, target)) return
    target = next
    if (instant) jump()
    else move()
  })
}
