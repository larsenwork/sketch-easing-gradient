<template>
  <!-- Linear, Curve and Steps, as a segmented control of icons like the
       one at the top of Sketch's Color panel: the segments on the fields'
       color, the chosen one filled with the accent color. Switching
       changes only what sits above the curve. -->
  <div
    class="c-easingTabs"
    role="radiogroup"
    aria-label="Easing"
  >
    <button
      v-for="tab in tabs"
      :key="tab.value"
      class="c-easingTabs-tab"
      :class="{ 'is-selected': tab.value === selected }"
      role="radio"
      :aria-checked="tab.value === selected ? 'true' : 'false'"
      :aria-label="tab.title"
      :title="tab.title"
      :tabindex="tab.value === selected ? 0 : -1"
      @click="choose(tab.value)"
      @keydown.left.prevent="move(-1)"
      @keydown.right.prevent="move(1)"
    >
      <svg
        width="17"
        height="17"
        viewBox="0 0 17 17"
        aria-hidden="true"
      >
        <path :d="tab.icon" />
      </svg>
    </button>
  </div>
</template>

<script>
import { tabOf } from '../store'
import { easeMap } from './helpers/ease-map'
import { curve, line, stairs } from './helpers/easing-icons'

const tabs = [
  { value: 'linear', title: 'Linear', icon: line },
  { value: 'curve', title: 'Curve', icon: curve(easeMap['ease-in-out']) },
  { value: 'steps', title: 'Steps', icon: stairs },
]

export default {
  data() {
    return { tabs }
  },
  computed: {
    selected() {
      return tabOf(this.$store.state)
    },
  },
  methods: {
    choose(value) {
      this.$store.commit('setTab', value)
    },
    // Arrow keys move the choice, as in a group of radio buttons
    move(dir) {
      const index = tabs.findIndex(tab => tab.value === this.selected)
      const next = tabs[(index + dir + tabs.length) % tabs.length]
      this.choose(next.value)
      this.$nextTick(() => {
        this.$el.querySelector('.is-selected').focus()
      })
    },
  },
}
</script>

<style>
/* As Custom and Variables in Sketch's Color panel: 24 pt segments, 2 pt
   inside a 28 pt track */
.c-easingTabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  height: 28px;
  padding: 2px;
  border-radius: 7px;
  background: var(--color-field);
}

.c-easingTabs-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 0;
  border: none;
  border-radius: 5px;
  background: none;
  color: var(--color-icon);
  outline: none;
}

.c-easingTabs-tab svg path {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.c-easingTabs-tab.is-selected {
  background: var(--color-accent);
  color: #fff;
}

/* A ring only for keyboard focus: Sketch shows none when you click */
.c-easingTabs-tab:focus-visible {
  box-shadow: 0 0 0 2px var(--color-focus);
}
</style>
