<template>
  <div>
    <div id="easing-function-label" class="u-input-label">
      Easing function
    </div>
    <!-- A button that shows a native menu, as Sketch's popup buttons do: a
         select's menu can't show the curve icons -->
    <button
      id="easing-function"
      ref="button"
      class="u-input u-input--popup"
      aria-haspopup="menu"
      aria-labelledby="easing-function-label easing-function"
      @mousedown.left.prevent="open"
      @keydown.space.prevent="open"
      @keydown.enter.prevent="open"
      @keydown.down.prevent="open"
    >
      {{ title }}
    </button>
  </div>
</template>

<script>
import pluginCall from 'sketch-module-web-view/client'
import { easeMap } from './helpers/ease-map'

// A curve from (0, 0) to (1, 1) drawn in a 17 pt icon, from (2.5, 14.5) to
// (14.5, 2.5), as in Sketch's easing icons
const point = (x, y) => `${2.5 + 12 * x} ${14.5 - 12 * y}`
const curve = ({ x1, y1, x2, y2 }) =>
  `M${point(0, 0)}C${point(x1, y1)} ${point(x2, y2)} ${point(1, 1)}`
// Four steps up, for steps()
const stairs = 'M2.5 14.5H5.5V11.5H8.5V8.5H11.5V5.5H14.5V2.5'

// The easing functions, grouped and named as in Sketch's own Easing menu.
// The values are the CSS ones the layer name and CSS use.
const groups = [
  [{ value: 'linear', title: 'Linear' }],
  [
    { value: 'ease', title: 'Ease' },
    { value: 'ease-in', title: 'Ease In' },
    { value: 'ease-out', title: 'Ease Out' },
    { value: 'ease-in-out', title: 'Ease In and Out' },
  ],
  [
    { value: 'cubic-bezier', title: 'Custom' },
    { value: 'steps', title: 'Steps' },
  ],
]

export default {
  computed: {
    title() {
      const value = this.$store.state.timingFunction
      const option = [].concat(...groups).find(o => o.value === value)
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
    open() {
      const { ease1, ease2 } = this.$store.state.gradient
      // Custom keeps the curve you have, so its icon is that curve
      const custom = { x1: ease1.x, y1: ease1.y, x2: ease2.x, y2: ease2.y }
      const menu = groups.map(group =>
        group.map(option => ({
          ...option,
          icon:
            option.value === 'steps'
              ? stairs
              : curve(easeMap[option.value] || custom),
        }))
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
