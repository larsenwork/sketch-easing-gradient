<template>
  <!-- The curve's frame, drawn as Sketch draws a path you edit: a fine dot
       grid and faint middle lines on a very light tile inside a faint edge,
       circles on the curve's two ends, and
       diamonds on the two control handles, joined to their ends by gray
       lines -->
  <div
    class="c-easingEdit u-position-cover"
    @touchmove="move"
    @touchend.prevent="up"
  >
    <!-- Drawn in points, so the dots and lines keep their size -->
    <svg class="c-easingEdit-grid u-position-cover">
      <!-- In halves from each edge to the middle, each skipping its first
           point, so they stop inside the tile's edge instead of darkening it -->
      <line class="c-easingEdit-middle" x1="50%" y1="0" x2="50%" y2="50%" />
      <line class="c-easingEdit-middle" x1="50%" y1="100%" x2="50%" y2="50%" />
      <line class="c-easingEdit-middle" x1="0" y1="50%" x2="50%" y2="50%" />
      <line class="c-easingEdit-middle" x1="100%" y1="50%" x2="50%" y2="50%" />
      <!-- A 32nd apart, inside the edges. Drawn once: they never change, and
           dragging a handle would otherwise redraw all 961 -->
      <g v-once class="c-easingEdit-dots">
        <template v-for="x in 31">
          <circle
            v-for="y in 31"
            :key="`${x}-${y}`"
            :cx="`${x * 3.125}%`"
            :cy="`${y * 3.125}%`"
            r="0.75"
          />
        </template>
      </g>
      <!-- Linear, for reference -->
      <line class="c-easingEdit-guide" x1="0" y1="100%" x2="100%" y2="0" />
      <g v-if="isCurve">
        <line
          :x2="`${ease1.x * 100}%`"
          :y2="`${100 - ease1.y * 100}%`"
          class="c-easingEdit-handleLine"
          x1="0"
          y1="100%"
        />
        <line
          :x2="`${ease2.x * 100}%`"
          :y2="`${100 - ease2.y * 100}%`"
          class="c-easingEdit-handleLine"
          x1="100%"
          y1="0"
        />
      </g>
    </svg>
    <!-- Above the curve, as on Sketch's canvas -->
    <svg class="c-easingEdit-points u-position-cover">
      <circle class="c-easingEdit-point" cx="0" cy="100%" r="3" />
      <circle class="c-easingEdit-point" cx="100%" cy="0" r="3" />
    </svg>
    <!-- The control handles, on the Curve tab. Arrow keys move a focused one by 0.01, or
         0.1 with Shift -->
    <template v-if="isCurve">
      <div
        v-for="handle in handles"
        :key="handle.id"
        :style="`left: ${handle.ease.x * 100}%; top: ${100 - handle.ease.y * 100}%`"
        :class="{ 'is-pressed': $store.state.mouseElement === handle.id }"
        :aria-label="handle.label"
        :aria-valuetext="`x ${handle.ease.x}, y ${handle.ease.y}`"
        :aria-valuenow="handle.ease.x"
        class="c-easingEdit-handle"
        role="slider"
        tabindex="0"
        aria-valuemin="0"
        aria-valuemax="1"
        @mousedown.left="down($event, handle.id)"
        @touchstart.prevent="down($event, handle.id)"
        @keydown.left.prevent="nudge(handle.id, -1, 0, $event)"
        @keydown.right.prevent="nudge(handle.id, 1, 0, $event)"
        @keydown.up.prevent="nudge(handle.id, 0, 1, $event)"
        @keydown.down.prevent="nudge(handle.id, 0, -1, $event)"
      >
        <!-- An SVG diamond, so its outline renders evenly at any scale -->
        <svg
          class="c-easingEdit-diamond"
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <circle
            class="c-easingEdit-focus"
            cx="10"
            cy="10"
            r="7.5"
          />
          <path d="M10 6.375 13.625 10 10 13.625 6.375 10Z" />
        </svg>
      </div>
    </template>
  </div>
</template>

<script>
import mouse from './mixins/mouse'
import { tabOf } from '../store'

export default {
  mixins: [mouse],
  computed: {
    // Linear's handles sit on its ends, and steps have none
    isCurve() {
      return tabOf(this.$store.state) === 'curve'
    },
    ease1() {
      return this.$store.state.gradient.ease1
    },
    ease2() {
      return this.$store.state.gradient.ease2
    },
    handles() {
      return [
        { id: 'ease1', ease: this.ease1, label: 'Start control handle' },
        { id: 'ease2', ease: this.ease2, label: 'End control handle' },
      ]
    },
  },
  methods: {
    // Moves a handle as a drag does, within the square
    nudge(id, dx, dy, event) {
      const step = event.shiftKey ? 0.1 : 0.01
      const ease = this.$store.state.gradient[id]
      const clamp = value =>
        Math.min(1, Math.max(0, Math.round(value * 100) / 100))
      this.$store.commit('mouseDown', id)
      this.$store.commit({
        type: 'updateXY',
        x: clamp(ease.x + dx * step),
        y: clamp(ease.y + dy * step),
      })
      this.$store.commit('mouseUp')
    },
  },
}
</script>

<style>
/* The tile: the fields' corners, a very light fill, and a faint edge like
   the one around Sketch's color square */
.c-easingEdit-grid {
  z-index: -1;
  overflow: visible;
  border-radius: 7px;
  background: var(--color-curve-fill);
  box-shadow: inset 0 0 0 1px var(--color-curve-border);
}

.c-easingEdit-points {
  overflow: visible;
  pointer-events: none;
}

.c-easingEdit-middle {
  stroke: var(--color-curve-grid);
  stroke-width: 1;
  /* No dash, a 1 pt gap over the tile's edge, then the rest of the line */
  stroke-dasharray: 0 1 10000;
}

.c-easingEdit-dots {
  fill: var(--color-curve-dot);
}

.c-easingEdit-guide {
  stroke: var(--color-curve-guide);
  stroke-width: 1;
  stroke-dasharray: 2 3;
}

/* Sketch's handle lines: 1 pt and gray */
.c-easingEdit-handleLine {
  stroke: var(--color-curve-handle-line);
  stroke-width: 1;
}

/* The curve's ends, as Sketch's points: 7 pt, white in an accent ring */
.c-easingEdit-point {
  fill: #fff;
  stroke: var(--color-accent);
  stroke-width: 1.25;
}

/* A control handle, as Sketch's img-curve-adjustment-handle: an 8 pt
   diamond, white in an accent outline, filled with the accent while you
   drag it. Like Sketch's, it doesn't change on hover. The handle itself
   is 20 pt, so it's easier to grab. */
.c-easingEdit-handle {
  position: absolute;
  width: 20px;
  height: 20px;
  transform: translate(-50%, -50%);
}

.c-easingEdit-handle:focus {
  outline: none;
}

.c-easingEdit-diamond {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  /* Leaves the handle itself as the drag's target */
  pointer-events: none;
}

.c-easingEdit-diamond path {
  fill: #fff;
  stroke: var(--color-accent);
  stroke-width: 1.25;
  stroke-linejoin: round;
}

.c-easingEdit-handle.is-pressed path {
  fill: var(--color-accent);
  stroke: #fff;
}

/* A ring around the handle while it has keyboard focus */
.c-easingEdit-focus {
  fill: none;
  stroke: none;
}

.c-easingEdit-handle:focus-visible .c-easingEdit-focus {
  stroke: var(--color-focus);
  stroke-width: 2;
}
</style>
