# Empty State Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the panel's empty state as Sketch's own: faded controls, and an icon, title and hint in an empty curve box.

**Architecture:** The words move from `App.vue`'s `emptyMessage` string to a title and hint per reason (`none`, `multiple`, `noGradient`). A small `empty-state.vue` draws the icon, title and hint; `App.vue` puts it inside the curve box. The rows fade one by one instead of as a whole, so the block inside the curve box isn't faded; the curve box hides its grid, curve and handles while empty and keeps its fill and edge, faded.

**Tech Stack:** Vue 2.6, Vuex, skpm. No test runner: checks are `npm run lint`, `npm run build`, and looking at the panel in Sketch.

**Spec:** `docs/superpowers/specs/2026-12-16-empty-state-design.md`

## Global Constraints

- Words, verbatim: none → "No Gradient Selected" / "Select a layer with a gradient fill to ease its colors."; multiple → "Multiple Layers Selected" / "Select one layer with a gradient fill to ease its colors."; noGradient → "No Gradient Fill" / "Add a gradient fill to this layer to ease its colors."
- Title 13 px semibold, 16 px line; hint 12 px regular, 15 px line; icon 40 px, 14 px above the title.
- `--color-empty-text`: rgba(0,0,0,.53) light, rgba(255,255,255,.55) dark. `--opacity-empty-icon`: 0.29 light, 0.28 dark, on an icon stroked in `--color-label`.
- Unchanged: tabs faded, Copy disabled, fields faded to 0.3 and take no clicks, panel height.

## Review Focus

- Selecting a gradient layer after the empty state: the curve, grid and handles come back, and nothing stays faded.
- Switching tabs (Linear, Curve, Steps) while empty: the Steps slider row fades like the others, the block stays in the box.
- A long hint ("Select a layer with a gradient fill to ease its colors.") wraps inside the 217 px box without clipping.
- Dark mode and an inactive panel window: the block stays legible.
- The panel's height doesn't change between empty and not.

---

### Task 1: The empty state block and its place in the curve box

**Files:**
- Create: `resources/components/empty-state.vue`
- Modify: `resources/App.vue` (template, `emptyMessage` → `emptyState`, styles)
- Modify: `resources/styles/base.css` (text color and icon opacity, light and dark)

**Interfaces:**
- Produces: `<empty-state :title="String" :hint="String"/>`, centered in its parent (`u-position-cover`).
- `App.vue` computed `emptyState(): { title, hint } | undefined`, keyed by `$store.state.empty`.

- [ ] **Step 1:** Add `--color-empty-text` and `--opacity-empty-icon` to `base.css` with the values above.
- [ ] **Step 2:** Write `empty-state.vue`: the 40 px linear gradient icon (Sketch's `img-circle-gradient-linear-17` redrawn: ring r 6 stroke 1 at (8.5,8.5) in a 17 viewBox, five 1 px stripes at y 4–12 fading 1 to 0.2, clipped to r 5.5), in `--color-label`, faded as a whole, then title and hint, centered.
- [ ] **Step 3:** In `App.vue`, drop the overlay div, put `<empty-state>` inside `.c-gradientEditor-curve` when empty, and mark that box `is-empty`. Fade each row but the curve box (and the curve box's tile) to 0.3; while empty, hide the preview path, everything in the tile's SVG, and the handles.
- [ ] **Step 4:** `npm run lint` and `npm run build`: both exit 0.
- [ ] **Step 5:** Install with rsync, open the panel in Sketch: nothing selected, a plain rectangle, two layers, then a gradient layer; light and dark. Check the Review Focus list.
- [ ] **Step 6:** Commit, push, open the PR against master with `-R artlambi/sketch-easing-gradient`.
