<template>
  <!-- The ease type, beside the curve: Basic is CSS's own ease-in, ease-out
       and ease-in-out. Only those have types. -->
  <select
    class="u-input"
    aria-label="Ease type"
    :disabled="!isEasy"
    v-model="$store.state.timingFunctionAdvanced"
    @change="$store.commit('updateXYXY')"
  >
    <option value="">Basic</option>
    <option
      v-for="type of easeMapAdvancedTypes"
      :key="type"
      :value="type"
    >
      {{ title(type) }}
    </option>
  </select>
</template>

<script>
import { easeMapAdvancedTypes } from './helpers/ease-map'

export default {
  data() {
    return {
      easeMapAdvancedTypes,
    }
  },
  computed: {
    isEasy() {
      return this.$store.state.timingFunction.includes('ease-')
    },
  },
  methods: {
    title: type => type.charAt(0).toUpperCase() + type.slice(1),
  },
}
</script>
