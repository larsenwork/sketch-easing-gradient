<template>
  <!-- A button that shows a native menu, as Sketch's popup buttons do: a
       select's menu can't show the curve icons. With no label beside it,
       as in Sketch's Layer Blur: the curve and its name say what it is. -->
  <button
    ref="button"
    class="u-input u-input--popup c-selectTiming"
    aria-haspopup="menu"
    :aria-label="`Easing: ${title}`"
    @mousedown.left.prevent="open"
    @keydown.space.prevent="open"
    @keydown.enter.prevent="open"
    @keydown.down.prevent="open"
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
  </button>
</template>

<script>
import pluginCall from 'sketch-module-web-view/client'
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
  },
  mounted() {
    window.setTimingFunction = value => {
      this.$store.state.timingFunction = value
      this.$store.commit('updateXYXY')
    }
  },
  methods: {
    // Custom keeps the curve you have, so its icon is that curve
    icon(value) {
      const { ease1, ease2 } = this.$store.state.gradient
      const custom = { x1: ease1.x, y1: ease1.y, x2: ease2.x, y2: ease2.y }
      return curve(easeMap[value] || custom)
    },
    open() {
      const menu = groups.map(group =>
        group.map(option => ({ ...option, icon: this.icon(option.value) }))
      )
      const r = this.$refs.button.getBoundingClientRect()
      pluginCall('showEasingMenu', {
        groups: menu,
        value: this.$store.state.timingFunction,
        rect: { x: r.left, y: r.top, width: r.width, height: r.height },
      })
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
