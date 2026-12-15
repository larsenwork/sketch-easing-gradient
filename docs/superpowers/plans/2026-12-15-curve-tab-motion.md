# Curve Motion Between Tabs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The drawn curve moves from its old shape to the new one when you switch tabs, pick a preset or type, type an easing, or change the step count. Between curves it springs; between curves and steps it melts.

**Architecture:** A pure math module (`curve-motion.js`) builds a frame function for each change. A small driver (`store/motion.js`) watches store mutations, decides between animating and jumping, and keeps a reactive `shown` shape up to date on `requestAnimationFrame`. The curve preview and the handles draw from `shown`, while the store keeps the real values.

**Tech Stack:** Vue 2.6 (`Vue.observable`), Vuex 3.1 (`store.subscribe`), SVG, skpm build. No test runner. The math is checked with an assertion script run by Node, which imports the ES module helpers directly.

**Spec:** `docs/superpowers/specs/2026-12-15-curve-tab-motion-design.md`

**Changed after this plan was carried out** (the spec has the current
behavior):

- A new step count redraws the stairs at once and reaches the layer at
  once. It no longer slides, so the step-count lines below are out of date.
- Grabbing a handle mid-motion finishes the motion where it was going, so a
  click keeps the easing as picked. Review Focus 1 below is out of date.
- Each motion samples the step edges of its own step counts, not 2–25. A
  layer named with one step, or more than 100, switches at once.

## Global Constraints

- Only the drawing moves. The layer, the store and the easing field change as they do today. Edits that start a motion are held back 150 ms with `whileDeferred`, as the tabs already are, so the layer's redraw doesn't freeze the first frames.
- Jump with no motion on a drag or nudge (`updateXY`, `mouseDown`), while the store is muted (loading a layer), with no layer (`state.empty`), and when `prefers-reduced-motion: reduce` matches.
- Curve to curve uses a spring with ω = 14 rad/s and 4% overshoot (ζ = −ln 0.04 / √(π² + ln² 0.04) ≈ 0.716). The motion is done when |1 − p| < 0.0005 after at least 0.3 s, or at 1.5 s.
- The ease is `cubic-bezier(.2, .8, .2, 1)`. Melts take 420 ms; step-count changes and interrupted steps motions take 300 ms.
- Leaving Steps: q = 1 − ease(t), with sharpness = q. Going into Steps (B1): q = ease(t), with sharpness = ease(min(1, t / 0.5)). Riser width = (1 − sharpness) · 1.1 / n. Shape = lerp(curve, stairs(n, width), q).
- Steps are the plugin's `steps(n)`: n flats and n − 1 risers, with risers at x = k/n and levels k/(n − 1). For example, `steps(4)` is 0 → .25, ⅓ → .5, ⅔ → .75, 1 → 1. n runs from 2 to 25.
- On Linear, the handles sit on the line's thirds (⅓, ⅓) and (⅔, ⅔) with alpha 0. Shown on Curve, alpha is 1. Handle scale = 0.4 + 0.6 · alpha.
- At rest the curve looks exactly as it does today. Linear and Curve use the cubic path; Steps uses the store's `polyLineString`.
- No new dependencies. Verify each task with `npm run lint && npm run build`. Lint covers .js only.

## Review Focus

1. **Grabbing a handle mid-motion** (for example, right after Linear → Curve): the handle is under the cursor where it's drawn, the motion ends at once, and the drag follows the cursor with no jump back.
2. **Clicking tabs quickly** (Linear → Steps → Curve within half a second): no half-drawn shape is left behind. It ends exactly on the rest shape.
3. **Selecting another layer mid-motion:** the new curve shows at once, and the old motion doesn't carry on.
4. **Dragging the step-count slider:** the steps follow without lag building up, and they end on the exact count.
5. **Reduce motion on:** every change is instant, as before this branch.

---

### Task 1: The motion math

**Files:**
- Create: `resources/components/helpers/curve-motion.js`
- Test: `<workspace>/check-curve-motion.mjs`, an assertion script in the SDD workspace, not committed

