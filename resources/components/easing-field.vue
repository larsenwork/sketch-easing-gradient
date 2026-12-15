<template>
  <!-- The easing as CSS writes it, on every tab: its name, and the numbers
       it stands for. As in Sketch's RGBA fields, the name is a label and
       a click selects the numbers, ready to change. Type four numbers (or
       the count on Steps), or paste a whole easing such as ease-out,
       cubic-bezier(.4, 0, .2, 1) or steps(4); the panel switches to that
       easing's tab. -->
  <label
    class="u-input c-easingField"
    :class="{ 'is-editing': editing }"
  >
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

export default {
  data() {
    return { editing: false, cancelled: false, clicked: false }
  },
  computed: {
    text() {
      return easingText(this.$store.state)
    },
  },
  methods: {
    // The numbers selected, so what you type or paste replaces them
    edit() {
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
    // to the current one. On Steps, a lone number is the count.
    commit(event) {
      const { input } = this.$refs
      const { value } = event.target
      this.editing = false
      this.clicked = false
      if (!this.cancelled && value.trim() !== this.text.numbers) {
        const steps = this.text.name === 'steps' && /^\s*\d+\s*$/.test(value)
        const timing = parseTiming(steps ? `steps(${value})` : value)
        if (timing) this.$store.commit('setTiming', timing)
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

.c-easingField-name {
  flex: none;
  color: var(--color-label);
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
  color: var(--color-label-secondary);
  font: inherit;
  font-variant-numeric: tabular-nums;
  text-align: right;
  outline: none;
  cursor: text;
  -webkit-user-select: text;
}

.c-easingField.is-editing .c-easingField-input {
  color: var(--color-label);
}
</style>
