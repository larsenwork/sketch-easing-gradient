# Easing Fade and Layer Blur Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the panel ease a layer's Fade and progressive Layer Blur as it
eases a gradient fill, chosen with Gradient / Fade / Blur tabs in the header.

**Architecture:** One curve editor; a new `ramp` state (`gradient`, `fade`
or `blur`) decides which of the layer's ramps it reads and writes. The
plugin reports all three ramps of the selected layer in one message, and
each edit names its ramp. Each ramp's settings live in its own group of the
layer name.

**Tech Stack:** skpm Sketch plugin (CocoaScript, Sketch JS API 2.0.0), Vue
2.6 + Vuex webview, chroma-js, easing-coordinates. Node's built-in test
runner for the pure modules (Node 25 is installed; no new dependency).

**Spec:** `docs/superpowers/specs/2026-12-16-fade-blur-easing-design.md`

## Global Constraints

- Build on PR #38 (`origin/perf/one-edit-at-a-time`). If it has merged by
  the time you start, rebase this branch on `master`; if not, rebase on that
  branch and open the PR against it.
- Public Sketch API wherever it works. `sketchObject` only where PR #38
  already uses it (reading a gradient's end stops cheaply).
- Fade and Blur mix their stops in `rgb`, never show or save a color
  space, and `setInterpolation` only touches the gradient fill.
- Name groups, in this order: gradient `easing;space;stops`, then
  `fade:easing;stops`, then `blur:easing;stops`. Steps write
  `steps(n, skip)` with no stops count (`fade:steps(5, skip-none)`).
- Messages, exact: "This layer has no gradient fill", "This layer has no
  Fade", "This layer has no Layer Blur", "This Layer Blur is uniform".
- Icons: Sketch's `img-circle-gradient-linear-17`, `img-circle-fade-17`,
  `img-blur-17`, as SVG. Tooltips and labels "Gradient", "Fade",
  "Layer Blur".
- Never edit the user's own Sketch layers: every check in Sketch uses a
  throwaway layer, removed afterwards.
- `gh` always with `-R artlambi/sketch-easing-gradient`. Don't merge or
  release.
- The empty-state session (branch `claude/friendly-feistel-5fe545`) also
  changes the panel's empty state in `App.vue`. If it has merged before
  Task 4, build the missing-ramp messages on its version; otherwise keep
  today's dim-and-message pattern, and whichever lands second adapts.
- In the page, each ramp's params are a JSON string, as `loadParams` takes
  them; the rules in Task 2 only test whether a ramp is null.

## Review Focus

1. **Editing one ramp must keep the others' name groups**, legacy 🌈 names
   included. Pinned by Task 1's `layerName` tests.
2. **An edit held back by `whileDeferred`, then a tab switch:** the held
   edit must still land on the ramp it was made for. Pinned in Task 4: the
   ramp is in the message body when it's queued, and `setRamp` flushes
   first.
3. **Custom end values:** a Fade from 80% to 20%, or a blur whose ends
   aren't 1 and 0, is eased between those values, not from 100% to 0.
   Pinned in Task 8, check 3.
4. **The effect is removed in Sketch while the panel shows it:** the tab
   dims on the next poll, and a late edit is dropped without an error.
   Pinned in Task 3 (`findLayer` returns null) and Task 8, check 5.
5. **A change made in Sketch reloads the ramp without moving the tab.**
   For example, the Fade's opacity edited in its popover while you're on
   Fade. The tab-choosing rule runs only when the layer changes or the
   shown ramp disappears. Pinned by Task 2's `rampToShow` tests and Task 8,
   check 2.

---

## File structure

| File | Responsibility |
|---|---|
| `src/lib/layer-name.js` (modify) | Parse and write the three name groups |
| `src/lib/ramps.js` (create) | Find a layer's Fade and Layer Blur, read each ramp's params, feature-detect |
| `src/lib/helpers.js` (modify) | `getLayerParams` becomes `rampParams`, shared by all three ramps |
| `src/lib/follow-selection.js` (modify) | Poll reports all ramps; `findLayer` finds one ramp for an edit |
| `src/main.js` (modify) | `updateLayer` writes the edit's ramp; tells the page the last clicked ramp |
| `resources/components/helpers/ramps.js` (create) | Pure rules: which tab to show, the missing message, the name settings |
| `resources/store/index.js` (modify) | `ramp` state, per-ramp params, edits carry their ramp |
| `resources/components/helpers/ramp-icons.js` (create) | The three Sketch icons as SVG strings |
| `resources/components/ramp-tabs.vue` (create) | The Gradient / Fade / Blur tabs |
| `resources/components/ramp-preview.vue` (create) | The eased opacity or blur strip |
| `resources/components/title-bar.vue`, `easing-tabs.vue`, `resources/App.vue` (modify) | The new layout and the missing-ramp states |
| `resources/components/helpers/code.js` (modify) | Fade as a CSS mask; the Fade tab's menu |
| `test/*.test.mjs` (create), `package.json` (modify) | `npm test` for the pure modules |

The page's ramp params keep today's array shape:
`[startColor, timing, stopColor, colorSpace, colorStops, shape]`. For Fade
and Blur, `colorSpace` is always `'rgb'`, and the colors are the effect's
end stops (`#rrggbbaa`, where only the alpha matters).

---

### Task 0: Branch setup

- [ ] **Step 1:** `git fetch origin`, then rebase this branch (which holds the
  spec and this plan) onto `origin/master` if PR #38 has merged, otherwise
  onto `origin/perf/one-edit-at-a-time`. Expected: the design and plan
  commits sit on top, with no conflicts.
- [ ] **Step 2:** `npm install` if `node_modules` is missing, then `npm run
  build`. Expected: the build succeeds.

### Task 1: Name groups for Fade and Blur

**Files:**
- Modify: `src/lib/layer-name.js`
- Create: `test/layer-name.test.mjs`
- Modify: `package.json` (scripts)

**Interfaces:**
- Produces:
  - `parseLayerName(name: string) -> { base: string, gradient: string|null, fade: string|null, blur: string|null }`.
    Each group is returned without its prefix.
  - `layerName(name: string, ramp: 'gradient'|'fade'|'blur', settings: string) -> string`.
    This replaces the old two-argument `layerName`.
  - `splitLayerName` is removed; Task 3 updates its callers.

- [ ] **Step 1: Add the test script** to `package.json`:
  `"test": "node --test --disable-warning=MODULE_TYPELESS_PACKAGE_JSON 'test/*.test.mjs'"`.

- [ ] **Step 2: Write the failing tests** in `test/layer-name.test.mjs`
  (`node:test`, `node:assert/strict`, importing `../src/lib/layer-name.js`):

```js
// parseLayerName
'Sky ease-in-out;lrgb;15'           -> { base: 'Sky', gradient: 'ease-in-out;lrgb;15', fade: null, blur: null }
'Sky ease-in-out;lrgb;15 fade:ease-in;15 blur:ease-out;15'
                                    -> { base: 'Sky', gradient: 'ease-in-out;lrgb;15', fade: 'ease-in;15', blur: 'ease-out;15' }
'Sky fade:cubic-bezier(0.42, 0, 1, 1);15'
                                    -> { base: 'Sky', gradient: null, fade: 'cubic-bezier(0.42, 0, 1, 1);15', blur: null }
'Sky ease-in;oklch;15 blur:steps(5, skip-none)'
                                    -> { base: 'Sky', gradient: 'ease-in;oklch;15', fade: null, blur: 'steps(5, skip-none)' }
'Sky steps(4, skip-none);hsl'       -> { base: 'Sky', gradient: 'steps(4, skip-none);hsl', fade: null, blur: null }
'Sky 🌈ease-in;hsl;9'               -> { base: 'Sky', gradient: 'ease-in;hsl;9', fade: null, blur: null }
'fade:ease-in;15'                   -> { base: '', gradient: null, fade: 'ease-in;15', blur: null }
'Sky'                               -> { base: 'Sky', gradient: null, fade: null, blur: null }
'My fade: notes'                    -> { base: 'My fade: notes', gradient: null, fade: null, blur: null }
'Sky blur:linear;15 fade:ease;15'   -> groups out of order aren't the plugin's:
                                       { base: 'Sky blur:linear;15', gradient: null, fade: 'ease;15', blur: null }

// layerName
layerName('Sky ease-in;lrgb;15', 'fade', 'ease-out;15')            === 'Sky ease-in;lrgb;15 fade:ease-out;15'
layerName('Sky ease-in;lrgb;15 fade:ease-out;15 blur:linear;15', 'gradient', 'ease;hsl;9')
                                                                    === 'Sky ease;hsl;9 fade:ease-out;15 blur:linear;15'
layerName('Sky blur:linear;15', 'fade', 'ease-in;15')              === 'Sky fade:ease-in;15 blur:linear;15'
layerName('Sky 🌈ease-in;hsl;9', 'fade', 'linear;15')             === 'Sky ease-in;hsl;9 fade:linear;15'
layerName('', 'gradient', 'ease;lrgb;15')                          === 'ease;lrgb;15'
layerName('Sky', 'blur', 'steps(5, skip-none)')                   === 'Sky blur:steps(5, skip-none)'
```

- [ ] **Step 3:** `npm test`. Expected: FAIL (`parseLayerName` is not exported).

- [ ] **Step 4: Implement `parseLayerName` and the new `layerName`.**
  Match the three optional groups anchored at the end of the name, in order.
  - The gradient group is today's `settingsAtEnd` pattern.
  - A Fade or Blur group is `fade:` or `blur:`, followed by an easing (the
    same easing pattern) with an optional `;digits`.
  - A legacy 🌈 name keeps today's handling: everything after the mark is
    the gradient group.
  - Update the file's top comment to describe the groups.

- [ ] **Step 5:** `npm test`. Expected: PASS, all cases.

- [ ] **Step 6: Commit** (`package.json`, `src/lib/layer-name.js`,
  `test/layer-name.test.mjs`): "Keep Fade and Blur settings in their own
  groups of the layer name". The build breaks until Task 3, so run `npm
  run lint` only.

### Task 2: Pure rules for the page

**Files:**
- Create: `resources/components/helpers/ramps.js` (no imports, so Node can load it)
- Create: `test/ramps.test.mjs`

**Interfaces:**
- Produces:
  - `RAMPS = ['gradient', 'fade', 'blur']`.
  - `rampToShow({ ramps, blurUniform, current, lastClicked, layerChanged }) -> 'gradient'|'fade'|'blur'`.
    `ramps` is `{ gradient, fade, blur }`, each a params array or null.
  - `missingMessage(ramp, ramps, blurUniform) -> string|null`.
  - `nameSettings({ ramp, timingFunction, timingFunctionAdvanced, xyxy, colorSpace, colorStops, steps }) -> string|null`.
    This moves the body of the store's `nameSettings`. `xyxy` is the
    `"x1, y1, x2, y2"` string, and `steps` is `{ number, skip }`.

- [ ] **Step 1: Write the failing tests** in `test/ramps.test.mjs`:

```js
const P = ['#000000ff', 'linear', '#00000000', 'rgb', 15, null]
const all = { gradient: P, fade: P, blur: P }
// rampToShow: keeps the current ramp on a reload of the same layer, even one it lacks
rampToShow({ ramps: { gradient: P, fade: null, blur: null }, current: 'fade', lastClicked: 'fade', layerChanged: false }) === 'fade'
// a new layer: the last clicked ramp if it has it
rampToShow({ ramps: all, current: 'gradient', lastClicked: 'blur', layerChanged: true }) === 'blur'
// otherwise the first it has
rampToShow({ ramps: { gradient: null, fade: P, blur: P }, current: 'gradient', lastClicked: 'gradient', layerChanged: true }) === 'fade'
// a uniform blur counts as having Blur
rampToShow({ ramps: { gradient: null, fade: null, blur: null }, blurUniform: true, current: 'gradient', lastClicked: 'fade', layerChanged: true }) === 'blur'
// none of them: Gradient
rampToShow({ ramps: { gradient: null, fade: null, blur: null }, current: 'blur', lastClicked: 'blur', layerChanged: true }) === 'gradient'

missingMessage('gradient', { gradient: null }, false) === 'This layer has no gradient fill'
missingMessage('fade', { fade: null }, false) === 'This layer has no Fade'
missingMessage('blur', { blur: null }, false) === 'This layer has no Layer Blur'
missingMessage('blur', { blur: null }, true) === 'This Layer Blur is uniform'
missingMessage('fade', { fade: P }, false) === null

nameSettings({ ramp: 'gradient', timingFunction: 'ease-in', colorSpace: 'lrgb', colorStops: 15 }) === 'ease-in;lrgb;15'
nameSettings({ ramp: 'fade', timingFunction: 'ease-in', colorSpace: 'rgb', colorStops: 15 }) === 'ease-in;15'
nameSettings({ ramp: 'blur', timingFunction: 'cubic-bezier', xyxy: '0.42, 0, 1, 1', colorStops: 9 }) === 'cubic-bezier(0.42, 0, 1, 1);9'
nameSettings({ ramp: 'fade', timingFunction: 'ease-in', timingFunctionAdvanced: 'cubic', xyxy: '0.55, 0.06, 0.68, 0.19', colorStops: 15 })
                                                         === 'cubic-bezier(0.55, 0.06, 0.68, 0.19);15'
nameSettings({ ramp: 'fade', timingFunction: 'steps', steps: { number: 5, skip: 'skip-none' } }) === 'steps(5, skip-none)'
nameSettings({ ramp: 'gradient', timingFunction: 'steps', steps: { number: 5, skip: 'skip-none' }, colorSpace: 'hsl' })
                                                         === 'steps(5, skip-none);hsl'
```

- [ ] **Step 2:** `npm test`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement the three functions.** `nameSettings` follows the
  store's current branches exactly. For Fade and Blur it drops the
  `;colorSpace` part.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit:** "Add the rules for which ramp the panel shows
  and how it's named".

### Task 3: The plugin reads and writes all three ramps

**Files:**
- Create: `src/lib/ramps.js`
- Modify: `src/lib/helpers.js`, `src/lib/follow-selection.js`, `src/main.js`

**Interfaces:**
- Consumes: Task 1's `parseLayerName` and `layerName(name, ramp, settings)`.
- Produces:
  - In `src/lib/ramps.js`:
    - `findFade(layer) -> Gradient|null`: `layer.style.progressiveAlpha`.
      Returns null when the API has no such property (feature detection)
      or the layer has no Fade.
    - `findLayerBlur(layer) -> Blur|null`: the first entry of
      `layer.style.blurs` that's enabled and has `blurType ===
      Style.BlurType.Gaussian`, or null.
    - `layerRamps(layer, document) -> { ramps: { gradient, fade, blur }, blurUniform: boolean }`.
      Each ramp is a params JSON string or null. Blur is null when that
      blur isn't progressive; `blurUniform` is true in that case.
  - In `src/lib/helpers.js`:
    `rampParams(layer, ramp, gradient, settings, document, fill?) -> string`.
    This replaces `getLayerParams`. `settings` is that ramp's name group.
    The defaults are linear, 15, plus `lrgb` for the gradient and `rgb` for
    effects. Only the gradient reads `fill` to reconcile with Sketch's
    color mixing, as today.
  - In `follow-selection.js`:
    - `findTarget(document)` returns `{ layer }` or `{ reason: 'none'|'multiple' }`.
      `noGradient` goes away: the page shows a missing ramp.
    - `findLayer(layerId, ramp) -> { layer, gradient, fill, document } | null`.
      `gradient` is the ramp's Gradient object; `fill` is the gradient fill,
      for the gradient ramp only. Returns null when the layer or that ramp
      is gone, or a blur is no longer progressive.
    - `onTarget` gets `{ id, ramps, blurUniform }`, or
      `{ id, shapes: { gradient, fade, blur } }` when only the shapes
      changed, or `{ reason }`.
  - In `main.js`:
    - The page's hooks become `setLayer(rampsJSON, layerId)`, where
      `rampsJSON` is `{ ramps, blurUniform }`, and `setRampShapes(shapes)`.
    - `updateLayer` takes `{ ramp, settings, stops }`.
    - New page message `rememberRamp(ramp)`, stored with
      `Settings.setSessionVariable('lastRamp', ramp)`.
    - Before the first `setLayer`, the plugin calls `setLastRamp(ramp)`.

- [ ] **Step 1: Check the write path in Sketch** with Sketch MCP
  `run_code` on a throwaway layer (removed afterwards):
  - Give the layer a Fade and a progressive Gaussian blur.
  - Assign `layer.style.progressiveAlpha.stops = [15 stops]` and
    `layer.style.blurs[0].gradient.stops = [15 stops]`.
  - Read them back.
  - Expected: 15 stops each, and `radius`, `from`, `to` and `gradientType`
    unchanged.
  - If an assignment doesn't stick, write the whole object instead (`style.progressiveAlpha = {
    ...current, stops }`; `style.blurs = blurs.map(...)`) and note it in
    the code.
- [ ] **Step 2: Implement `src/lib/ramps.js` and `rampParams`.** Read only
  the first and last stops with `gradient.sketchObject.stops()`, as PR #38
  does. The poll runs four times a second.
- [ ] **Step 3: Update `findTarget`, `findLayer`, `followSelection`.**
  - The shown params become the JSON of `{ ramps, blurUniform }`.
  - The shapes-only check compares every ramp with its shape removed.
- [ ] **Step 4: Update `main.js`.**
  - The `updateLayer` handler writes `found.gradient.stops`.
  - It writes the name with `layerName(layer.name, ramp, settings)` only
    when the name changes.
  - It calls `setInterpolation(found.fill, …)` only for `ramp === 'gradient'`.
  - It drops the edit when `findLayer` returns null.
  - Add the `rememberRamp` handler and the `setLastRamp` call.
- [ ] **Step 5:** `npm run lint` and `npm run build`. Expected: both pass.
  The page doesn't use the new hooks until Task 4; that's expected.
- [ ] **Step 6: Commit:** "Read and write a layer's Fade and Layer Blur
  next to its gradient".

### Task 4: The page edits the chosen ramp

**Files:**
- Modify: `resources/store/index.js`, `resources/App.vue`

**Interfaces:**
- Consumes:
  - Task 2's `rampToShow`, `missingMessage` and `nameSettings`.
  - Task 3's hooks and messages.
- Produces:
  - Store state `ramp` (default `'gradient'`), `ramps`, `blurUniform`,
    `lastRamp`.
  - Mutation `setRamp(ramp)` (a click: it remembers the ramp and tells the
    plugin).
  - Getter `missing` (the message or null).

- [ ] **Step 1: Store.**
  - Add the state.
  - `updateColorStops` sends `{ ramp: state.ramp, settings, stops }`. The
    ramp goes into the message body when it's queued, so a held-back edit
    keeps it.
  - `nameSettings` calls Task 2's.
  - `setRamp` calls `flushDeferred()` first, sets `ramp` and `lastRamp`,
    sends `rememberRamp`, and loads that ramp's params with `whileMuted`.
- [ ] **Step 2: App.vue hooks.**
  - `setLayer(json, id)` stores `ramps` and `blurUniform`, and picks the
    ramp with `rampToShow`. `layerChanged` means the id differs from
    `targetId`.
  - It then loads that ramp's params through the existing `loadParams`,
    unless the ramp is missing.
  - `setLastRamp(r)` sets `lastRamp`.
  - `setRampShapes(shapes)` sets `shape` to `shapes[ramp]`.
  - Remove `setGradientParams` and `setGradientShape`.
- [ ] **Step 3: The empty state.** `emptyMessage` shows the getter
  `missing` when there's a layer. The `none` and `multiple` messages stay
  as today.
- [ ] **Step 4:** `npm run lint` and `npm run build`. Expected: pass.
- [ ] **Step 5: Smoke check in Sketch.** Install with `rsync -a --delete
  easing-gradients.sketchplugin/ "$HOME/Library/Application
  Support/com.bohemiancoding.sketch3/Plugins/easing-gradients.sketchplugin/"`.
  Reopen the panel on a throwaway layer with a gradient fill. Expected:
  the gradient eases exactly as before, and the name reads `Name
  ease-in-out;lrgb;15`.
- [ ] **Step 6: Commit:** "Let the panel edit the gradient, the Fade or
  the Layer Blur".

### Task 5: The Gradient / Fade / Blur tabs and the new layout

**Files:**
- Create: `resources/components/helpers/ramp-icons.js`, `resources/components/ramp-tabs.vue`
- Modify: `resources/components/title-bar.vue`, `resources/components/easing-tabs.vue`, `resources/App.vue`

**Interfaces:**
- Consumes: Task 4's `ramp`, `ramps`, `blurUniform`, the `setRamp`
  mutation, and `missing`.
- Produces: `ramp-icons.js` default export `{ gradient, fade, blur }`,
  SVG strings at 17 × 17.

- [ ] **Step 1: Convert the icons.**
  - Draw each named image from `Bundle(path: "/Applications/Sketch.app")`
    into a `CGContext` PDF in Swift.
  - Decompress its content stream (zlib) and translate it to SVG paths:
    - each clip path filled becomes a filled `<path>`;
    - each stroke keeps its width, and its `/Gs` opacity becomes
      `stroke-opacity`.
  - Paths use `currentColor`. Flip y (`17 - y`).
  - Check each SVG with `rsvg-convert -z 4` against Sketch's own image.
    Expected: they match by eye.
  - Write a comment saying where the icons come from, as
    `src/lib/sketch-icons.js` does.
- [ ] **Step 2: `ramp-tabs.vue`.**
  - A `radiogroup` of three buttons, each with its icon, `title` and
    `aria-label` (Gradient / Fade / Layer Blur). Left and right arrows
    move between them, as in `easing-tabs.vue`.
  - Track 135 × 24, radius 8, `var(--color-field)`. The selected tab is a
    white pill inset 2 pt, radius 6, with shadow
    `0 0 0 .5px rgba(0,0,0,.12), 0 1px 2px rgba(0,0,0,.16)`.
  - A missing ramp is dimmed (`opacity: .3`) but clickable. A uniform blur
    isn't dimmed.
  - All three are dimmed with no layer.
  - Clicking commits `setRamp`.
  - Check dark mode against the theme variables `easing-tabs.vue` uses.
- [ ] **Step 3: Layout.**
  - `title-bar.vue` shows `ramp-tabs` where `easing-tabs` was.
  - `App.vue`'s rows become: `section-title`, `easing-tabs` (full width:
    `.c-gradientEditor-rows > .c-easingTabs { width: 100% }`), the curve,
    then the fields.
  - The empty message's `top` moves to sit below the header, as today.
