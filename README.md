# Easing Gradient for Sketch

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/panel-dark.png">
  <img alt="The Easing Gradient panel beside a gradient in Sketch" src="docs/readme/panel-light.png">
</picture>

A Sketch plugin for smoother gradients. Sketch blends a gradient's colors in a
straight line, which leaves hard edges where it starts and ends. Easing
Gradient adds color stops along a curve instead, so the gradient fades in and
out the way an animation eases. It eases a layer's Fade and a progressive
Layer Blur the same way.

This is a maintained fork of [Andreas Larsen's plugin](https://github.com/larsenwork/sketch-easing-gradient),
which is no longer updated. It keeps the plugin working in current Sketch and
macOS, and gives it a panel like Sketch's own.

## Install

Download `easing-gradients.sketchplugin.zip` from the
[latest release](https://github.com/artlambi/sketch-easing-gradient/releases/latest),
unzip it and double-click `easing-gradients.sketchplugin`. Sketch offers
later updates itself.

Requires Sketch 100 or later. Tested in Sketch 100.4, 2025.3.4 and 2026.4.2.

## Use it

1. Give a layer a gradient fill, with the colors it starts and ends on, or a
   Fade or a progressive Layer Blur.
2. Choose **Plugins › Easing Gradient › Edit Easing Gradient**, or press
   ⌘⌥G. The panel opens, with or without a selection.
3. Pick how the colors mix, and the layer updates as you go.

With nothing to edit, the panel says why, and what to select:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/empty-dark.png">
  <img alt="The Easing Gradient panel with nothing selected, saying No Layer Selected" src="docs/readme/empty-light.png">
</picture>

The panel follows your selection: select another layer and it edits that
one. It stays with its document's window, and hides when you leave the
canvas.

The plugin eases one gradient fill per layer. A layer with several gets only
one of them eased, and the others stay as they are. To ease more than one,
give each gradient its own shape and stack the shapes.

### In the panel

- **Gradient, Fade and Layer Blur.** The tabs in the header pick what you
  ease: the layer's gradient fill, its Fade or its Layer Blur. Each keeps its
  own easing. Every tab can be picked: on one the layer doesn't have, the
  panel says why. A uniform Layer Blur has nothing to ease: make it
  progressive in Sketch first. The panel opens on the tab you last clicked,
  if the layer has it. Fade and progressive Layer Blur need a recent Sketch
  that has them; in one that doesn't, their tabs always say so.
- **Linear, Curve and Steps.** The tabs under the header pick the kind of
  easing. The title above them names the one you're on. The curve moves to
  its new shape when you switch tabs or pick another easing, and it switches
  at once with Reduce motion on.
- **Curve.** The title above the tabs opens one menu. Pick Ease, Ease In, Ease
  Out, Ease In and Out or Custom, and a type from Basic (CSS's own), Sine,
  Quad, Cubic, Quart, Quint, Expo or Circ. Ease and Custom have no types. Or
  drag the curve's handles for your own.
- **Steps.** Turns the gradient into bands of solid color, and a Fade or a
  Layer Blur into steps.
- **The easing field.** Shows the curve's numbers. Type or paste an easing,
  such as `ease-out`, `cubic-bezier(.4, 0, .2, 1)` or `steps(4)`.
- **Color space.** RGB, HSL, Lab, LCH, Linear RGB, Oklab or Oklch. It stays in
  step with the gradient's color mixing in Sketch's Fill panel.
- **The preview strip.** A Fade has no colors to mix: in the color space's
  place, a strip shows the eased opacity. The Layer Blur tab has neither:
  the curve shows its blur.
- **Color Stops.** How many stops the plugin adds, from 3 to 25. More is
  smoother. On Fade and Layer Blur it's called Stops. Until you ease a
  gradient, Fade or Layer Blur, it shows how many stops the layer has; your
  first change to the easing uses 15.
- **Copy as code.** The button in the header copies the gradient as CSS,
  PostCSS, SwiftUI, UIKit (Swift or Objective-C) or Jetpack Compose, and a
  Fade as a CSS mask. A Layer Blur has nothing to copy.

The plugin keeps its settings in the layer's name, after a space, as in
`Sky ease-in-out;oklch;15`. A Fade and a Layer Blur add their own groups,
as in `Sky ease-in-out;oklch;15 fade:ease-in;15 blur:ease-out;15`. Leave
that part as it is to edit them again later.

## More

- Larsen's [Easing Gradients](https://larsenwork.com/easing-gradients/) page
  explains the idea and has an editor for the web.
- [postcss-easing-gradients](https://github.com/larsenwork/postcss-easing-gradients)
  does the same in CSS.
- Report a problem or ask for something in
  [Issues](https://github.com/artlambi/sketch-easing-gradient/issues), or with
  **Report an Issue** in the plugin's menu. **Documentation** in the same menu
  opens this page.

## Development

Built with [skpm](https://github.com/skpm/skpm), with a Vue app in the panel.

```bash
yarn install
```

That builds the plugin with source maps and links it into Sketch.
`npm run watch` rebuilds as you edit, also with source maps; `npm run build`
builds once, minified and without them, as a release ships; and
`npm run lint` checks the code. `npm test` runs the tests, on Node 22.15 or
later.

## Credits

Made by [Andreas Larsen](https://github.com/larsenwork). MIT license, see
[LICENSE](LICENSE).
