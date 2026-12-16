<template>
  <div
    id="vue"
    class="c-gradientEditor"
  >
    <title-bar/>
    <!-- A Sketch panel, 247 pt wide: under the header and its tabs, the
         section title, the curve, the easing, then what every tab shares.
         Rows 8 pt apart, as in Sketch's own panels. Every tab has the
         title, so the curve doesn't move when you switch. -->
    <div
      class="c-gradientEditor-rows"
      :class="{ 'is-empty': emptyState }"
    >
      <!-- With nothing to edit, the faded rows are inert, so the keyboard
           can't reach them either: pointer-events only stops the mouse. The
           curve's box isn't, so its message stays readable. -->
      <section-title :inert="inert"/>
      <!-- With nothing to edit, the curve's box stays, empty, and says why,
           as Sketch's Prototyping panel does where its content would be -->
      <div class="c-gradientEditor-curve u-aspect--1-1">
        <easing-preview/>
        <easing-edit/>
        <empty-state
          v-if="emptyState"
          :title="emptyState.title"
          :hint="emptyState.hint"
        />
      </div>
      <!-- On Steps, the count is all the easing field would show -->
      <slider-field
        v-if="tab === 'steps'"
        :inert="inert"
        title="Steps"
        :value="Number($store.state.gradient.steps.number)"
        :min="minSteps"
        :max="maxSteps"
        @change="$store.commit('setSteps', $event)"
      />
      <easing-field
        v-else
        :inert="inert"
      />
      <select-color-space :inert="inert"/>
      <!-- Steps set their own stops, two per step: as in the original, the
           stops slider is only on Linear and Curve -->
      <slider-field
        v-if="tab !== 'steps'"
        :inert="inert"
        title="Color Stops"
        :value="Number($store.state.colorStops)"
        :min="3"
        :max="25"
        @change="setColorStops"
      />
    </div>
  </div>
</template>

<script>
import pluginCall from 'sketch-module-web-view/client'
import { whileMuted, tabOf } from './store'
import { startCurveMotion } from './store/motion'

import emptyState from './components/empty-state.vue'
import sectionTitle from './components/section-title.vue'
import selectColorSpace from './components/select-color-space.vue'
import easingEdit from './components/easing-edit.vue'
import easingPreview from './components/easing-preview.vue'
import easingField from './components/easing-field.vue'
import sliderField from './components/slider-field.vue'
import titleBar from './components/title-bar.vue'
import { minSteps, maxSteps } from './components/helpers/timing'
import {
  colorSpaces,
  defaultColorSpace,
} from './components/helpers/color-spaces'

const getParensInsides = str => str.match(/\(([^)]+)\)/)[1].split(',')

