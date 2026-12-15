<template>
  <!-- The ease type, beside the curve: Basic is CSS's own ease-in, ease-out
       and ease-in-out. Only those have types. -->
  <popup-button
    :label="`Ease type: ${title}`"
    :groups="menu"
    :value="$store.state.timingFunctionAdvanced"
    :disabled="!isEasy"
    @change="pick"
  >
    {{ title }}
  </popup-button>
</template>

<script>
import { easeMapAdvancedTypes } from './helpers/ease-map'
import popupButton from './popup-button.vue'

const capitalized = type => type.charAt(0).toUpperCase() + type.slice(1)
const menu = [
  [{ value: '', title: 'Basic' }],
  easeMapAdvancedTypes.map(type => ({ value: type, title: capitalized(type) })),
]

export default {
  components: { popupButton },
  data() {
    return { menu }
  },
  computed: {
    isEasy() {
      return this.$store.state.timingFunction.includes('ease-')
    },
    title() {
      const option = [].concat(...menu).find(
        o => o.value === this.$store.state.timingFunctionAdvanced
      )
      return option ? option.title : 'Basic'
    },
  },
  methods: {
    pick(value) {
      this.$store.state.timingFunctionAdvanced = value
      this.$store.commit('updateXYXY')
    },
  },
}
</script>
