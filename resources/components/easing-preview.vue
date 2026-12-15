<template>
  <div>
    <svg
      class="c-easingPreview u-position-cover"
      viewBox="0 0 1 1">
      <polyline
        v-if="line"
        :points="line"
        class="c-easingPreview-path"
      />
      <path
        v-else
        :d="`M0 1C ${shown.x1} ${1 - shown.y1} ${shown.x2} ${1 - shown.y2} 1 0`"
        class="c-easingPreview-path"
      />
    </svg>
  </div>
</template>

<script>
import { shown } from '../store/motion'

export default {
  computed: {
    shown() {
      return shown
    },
    // The curve as a line: mid-motion between curve and steps it's the
    // shape's points, and at rest on Steps it's the store's own. Otherwise
    // it's the cubic from the handles, so null.
    line() {
      if (shown.points) {
        return shown.xs.map(({ x }, i) => `${x.toFixed(4)},${(1 - shown.points[i]).toFixed(4)}`).join(' ')
      }
      return shown.kind === 'steps' ? this.$store.state.polyLineString : null
    },
  },
}
</script>

<style>
.c-easingPreview {
  overflow: visible;
}

.c-easingPreview-path {
  fill: none;
  stroke-width: var(--stroke-medium);
  stroke-linecap: round;
  stroke-linejoin: round;
  /* The curve in the accent color, as Sketch shows a selected path */
  stroke: var(--color-accent);
  vector-effect: non-scaling-stroke;
}
</style>
