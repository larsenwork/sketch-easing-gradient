<template>
  <!-- Gradient, Fade and Layer Blur: which of the layer's three ramps the
       panel edits. A segmented control of icons in the header, the same
       control as the easing tabs: the chosen one filled with the accent
       color, which slides to the tab you pick. As in Sketch's Color panel,
       where these tabs pick the fill type. They're never dimmed: every tab
       can be picked, and one the layer lacks says why it's empty. -->
  <div
    class="c-rampTabs"
    :class="{ 'is-sliding': sliding }"
    role="radiogroup"
    aria-label="Edit the gradient, Fade or Layer Blur"
  >
    <span
      class="c-rampTabs-fill"
      :style="{ transform: `translateX(${selectedIndex * 100}%)` }"
      aria-hidden="true"
    />
    <button
      v-for="tab in tabs"
      :key="tab.value"
      class="c-rampTabs-tab"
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
      <!-- Sketch's own icons: static, from our own file -->
      <span
        class="c-rampTabs-icon"
        aria-hidden="true"
        v-html="tab.icon"
      />
    </button>
  </div>
</template>

<script>
import { RAMPS } from './helpers/ramps'
import icons from './helpers/ramp-icons'

const titles = { gradient: 'Gradient', fade: 'Fade', blur: 'Layer Blur' }
const tabs = RAMPS.map(value => ({
  value,
  title: titles[value],
  icon: icons[value],
}))

export default {
  data() {
    return { tabs, sliding: false }
  },
  computed: {
    selected() {
      return this.$store.state.ramp
    },
    selectedIndex() {
      return tabs.findIndex(tab => tab.value === this.selected)
    },
  },
  beforeDestroy() {
    clearTimeout(this.slideTimer)
  },
  methods: {
    // Only a choice made here slides the fill: a layer selected in Sketch
    // shows its tab at once. Unlike the easing tabs, the panel can switch
    // at once: picking a ramp doesn't redraw the layer.
    choose(ramp) {
      if (ramp !== this.selected) {
        this.sliding = true
        clearTimeout(this.slideTimer)
        this.slideTimer = setTimeout(() => {
          this.sliding = false
        }, 300)
      }
      this.$store.commit('setRamp', ramp)
    },
    // Arrow keys move the choice, as in a group of radio buttons
    move(dir) {
      const index = this.selectedIndex
      this.choose(tabs[(index + dir + tabs.length) % tabs.length].value)
      this.$nextTick(() => {
        this.$el.querySelector('.is-selected').focus()
      })
    },
  },
}
</script>

<style>
/* As the easing tabs: a 24 pt track, the chosen tab filled to its edges
   with the accent color */
.c-rampTabs {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: 135px;
  height: 24px;
  border-radius: 8px;
  background: var(--color-field);
}

/* The chosen tab's fill, a third of the track, under the icons */
.c-rampTabs-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: calc(100% / 3);
  border-radius: 8px;
  background: var(--color-accent);
  /* The easing tabs' soft accent shadow, 1 pt down with a 3.5 pt blur */
  box-shadow: 0 1px 3.5px var(--color-segment-shadow);
}

/* The same slide as the easing tabs' */
.c-rampTabs.is-sliding .c-rampTabs-fill {
  transition: transform 150ms cubic-bezier(0.2, 0, 0, 1);
}

@media (prefers-reduced-motion: reduce) {
  .c-rampTabs.is-sliding .c-rampTabs-fill {
    transition: none;
  }
}

.c-rampTabs-tab {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: none;
  color: var(--color-icon);
  outline: none;
}

.c-rampTabs-icon {
  display: flex;
}

.c-rampTabs-tab.is-selected {
  color: #fff;
}

/* While another window is active, the chosen tab turns grey, as the
   easing tabs do */
.is-panelInactive .c-rampTabs-fill {
  background: var(--color-segment-inactive);
  box-shadow: none;
}

.is-panelInactive .c-rampTabs-tab.is-selected {
  color: var(--color-segment-inactive-icon);
}

/* Held down, a tab you haven't picked darkens; it's picked when you let
   go */
.c-rampTabs-tab:not(.is-selected):active {
  background: var(--color-segment-pressed);
}

/* A ring only for keyboard focus: Sketch shows none when you click */
.c-rampTabs-tab:focus-visible {
  box-shadow: 0 0 0 2px var(--color-focus);
}
</style>
