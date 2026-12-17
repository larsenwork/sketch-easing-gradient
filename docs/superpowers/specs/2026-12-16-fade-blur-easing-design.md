# Easing for Fade and Layer Blur

## Why

Sketch now has two effects that ramp along a layer, as a gradient does:

- **Fade** (Effects → Fade) changes the layer's opacity along a line or
  from a center.
- **Layer Blur** can be progressive (linear or radial), changing how much
  the layer is blurred.

Both draw a straight ramp between two stops by default. That's the same
hard-edged look a two-stop gradient has, which this plugin exists to fix.
The panel should ease a Fade and a progressive Layer Blur the way it eases
a gradient fill: pick a curve, and the plugin writes the eased stops.

## What we know works

Tested in Sketch 2026.4.2 (JS API 2.0.0), with the public API only, on a
throwaway layer:

- A Fade is `layer.style.progressiveAlpha`: a gradient with `gradientType`,
  `from`, `to` and `stops`. Each stop's alpha is the layer's opacity at
  that point; its RGB is unused.
- A progressive Layer Blur is an entry in `layer.style.blurs` with
  `blurType` Gaussian, `progressive: true`, a `radius`, and a `gradient`
  whose stops' alpha scales the radius at that point.
- Both accept any number of stops. 15 eased stops read back as 15 and
  render eased. The plugin already writes gradient fills this way
  (`gradient.stops = [...]`).

## Goals

- A **Gradient / Fade / Blur** tab row lets you pick which of the selected
  layer's ramps the panel eases.
- Every editing tool the panel has today (Linear / Curve / Steps, presets,
  types, custom handles, the stops slider) works on Fade and Blur.
- Each ramp's settings are kept in the layer name, as a gradient's are
  today, so reselecting the layer shows its curve again.

## Non-goals

- Background Blur, Motion and Zoom Blur, and Glass.
- Adding a Fade or Blur to a layer that doesn't have one, or turning a
  uniform blur progressive.
- Editing single stops, or the effect's start and end values, in the panel.
- Copy as code for Layer Blur, and for Fade in anything but CSS.

## Anti-goals (a failure even if it works)

- Changing what you set in Sketch: the Fade's start and end opacity, the
  blur's radius, the effect's type (linear or radial), or its handles on
  the canvas.
- Breaking how existing layer names read: names written by 0.10.0 and
  earlier, the legacy 🌈 ones included, must still load.
- Making the selection poll (four times a second) or an edit noticeably
  slower. Every message from the panel holds Sketch until the plugin has
  applied it.

## Constraints

