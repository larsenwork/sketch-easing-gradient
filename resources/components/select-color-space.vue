<template>
  <!-- The color space the colors mix in, under the curve on every tab.
       With no label beside it: the icon and the space's name say what it
       is. -->
  <div class="c-selectColorSpace">
    <svg
      class="c-selectColorSpace-icon"
      width="11"
      height="11"
      viewBox="0 0 11 11"
      aria-hidden="true"
    >
      <circle cx="4" cy="4.5" r="3" />
      <circle cx="7" cy="4.5" r="3" />
      <circle cx="5.5" cy="7" r="3" />
    </svg>
    <popup-button
      class="c-selectColorSpace-select"
      :label="`Color space: ${title}`"
      :groups="menu"
      :value="$store.state.colorSpace"
      @change="pick"
    >
      {{ title }}
    </popup-button>
  </div>
</template>

<script>
import { colorSpaces } from './helpers/color-spaces'
import popupButton from './popup-button.vue'

// The spaces' usual names. The layer name and the CSS keep chroma.js's
// short ones.
const titles = {
  rgb: 'RGB',
  hsl: 'HSL',
  lab: 'Lab',
  lch: 'LCH',
  lrgb: 'Linear RGB',
  oklab: 'Oklab',
  oklch: 'Oklch',
}

const title = space => titles[space] || space
const menu = [colorSpaces.map(space => ({ value: space, title: title(space) }))]

export default {
  components: { popupButton },
  data() {
    return { menu }
  },
  computed: {
    title() {
      return title(this.$store.state.colorSpace)
    },
  },
  methods: {
    pick(space) {
      this.$store.state.colorSpace = space
      this.$store.commit('updateLayerName')
    },
  },
}
</script>

<style>
.c-selectColorSpace {
  position: relative;
}

/* 8 pt in, as the text is in the other fields */
.c-selectColorSpace-icon {
  position: absolute;
  top: 7px;
  left: 8px;
  color: var(--color-icon);
  pointer-events: none;
}

.c-selectColorSpace-icon circle {
  fill: none;
  stroke: currentColor;
}

.c-selectColorSpace .c-selectColorSpace-select {
  padding-left: 25px;
}
</style>
