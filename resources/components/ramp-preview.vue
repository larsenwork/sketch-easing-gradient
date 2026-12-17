<template>
  <!-- What the Fade does, along the layer's width, as the curve has it:
       in the color space select's place on the Fade tab -->
  <div class="c-rampPreview" aria-hidden="true">
    <div class="c-rampPreview-fade" :style="{ backgroundImage: fade }" />
  </div>
</template>

<script>
import { fadeGradient } from './helpers/ramps'

export default {
  computed: {
    fade() {
      return fadeGradient(this.$store.state.stops)
    },
  },
}
</script>

<style>
/* As tall as the color space select it replaces (.u-input), on an 8 pt
   checkerboard, which the Fade's black at each stop's alpha covers */
.c-rampPreview {
  position: relative;
  height: 25px;
  border-radius: 6px;
  overflow: hidden;
  pointer-events: none;
  background-color: var(--color-check-a);
  background-image: linear-gradient(
      45deg,
      var(--color-check-b) 25%,
      transparent 25%,
      transparent 75%,
      var(--color-check-b) 75%
    ),
    linear-gradient(
      45deg,
      var(--color-check-b) 25%,
      transparent 25%,
      transparent 75%,
      var(--color-check-b) 75%
    );
  background-size: 16px 16px;
  background-position: 0 0, 8px 8px;
}

.c-rampPreview-fade {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
}
</style>
