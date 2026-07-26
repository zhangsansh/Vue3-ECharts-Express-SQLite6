<template>
  <div class="panel chart-panel">
    <div class="panel-title">{{ title }}</div>
    <div ref="elRef" class="chart-box" :style="{ minHeight: height }"></div>
  </div>
</template>

<script setup>
import { toRef } from 'vue'
import { useChart } from '@/utils/echart'

const props = defineProps({
  title: { type: String, default: '' },
  option: { type: Object, default: null },
  height: { type: String, default: '260px' }
})

const { elRef } = useChart(toRef(props, 'option'))
</script>

<style scoped>
.chart-panel { height: 100%; overflow: hidden; }
</style>
