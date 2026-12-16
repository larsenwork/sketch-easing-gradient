# Radial and angular gradients in the Copy menu

## Why

The Copy menu only writes linear gradients: for a radial or angular one it
adds a comment and writes the same stops as a linear gradient. Writing the
real shapes fixes the Copy menu, and the Fade-as-CSS-mask design, which
reuses the CSS, then works for radial Fades too.

## How Sketch draws them

Checked on a 300 × 150 layer in Sketch 2026.4:

- **Radial:** centered on `from`. The distance from `from` to `to`, in the
  layer's pixels, is one radius, along that line. The other radius is that
  distance times the gradient's `aspectRatio` (public API; 0 means a
  circle). Dragging the handles at a slant turns the ellipse.
- **Angular:** `from` and `to` are ignored. Always the layer's center,
  starting at 3 o'clock, clockwise, with true angles on a layer that isn't
  square.
- Both pad past their ends with the end colors, as CSS does.

`gradientShape()` in `src/lib/helpers.js` adds `aspectRatio` to the shape.

## What each format writes

| | Radial | Angular |
|---|---|---|
| CSS | `radial-gradient(<rx>px <ry>px at <x>% <y>%, …)`, or `circle <r>px` | `conic-gradient(from 90deg at 50% 50%, …)` |
| PostCSS | `.future` as `radial-gradient(<size> at <pos>, a, easing, b)`; `.forNow` with the stops | the plugin has no conic: a note and `.forNow` only, as for color spaces it lacks |
| SwiftUI | circle: `RadialGradient(stops:center:startRadius:endRadius:)`; an ellipse in the layer's own proportions: `EllipticalGradient`; any other ellipse: comment fallback | `AngularGradient(stops:center: .center)` |
| UIKit | `.radial`, end point from the radii over the layer's size, with the "For a W × H layer" note | `.conic`, start `(0.5, 0.5)`, end `(1, 0.5)`; CAGradientLayer stretches its sweep with the layer, so on a layer that isn't square the locations are moved to keep Sketch's angles, with the "For a W × H layer" note |
| Compose | `ShaderBrush` with `RadialGradientShader`, center and radius from the size it fills; an ellipse scales (and turns) the shader with `setLocalMatrix` | `Brush.sweepGradient(…)` |

- **Slanted ellipse** (an ellipse whose axis isn't flat or upright): CSS,
  PostCSS, SwiftUI and UIKit write it unrotated, with the axis snapped to the
  nearer of flat or upright, and a comment giving the angle CSS can't show.
  Compose's matrix turns it exactly.
- A circle needs no angle, so it is exact everywhere.
- Linear output doesn't change.

## Approaches

- **A, exact where the format can be, a note where it can't (picked).**
- B, slanted ellipses as an SVG background in a `data:` URL: exact, but the
  CSS becomes hard to read or edit, and it diverges from SwiftUI and UIKit.

## Checks

- CSS for a radial (circle, flat ellipse, slanted ellipse) and an angular
  gradient, in a browser, against Sketch's render of the same layer.
- UIKit's conic direction and whether it stretches with the layer, rendered
  with Core Animation on the Mac.
- `npm run lint`, `npm run build`, and the plugin in Sketch on a throwaway
  layer, removed afterwards.

## Left to the builder

Exact wording of comments; rounding, as the linear code does.

## Not in scope

The panel's own preview of the gradient; the Fade design itself.
