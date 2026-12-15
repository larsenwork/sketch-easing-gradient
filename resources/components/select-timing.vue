<template>
  <!-- A native menu, as Sketch's popup buttons show: a select's menu can't
       show the curve icons. With no label beside it, as in Sketch's Layer
       Blur: the curve and its name say what it is. -->
  <popup-button
    class="c-selectTiming"
    :label="`Easing: ${title}`"
    :groups="menu"
    :value="value"
    @change="pick"
  >
    <svg
      class="c-selectTiming-icon"
      width="17"
      height="17"
      viewBox="0 0 17 17"
      aria-hidden="true"
    >
      <path :d="currentIcon" />
    </svg>
    <span class="c-selectTiming-title">{{ title }}</span>
  </popup-button>
</template>

<script>
import popupButton from './popup-button.vue'
import { easeMap } from './helpers/ease-map'
import { curve } from './helpers/easing-icons'

// The curves, grouped and named as in Sketch's own Easing menu. The values
// are the CSS ones the layer name and CSS use. Linear and Steps are tabs.
const groups = [
  [
    { value: 'ease', title: 'Ease' },
    { value: 'ease-in', title: 'Ease In' },
    { value: 'ease-out', title: 'Ease Out' },
    { value: 'ease-in-out', title: 'Ease In and Out' },
  ],
  [{ value: 'cubic-bezier', title: 'Custom' }],
]

export default {
  components: { popupButton },
  computed: {
    value() {
      return this.$store.state.timingFunction
    },
    // The curve you have, which the type can change from the preset's
    currentIcon() {
      return this.icon('cubic-bezier')
    },
    title() {
      const option = [].concat(...groups).find(o => o.value === this.value)
      return option ? option.title : ''
    },
    menu() {
      return groups.map(group =>
        group.map(option => ({ ...option, icon: this.icon(option.value) }))
      )
    },
  },
  methods: {
    // Custom keeps the curve you have, so its icon is that curve
    icon(value) {
      const { ease1, ease2 } = this.$store.state.gradient
      const custom = { x1: ease1.x, y1: ease1.y, x2: ease2.x, y2: ease2.y }
      return curve(easeMap[value] || custom)
    },
    pick(value) {
      this.$store.state.timingFunction = value
      this.$store.commit('updateXYXY')
    },
  },
}
</script>

<style>
.c-selectTiming {
  gap: 4px;
  padding-left: 4px;
}

.c-selectTiming-icon {
  flex: none;
  color: var(--color-icon);
}

.c-selectTiming-icon path {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.c-selectTiming-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