- Build on [PR #38](https://github.com/artlambi/sketch-easing-gradient/pull/38)
  (`perf/one-edit-at-a-time`), not yet merged. It sends one `updateLayer`
  message per edit (`{ settings, stops }`), and `findLayer`, `findTarget`
  and `getLayerParams` take the document. Fade and Blur edits travel in
  the same message, so an edit stays one call.
- The empty-state session (branch `claude/friendly-feistel-5fe545`) is
  changing the panel's empty state. Its plan isn't known yet. This design
  builds the per-tab messages on today's pattern, a dimmed editor with a
  message (my call). Whichever lands second adapts to the other: if that
  session replaces the pattern, the four messages below move to the new one.
- `compatibleVersion` is 100. When Fade and progressive blur arrived in
  Sketch wasn't found, so the plugin feature-detects: a Sketch whose API
  has no `progressiveAlpha` or progressive blurs treats every layer as
  having no Fade or Blur.
- No test runner: checks are `npm run lint`, `npm run build`, and trying it
  in Sketch on a throwaway layer.

## Approaches considered

1. **One editor; the tabs choose what it edits (picked).** The panel keeps
   one curve editor. The tabs decide which part of the layer it reads from
   and writes to. Switching tabs loads that part's settings.
2. **Three editors kept live, one per tab.** Same result for you, but three
   times the state to keep in step with the layer, for no visible gain.
3. **Faking eased effects with stacked layers or a gradient mask.** Not
   needed: Sketch's Fade and Blur take many stops directly.

## The panel

Layout A from the mockups, with the title row between the two tab rows:

```
┌ [◍|◎|⁘]              ⧉ ✕ ┐  ← Gradient / Fade / Blur, then Copy and Close
│ Ease In and Out · Basic ⌃⌄│  ← the title row, as today
│ [  ／  |   ∫   |   ⌐   ]  │  ← Linear / Curve / Steps, full width
│ ┌───────────────────────┐ │
│ │        curve          │ │
│ └───────────────────────┘ │
│ ease-in-out   .42,0,.58,1 │
│ Linear RGB             ⌃⌄ │  ← on Fade and Blur: the eased preview strip
│ Color Stops        ⟜  15 │  ← "Stops" on Fade and Blur
└───────────────────────────┘
```

- **The target tabs** take the header's left side, where the easing tabs
  are today. They're icon-only, using Sketch's own icons:
  `img-circle-gradient-linear-17` (Gradient), `img-circle-fade-17` (Fade)
  and `img-blur-17` (Layer Blur), converted to SVG from Sketch's asset
  catalog as `src/lib/sketch-icons.js` already does for the Copy menu.
  Each has its name as a tooltip and an accessible label.
- **Their look:** the easing tabs' own: the chosen tab filled with the
  accent color on the field grey, 135 pt wide, sliding to the tab you
  pick. As in Sketch's Color panel, whose top row (the fill type) is the
  accent segmented control. (First built as a white pill, to set them
  apart from the easing tabs; changed after review to match Sketch.)
- **The title row** moves above the easing tabs and is otherwise unchanged:
  `Linear`, `Steps`, or the Curve preset's menu.
- **The easing tabs** keep their look and motion, stretched to the full
  width of the panel.
- **The panel** grows by one row, 32 pt (413 to 445 on Curve). The window
  already fits its height to the page.
- **The curve** sits at the same height on all three target tabs, so
  switching compares the three easings in place.

### What each tab shows

| | Gradient | Fade | Blur |
|---|---|---|---|
| Row under the easing field | Color Space, as today | A strip previewing the eased opacity, over a checkerboard | None: first built as a stripe pattern blurred more along it, removed after review as it added nothing the curve doesn't show |
| Stops slider title | Color Stops | Stops | Stops |
| Copy | as today | CSS only (`mask-image`) | off |

The strips show the effect's own start and end values eased by the current
curve, and redraw as you edit. They're previews only and take no clicks.

### When something is missing

- **A target the layer doesn't have:** its tab stays clickable, and isn't
  dimmed (first built dimmed; changed after review, as a dimmed tab reads
  as one you can't click). Selecting it dims the editor and says why: "This layer has no
  gradient fill" (as today), "This layer has no Fade" or "This layer has
  no Layer Blur".
- **Which blur is the Layer Blur** (my call): the first enabled entry in
  `layer.style.blurs` whose `blurType` is Gaussian. Sketch's Effects menu
  adds one Layer Blur per layer, so there's normally only one. The poll and
  each edit find it by the same rule. If, at the moment of an edit, that
  blur isn't progressive any more, the edit is dropped.
- **A uniform Layer Blur:** when that blur isn't progressive, selecting
  the Blur tab says "This Layer Blur is uniform".
- **None of the three:** the panel opens on Gradient and says "This layer
  has no gradient fill", as today.
- **No selection, or several layers:** as today; the target tabs stay
  clickable and undimmed.

### Which tab opens

- **"The tab you last used"** is the one you last clicked (my call). When
  the panel switches tabs on its own, that doesn't change it: on Fade,
  selecting a layer without a Fade moves to another tab, and selecting a
  layer with a Fade again goes back to Fade.
- When the panel opens or the selection changes, it shows that tab if the
  new layer has that target.
- Otherwise it switches to the first target the layer has, in the order
  Gradient, Fade, Blur.
- **A uniform Layer Blur counts as having Blur** (my call). A layer whose
  only ramp is a uniform blur opens on Blur, where the message says what's
  wrong, rather than on Gradient's "no gradient fill".
- The tab you last clicked is remembered while Sketch runs, across closing
  and reopening the panel, but not after Sketch quits.

## Saving and reading the settings

### In the layer name

The gradient's settings stay where they are. Fade and Blur add their own
group after them, each with a prefix:

```
Sky ease-in-out;lrgb;15 fade:ease-in;15 blur:ease-out;15
Sky fade:cubic-bezier(0.42, 0, 1, 1);15
Sky ease-in;oklch;15 blur:steps(5, skip-none)
```

- **Fade and Blur** save `easing;stops`, or `steps(n, skip)` alone, as
  gradients do for Steps. There's no color space; see below.
- **The order** is always gradient, then `fade:`, then `blur:`. Each group
  is present only once that target has been edited with the plugin.
- **Editing one target** rewrites only its group and leaves the others
  untouched.
- **`splitLayerName`** in `src/lib/layer-name.js` learns the new groups and
  returns each target's settings separately. A name with only the
  gradient's group, or a legacy 🌈 name, reads exactly as it does today.
- **With no saved group**, a target loads as today's gradients do: linear,
  15 stops.

### Color space

A Fade's opacity and a blur's strength are one number per stop, so color
spaces don't apply. Fade and Blur mix their end stops in `rgb`, whose
alpha is a straight line (checked: every color space chroma offers mixes
alpha the same way). Neither shows nor saves a color space, and
`setInterpolation` only ever touches the gradient fill.

### The start and end values

The plugin reads the effect's first and last stops, as it does a
gradient's, and eases between them:

- the Fade's start and end opacity;
- the blur's strength at each end, which scales its radius.

It writes stops only. The effect's type (linear or radial), its handles
(`from`, `to`), the blur's radius and every other effect setting stay as
they are. As with gradients, stops are written from 0 to 1, so any stop
you added in the middle in Sketch is replaced.

## Plugin and page messages

- **The poll** (`findTarget`, in `follow-selection.js`) returns, for the
  selected layer, which targets it has, each one's params, and whether its
  blur is uniform. A change to any target, made in Sketch or by the panel,
  reloads it, as a gradient edited in Sketch does today.
- **Reading a target**, `getLayerParams` and its Fade and Blur equivalents
  read only the first and last stops, as PR #38 does for gradients, so the
  poll stays cheap.
- **`updateLayer`** gains a `target` key: `{ target, settings, stops }`,
  with `target` being `gradient`, `fade` or `blur`. The handler in
  `src/main.js` writes that target's stops and its name group. It writes
  the name only when it changes, as PR #38 does.
- **`findLayer`** looks a target up by layer id at each edit, as today, so
  a late edit can't land on another layer.
- **The page** keeps the last params the plugin sent for each target, so
  switching tabs needs no message.

## Copy as code for Fade

CSS only. A Fade becomes a mask, written the way gradients are today: a
linear Fade as `linear-gradient` at its angle, with the eased stop
positions:

```css
mask-image: linear-gradient(180deg, rgb(0 0 0 / 1) 0%, … rgb(0 0 0 / 0) 100%);
```

A radial Fade gets what a radial gradient fill gets today (my call): the
stops as a linear gradient, with the code's existing comment saying it
isn't radial. Real `radial-gradient` output would be new work for fills
and Fades alike, so it's left out of this change.

The menu shows CSS alone on the Fade tab; PostCSS, SwiftUI, UIKit and
Compose return when you switch back to Gradient.

## Checks before the PR

In Sketch, on a throwaway layer that's removed afterwards:

1. A layer with all three: each tab eases its own ramp, and the name gains
   `fade:` and `blur:` groups in that order.
2. Switching tabs keeps the curve in place and loads each target's saved
   curve.
3. The Fade's start and end opacity, the blur's radius and both effects'
   handles are unchanged after an edit.
4. Radial Fade and radial blur ease from the center.
5. Missing targets and a uniform blur show their messages; the tab you
   last used is kept or replaced as described.
6. Names from 0.10.0 (`Sky ease-in-out;lrgb;15`, `Sky 🌈ease-in;hsl;9`)
   still load.
7. Copy on a linear Fade gives CSS that renders the same eased mask in a
   browser.
8. A drag on the curve feels no slower than on PR #38's build.

## Left to the builder

- How the page's state is split between the shared editor and the
  per-target params.
- The preview strips' exact drawing, as long as they read at 24 pt.
- How `splitLayerName` parses the groups, as long as names it didn't
  write are left alone.
