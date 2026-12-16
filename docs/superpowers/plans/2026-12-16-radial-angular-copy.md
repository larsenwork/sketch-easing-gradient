# Radial and Angular Copy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Copy menu writes radial and angular gradients as their real shapes in CSS, PostCSS, SwiftUI, UIKit and Jetpack Compose.

**Architecture:** `gradientShape()` adds Sketch's `aspectRatio` to the shape the panel gets. In `resources/components/helpers/code.js`, one geometry helper turns a radial shape into a center, two radii in pixels and the axis angle; each format's writer branches on `shape.type` and uses it. Linear output is untouched.

**Tech Stack:** skpm Sketch plugin, Vue 2 panel, chroma-js. No test runner: checks run from a scratch Node harness that loads `code.js` through `@babel/core`.

**Spec:** `docs/superpowers/specs/2026-12-16-radial-angular-copy-design.md`

## Global Constraints

- Linear output stays byte-for-byte the same.
- Sketch's radial: center `from`; one radius `|to − from|` in layer pixels along that line; the other that times `aspectRatio`; `aspectRatio` 0 (or missing) means a circle.
- Sketch's angular: layer center, starts at 3 o'clock, clockwise, true angles; `from`/`to` ignored.
- A slanted ellipse is written unrotated with the axis snapped to the nearer of flat or upright, and a comment giving the angle — except Compose, which turns it exactly.
- Comments in the project's plain voice, as the existing `note()` and `caNote()`.
- `npm run lint` and `npm run build` pass.

## Review Focus

