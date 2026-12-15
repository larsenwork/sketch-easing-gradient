<template>
  <div
    id="vue"
    class="c-gradientEditor"
  >
    <title-bar/>
    <div
      v-if="emptyMessage"
      class="c-gradientEditor-empty"
    >
      {{ emptyMessage }}
    </div>
    <!-- A Sketch panel, 247 pt wide: under the header and its tabs, the
         curve's presets, the curve, the easing, then what every tab
         shares. Rows 8 pt apart, as in Sketch's own panels. -->
    <div
      class="c-gradientEditor-rows"
      :class="{ 'is-inactive': emptyMessage }"
    >
      <div
        v-if="tab === 'curve'"
        class="c-gradientEditor-pair"
      >
        <select-timing/>
        <select-timing-advanced/>
      </div>
      <div class="c-gradientEditor-curve u-aspect--1-1">
        <easing-preview/>
        <easing-edit/>
      </div>
      <!-- On Steps, the count is all the easing field would show -->
      <slider-field
        v-if="tab === 'steps'"
        title="Steps"
        :value="Number($store.state.gradient.steps.number)"
        :min="minSteps"
        :max="maxSteps"
        @change="$store.commit('setSteps', $event)"
      />
      <easing-field v-else/>
      <select-color-space/>
      <!-- Steps set their own stops, two per step: as in the original, the
           stops slider is only on Linear and Curve -->
      <slider-field
        v-if="tab !== 'steps'"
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

import selectTiming from './components/select-timing.vue'
import selectTimingAdvanced from './components/select-timing-advanced.vue'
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
    selectTiming,
    selectTimingAdvanced,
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
    emptyMessage() {
      return {
        none: 'Select a layer with a gradient fill',
        multiple: 'Select a single layer',
        noGradient: 'This layer has no gradient fill',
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

/* With no gradient layer to edit: dim the controls and say why */
.is-inactive {
  opacity: 0.3;
  pointer-events: none;
}

.c-gradientEditor-empty {
  position: absolute;
  top: 46px;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-label);
  font: 600 13px -apple-system;
}

.c-gradientEditor-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* The preset and its type: 142 and 67 pt, as a slider and its field */
.c-gradientEditor-pair {
  display: grid;
  grid-template-columns: 1fr 67px;
  gap: 8px;
}

/* The curve fills the panel's width; 4 pt more space under it sets it
   apart from the settings it shares with every tab */
.c-gradientEditor-curve {
  position: relative;
  margin-bottom: 4px;
}
</style>
