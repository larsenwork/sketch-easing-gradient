<template>
  <div
    class="c-titleBar"
    @mousedown.self="drag"
  >
    <!-- No title: as in Sketch's Color panel, the tabs sit in the header.
         There they're centered; here they're on the left, leaving the
         right for Copy and Close. -->
    <!-- Dimmed, the tabs take no clicks; the span around them does, so a
         press there doesn't drag the panel -->
    <span class="c-titleBar-tabs">
      <!-- Inert too, so they can't be reached with the keyboard -->
      <easing-tabs
        :class="{ 'is-inactive': $store.state.empty }"
        :inert="$store.state.empty ? '' : null"
      />
    </span>
    <span
      class="c-titleBar-buttons"
      @mousedown.self="drag"
    >
      <!-- Copy, with the Color panel's own copy icon (Sketch's
           img-square-on-square-dotted-17: a square, and a dotted one
           behind it). It opens a menu of formats: CSS, PostCSS, SwiftUI,
           UIKit and Jetpack Compose. -->
      <button
        ref="copy"
        class="c-titleBar-button"
        title="Copy as Code"
        aria-haspopup="menu"
        :disabled="!$store.state.targetId"
        @click="copy"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 17 17"
          fill="currentColor"
          aria-hidden="true"
        >
          <rect
            x="6.5"
            y="2.5"
            width="8"
            height="8"
            rx="3.26"
            fill="none"
            stroke="currentColor"
          />
          <circle cx="4.5" cy="6.5" r=".5" />
          <circle cx="2.5" cy="8.5" r=".5" />
          <circle cx="2.5" cy="10.5" r=".5" />
          <circle cx="2.5" cy="12.5" r=".5" />
          <circle cx="4.5" cy="14.5" r=".5" />
          <circle cx="6.5" cy="14.5" r=".5" />
          <circle cx="8.5" cy="14.5" r=".5" />
          <circle cx="10.5" cy="12.5" r=".5" />
          <g opacity=".5">
            <circle cx="3" cy="7" r=".5" />
            <circle cx="3" cy="14" r=".5" />
            <circle cx="10" cy="14" r=".5" />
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
import { flushDeferred } from '../store'
import { copyMenu } from './helpers/code'
import easingTabs from './easing-tabs.vue'

export default {
  components: { easingTabs },
  methods: {
    drag() {
      pluginCall('dragWindow')
    },
    close() {
      // An edit still held back goes to the layer before the panel closes
      flushDeferred()
      pluginCall('closeWindow')
    },
    // The menu shows under the button; picking a format copies its code
    copy() {
      const r = this.$refs.copy.getBoundingClientRect()
      pluginCall('showCopyMenu', {
        groups: copyMenu(this.$store.state),
        rect: { x: r.left, y: r.top, width: r.width, height: r.height },
      })
    },
  },
}
</script>

<style>
/* Sketch-style header, in place of the macOS title bar and its traffic
   lights: as in Sketch's Color panel, the tabs and the buttons centered
   24 pt from the top, and the close button 15 pt from the right. The
   content starts 46 pt down, where it did under the old title. */
.c-titleBar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  /* The space around the row is padding, not margin, so all of it drags
     the window: the full width, from the top edge down to the content */
  height: 46px;
  margin: 0 -15px;
  padding: 12px 15px 10px;
  cursor: default;
  user-select: none;
  -webkit-user-select: none;
}

.c-titleBar-tabs {
  display: flex;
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
