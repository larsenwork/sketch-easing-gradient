<template>
  <!-- The row above the curve, on every tab, so the curve stays put when
       you switch. As in Sketch's Color panel, where "Linear · Classic"
       names the gradient: on Curve the title is also its picker, the
       chevrons right after the words. Linear and Steps only name their
       tab, as Curve does with no layer to pick for. -->
  <div class="c-sectionTitle">
    <popup-button
      v-if="tab === 'curve' && !empty"
      class="c-sectionTitle-button"
      :label="`Easing: ${title}`"
      :groups="menu"
      :value="`preset:${timingFunction}`"
      @change="pick"
    >
      <span>{{ title }}</span>
      <!-- .u-input--popup's arrows, drawn inline so they follow the words
           rather than the button's right edge -->
      <svg
        class="c-sectionTitle-chevrons"
        width="11"
        height="11"
        viewBox="0 0 11 11"
        aria-hidden="true"
      >
        <path d="M4 3.5 5.5 2 7 3.5zM4 7.5 5.5 9 7 7.5z" />
      </svg>
    </popup-button>
    <span v-else>{{ title }}</span>
  </div>
</template>

<script>
import popupButton from './popup-button.vue'
import { tabOf, whileDeferred } from '../store'
import { HOLD_EDIT_MS } from '../store/motion'
import {
  easeMap,
  easeMapAdvanced,
  easeMapAdvancedTypes,
} from './helpers/ease-map'
import { curve } from './helpers/easing-icons'

// The curves, grouped and named as in Sketch's own Easing menu. The values
// are the CSS ones the layer name and CSS use. Linear and Steps are tabs.
const presets = [
  [
    { value: 'ease', title: 'Ease' },
    { value: 'ease-in', title: 'Ease In' },
    { value: 'ease-out', title: 'Ease Out' },
    { value: 'ease-in-out', title: 'Ease In and Out' },
  ],
  [{ value: 'cubic-bezier', title: 'Custom' }],
]

// The ease types: Basic is CSS's own ease-in, ease-out and ease-in-out.
// Only those have types.
const capitalized = type => type.charAt(0).toUpperCase() + type.slice(1)
const types = [
  { value: '', title: 'Basic' },
  ...easeMapAdvancedTypes.map(type => ({
    value: type,
    title: capitalized(type),
  })),
]

const tabTitles = { linear: 'Linear', curve: 'Curve', steps: 'Steps' }

export default {
  components: { popupButton },
  computed: {
    tab() {
      return tabOf(this.$store.state)
    },
    // No gradient layer selected: nothing to pick for
    empty() {
      return !!this.$store.state.empty
    },
    timingFunction() {
      return this.$store.state.timingFunction
    },
    hasTypes() {
      return this.timingFunction.includes('ease-')
    },
    title() {
      if (this.tab !== 'curve' || this.empty) return tabTitles[this.tab]
      const preset = [].concat(...presets).find(
        o => o.value === this.timingFunction
      )
      const presetTitle = preset ? preset.title : ''
      if (!this.hasTypes) return presetTitle
      const type = types.find(
        o => o.value === this.$store.state.timingFunctionAdvanced
      )
      return `${presetTitle} · ${type ? type.title : 'Basic'}`
    },
    // One menu, with a checkmark in each group: the preset, then its type.
    // The values say which group they're from, so one pick can tell them
    // apart. On Ease and Custom, which have no types, the types are dimmed:
    // the one checked is what an ease preset picked later comes back with.
    menu() {
      const { timingFunction, timingFunctionAdvanced } = this.$store.state
      // Each type draws the preset you have in that type, or Ease In and
      // Out's when it has none
      const preset = this.hasTypes ? timingFunction : 'ease-in-out'
      return [
        ...presets.map(group =>
          group.map(option => ({
            value: `preset:${option.value}`,
            title: option.title,
            icon: this.presetIcon(option.value),
            checked: option.value === timingFunction,
          }))
        ),
        types.map(type => ({
          value: `type:${type.value}`,
          title: type.title,
          icon: curve(
            easeMapAdvanced[`${preset}-${type.value}`] || easeMap[preset]
          ),
          checked: type.value === timingFunctionAdvanced,
          disabled: !this.hasTypes,
        })),
      ]
    },
  },
  methods: {
    // Custom keeps the curve you have, so its icon is that curve
    presetIcon(value) {
      const { ease1, ease2 } = this.$store.state.gradient
      const custom = { x1: ease1.x, y1: ease1.y, x2: ease2.x, y2: ease2.y }
      return curve(easeMap[value] || custom)
    },
    pick(picked) {
      const split = picked.indexOf(':')
      const group = picked.slice(0, split)
      const value = picked.slice(split + 1)
      if (group === 'preset') {
        this.$store.state.timingFunction = value
      } else {
        this.$store.state.timingFunctionAdvanced = value
      }
      // The curve moves to the pick: the edit waits for it to start
      whileDeferred(HOLD_EDIT_MS, () => this.$store.commit('updateXYXY'))
    },
  },
}
</script>

<style>
/* 25 pt tall on every tab, as the old picker row was, so the curve starts
   where it did on Curve and 8 pt under the title on all three. 11 pt
   regular, as Sketch's own panel titles and the rest of this panel. */
.c-sectionTitle {
  display: flex;
  align-items: center;
  height: 25px;
  color: var(--color-label);
  font: 400 11px -apple-system;
}

/* A title, not a field: no fill, no arrows at the right edge, and only
   as wide as its words. The pressed fill gives way to dimmed words, as a
   title's menu shows in Sketch. The focus ring stays. */
.c-sectionTitle-button.u-input--popup,
.c-sectionTitle-button.u-input--popup.is-open {
  width: auto;
  /* The focus ring's 2 px needs room round the words, so the padding gives
     it and the negative margin takes it back: the words stay at the
     panel's inset, in line with the plain title on Linear and Steps. */
  padding: 0 4px;
  margin: 0 -4px;
  background: none;
  background-image: none;
  color: var(--color-label);
  font: 400 11px -apple-system;
}

.c-sectionTitle-button.is-open > * {
  opacity: 0.6;
}

/* --color-icon is the arrows' own grey, in light and dark mode. The
   margin puts them as far from the words as in Sketch's Color panel. */
.c-sectionTitle-chevrons {
  flex: none;
  margin-left: 4px;
  color: var(--color-icon);
}

.c-sectionTitle-chevrons path {
  fill: currentColor;
  stroke: currentColor;
  stroke-linejoin: round;
}
</style>
