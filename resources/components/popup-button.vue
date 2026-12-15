<template>
  <!-- A picker, as Sketch's popup buttons: a native menu opens from it, and
       it looks pressed until the menu closes. A click doesn't focus it, so
       it shows no focus ring; the keyboard still can. -->
  <button
    ref="button"
    type="button"
    class="u-input u-input--popup"
    :class="{ 'is-open': open }"
    aria-haspopup="menu"
    :aria-label="label"
    :disabled="disabled"
    @mousedown.left.prevent="show"
    @keydown.space.prevent="show"
    @keydown.enter.prevent="show"
    @keydown.down.prevent="show"
    @keydown.up.prevent="show"
  >
    <slot/>
  </button>
</template>

<script>
import pluginCall from 'sketch-module-web-view/client'

// The plugin says when a menu closes, and what was picked: null if nothing
// changed
let lastId = 0
const waiting = {}
window.popupMenuClosed = (id, value) => {
  const done = waiting[id]
  delete waiting[id]
  if (done) done(value)
}

export default {
  props: {
    label: { type: String, required: true },
    // Arrays of { value, title, icon?, checked?, disabled? }, split by
    // separators in the menu. When any option has checked, the menu checks
    // the options with checked: true instead of the one matching value.
    groups: { type: Array, required: true },
    value: { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  data() {
    return { open: false }
  },
  methods: {
    show() {
      if (this.open || this.disabled) return
      this.open = true
      // The menu runs on Sketch's main thread, which also puts the panel on
      // screen: open it once the pressed look has been drawn
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const r = this.$refs.button.getBoundingClientRect()
          lastId += 1
          waiting[lastId] = picked => {
            this.open = false
            if (picked !== null && picked !== this.value) {
              this.$emit('change', picked)
            }
          }
          pluginCall('showPopupMenu', {
            id: lastId,
            groups: this.groups,
            value: this.value,
            rect: { x: r.left, y: r.top, width: r.width, height: r.height },
          })
        })
      )
    },
  },
}
</script>
