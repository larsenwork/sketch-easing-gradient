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
    <div
      class="c-gradientEditor-rowOne u-grid"
      :class="{ 'is-inactive': emptyMessage }"
    >
      <select-timing/>
      <select-timing-advanced/>
      <select-color-space/>
    </div>
    <div
      class="c-gradientEditor-rowTwo u-grid"
      :class="{ 'is-inactive': emptyMessage }"
    >
      <div
        class="c-gradientEditor-ease u-position-relative"
      >
        <div
          class="u-aspect--1-1"
        >
          <easing-preview/>
          <easing-edit/>
        </div>
      </div>

      <div
        class="u-aspect--1-1"
      >
        <div
          class="c-gradientEditor-buttons"
        >
          <div
            class="c-gradientEditor-slider u-marginBottom"
          >
            <step-edit
              v-if="isSteps"
            />
            <stop-edit
              v-else
            />
          </div>
          <copy-css/>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { CodeIcon } from 'vue-feather-icons'
import pluginCall from 'sketch-module-web-view/client'
import { whileMuted } from './store'

import selectTiming from './components/select-timing.vue'
import selectTimingAdvanced from './components/select-timing-advanced.vue'
import selectColorSpace from './components/select-color-space.vue'
import easingEdit from './components/easing-edit.vue'
import easingPreview from './components/easing-preview.vue'
import copyCss from './components/copy-css.vue'
import titleBar from './components/title-bar.vue'
import stepEdit from './components/step-edit.vue'
import stopEdit from './components/stop-edit.vue'
import misc from './components/mixins/misc'
import {
  colorSpaces,
  defaultColorSpace,
} from './components/helpers/color-spaces'

const getParensInsides = str => str.match(/\(([^)]+)\)/)[1].split(',')

export default {
  name: 'app',
  mixins: [misc],
  components: {
    CodeIcon,
    selectTiming,
    selectTimingAdvanced,
    selectColorSpace,
    easingEdit,
    easingPreview,
    copyCss,
    stepEdit,
    stopEdit,
    titleBar,
  },
  created() {
    // The plugin shows the selected gradient layer with setGradientParams,
    // or says why there's none with showEmpty
    window.showEmpty = reason => {
      this.$store.state.targetId = null
      this.$store.state.empty = reason
    }
    window.setGradientParams = (paramsAsString, layerId) => {
      this.$store.state.targetId = layerId
      this.$store.state.empty = null
      whileMuted(() => this.loadParams(paramsAsString))
    }
  },
  computed: {
    emptyMessage() {
      return {
        none: 'Select a layer with a gradient fill',
        multiple: 'Select a single layer',
        noGradient: 'This layer has no gradient fill',
      }[this.$store.state.empty]
    },
  },
  methods: {
    loadParams(paramsAsString) {
      const [
        startColor,
        timingFunction,
        stopColor,
        colorSpace,
        colorStops,
      ] = JSON.parse(paramsAsString)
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

      if (timingFunction.includes('cubic-bezier')) {
        this.$store.state.timingFunction = 'cubic-bezier'
        const bezierParams = getParensInsides(timingFunction)
        if (bezierParams.length === 4) {
          const params = {
            x1: parseFloat(bezierParams[0]),
            y1: parseFloat(bezierParams[1]),
            x2: parseFloat(bezierParams[2]),
            y2: parseFloat(bezierParams[3]),
          }
          this.$store.commit('updateXYXY', params)
        }
      } else if (timingFunction.includes('steps')) {
        this.$store.state.timingFunction = 'steps'
        const stepsParams = getParensInsides(timingFunction)
        this.$store.state.gradient.steps.number = stepsParams[0]
        this.$store.commit('updateLayerName')
      } else {
        this.$store.state.timingFunction = timingFunction
        this.$store.commit('updateXYXY')
      }
    },
  },
}
</script>

<style>
.c-gradientEditor {
  width: 100vw;
  height: 100vh;
  /* Sketch's panels inset their content 15 pt. With the window 398 pt wide
     the three menus stay exactly 112 pt, so their arrows land on whole
     pixels. */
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

.c-gradientEditor-rowOne {
  grid-template-columns: repeat(3, 1fr);
  grid-gap: 16px;
  margin-bottom: 16px;
}

.c-gradientEditor-rowTwo {
  grid-template-columns: repeat(2, 1fr);
  grid-gap: 16px;
}

.c-gradientEditor-ease {
  padding: calc(var(--spacer-xsmall) / 2);
}

.c-gradientEditor-buttons {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.c-gradientEditor-slider {
  width: 100%;
}
</style>