export default {
  name: 'app',
  components: {
    emptyState,
    sectionTitle,
    selectColorSpace,
    easingEdit,
    easingPreview,
    easingField,
    sliderField,
    titleBar,
  },
  data() {
    return { minSteps, maxSteps, height: 0 }
  },
  created() {
    // The curve moves to the shape the store has
    startCurveMotion(this.$store)
    // The plugin shows the selected gradient layer with setGradientParams,
    // or says why there's none with showEmpty
    window.showEmpty = reason => {
      this.$store.state.targetId = null
      this.$store.state.empty = reason
    }
    // Only the layer's size or gradient direction changed: that's only what
    // the copy menu writes, so the editor isn't reloaded
    window.setGradientShape = shape => {
      this.$store.state.shape = shape
    }
    window.setGradientParams = (paramsAsString, layerId) => {
      this.$store.state.targetId = layerId
      this.$store.state.empty = null
      whileMuted(() => this.loadParams(paramsAsString))
    }
    // The plugin says when the panel stops or starts being the active
    // window. As in Sketch's panels, every accent turns grey while it isn't,
    // and a field being typed in stays so, marked for its grey ring. Back
    // to active, the fields hear panelactive, to finish an edit that lost
    // its focus meanwhile.
    window.setPanelActive = active => {
      document.documentElement.classList.toggle('is-panelInactive', !active)
      document.querySelectorAll('.is-focusInactive').forEach(el => {
        el.classList.remove('is-focusInactive')
      })
      const field = document.activeElement
      if (!active && field && field.tagName === 'INPUT') {
        field.classList.add('is-focusInactive')
      }
      if (active) window.dispatchEvent(new Event('panelactive'))
    }
  },
  // The window is as tall as the panel: its height changes with the tab
  mounted() {
    this.fitWindow()
  },
  updated() {
    this.fitWindow()
  },
  computed: {
    tab() {
      return tabOf(this.$store.state)
    },
    // An attribute with no value, or none at all
    inert() {
      return this.emptyState ? '' : null
    },
    // In the words and case of Sketch's own empty states: a title, and a
    // hint saying what to do
    emptyState() {
      return {
        none: {
          title: 'No Gradient Selected',
          hint: 'Select a layer with a gradient fill to ease its colors.',
        },
        multiple: {
          title: 'Multiple Layers Selected',
          hint: 'Select one layer with a gradient fill to ease its colors.',
        },
        noGradient: {
          title: 'No Gradient Fill',
          hint: 'Add a gradient fill to this layer to ease its colors.',
        },
      }[this.$store.state.empty]
    },
  },
  methods: {
    fitWindow() {
      const height = Math.ceil(this.$el.getBoundingClientRect().height)
      if (height !== this.height) {
        this.height = height
        pluginCall('setHeight', height)
      }
    },
    setColorStops(stops) {
      this.$store.state.colorStops = stops
      this.$store.commit('updateLayerName')
    },
    loadParams(paramsAsString) {
      const [
        startColor,
        timingFunction,
        stopColor,
        colorSpace,
        colorStops,
        shape,
      ] = JSON.parse(paramsAsString)
      this.$store.state.shape = shape || null
      this.$store.state.startColor = startColor
      this.$store.state.stopColor = stopColor
      if (colorSpaces.includes(colorSpace)) {
        this.$store.state.colorSpace = colorSpace
      } else {
        this.$store.state.colorSpace = defaultColorSpace
        pluginCall(
          'showMessage',
          `⚠️ Unknown color space "${colorSpace}". Using ${defaultColorSpace}.`
        )
      }
      this.$store.state.colorStops = colorStops
      // A new layer: the Curve tab starts from its own curve
      this.$store.state.curveMemory = null

      if (timingFunction.includes('cubic-bezier')) {
        const bezierParams = getParensInsides(timingFunction)
        this.$store.commit('setTiming', {
          timingFunction: 'cubic-bezier',
          params:
            bezierParams.length === 4
              ? {
                  x1: parseFloat(bezierParams[0]),
                  y1: parseFloat(bezierParams[1]),
                  x2: parseFloat(bezierParams[2]),
                  y2: parseFloat(bezierParams[3]),
                }
              : undefined,
        })
      } else if (timingFunction.includes('steps')) {
        this.$store.commit('setTiming', {
          timingFunction: 'steps',
          steps: parseInt(getParensInsides(timingFunction)[0], 10),
        })
      } else {
        this.$store.commit('setTiming', { timingFunction })
      }
    },
  },
}
</script>

<style>
.c-gradientEditor {
  /* As tall as its content: the window follows it */
  width: 100vw;
  /* Sketch's panels inset their content 15 pt */
  padding: 0 15px 15px;
  position: relative;
}

/* With no gradient layer to edit: dim the controls, as the tabs in the
   header are */
.is-inactive {
  opacity: 0.3;
  pointer-events: none;
}

/* The same for the rows, one by one, so the curve's box can say why
   without being dimmed itself: only its tile is, its fill and edge. The
   curve, its grid and its handles go. */
.c-gradientEditor-rows.is-empty {
  pointer-events: none;
}

.is-empty > :not(.c-gradientEditor-curve),
.is-empty .c-easingEdit-grid {
  opacity: 0.3;
}

.is-empty .c-easingPreview,
.is-empty .c-easingEdit-grid > *,
.is-empty .c-easingEdit > :not(.c-easingEdit-grid) {
  display: none;
}

.c-gradientEditor-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* The curve fills the panel's width; 4 pt more space under it sets it
   apart from the settings it shares with every tab */
.c-gradientEditor-curve {
  position: relative;
  margin-bottom: 4px;
}
</style>