- A radial whose `from` equals `to` (radius 0): output must still be valid code (CSS `circle 0px`), not `NaN`.
- `aspectRatio` 0 or missing (older documents, the panel's shape without the field): treated as a circle.
- An axis at exactly 90° or 180° (to above or left of from): counts as upright/flat, no slant comment.
- P3 documents: radial and conic CSS keep `color(display-p3 …)` stops, as linear does.
- oklab/oklch with a radial gradient in PostCSS: the color-space fallback message still wins, with a radial `.forNow`.

The harness in Task 2 has a case for each.

---

### Task 1: Shape carries the ellipse

**Files:**
- Modify: `src/lib/helpers.js:17-28` (`gradientShape`)
- Modify: `resources/components/helpers/code.js:5-11` (the header comment's shape description)

- [ ] **Step 1:** Add `aspectRatio: gradient.aspectRatio || 0` to the object `gradientShape()` returns, and `aspectRatio` to the shape described in `code.js`'s header comment.
- [ ] **Step 2:** `npm run lint` passes.
- [ ] **Step 3:** Commit: `Pass the radial gradient's ellipse to the panel`.

### Task 2: Radial geometry, CSS and PostCSS

**Files:**
- Modify: `resources/components/helpers/code.js`
- Test: `/private/tmp/claude-501/s/960628489084/scratchpad/check-code.js` (scratch harness, not committed)

**Interfaces:**
- Produces: `radial(shape) -> { cx, cy, rx, ry, circle, slant }` — `cx`, `cy` are `from` (0 to 1); `rx`, `ry` pixels after snapping; `circle` boolean; `slant` the axis angle in degrees (−180 to 180, y down) when the ellipse is slanted, else `0`. Also `angle` (unsnapped axis angle in degrees) and `ratio` (aspectRatio, 1 for a circle) for Compose.
- Produces: `slantNote(shape, comment) -> string`, the comment line for a slanted ellipse, `''` otherwise.

- [ ] **Step 1: Write the harness** that transforms `code.js` and `color-spaces.js` with `@babel/core` (`@babel/preset-env`, CommonJS), requires `copyMenu`, and asserts on `copyMenu(state)` for these shapes on a 300 × 150 layer, stops red/green/blue at 0, 0.5, 1:
  - circle: `from (0.5,0.5) to (1,0.5) aspectRatio 0` → CSS contains `radial-gradient(\n  circle 150px at 50% 50%,` and `#0000ff 100%`
  - flat ellipse: `aspectRatio 0.5` → `150px 75px at 50% 50%`
  - upright: `to (0.5,1) aspectRatio 2` → `150px 75px at 50% 50%`
  - slanted: `to (0.75,0.75) aspectRatio 0.5` → contains `turned 26.6°` and `83.85px 41.93px at 50% 50%` (rounded to 2 digits)
  - zero radius: `to = from` → `circle 0px`, no `NaN` anywhere in any format
  - angular → `conic-gradient(\n  from 90deg at 50% 50%,` and `#00ff00 50%`
  - P3 radial → stops are `color(display-p3 …)`
  - PostCSS radial, colorSpace `lrgb` → `.future` with `radial-gradient(\n    150px 75px at 50% 50%,`; PostCSS angular → mentions `conic-gradient` isn't supported and has no `.future`; PostCSS radial with `oklch` → the color-space message and a radial `.forNow`
  - linear (`from (0.5,0) to (0.5,1)`): every format's output equals a snapshot taken from `master` before any change.
- [ ] **Step 2:** Run `node /private/tmp/claude-501/s/960628489084/scratchpad/check-code.js`; radial/angular cases fail, the linear snapshot passes.
- [ ] **Step 3: Implement `radial(shape)`** as above: `dx, dy` in pixels; `r = hypot`; `ratio = aspectRatio > 0 ? aspectRatio : 1`; `circle` when `|ratio − 1| < 0.001` or `r === 0`; snapped flat when `|dx| >= |dy|` (`rx = r, ry = r·ratio`), else upright (`rx = r·ratio, ry = r`); slanted when not a circle and the angle is more than 0.05° off a multiple of 90°.
- [ ] **Step 4: CSS:** `css()` writes `radial-gradient(<size> at <cx%> <cy%>, …)` with size `circle <r>px` or `<rx>px <ry>px` (`num(…, 2)`), stops at `percent(position)`, preceded by `slantNote`; `conic-gradient(from 90deg at 50% 50%, …)` for Angular. `note()` goes away from CSS.
- [ ] **Step 5: PostCSS:** the same gradient function and first argument in `.future` and `.forNow`; the "runs from … of CSS's line" note only for linear; Angular takes the color-space-style path with the message `postcss-easing-gradients doesn't support conic-gradient,\n * so use these color stops (mixed in <space>)`.
- [ ] **Step 6:** Run the harness; all CSS and PostCSS cases pass.
- [ ] **Step 7:** Commit: `Write radial and angular gradients as CSS`.

### Task 3: SwiftUI and UIKit

**Files:**
- Modify: `resources/components/helpers/code.js` (`swiftUI`, `uiKitSwift`, `uiKitObjC`)
- Test: the harness

**Interfaces:**
- Consumes: `radial(shape)`, `slantNote(shape, comment)` from Task 2.

- [ ] **Step 1: Harness cases:**
  - SwiftUI circle → `RadialGradient(` with `center: .center`, `startRadius: 0`, `endRadius: 150`
  - SwiftUI ellipse matching the layer (`to (1,0.5)`, ratio 0.5 on 300 × 150) → `EllipticalGradient(` with `endRadiusFraction: 0.5`
  - SwiftUI other ellipse (ratio 0.3) → `RadialGradient(` with a comment naming the `150 × 45` ellipse
  - SwiftUI angular → `AngularGradient(` with `center: .center`
  - UIKit Swift radial ellipse → `gradient.type = .radial`, start `CGPoint(x: 0.5, y: 0.5)`, end `CGPoint(x: 1, y: 1)`, and the `For a 300 × 150 layer` note; Objective-C → `kCAGradientLayerRadial`
  - UIKit angular → `.conic` / `kCAGradientLayerConic`, start `(0.5, 0.5)`, end `(1, 0.5)`
- [ ] **Step 2:** Harness: these fail.
- [ ] **Step 3: SwiftUI:** circle → `RadialGradient(stops:center:startRadius: 0, endRadius: r)`; ellipse with `rx/width ≈ ry/height` (within 0.001) → `EllipticalGradient(stops:center:startRadiusFraction: 0, endRadiusFraction: rx/width)`; other ellipses → `RadialGradient` with `endRadius: rx` and a comment that SwiftUI's gradients can't draw an `rx × ry` ellipse on this layer; Angular → `AngularGradient(stops:center: .center)`.
- [ ] **Step 4: UIKit:** radial → `type` line, start `(cx, cy)`, end `(cx + rx/width, cy + ry/height)`, always with the sized note reworded for radii; angular → `type` line, start `(0.5, 0.5)`, end `(1, 0.5)`, no sized note.
- [ ] **Step 5:** Harness passes.
- [ ] **Step 6: Render on the Mac**, in a scratch Swift script with `ImageRenderer` and a `CAGradientLayer` drawn into a y-down `CGContext` (iOS's geometry), on 300 × 150, the copied code for: SwiftUI angular, SwiftUI `EllipticalGradient`, UIKit `.radial` ellipse, UIKit `.conic`. Measure with the scratch `angles.py` / `measure.py`: angular position 0.25 sits at 90° (straight down) and position 0.5 at 180°; radii 150 × 75. A mismatch changes the writer, not the check.
- [ ] **Step 7:** Commit: `Write radial and angular gradients for SwiftUI and UIKit`.

### Task 4: Jetpack Compose

**Files:**
- Modify: `resources/components/helpers/code.js` (`compose`)
- Test: the harness

- [ ] **Step 1: Harness cases:** angular → `Brush.sweepGradient(` with `0.5f to Color(0xFF00FF00)`; circle → `RadialGradientShader(` and `radius = size.width * 0.5f`, no `setLocalMatrix`; slanted ellipse → `setScale(1f, 0.5f, center.x, center.y)` and `postRotate(` with an angle computed from `size`; no slant comment in Compose.
- [ ] **Step 2:** Harness: these fail.
- [ ] **Step 3: Compose:** Angular → `Brush.sweepGradient(` with the `position to color` pairs (center defaults to the middle). Radial → `object : ShaderBrush()` whose `createShader(size: Size): Shader` computes `center` from `size` and `cx, cy`, `radius` from `size` and the unit `dx, dy` (`size.width * |dx|` when `dy` is 0, `size.height * |dy|` when `dx` is 0, else `hypot(...)`), returns `RadialGradientShader(...)`, and for an ellipse `.apply { setLocalMatrix(android.graphics.Matrix().apply { setScale(1f, ratio, …); postRotate(angle, …) }) }` with the angle `Math.toDegrees(atan2(size.height * dy, size.width * dx).toDouble()).toFloat()` (omitted when the axis is flat and pointing right).
- [ ] **Step 4:** Harness passes. Compose's rendering is not checked on a device: say so in the PR.
- [ ] **Step 5:** Commit: `Write radial and angular gradients for Jetpack Compose`.

### Task 5: Check against Sketch and open the PR

- [ ] **Step 1:** In Sketch (document by explicit ID), on a throwaway 300 × 150 layer: screenshot a circle, a flat ellipse, a slanted ellipse and an angular gradient. Write an HTML page in the scratchpad with each copied CSS on a 300 × 150 div; open it in the built-in browser; compare pixels (the scratch measure scripts on a browser screenshot). Match within a couple of percent, except the slanted ellipse, which differs only by its turn.
- [ ] **Step 2:** `npm run lint` and `npm run build` pass.
- [ ] **Step 3:** In Sketch, run the built plugin on the throwaway layer, set radial and angular, and copy each format from the panel's Copy menu; the copied text matches the harness. Remove the layer.
- [ ] **Step 4:** Push the branch and open the PR against `master` with `gh pr create -R artlambi/sketch-easing-gradient`, noting PR #38's `gradientShape()` overlap and that Compose wasn't rendered on a device.
