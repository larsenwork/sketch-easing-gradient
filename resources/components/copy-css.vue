<template>
  <div class="c-copyCss">
    <button
      class="u-input u-input--inline"
      title="Copy CSS"
      @click="showMessage('CSS copied!')"
      v-clipboard:copy="$store.state.css"
    >
      <code-icon
        class="u-icon"
      />
    </button>
  </div>
</template>

<script>
import { CodeIcon } from 'vue-feather-icons'
import pluginCall from 'sketch-module-web-view/client'

// The docs, issues and share links live in the Plugins menu, so the only
// button left is the one the menu has no counterpart for
export default {
  components: {
    CodeIcon,
  },
  methods: {
    showMessage(msg) {
      pluginCall('showMessage', msg)
    },
  },
}
</script>

<style>
.c-copyCss {
  display: flex;
  justify-content: flex-end;
}
</style>
