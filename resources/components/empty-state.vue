<template>
  <!-- Why there's nothing to edit, as Sketch says it in its Prototyping panel
       and its Components view: a grey line icon, a semibold title and a
       hint, centered, in one grey -->
  <div
    class="c-emptyState u-position-cover"
    role="status"
  >
    <!-- Sketch's linear gradient icon (its Inspector's fill type button),
         redrawn at its own 17 pt geometry and scaled to 40 pt: a ring
         around stripes that fade from full to a fifth -->
    <svg
      class="c-emptyState-icon"
      width="40"
      height="40"
      viewBox="0 0 17 17"
      aria-hidden="true"
    >
      <defs>
        <clipPath id="c-emptyState-icon-inside">
          <circle cx="8.5" cy="8.5" r="5.5" />
        </clipPath>
      </defs>
      <circle
        class="c-emptyState-icon-ring"
        cx="8.5"
        cy="8.5"
        r="6"
      />
      <g clip-path="url(#c-emptyState-icon-inside)">
        <rect x="2" y="4" width="13" height="1" />
        <rect x="2" y="6" width="13" height="1" opacity="0.8" />
        <rect x="2" y="8" width="13" height="1" opacity="0.6" />
        <rect x="2" y="10" width="13" height="1" opacity="0.4" />
        <rect x="2" y="12" width="13" height="1" opacity="0.2" />
      </g>
    </svg>
    <div class="c-emptyState-title">{{ title }}</div>
    <div class="c-emptyState-hint">{{ hint }}</div>
  </div>
</template>

<script>
export default {
  props: {
    title: { type: String, required: true },
    hint: { type: String, required: true },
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
  margin-bottom: 14px;
  fill: var(--color-label);
  opacity: var(--opacity-empty-icon);
}

.c-emptyState-icon-ring {
  fill: none;
  stroke: var(--color-label);
  stroke-width: 1;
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