- [ ] **Step 4:** `npm run lint` and `npm run build`. Then install as in
  Task 4, step 5, and open the panel. Expected:
  - The header shows the three icon tabs; the title row, easing tabs and
    curve follow.
  - The panel is 445 pt tall on Curve.
  - Switching tabs keeps the curve in place.
- [ ] **Step 5: Commit:** "Pick the gradient, Fade or Layer Blur with tabs
  in the header".

### Task 6: The preview strip, and Stops

**Files:**
- Create: `resources/components/ramp-preview.vue`
- Modify: `resources/App.vue`

- [ ] **Step 1: `ramp-preview.vue`**, 24 pt high, radius 6, full width:
  - **Fade:** a `linear-gradient(90deg, …)` of the store's `stops`, each
    `rgba(0,0,0,alpha)`, over an 8 pt checkerboard.
  - **Blur:** 1.5 pt dark / 2.5 pt light vertical stripes under 15
    segments. Each segment's `backdrop-filter: blur()` is 2.5 px × that
    stop's alpha.
  - `aria-hidden`; takes no clicks.
- [ ] **Step 2: `App.vue`.**
  - On Fade and Blur, `ramp-preview` takes `select-color-space`'s place.
  - The slider title is "Stops" (the gradient keeps "Color Stops").
