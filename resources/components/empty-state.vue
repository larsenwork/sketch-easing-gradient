<template>
  <!-- Why there's nothing to edit, as Sketch says it in its Prototyping panel
       and its Components view: a grey line icon, a semibold title and a
       hint, centered, in one grey -->
  <div
    class="c-emptyState u-position-cover"
    role="status"
  >
    <!-- The icon of the tab you're on: Sketch's own, as in the header,
         scaled from 17 pt to 40 pt -->
    <span
      class="c-emptyState-icon"
      aria-hidden="true"
      v-html="icon"
    />
    <div class="c-emptyState-title">{{ title }}</div>
    <div class="c-emptyState-hint">{{ hint }}</div>
  </div>
</template>

<script>
import icons from './helpers/ramp-icons'

export default {
  props: {
    title: { type: String, required: true },
    hint: { type: String, required: true },
    // gradient, fade or blur
    ramp: { type: String, required: true },
  },
  computed: {
    icon() {
      return icons[this.ramp] || icons.gradient
    },
  },
}
</script>

<style>
.c-emptyState {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 15px;
  text-align: center;
  color: var(--color-empty-text);
}

.c-emptyState-icon {
  display: flex;
  margin-bottom: 14px;
  color: var(--color-label);
  opacity: var(--opacity-empty-icon);
}

.c-emptyState-icon svg {
  width: 40px;
  height: 40px;
}

/* Sketch's empty-state type: a 13 pt semibold title over a 12 pt hint */
.c-emptyState-title {
  font: 600 13px/16px -apple-system;
}

/* Lines of even length, so no word is left alone on the last one */
.c-emptyState-hint {
  margin-top: 3px;
  font: 400 12px/15px -apple-system;
  text-wrap: balance;
}
</style>
