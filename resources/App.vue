<template>
  <div
    id="vue"
    class="c-gradientEditor"
  >
    <title-bar/>
    <!-- A Sketch panel, 247 pt wide: under the header and its tabs, the
         section title, the easing tabs, the curve, the easing, then what
         every tab shares. Rows 8 pt apart, as in Sketch's own panels. Every
         tab has the title and the easing tabs, so the curve doesn't move
         when you switch. -->
    <div
      class="c-gradientEditor-rows"
      :class="{ 'is-empty': emptyState }"
    >
      <!-- With nothing to edit, the faded rows are inert, so the keyboard
           can't reach them either: pointer-events only stops the mouse. The
           curve's box isn't, so its message stays readable. -->
      <section-title :inert="inert"/>
      <easing-tabs :inert="inert"/>
      <!-- With nothing to edit, the curve's box stays, empty, and says why,
           as Sketch's Prototyping panel does where its content would be -->
      <div class="c-gradientEditor-curve u-aspect--1-1">
        <easing-preview/>
        <easing-edit/>
        <empty-state
          v-if="emptyState"
          :title="emptyState.title"
          :hint="emptyState.hint"
          :ramp="$store.state.ramp"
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
      <!-- Only a gradient has colors to mix. On Fade, a strip shows the
           eased opacity in the color space's place; a Layer Blur has
           neither, as a strip of blur added nothing the curve doesn't
           show. -->
      <select-color-space
        v-if="$store.state.ramp === 'gradient'"
        :inert="inert"
      />
      <ramp-preview
        v-else-if="$store.state.ramp === 'fade'"
        :inert="inert"
      />
      <!-- Steps set their own stops, two per step: as in the original, the
           stops slider is only on Linear and Curve. It runs from 3 to 25,
           stretched to take in a layer's own count before the plugin eases
           it, such as Sketch's 2. -->
      <slider-field
        v-if="tab !== 'steps'"
        :inert="inert"
        :title="$store.state.ramp === 'gradient' ? 'Color Stops' : 'Stops'"
        :value="Number($store.state.colorStops)"
        :min="Math.min(3, Number($store.state.colorStops))"
        :max="Math.max(25, Number($store.state.colorStops))"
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
import rampPreview from './components/ramp-preview.vue'
import selectColorSpace from './components/select-color-space.vue'
import easingEdit from './components/easing-edit.vue'
import easingPreview from './components/easing-preview.vue'
import easingTabs from './components/easing-tabs.vue'
import easingField from './components/easing-field.vue'
import sliderField from './components/slider-field.vue'
import titleBar from './components/title-bar.vue'
import { minSteps, maxSteps } from './components/helpers/timing'
import { RAMPS, withShape } from './components/helpers/ramps'

export default {
  name: 'app',
  components: {
    emptyState,
    sectionTitle,
    rampPreview,
    selectColorSpace,
    easingEdit,
    easingPreview,
    easingTabs,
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
    // The plugin shows the selected layer with setLayer, or says why
    // there's none with showEmpty
    window.showEmpty = reason => {
      this.$store.commit('showEmpty', reason)
    }
    // The tab last clicked in this Sketch session, sent before the first
    // setLayer
    window.setLastRamp = ramp => {
      this.$store.state.lastRamp = ramp
    }
    // The layer's ramps (see the store's loadLayer). Committed muted, as
    // a load, so the curve goes to the layer's shape at once.
    window.setLayer = (json, layerId) => {
      const { ramps, blurUniform, changed } = JSON.parse(json)
      whileMuted(() =>
        this.$store.commit('loadLayer', {
          ramps,
          blurUniform,
          changed,
          layerId,
        })
      )
    }
    // Only the layer's size or gradient direction changed: that's only what
    // the copy menu writes, so the editor isn't reloaded
    window.setRampShapes = shapes => {
      const state = this.$store.state
      state.shape = shapes[state.ramp] || null
      // So that a tab you come back to has the new shape too
      RAMPS.forEach(ramp => {
        state.ramps[ramp] = withShape(state.ramps[ramp], shapes[ramp])
      })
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
    // hint saying what to do. With no layer, or several, it's why; with one,
    // it's the ramp the tab shown lacks (see the store's missing).
    emptyState() {
      const state = this.$store.state
      if (state.empty) {
        return {
          none: {
            title: 'No Layer Selected',
            hint: 'Select a layer with a gradient, Fade or Layer Blur to ease it.',
          },
          multiple: {
            title: 'Multiple Layers Selected',
            hint: 'Select one layer to ease its gradient, Fade or Layer Blur.',
          },
        }[state.empty]
      }
      if (!this.$store.getters.missing) return null
      if (state.ramp === 'fade') {
        return {
          title: 'No Fade',
          hint: 'Add a Fade to this layer to ease it.',
        }
      }
      if (state.ramp === 'blur') {
        return state.blurUniform
          ? {
              title: 'Uniform Layer Blur',
              hint: 'Make this Layer Blur progressive to ease it.',
            }
          : {
              title: 'No Layer Blur',
              hint: 'Add a progressive Layer Blur to this layer to ease it.',
            }
      }
      return {
        title: 'No Gradient Fill',
        hint: 'Add a gradient fill to this layer to ease its colors.',
      }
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
    // Picking the stops eases the ramp with them, not with the usual 15
    setColorStops(stops) {
      this.$store.state.uneased = false
      this.$store.state.colorStops = stops
      this.$store.commit('updateLayerName')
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

/* With nothing to edit: dim the rows, one by one, so the curve's box can
   say why without being dimmed itself: only its tile is, its fill and
   edge. The curve, its grid and its handles go. */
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

/* The easing tabs are 135 pt wide on their own; here they span the row */
.c-gradientEditor-rows > .c-easingTabs {
  width: 100%;
}

/* The curve fills the panel's width; 4 pt more space under it sets it
   apart from the settings it shares with every tab */
.c-gradientEditor-curve {
  position: relative;
  margin-bottom: 4px;
}
</style>
