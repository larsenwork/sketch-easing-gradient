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
    <span
      class="c-titleBar-buttons"
      @mousedown.self="drag"
    >
      <!-- Copy CSS, with Sketch's own Copy CSS Code icon (its img-css-17
           asset, as in Edit > Copy CSS Code): braces around a semicolon,
           on the panel itself, as the Color panel's copy button sits -->
      <button
        class="c-titleBar-button"
        title="Copy CSS Code"
        :disabled="!$store.state.targetId"
        v-clipboard:copy="$store.state.css"
        v-clipboard:success="copied"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 17 17"
          aria-hidden="true"
        >
          <g
            transform="matrix(1 0 0 -1 0 17)"
            fill="currentColor"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              fill="none"
              transform="matrix(1 0 0 -1 1.5 13.5)"
              d="M3.5 0C0 0 2.5 4.583333 0 5C2.5 5.416667 0 10 3.5 10"
            />
            <path
              fill="none"
              transform="matrix(-1 0 0 -1 15.5 13.5)"
              d="M3.5 0C0 0 2.5 4.583333 0 5C2.5 5.416667 0 10 3.5 10"
            />
            <circle
              cx="8.5"
              cy="10.5"
              r="1"
              stroke="none"
            />
            <path
              stroke="none"
              d="M8.375 5.541667C8.208333 5.347222 7.972222 5.166667 7.75 5.027778C7.652778 4.958333 7.611111 4.847222 7.611111 4.736111C7.611111 4.666667 7.638889 4.583333 7.666667 4.513889C7.736111 4.416667 7.861111 4.347222 8 4.347222C8.055556 4.347222 8.125 4.361111 8.180556 4.402778C8.527778 4.638889 8.916667 4.944444 9.152778 5.361111C9.361111 5.722222 9.5 6.208333 9.5 6.736111C9.5 7.583333 9.013889 8 8.430556 8C7.833333 8 7.5 7.569444 7.5 7.083333C7.5 6.527778 7.902778 6.180556 8.361111 6.180556C8.402778 6.180556 8.430556 6.180556 8.513889 6.194444C8.527778 6.194444 8.541667 6.194444 8.555556 6.194444C8.597222 6.194444 8.625 6.180556 8.625 6.125C8.625 6.111111 8.625 6.097222 8.625 6.097222C8.611111 5.888889 8.5 5.680556 8.375 5.541667Z"
            />
          </g>
        </svg>
      </button>
      <button
        class="c-titleBar-button"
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
    </span>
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
    copied() {
      pluginCall('showMessage', 'CSS copied!')
    },
  },
}
</script>

<style>
/* Sketch-style header: title on the left, close button on the right, in
   place of the macOS title bar and its traffic lights. Spacing and type as
   in Sketch's own panels, such as Corner Settings: the close button 19 pt
   square, 15 pt from the top and right, the title in 11 pt semibold (as
   Sketch's MSPanelHostController sets it), and the
   content 12 pt below. */
.c-titleBar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  /* The space around the row is padding, not margin, so all of it drags
     the window: the full width, from the top edge down to the content */
  height: 46px;
  margin: 0 -15px;
  padding: 15px 15px 12px;
  cursor: default;
  user-select: none;
  -webkit-user-select: none;
}

.c-titleBar-title {
  color: var(--color-label);
  font: 600 11px -apple-system;
}

.c-titleBar-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
  align-self: stretch;
}

.c-titleBar-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 19px;
  height: 19px;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-icon);
  outline: none;
}

/* The same focus ring as the other controls, since outline is off */
.c-titleBar-button:focus {
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--color-focus);
}

.c-titleBar-button:active {
  opacity: 0.6;
}

.c-titleBar-button:disabled {
  opacity: 0.4;
}
</style>
