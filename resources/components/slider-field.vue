<template>
  <!-- Built like the Smoothing slider in Sketch's Corner Settings
       (InspectorSlider): a bar with its title inside, filled up to the
       value, a line at the value while you hover or drag, and a number
       field beside it. Sketch's slider can also mark a preset with a tick;
       a number has none worth marking. -->
  <div class="c-sliderField">
    <div
      ref="bar"
      class="c-slider"
      :class="{ 'is-active': hover || dragging }"
      role="slider"
      tabindex="0"
      :aria-label="title"
      :aria-valuemin="min"
      :aria-valuemax="max"
      :aria-valuenow="value"
      @mouseenter="hover = true"
      @mouseleave="hover = false"
      @mousedown.left.prevent="drag"
      @keydown.up.prevent="step(1, $event)"
      @keydown.right.prevent="step(1, $event)"
      @keydown.down.prevent="step(-1, $event)"
      @keydown.left.prevent="step(-1, $event)"
    >
      <div class="c-slider-track">
        <div
          class="c-slider-fill"
          :style="{ width: `${fraction(value) * 100}%` }"
        />
        <span class="c-slider-title">{{ title }}</span>
      </div>
      <div
        class="c-slider-knob"
        :style="{ left: `${fraction(value) * 100}%` }"
      />
    </div>
    <!-- An 11 pt icon at the field's left, as Sketch's own fields have:
         "commits" from the central icon system, a stop on a line. As in
         Sketch, dragging it left or right changes the number; clicking
         the number lets you type one. -->
    <div class="c-sliderField-field">
      <span
        class="c-sliderField-scrub"
        aria-hidden="true"
        @mousedown.left.prevent="scrub"
      />
      <svg
        class="c-sliderField-icon"
        width="11"
        height="11"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="5" />
        <path d="M6.5 12H2M22 12h-4.5" />
      </svg>
      <input
        ref="input"
        class="u-input c-sliderField-input"
        type="text"
        inputmode="numeric"
        :aria-label="title"
        :value="value"
        @blur="commit"
        @keydown.enter="$event.target.blur()"
        @keydown.up.prevent="step(1, $event)"
        @keydown.down.prevent="step(-1, $event)"
      />
    </div>
  </div>
</template>

<script>
// A number on a slider, such as Color Stops. Emits change with the new
// value, already rounded and kept within min and max.
export default {
  props: {
    title: { type: String, required: true },
    value: { type: Number, required: true },
    min: { type: Number, required: true },
    max: { type: Number, required: true },
  },
  data() {
    return { hover: false, dragging: false, dropped: false }
  },
  // Back from another window, a number typed while the panel was inactive
  // is set if the field didn't get its focus back, as a click elsewhere
  // would
  mounted() {
    this.onActive = () => {
      setTimeout(() => {
        const { input } = this.$refs
        if (input && document.activeElement !== input) this.type(input)
      }, 50)
    }
    window.addEventListener('panelactive', this.onActive)
  },
  watch: {
    // A number typed in an inactive panel is for the layer it was typed on:
    // another layer selected meanwhile drops it
    '$store.state.targetId'() {
      const { input } = this.$refs
      if (!input) return
      input.value = this.value
      if (document.activeElement === input) {
        this.dropped = true
        input.blur()
      }
    },
  },
  // Removed mid-drag, as Color Stops is when a layer with steps gets
  // selected: the drag ends, so its listeners and cursor don't stay
  beforeDestroy() {
    if (this.release) this.release()
    window.removeEventListener('panelactive', this.onActive)
  },
  methods: {
    // Kept on the bar: a layer's name can hold any number of stops
    fraction(value) {
      const { min, max } = this
      return Math.min(1, Math.max(0, (value - min) / (max - min)))
    },
    set(value) {
      const { min, max } = this
      const number = Math.min(max, Math.max(min, Math.round(value)))
      if (number !== this.value) this.$emit('change', number)
      // Show the clamped value even when the value didn't change
      this.$refs.input.value = number
    },
    // As in Sketch's fields, Shift steps by 10. In the field, from what's
    // typed there, even before it's committed.
    step(dir, event) {
      const typed =
        event.target === this.$refs.input ? parseFloat(event.target.value) : NaN
      const from = Number.isNaN(typed) ? this.value : typed
      this.set(from + dir * (event.shiftKey ? 10 : 1))
    },
    // Dragging the icon: a step every 2 pt, 10 with Shift, as the arrow
    // keys step
    scrub(event) {
      const from = this.value
      const startX = event.clientX
      const follow = e => {
        const steps = Math.round((e.clientX - startX) / 2)
        this.set(from + steps * (e.shiftKey ? 10 : 1))
      }
      const release = () => {
        this.release = null
        document.body.classList.remove('is-scrubbing')
        window.removeEventListener('mousemove', follow)
        window.removeEventListener('mouseup', release)
      }
      this.release = release
      document.body.classList.add('is-scrubbing')
      window.addEventListener('mousemove', follow)
      window.addEventListener('mouseup', release)
    },
    // Leaving the field sets what was typed. Not when another window became
    // active: as in Sketch, the field keeps it, and Return or a click
    // elsewhere in the panel sets it.
    commit() {
      if (this.dropped) {
        this.dropped = false
        return
      }
      if (!document.hasFocus()) return
      this.type(this.$refs.input)
    },
    type(input) {
      const value = parseFloat(input.value)
      if (Number.isNaN(value)) input.value = this.value
      else this.set(value)
    },
    // Pressing anywhere on the bar moves the value there, and dragging
    // follows the pointer
    drag(event) {
      const bar = this.$refs.bar.getBoundingClientRect()
      const follow = e => {
        const x = Math.min(1, Math.max(0, (e.clientX - bar.left) / bar.width))
        this.set(this.min + x * (this.max - this.min))
      }
      const release = () => {
        this.release = null
        this.dragging = false
        window.removeEventListener('mousemove', follow)
        window.removeEventListener('mouseup', release)
      }
      this.release = release
      this.dragging = true
      follow(event)
      window.addEventListener('mousemove', follow)
      window.addEventListener('mouseup', release)
    },
  },
}
</script>

