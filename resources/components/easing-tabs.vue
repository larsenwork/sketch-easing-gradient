<template>
  <!-- Linear, Curve and Steps, as a segmented control of icons like the
       one at the top of Sketch's Color panel: the segments on the fields'
       color, the chosen one filled with the accent color. It sits under
       the section title, as wide as the panel's rows. Switching
       changes only the section title's words and what's under the curve:
       the curve stays put. As in Sketch, the fill slides to the tab you
       pick. -->
  <div
    class="c-easingTabs"
    :class="{ 'is-sliding': sliding }"
    :style="{ '--icon-delay': `${iconDelay}ms` }"
    role="radiogroup"
    aria-label="Easing"
  >
    <span
      class="c-easingTabs-fill"
      :style="{ transform: `translateX(${selectedIndex * 100}%)` }"
      aria-hidden="true"
    />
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
import { tabOf, whileDeferred } from '../store'
import { easeMap } from './helpers/ease-map'
import { curve, line, stairs } from './helpers/easing-icons'

// As the transitions in .c-easingTabs.is-sliding
const SLIDE_MS = 150
// When the sliding fill gets to the picked tab's icon, by how many tabs it
// moves: on its curve, half of one tab's width takes 30 ms of the 150, and
// one and a half tabs' 52 ms
const ICON_DELAY_MS = [0, 30, 52]

const tabs = [
  { value: 'linear', title: 'Linear', icon: line },
  { value: 'curve', title: 'Curve', icon: curve(easeMap['ease-in-out']) },
  { value: 'steps', title: 'Steps', icon: stairs },
]

export default {
  data() {
    return { tabs, sliding: false, iconDelay: 0 }
  },
  computed: {
    selected() {
      return tabOf(this.$store.state)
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
    // shows its tab at once. The panel changes at once too, but the layer
    // only once the fill is there: redrawing it would hold back the
    // slide's first frames.
    choose(value) {
      if (value === this.selected) return
      const index = tabs.findIndex(tab => tab.value === value)
      this.iconDelay = ICON_DELAY_MS[Math.abs(index - this.selectedIndex)]
      this.sliding = true
      clearTimeout(this.slideTimer)
      // Longer than the slide, and still ends it with reduced motion,
      // where it doesn't run
      this.slideTimer = setTimeout(() => {
        this.sliding = false
      }, 300)
      whileDeferred(SLIDE_MS, () => {
        this.$store.commit('setTab', value)
      })
    },
    // Arrow keys move the choice, as in a group of radio buttons
    move(dir) {
      const next = tabs[(this.selectedIndex + dir + tabs.length) % tabs.length]
      this.choose(next.value)
      this.$nextTick(() => {
        this.$el.querySelector('.is-selected').focus()
      })
    },
  },
}
</script>

<style>
/* As the Solid, Gradient and Image tabs in the header of Sketch's Color
   panel: a 24 pt track, the chosen segment filled to its edges. On its
   own it is 135 pt wide; the editor's rows stretch it to their width. */
.c-easingTabs {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: 135px;
  height: 24px;
  border-radius: 8px;
  background: var(--color-field);
}

/* The chosen tab's fill, a third of the track, under the icons */
.c-easingTabs-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: calc(100% / 3);
  border-radius: 8px;
  background: var(--color-accent);
  /* As in Sketch, a soft shadow in the accent color, 1 pt down with a
     3.5 pt blur: it spills past the track, above a little and below more.
     In dark mode it reads as a glow. */
  box-shadow: 0 1px 3.5px var(--color-segment-shadow);
}

/* Fast at first and settling in, as Sketch's own segmented controls
   move. Sketch's gets there in about 40 ms at 120 fps; this panel draws
   at 60 fps and its first frame comes about 20 ms after the click, so
   40 ms showed one frame of the move. 150 ms shows about six. */
.c-easingTabs.is-sliding .c-easingTabs-fill {
  transition: transform 150ms cubic-bezier(0.2, 0, 0, 1);
}

/* As in Sketch, the icon you leave turns grey at once, and the one you
   pick turns white as the fill gets to it, not on the bare track */
.c-easingTabs.is-sliding .c-easingTabs-tab.is-selected {
  transition: color 0s var(--icon-delay);
}

@media (prefers-reduced-motion: reduce) {
  .c-easingTabs.is-sliding .c-easingTabs-fill,
  .c-easingTabs.is-sliding .c-easingTabs-tab.is-selected {
    transition: none;
  }
}

.c-easingTabs-tab {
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

.c-easingTabs-tab svg path {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.c-easingTabs-tab.is-selected {
  color: #fff;
}

/* While another window is active, the chosen tab turns grey, as in
   Sketch's panels: the plugin sets .is-panelInactive on the page. Its
   shadow goes, as Sketch's does, in light and dark mode. */
.is-panelInactive .c-easingTabs-fill {
  background: var(--color-segment-inactive);
  box-shadow: none;
}

.is-panelInactive .c-easingTabs-tab.is-selected {
  color: var(--color-segment-inactive-icon);
}

/* Held down, a tab you haven't picked darkens, as in Sketch's Color
   panel; it's picked when you let go */
.c-easingTabs-tab:not(.is-selected):active {
  background: var(--color-segment-pressed);
}

/* A ring only for keyboard focus: Sketch shows none when you click */
.c-easingTabs-tab:focus-visible {
  box-shadow: 0 0 0 2px var(--color-focus);
}
</style>