**Interfaces:**
- Produces, all named exports:
  - `XS: Array<{ x: number, side: -1 | 0 | 1 }>`. These are the shared sample positions: x = i/200 for i = 0…200 with `side: 0`, plus each distinct riser position k/n (n = 2…25, k = 1…n − 1) twice, with `side: -1` and `side: 1`. Sorted by x, then side.
  - `bezierY(h: {x1, y1, x2, y2}, x: number) => number` gives the cubic's y at x. Solve for t by bisection.
  - `stairsY(n, width, x, side) => number`. With width 0 this is the exact staircase, and at a riser `side: -1` takes the lower level. With width > 0, each riser is a smoothstep `width` wide centred on k/n.
  - `ease(t) => number` is `bezierY({x1: .2, y1: .8, x2: .2, y2: 1}, t)`.
  - `spring(seconds) => number` is the underdamped step response for ω and ζ above, from 0 toward 1.
  - `restOf(state) => Shown` reads `timingFunction`, `gradient.ease1/ease2` and `gradient.steps.number`. `Shown` is `{ kind: 'linear'|'curve'|'steps', n, x1, y1, x2, y2, alpha, points }`, with `points: null` at rest. For Linear, the handles are the thirds and alpha is 0. For Curve, they are the store's handles and alpha is 1. For Steps, they are (0, 0) and (1, 1) with alpha 0, and n is the store's count.
  - `startMotion(from: Shown, to: Shown) => (ms: number) => { shown: Shown, done: boolean }`. `from` is the shape showing now, which may be mid-motion with `points`. `to` is a rest shape. When done, `shown` is `to`, with `points: null`. In between, `points` is a `number[]` of ys aligned with `XS`, or `null` when the curve is drawn from the handles. The cases follow:
    - **`from.points` set (interrupted steps motion):** a 300 ms slide. Points go linearly from `from.points` to `to`'s sampled ys (stairs, or the curve from `to`'s handles) with ease(t). Handles and alpha ease to `to`'s.
    - **Neither shape is steps:** the spring. Handles and alpha go linearly from `from` to `to` with p = spring(ms/1000), and `points` is null.
    - **Steps → steps with another n:** a 300 ms slide of the points, handles hidden.
    - **Curve or Linear → Steps:** the B1 melt over 420 ms. The curve C is sampled from `from`'s handles. Handles go to (0, 0) and (1, 1) with alpha → 0, both eased with ease(min(1, 1.4t)).
    - **Steps → Curve or Linear:** the leaving melt over 420 ms. C is sampled from `to`'s handles. Handles go from (0, 0) and (1, 1) with alpha 0 to `to`'s handles and alpha, eased with ease(min(1, 1.4t)).
- Consumes: `easeMap` from `./ease-map` (`easeMap.linear` exists; Linear's rest still uses the thirds).

- [ ] **Step 1: Write the check script** at `<workspace>/check-curve-motion.mjs`. It imports the module by absolute path and fails with a non-zero exit on the first failed assertion. Assertions, with `close(a, b, eps = 1e-6)`:
  - `XS[0]` is `{x: 0, side: 0}`, and the last entry has x = 1. XS is sorted by x and then side. It has exactly three entries with x = 0.25: sides −1, 0 and 1. The riser from n = 4 and n = 8 appears once per side, and the even grid adds side 0.
  - `stairsY(4, 0, x, side)`: it is 0 at x = 0.1. At x = 0.25 it is 0 for side −1 and ⅓ for side 1. It is ⅔ at x = 0.6 and 1 at x = 1. `stairsY(2, 0, 0.75, 0)` is 1.
  - `stairsY(4, 0.1, 0.25, 0)` is close to ⅙: the middle of the first riser.
  - `bezierY({x1: 1/3, y1: 1/3, x2: 2/3, y2: 2/3}, 0.3)` is close to 0.3 (eps 1e-4). `bezierY(easeMap['ease-in-out'], 0.5)` is close to 0.5 (eps 1e-4).
  - The maximum of `spring(s)` over s = 0…1 in 1 ms steps lies in [1.035, 1.045]. `spring(0)` is 0.
  - `restOf({ timingFunction: 'linear', gradient: { ease1: {x: 0, y: 0}, ease2: {x: 1, y: 1}, steps: {number: 4} } })` has kind `'linear'`, x1 = ⅓, alpha 0 and points null.
  - Curve → Linear: with f = `startMotion(curveRest, linearRest)`, `f(0).shown` has curveRest's handles and alpha 1, and `f(0).shown.points` is null. `f(1500).done` is true, and `f(1500).shown` equals linearRest.
  - Curve (ease-in-out) → Steps(4): `f(210).shown.points` at the two XS entries for x = 0.25 differ by ease(0.5)/3 (eps 1e-6), so the corners are crisp at halfway. `f(420).done` is true, with points null and kind 'steps'.
  - Steps(4) → Curve: `f(0).shown.points` equals `XS.map(o => stairsY(4, 0, o.x, o.side))`.
  - Steps(4) → Steps(6): `f(300).done` is true.
  - Interruption: let `mid = startMotion(curveRest, steps4Rest)(150).shown`, then g = `startMotion(mid, curveRest)`. `g(0).shown.points` equals `mid.points`, and `g(300).done` is true.

- [ ] **Step 2: Run it to see it fail**

  Run: `node <workspace>/check-curve-motion.mjs`
  Expected: it fails with a module-not-found error.

- [ ] **Step 3: Implement `resources/components/helpers/curve-motion.js`** with the exports above. Comment each part, in the house style, with what it is for. Name the B1 choice in the comments.

- [ ] **Step 4: Run the check, lint and build**

  Run: `node <workspace>/check-curve-motion.mjs && npm run lint && npm run build`
  Expected: all assertions pass, lint is clean, and the build succeeds.

- [ ] **Step 5: Commit**

  `git add resources/components/helpers/curve-motion.js && git commit -m "Add the math for the curve's motion between shapes"`

### Task 2: Draw the curve and handles from the shown shape

**Files:**
- Create: `resources/store/motion.js`
- Modify: `resources/store/index.js` (export `isMuted`), `resources/App.vue` (start the driver; hold back the steps slider's edit), `resources/components/easing-preview.vue`, `resources/components/easing-edit.vue`, `resources/components/section-title.vue` (hold back the pick's edit), `resources/components/easing-field.vue` (hold back the typed edit), `README.md` (one sentence in "In the panel")

**Interfaces:**
- Consumes: everything in Task 1, plus `tabOf` and `whileDeferred` from `resources/store/index.js`.
- Produces:
  - In `resources/store/index.js`: `export function isMuted() => boolean`, which returns the module's `muted`.
  - In `resources/store/motion.js`: `export const shown`, a `Vue.observable` holding a `Shown`, and `export function startCurveMotion(store)`, which calls `store.subscribe` once. After every mutation it computes `restOf(state)`. If that equals the last target (same kind and n, and handles within 1e-9), it does nothing. Otherwise it jumps (cancels the frame loop and assigns the rest shape to `shown`) when the mutation is `updateXY` or `mouseDown`, when `isMuted()`, when `state.empty`, or when `matchMedia('(prefers-reduced-motion: reduce)').matches`. Failing all of those, it calls `startMotion(currentShown, target)` and runs it on `requestAnimationFrame` until `done`, copying each frame's `shown` fields into the observable.
  - `HOLD_EDIT_MS = 150`, exported from `motion.js`, for the edits that start a motion.

- [ ] **Step 1: Export `isMuted`, write `motion.js`, and call `startCurveMotion(this.$store)` in App.vue's `created()`** before the window hooks.

- [ ] **Step 2: `easing-preview.vue` draws from `shown`.** If `shown.points` is set, draw one polyline of `XS` against those ys, flipped as today. If not, and `shown.kind === 'steps'`, draw the store's `polyLineString` as today. Otherwise draw the cubic path from `shown`'s handles. The Linear thirds draw the same straight line.

- [ ] **Step 3: `easing-edit.vue` draws the handle lines and diamonds at `shown`'s handles.** It renders them while the tab is Curve or `shown.alpha > 0`. Opacity is `alpha`, and the diamond's scale is 0.4 + 0.6·alpha. When the tab isn't Curve (they're fading out), the handle divs get `pointer-events: none`, `tabindex="-1"` and `aria-hidden="true"`. The divs sit where the diamonds are drawn, so a handle is grabbed where you see it. Its `mouseDown` ends the motion through the driver's jump rule. `aria-valuetext` and `aria-valuenow` keep reading the store's real values.

