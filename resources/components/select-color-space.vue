<template>
  <!-- The color space the colors mix in, under the curve on every tab.
       With no label or icon beside it: the space's name says what it is. -->
  <popup-button
    :label="`Color space: ${title}`"
    :groups="menu"
    :value="$store.state.colorSpace"
    @change="pick"
  >
    {{ title }}
  </popup-button>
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
