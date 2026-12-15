# The curve moves when it changes

## Why

The section title keeps the curve's tile in the same spot on every tab. With
the tile staying put, the curve inside it can move from one shape to the
next instead of jumping. The goal is delight: a small detail people don't
expect, which shows the panel was made with care. It isn't meant to teach
anything, so it has to be quick enough never to slow anyone down.

## Goals

- Switching tabs (Linear, Curve, Steps) moves the drawn curve from its old
  shape to its new one.
- Picking another preset or type from the title menu moves it too, and so
  does typing a new curve in the easing field.

## Non-goals and anti-goals

- **Only the drawing moves.** The layer's gradient, the store and the
  easing field change immediately, as they do today.
- **No motion under your hand.** Dragging a handle or nudging it with the
  arrow keys draws it where it is, with no lag and no spring.
- **No motion when the gradient itself changes.** Selecting another layer,
  or the panel loading, shows the new curve at once.
- **Anti-goal: anything that feels slow, laggy or janky.** A transition
  that keeps you waiting, stutters, or ends in a visible click is worse
  than none at all.
- **Steps never spring.** That looked wrong in the prototypes.

## The motion

The values below come from the prototypes you approved, in
`.superpowers/brainstorm/72542-1797343657/content/tab-motion-v3.html`
(panel B1). That file is the reference for how it should feel.

- **Curve to curve** (Linear ↔ Curve, a preset or type change, a typed
  curve): the two handles spring to their new spots, and the curve is drawn
  from the in-between handles. The spring has a natural frequency of
  ω = 14 rad/s and a 4% overshoot (damping ζ ≈ 0.72). It counts as settled
  when it is within 0.0005 of the target after at least 0.3 s.
- **Linear's handles:** on Linear the curve is drawn as the line with its
  handles at a third and two thirds, which looks the same as a plain line.
  Going to Curve, the handles grow out of those points: scale goes from 0.4
  to 1 and opacity from 0 to 1 while they spring. Going back, they shrink
  and fade into them.
- **Leaving Steps** (to Linear or Curve): the melt. The stairs' risers
  become smoothsteps whose width grows from 0 to 1.1 stair widths, so the
  corners soften into a wave. At the same time the shape blends from the
  stairs into the target curve. Duration is 420 ms with the ease
  `cubic-bezier(.2, .8, .2, 1)`. Let q = 1 − ease(t) be how stair-like the
  shape is. Then shape = lerp(curve, stairs(width = (1 − q) · 1.1 / n), q).
  The stairs are the plugin's `steps(n)`: risers at k/n, levels k/(n − 1).
- **Going into Steps:** the same melt, except the corners sharpen early
  (B1). The blend uses q = ease(t). The riser width uses
  s = ease(min(1, t / 0.5)), so the corners are crisp by halfway and the
  stairs spend the rest of the time gliding flat into place. Nothing changes
  shape in the final stretch.
- **Handles to and from Steps:** they shrink into the curve's two ends and
  fade, or grow out of the ends, over the first ~70% of the motion. That is
  ease(min(1, 1.4 t)).
- **Step count:** a new count redraws the stairs at once, as before this
  work, and the layer gets it at once.
- **Interruptions:** a new change mid-motion starts from the shape that is
  showing. If the motion being interrupted involves Steps, the new one is a
  300 ms straight slide from the shape showing, as in the prototype.
- **Reduce motion:** when `prefers-reduced-motion: reduce` matches,
  everything switches instantly.
- **Unusual step counts:** a layer's name can carry any count. One step has
  no riser to melt into, and past 100 the risers are only a few points
  apart, so those switch at once.

## Constraints

- Sketch's panel is a WebKit web view that can't animate an SVG path's shape
  with CSS, so the motion runs on requestAnimationFrame.
- No new dependencies.
- At rest the curve looks exactly as it does today: Linear and Curve are
  the same exact cubic path, and Steps is the same polyline.
- No test runner exists. Verification is `npm run lint && npm run build`
  plus a check in Sketch.

## Approaches

1. **Chosen: a small motion helper, drawn frame by frame.** Pure functions
   for the spring, the ease, the sampled curve and the smooth stairs, plus a
   driver that keeps the shown shape and moves it toward the store's shape
   on every frame. The curve and handles draw from the shown shape.
2. **CSS or SMIL transitions on the path:** ruled out. WebKit can't
   interpolate a path's shape with CSS, and the stairs-to-curve melt isn't
   an interpolation between two paths anyway.
3. **An animation library:** ruled out. It would be a new dependency for
   about a hundred lines of math.

## Decided

- During any steps motion the curve is drawn as one polyline. It is sampled
  at x positions shared by both shapes: an even grid of 200, plus every step
  edge of the step counts in the motion, each twice, so risers can be
  exactly vertical at any count. At rest, and during
  curve-to-curve springs, it is the exact cubic path.
- Linear's handles grow from its thirds, not from its ends.
- Grabbing a handle mid-motion ends the motion where it was going, so a
  click that doesn't drag leaves the easing as picked. A drag then takes the
  handle to the cursor, as any drag does.
- Edits that start a motion reach the layer 150 ms later, as the tabs'
  already do, so the layer's redraw doesn't freeze the first frames.
- Work happens on the `curve-tab-motion` branch, on top of
  `curve-section-title`, so the title can ship on its own.

## Left to the builder

- Where the driver lives (a mixin, a small component or a store module) and
  how it learns that a change came from a drag or nudge rather than a pick.
  `mouseElement` is set during both.
- How a layer change is told apart from an edit, for example by a flag set
  where the panel loads a gradient.
