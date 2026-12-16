# Easing Gradient for Sketch

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/panel-dark.png">
  <img alt="The Easing Gradient panel beside a gradient in Sketch" src="docs/readme/panel-light.png">
</picture>

A Sketch plugin for smoother gradients. Sketch blends a gradient's colors in a
straight line, which leaves hard edges where it starts and ends. Easing
Gradient adds color stops along a curve instead, so the gradient fades in and
out the way an animation eases.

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

1. Give a layer a gradient fill, with the colors it starts and ends on.
2. Choose **Plugins › Easing Gradient › Edit Easing Gradient**, or press
   ⌘⌥G. The panel opens, with or without a selection.
3. Pick how the colors mix, and the layer updates as you go.

With nothing to edit, the panel says why, and what to select:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/empty-dark.png">
  <img alt="The Easing Gradient panel with nothing selected, saying No Gradient Selected" src="docs/readme/empty-light.png">
</picture>

The panel follows your selection: select another gradient layer and it edits
that one. It stays with its document's window, and hides when you leave the
canvas.

### In the panel

- **Linear, Curve and Steps.** The tabs in the header pick the kind of easing.
  Each tab names itself in a line above the curve. The curve moves to its new
  shape when you switch tabs or pick another easing, and it switches at once
  with Reduce motion on.
- **Curve.** The title above the curve opens one menu. Pick Ease, Ease In, Ease
  Out, Ease In and Out or Custom, and a type from Basic (CSS's own), Sine,
  Quad, Cubic, Quart, Quint, Expo or Circ. Ease and Custom have no types. Or
  drag the curve's handles for your own.
- **Steps.** Turns the gradient into bands of solid color.
- **The easing field.** Shows the curve's numbers. Type or paste an easing,
  such as `ease-out`, `cubic-bezier(.4, 0, .2, 1)` or `steps(4)`.
- **Color space.** RGB, HSL, Lab, LCH, Linear RGB, Oklab or Oklch. It stays in
  step with the gradient's color mixing in Sketch's Fill panel.
- **Color Stops.** How many stops the plugin adds, from 3 to 25. More is
  smoother.
- **Copy as code.** The button in the header copies the gradient as CSS,
  PostCSS, SwiftUI, UIKit (Swift or Objective-C) or Jetpack Compose.

The plugin keeps its settings in the layer's name, after a space, as in
`Sky ease-in-out;oklch;15`. Leave that part as it is to edit the gradient
again later.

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
`npm run lint` checks the code.

## Credits

Made by [Andreas Larsen](https://github.com/larsenwork). MIT license, see
[LICENSE](LICENSE).