- [ ] **Step 3:** lint, build, install. Then check on a throwaway layer
  with a Fade and a progressive blur. Expected: the strips follow the
  curve as you drag.
- [ ] **Step 4: Commit:** "Preview the eased Fade and Layer Blur in the
  panel".

### Task 7: Copy for Fade

**Files:**
- Modify: `resources/components/helpers/code.js`, `resources/components/title-bar.vue`

- [ ] **Step 1: `fadeCss({ stops, shape })` in `code.js`.**
  - Same as `css()`, but `mask-image:` instead of `background-image:`.
  - Each stop is `rgb(0 0 0 / alpha)`, with alpha from `num()`.
  - Keep `note()` for radial Fades.
- [ ] **Step 2: Menu and button.**
  - `copyMenu(state)` returns `[[{ title: 'CSS', icon: 'img-css-17', code:
    fadeCss(state) }]]` when `state.ramp === 'fade'`.
  - The Copy button is disabled when `ramp === 'blur'` or the ramp is
    missing.
- [ ] **Step 3:** lint, build, install.
  - Copy a linear Fade, then paste into an HTML file as the mask of a
    colored `div` the layer's size.
  - Expected: it fades as in Sketch.
- [ ] **Step 4: Commit:** "Copy a Fade as a CSS mask".

### Task 8: Check in Sketch, and the PR

- [ ] **Step 1:** Run the spec's eight checks ("Checks before the PR") on
  throwaway layers. Remove them afterwards and clear the selection.
  - Check 3 uses a Fade from 80% to 20% and a blur whose end strengths
    aren't 1 and 0.
  - Check 2 includes editing the Fade's opacity in Sketch's popover while
    on the Fade tab: the tab must stay.
  - Check 5 includes removing the Fade in Sketch while on the Fade tab:
    the tab dims, and a drag right after doesn't throw. Watch Plugin
    Output in Console.app.
- [ ] **Step 2:** `npm test`, `npm run lint`, `npm run build`. Expected: all pass.
- [ ] **Step 3:** Push, and open the PR with `-R artlambi/sketch-easing-gradient`.
  - Base: `master` if PR #38 has merged, else `perf/one-edit-at-a-time`.
  - The body says what changed, how it was checked, and the calls listed
    in the spec.
  - Don't merge.
