# Curve Section Title Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put a section title row above the curve on every tab, so the curve sits at the same spot on Linear, Curve and Steps. On Curve, the title is one picker for both the preset and its type.

**Architecture:** A new `section-title.vue` takes the place of `select-timing.vue` and `select-timing-advanced.vue` at the top of `App.vue`'s rows, on every tab. On Curve it's a `popup-button` styled as a title. Its one native menu has preset and type groups, so `popup-menu.js` learns to show several checkmarks and disabled items.

**Tech Stack:** Vue 2, Vuex 3, skpm (webpack), CocoaScript (`NSMenu`, `NSPopUpButtonCell`). No unit test runner: each task is checked with `npm run lint`, `npm run build`, and by hand in Sketch.

**Spec:** `docs/superpowers/specs/2026-12-15-curve-section-title-design.md`

## Global Constraints

- Panel width 247 pt, content inset 15 pt, rows 8 pt apart (`App.vue`).
- Title row height: 25 pt on every tab.
- Curve title: left-aligned, no icon, `<preset> · <type>` for Ease In, Ease Out and Ease In and Out (Basic included), `<preset>` alone for Ease and Custom, then the chevrons.
- Linear and Steps titles: the words `Linear` and `Steps`, plain text, no menu.
- Menu groups, in order: Ease, Ease In, Ease Out, Ease In and Out | Custom | Basic, Sine, Quad, Cubic, Quart, Quint, Expo, Circ.
- Every menu item has a curve icon. A type's icon is the current preset drawn in that type. Basic's icon is the preset itself.
- On Ease and Custom, the type items are disabled.
- Work on a branch, not `master`. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A layer named `… ease-in-out-cubic;…` is selected.** The title reads `Ease In and Out · Cubic`, with Ease In and Out and Cubic both checked. (Task 2, step 4.)
2. **A handle is dragged.** The easing becomes Custom: the title reads `Custom`, and the menu checks Custom and dims the types. (Task 2, step 4.)
3. **The checked item is picked again.** Nothing changes, and the layer isn't rewritten. (Task 1, step 3; Task 2, step 4.)
4. **No gradient layer is selected.** The title row dims with the other rows and can't be clicked. Switching tabs doesn't move the curve. (Task 2, step 4.)
5. **Dark mode and an inactive panel.** The title's chevrons use the dark-mode colors. Opening the title from the keyboard (Tab, then Space) works and shows the focus ring. (Task 2, step 4.)

---

### Task 1: Native menus with several checkmarks and disabled items

**Files:**
- Modify: `src/lib/popup-menu.js`
- Modify: `resources/components/popup-button.vue` (props comment only)

**Interfaces:**
- Produces: a menu option may carry `checked: boolean` and `disabled: boolean`, beside `{ value, title, icon? }`. When any option in `groups` has `checked` set, the menu checks exactly the options with `checked: true`. When none does, it checks the option whose value equals `value`, as today. `value` still picks the item lined up over the button. `showPopupMenu` returns the picked value, or `null` when the menu closed without a pick or the picked item was already checked.

- [ ] **Step 1: Create the branch**

```bash
git switch -c curve-section-title
git add docs/superpowers/specs/2026-12-15-curve-section-title-design.md docs/superpowers/plans/2026-12-15-curve-section-title.md
git commit -m "Plan the section title above the curve"
```

- [ ] **Step 2: Support `checked` and `disabled` in `showPopupMenu(browserWindow, { groups, value, rect })` in `src/lib/popup-menu.js`**

Disabled options get `item.setEnabled(false)` (the menu already has `setAutoenablesItems(false)`). In multi-check mode, call `cell.setAltersStateOfSelectedItem(false)` and set `item.setState(1)` on each checked item, so the cell doesn't move the checkmark to the item it lines up. Remember the checked items, and return `null` when the picked item is one of them. Update the header comment and `popup-button.vue`'s `groups` prop comment to name the two new fields.

- [ ] **Step 3: Check the color space menu is unchanged**

Run: `npm run lint && npm run build`
Expected: no lint errors, build succeeds.
In Sketch, open the panel on a gradient layer. Open the color space menu: it's lined up over the button with one checkmark on the current space. Picking the checked space changes nothing; picking another updates the layer.

- [ ] **Step 4: Commit**

```bash
git add src/lib/popup-menu.js resources/components/popup-button.vue
git commit -m "Let the panel's menus check several items and disable some"
```

### Task 2: The section title