- [ ] **Step 4: Hold back the edits that start a motion.** Wrap these in `whileDeferred(HOLD_EDIT_MS, …)`: `section-title.vue`'s commit in `pick()`, `easing-field.vue`'s `setTiming` commit in `finish()`, and App.vue's `setSteps` commit. Tabs already use `whileDeferred(SLIDE_MS, …)`; leave them as they are.

- [ ] **Step 5: README.** In "In the panel", add one sentence: the curve moves to its new shape when you switch tabs or pick another easing, and it switches at once with Reduce motion on.

- [ ] **Step 6: Lint and build**

  Run: `npm run lint && npm run build`
  Expected: lint is clean and the build succeeds.

- [ ] **Step 7: Check in a browser with the Sketch bridge stubbed,** as in `curve-section-title`'s Task 2. Serve the built `resources/` page, stub `window.__skpm_sketchBridge`, load a curve with `setGradientParams`, then click the tabs.
  - Mid-motion frames differ from the rest shape, and the final frame matches it.
  - A `mousedown` on a handle mid-motion makes `shown` equal the rest at once (Review Focus 1).
  - Three tab clicks within 500 ms end on the last tab's rest shape (Review Focus 2).
  - Calling `setGradientParams` mid-motion shows the new curve with no further frames (Review Focus 3).
  - With `matchMedia` stubbed to report reduced motion, a tab click jumps (Review Focus 5).

  Put what was seen in the report.

- [ ] **Step 8: Commit**

  `git add resources README.md && git commit -m "Move the curve to its new shape when it changes"`

### Final check (controller, in Sketch)

Install the build. In Sketch, check:
- The feel matches the prototype `.superpowers/brainstorm/72542-1797343657/content/tab-motion-v3.html` (B1) across Linear, Curve and Steps.
- Picking from the title menu animates, with no frozen first frames.
- Dragging the step slider keeps up (Review Focus 4).
- Grabbing a handle mid-spring works.
- Selecting another layer mid-motion shows the new curve at once.
