<template>
  <!-- The easing as CSS writes it, on Linear and Curve: its name, and the
       numbers it stands for. As in Sketch's RGBA fields, the name is a
       label and a click selects the numbers, ready to change. Type four
       numbers, or paste a whole easing such as ease-out,
       cubic-bezier(.4, 0, .2, 1) or steps(4); the panel switches to that
       easing's tab. -->
  <label class="u-input c-easingField" :class="{ 'is-editing': editing }">
    <span class="c-easingField-name">{{ text.name }}</span>
    <input
      ref="input"
      class="c-easingField-input"
      type="text"
      :aria-label="`Easing: ${text.name}`"
      spellcheck="false"
      autocomplete="off"
      :value="text.numbers"
      @mousedown="clicked = !editing"
      @focus="edit"
      @mouseup="keepSelection"
      @blur="commit"
      @keydown.enter.prevent="$event.target.blur()"
      @keydown.esc.prevent="cancel"
    />
  </label>
</template>

<script>
import { easingText, parseTiming } from './helpers/timing'
import { whileDeferred } from '../store'
import { HOLD_EDIT_MS } from '../store/motion'

export default {
  data() {
    return { editing: false, cancelled: false, clicked: false }
  },
  computed: {
    text() {
      return easingText(this.$store.state)
    },
  },
  // Back from another window, an edit whose input didn't get its focus
  // back is set, as a click elsewhere in the panel would
  mounted() {
    this.onActive = () => {
      setTimeout(() => {
        if (this.editing && document.activeElement !== this.$refs.input) {
          this.finish()
        }
      }, 50)
    }
    window.addEventListener('panelactive', this.onActive)
  },
  beforeDestroy() {
    window.removeEventListener('panelactive', this.onActive)
  },
  watch: {
    // An edit left open in an inactive panel is for the layer it began on:
    // another layer selected meanwhile drops it
    '$store.state.targetId'() {
      if (!this.editing) return
      this.editing = false
      this.clicked = false
      this.$refs.input.value = this.text.numbers
      if (document.activeElement === this.$refs.input) {
        this.cancelled = true
        this.$refs.input.blur()
      }
    },
  },
  methods: {
    // The numbers selected, so what you type or paste replaces them. Back
    // from another window, the field is still being edited: leave it be.
    edit() {
      if (this.editing) return
      this.editing = true
      this.cancelled = false
      this.$nextTick(() => this.$refs.input.select())
    },
    // The click that focused the field would put the caret where it let go
    keepSelection(event) {
      if (!this.clicked) return
      this.clicked = false
      event.preventDefault()
      this.$refs.input.select()
    },
    // Sets what was typed, if it's an easing; otherwise the field goes back
    // to the current one.
    commit() {
      // Another window became active: as in Sketch, the field stays in
      // editing, and Return or a click elsewhere in the panel sets it
      if (!document.hasFocus() && !this.cancelled) return
      this.finish()
    },
    finish() {
      const { input } = this.$refs
      const { value } = input
      this.editing = false
      this.clicked = false
      if (!this.cancelled && value.trim() !== this.text.numbers) {
        const timing = parseTiming(value)
        // The curve moves to it: the edit waits for it to start
        if (timing) {
          whileDeferred(HOLD_EDIT_MS, () =>
            this.$store.commit('setTiming', timing)
          )
        }
      }
      // Vue leaves the input alone when the easing didn't change
      input.value = this.text.numbers
    },
    cancel() {
      this.cancelled = true
      this.$refs.input.blur()
    },
  },
}
</script>

<style>
.u-input.c-easingField {
  gap: 8px;
  padding: 0 8px;
  cursor: text;
}

/* As in Sketch's fields, the name is the label, dimmed, and the numbers
   are the value, at full strength */
.c-easingField-name {
  flex: none;
  color: var(--color-label-secondary);
  white-space: nowrap;
  cursor: text;
}

/* The numbers, on the right as in the RGBA fields */
.c-easingField-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-label);
  font: inherit;
  font-variant-numeric: tabular-nums;
  text-align: right;
  outline: none;
  cursor: text;
  -webkit-user-select: text;
}
</style>
