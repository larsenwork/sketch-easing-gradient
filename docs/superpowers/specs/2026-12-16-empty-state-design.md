# The panel's empty state, the way Sketch shows its own

## Why

With nothing usable selected, the panel fades its controls to 30 % and puts one
bold black 13 pt line over them. Sketch never shows an empty state that way. We
want it to read like Sketch's own panels.

## What Sketch does (2026.4.2)

- **Prototyping panel** (floating, like ours) with nothing selected, and
  **Assets → Components** with none: a centered block of a 40 pt grey line icon,
  a 13 pt semibold title and a 12 pt regular hint (15 pt lines), the title and
  hint the same grey, ≈ rgba(0,0,0,.53), the icon lighter, ≈ rgba(0,0,0,.29).
  Components adds a grey push button ("Go to Canvas").
- The Inspector shows document settings rather than a message; the layer list
  and Find with no results stay blank.

## Approaches considered

- **A.** Keep the faded controls; restyle the message in Sketch's type over the
  curve box. Smallest change, no icon.
- **B.** As the Prototyping panel: drop the controls and show the icon, title and
  hint in the panel's usual height.
- **C.** B with an "Add Gradient Fill" button for a layer with no gradient.
- **Chosen: A and B together.** The controls stay faded, so the panel keeps its
  size and shows what it does. The curve box stays too, faded with the rest, but
  empty: only its fill and edge, with no dot grid, middle lines, curve or
  handles. Sketch's empty-state block (icon, title, hint) sits centered in it,
  not faded. No action button for now.

## Design

- **Words** (title / hint):
  - nothing selected: "No Gradient Selected" / "Select a layer with a gradient
    fill to ease its colors."
  - several layers: "Multiple Layers Selected" / "Select one layer with a
    gradient fill to ease its colors."
  - a layer without a gradient fill: "No Gradient Fill" / "Add a gradient fill
    to this layer to ease its colors." Every hint says what to do next, as
    Sketch's own empty states do.
- **Type**: title 13 pt semibold, 16 pt line; hint 12 pt regular, 15 pt line,
  wrapping inside the box; both in a new `--color-empty-text`.
- **Icon**: Sketch's own linear gradient icon (`img-circle-gradient-linear-17`,
  the Inspector's fill type button), redrawn in SVG at its 17 pt geometry and
  scaled to 40 pt: a 1 pt ring around five stripes fading from full to 20 %.
  Drawn in the label color and faded as a whole to `--opacity-empty-icon`.
  14 pt above the title. (With the Fade and Layer Blur tabs, the icon is
  the one of the tab you're on, the header's own, scaled to 40 pt.)
- **Colors**: measured from Sketch: text rgba(0,0,0,.53) light and
  rgba(255,255,255,.55) dark; icon 0.29 light and 0.28 dark.
- **Unchanged**: the tabs and the "Curve" title stay faded, Copy stays
  disabled, the fields stay faded at 30 % and take no clicks, the panel keeps
  its height.

## Out of scope / open

- An "Add Gradient Fill" action (direction C): a possible follow-up.
- Once Gradient / Fade / Blur tabs land, the words need to cover effects (a
  layer with no fade or blur), probably per tab.
