# A section title above the curve, on every tab

## Why

When you switch between the Linear, Curve and Steps tabs, the curve should
stay in the same place. Today Curve adds a row of two pickers (preset and
type) above the curve. Linear and Steps don't have that row, so on Curve the
curve moves down.

## What changes

The row above the curve becomes a section title, as in Sketch's Color panel,
where "Linear · Classic" names the gradient and opens its menu. Every tab
has this row, at the same height, so the curve starts at the same spot on
all three.

- **Curve:** one title on the left, such as `Ease In and Out · Cubic ⌃⌄`,
  with no icon. Clicking it opens one native menu in two groups, each with
  its own checkmark:
  - Presets: Ease, Ease In, Ease Out, Ease In and Out | Custom. Each has its
    curve icon, as today.
  - Types: Basic, Sine, Quad, Cubic, Quart, Quint, Expo, Circ. Each icon
    shows the current preset drawn in that type. Today the types have no
    icons.
  - On Ease and Custom, which have no types, the title is only the preset
    (`Ease ⌃⌄`), and the type items are dimmed.
- **Linear and Steps:** the same row with the tab's name, `Linear` or
  `Steps`, as plain text on the left. No menu.

```
┌ [／|∫|⌐]           ⧉ ✕ ┐
│ Ease In and Out · Cubic ⌃⌄│   ← Linear / Steps on the other tabs
│ ┌───────────────────────┐ │
│ │        curve          │ │   ← same spot on every tab
```

Nothing below the curve changes. The panel's bottom edge still moves per
tab, since Steps has no Color Stops. That's outside this change.

## Approaches considered

1. **Move the preset and type row below the curve.** The curve sits right
   under the header on every tab. It's the smallest change, but the pickers
   end up away from the tabs that choose Curve. Not picked.
2. **A section title row on every tab (picked).** Each tab names itself,
   with Curve's name also being its picker, as Sketch's Color panel does. It
   reads as a section, so it isn't an empty gap on Linear and Steps.
   - Two variations were tried: one title and one menu, or two titles
     (preset on the left, type on the right). **One title and one menu**
     was picked, aligned left, with no icon in the title.

## My calls (correct any)

- The title row stays 25 pt tall, as the old picker row was, so the curve
  stays where it is on Curve today, 8 pt below the title.
- The title uses the panel's 13 pt text, as Sketch's title does: no field
  background, the chevron right after the words, and pressed and focus
  states as the other popup buttons have.
- The native menu shows two checkmarks by managing the items' states itself,
  instead of letting the popup cell check only the picked item. The
  dimmed type items are disabled menu items.
- The separate `select-timing-advanced` picker is merged into the title's
  menu and removed.
- The README's panel section and the screenshot are updated to match.

## Left to the builder

- Where the title's component lives, and how the menu tells a preset pick
  from a type pick (for example, prefixed values).
- Whether the empty state (no gradient layer) shows the title dimmed, as it
  dims the other rows today.
