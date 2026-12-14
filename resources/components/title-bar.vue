<template>
  <div
    class="c-titleBar"
    @mousedown.self="drag"
  >
    <span
      class="c-titleBar-title"
      @mousedown="drag"
    >
      Easing Gradient
    </span>
    <button
      class="c-titleBar-close"
      title="Close"
      @click="close"
    >
      <!-- Sketch's own close button (its img-circle-cross-semifilled-17
           asset): a 15 pt circle at 10% and a 1 pt cross with round caps -->
      <svg
        width="17"
        height="17"
        viewBox="0 0 17 17"
      >
        <circle
          cx="8.5"
          cy="8.5"
          r="7.5"
          fill="currentColor"
          fill-opacity="0.1"
        />
        <path
          d="M6 6l5 5m0-5l-5 5"
          stroke="currentColor"
          stroke-linecap="round"
        />
      </svg>
    </button>
  </div>
</template>

<script>
import pluginCall from 'sketch-module-web-view/client'

export default {
  methods: {
    drag() {
      pluginCall('dragWindow')
    },
    close() {
      pluginCall('closeWindow')
    },
  },
}
</script>

<style>
/* Sketch-style header: title on the left, close button on the right, in
   place of the macOS title bar and its traffic lights */
.c-titleBar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 40px;
  margin: 0 -8px 0 0;
  cursor: default;
  user-select: none;
  -webkit-user-select: none;
}

.c-titleBar-title {
  color: var(--color-label);
  font: 600 13px -apple-system;
}

.c-titleBar-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 25px;
  height: 25px;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-icon);
  outline: none;
}

/* The same focus ring as the other controls, since outline is off */
.c-titleBar-close:focus {
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--color-focus);
}

.c-titleBar-close:active {
  opacity: 0.6;
}
</style>
