<template>
  <div>
    <div
      class="u-input-label"
    >
      Color Space
    </div>
    <div
      class="u-position-relative"
    >
      <select-chevrons />
      <select
        class="u-input"
        v-model="$store.state.colorSpace"
        @change="$store.commit('updateLayerName')"
      >
        <option
          v-for="space in colorSpaces"
          :key="space"
        >
          {{ space }}
        </option>
      </select>
    </div>
  </div>
</template>

<script>
import selectChevrons from './select-chevrons.vue'
import { colorSpaces } from './helpers/color-spaces'

export default {
  components: {
    selectChevrons,
  },
  data() {
    return { colorSpaces }
  },
}
</script>