<style>
.c-sliderField {
  display: flex;
  align-items: flex-start;
  /* The row is 27 pt for the value's line, but the bar and field are
     25 pt: the line overlaps the gaps, so the bar sits 8 pt from the next
     row, and in the same place as a 25 pt field such as the easing */
  margin: -1px 0;
}

/* 8 pt between the bar and its field, as in Corner Settings */
.c-slider {
  position: relative;
  flex: 1;
  min-width: 0;
  /* The bar, and the value's line 1 pt over it at each end */
  height: 27px;
  margin-right: 8px;
  cursor: ew-resize;
}

/* Measured from Sketch's Corner Settings: 25 pt tall, the fields'
   corners and color, and the title in 11 pt regular, 8 pt in */
.c-slider-track {
  position: relative;
  height: 25px;
  margin-top: 1px;
  overflow: hidden;
  border-radius: 7px;
  background: var(--color-field);
}

/* Sketch's accent color (clr-accent-color) over the track */
.c-slider-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  background: var(--color-slider-fill);
}

.c-slider-title {
  position: absolute;
  top: 0;
  left: 8px;
  color: var(--color-label-secondary);
  font: 400 11px/25px -apple-system;
  white-space: nowrap;
}

/* The value: 2 x 27 pt in the accent color, while you hover or drag */
.c-slider-knob {
  position: absolute;
  top: 0;
  width: 2px;
  height: 27px;
  margin-left: -1px;
  background: var(--color-accent);
  opacity: 0;
  transition: opacity 0.15s;
}

.c-slider.is-active .c-slider-knob,
.c-slider:focus .c-slider-knob {
  opacity: 1;
}

/* Focus rings as on the fields */
.c-slider:focus {
  outline: none;
}

.c-slider:focus .c-slider-track {
  box-shadow: 0 0 0 2px var(--color-focus);
}

/* As wide as Sketch's fields with an icon, such as Corner Settings' */
.c-sliderField-field {
  position: relative;
  flex: none;
  width: 67px;
  margin-top: 1px;
}

/* 8 pt in, like the text, and centered */
.c-sliderField-icon {
  position: absolute;
  top: 7px;
  left: 8px;
  color: var(--color-icon);
  pointer-events: none;
}

/* The icon's end of the field, 23 pt wide, where a drag scrubs */
.c-sliderField-scrub {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  width: 23px;
  cursor: ew-resize;
}

/* The cursor stays while you scrub, wherever the pointer goes */
body.is-scrubbing,
body.is-scrubbing * {
  cursor: ew-resize !important;
}

/* Over .u-input's full width */
.c-sliderField .c-sliderField-input {
  padding: 0 8px 0 23px;
  text-align: right;
  cursor: text;
}
</style>