**Files:**
- Create: `resources/components/section-title.vue`
- Modify: `resources/App.vue` (template rows, imports, `components`, top-of-rows comment)
- Modify: `resources/components/easing-tabs.vue:4-6` (comment: switching now changes only the title's words and what's under the curve)
- Delete: `resources/components/select-timing.vue`, `resources/components/select-timing-advanced.vue`

**Interfaces:**
- Consumes: Task 1's `checked` and `disabled` option fields. From `resources/store`: `tabOf(state)`, state `timingFunction`, `timingFunctionAdvanced`, `gradient.ease1/ease2`, mutation `updateXYXY`. From helpers: `easeMap`, `easeMapAdvanced`, `easeMapAdvancedTypes` (`ease-map.js`), `curve` (`easing-icons.js`).
- Produces: `<section-title/>`, no props, used once in `App.vue` as the first row on every tab.

- [ ] **Step 1: Write `section-title.vue`**

On Linear and Steps it renders the tab's name in a 25 pt row. On Curve it renders a `popup-button` with `label` `Easing: <title>`, the title text, and the chevrons inline right after the words (an inline SVG of the `u-input--popup` chevron path, so it doesn't stick to the right edge).

Menu values are prefixed so one `pick(value)` can tell them apart: `preset:<timingFunction>` for Ease, Ease In, Ease Out, Ease In and Out and Custom (`preset:cubic-bezier`), and `type:<advanced>` for the types, with Basic as `type:` (empty). Picking a preset sets `state.timingFunction`. Picking a type sets `state.timingFunctionAdvanced`. Both then commit `updateXYXY`, as the two old pickers did. Pass `checked` on every option, and `disabled` on types when `timingFunction` doesn't include `ease-`. Pass the current `preset:<timingFunction>` as `value`, so the menu opens lined up on the preset.

Preset icons: as `select-timing.vue`'s `icon(value)`, with Custom drawn from the handles. Type icons: `curve(easeMapAdvanced[`${preset}-${type}`] || easeMap[preset])`, where `preset` is the current `timingFunction` when it includes `ease-`, otherwise `ease-in-out`.

Style it in the component: the button has no background, no padding, `width: auto`, the panel's 13 pt text in `--color-label`, `background-image: none`. While the menu is open (`.is-open`), the text dims to `opacity: 0.6`. Keep the `u-input:focus` ring. Disabled (empty state) is handled by `.is-inactive` on the rows.

- [ ] **Step 2: Use it in `App.vue`**

Replace the `v-if="tab === 'curve'"` `.c-gradientEditor-pair` block with `<section-title/>`, outside any `v-if`. Drop the `selectTiming` and `selectTimingAdvanced` imports and registrations, and the `.c-gradientEditor-pair` rule if nothing else uses it (the sliders have their own). Update the comment above the rows. Delete the two old pickers.

- [ ] **Step 3: Lint and build**

Run: `npm run lint && npm run build`
Expected: no lint errors, build succeeds.

- [ ] **Step 4: Check it in Sketch**

On a gradient layer, with the panel open:
- Switch Linear → Curve → Steps → Linear. The curve's tile doesn't move, and the titles read `Linear`, `Ease In and Out · Basic` (or the layer's curve), `Steps`.
- Rename the layer to end in ` ease-in-out-cubic;lrgb;15` and select it. The title reads `Ease In and Out · Cubic`. The menu checks Ease In and Out and Cubic, and each type's icon gets steeper from Sine to Expo.
- Pick Ease. The title reads `Ease`, and the types are dimmed in the menu. Pick Ease Out, then Quart. The title reads `Ease Out · Quart`, and the curve and layer update.
- Drag a handle. The title reads `Custom`, and the menu checks Custom.
- Pick the checked item again. Nothing changes.
- Deselect everything. The title row dims with the rest, and switching tabs doesn't move the curve.
- Switch macOS to dark mode. The chevrons are light. Press Tab until the title has the focus ring, then press Space. The menu opens.

- [ ] **Step 5: Commit**

```bash
git add -A resources/App.vue resources/components
git commit -m "Name each tab's section above the curve, so the curve stays put"
```

### Task 3: README and screenshot

**Files:**
- Modify: `README.md` ("In the panel" section)
- Modify: `docs/readme/panel.png`

- [ ] **Step 1: Update "In the panel"**

The **Curve** bullet says the title above the curve picks the preset and its type in one menu. The tabs bullet says each tab names itself above the curve.

- [ ] **Step 2: Retake the screenshot**

Same framing as today's `docs/readme/panel.png`: the panel on the Curve tab, on `Ease In and Out · Basic`, beside the gradient layer.

- [ ] **Step 3: Commit**

```bash
git add README.md docs/readme/panel.png
git commit -m "Describe the section title in the README"
```
