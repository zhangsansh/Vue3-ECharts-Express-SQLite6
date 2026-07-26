import * as echarts from 'echarts'
import 'echarts-gl'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'

export function useChart(optionRef) {
  const elRef = ref(null)
  const chart = shallowRef(null)

  const render = () => {
    if (!elRef.value) return
    if (!chart.value) chart.value = echarts.init(elRef.value)
    if (optionRef.value) chart.value.setOption(optionRef.value, true)
  }

  const resize = () => chart.value?.resize()

  onMounted(() => {
    render()
    window.addEventListener('resize', resize)
  })

  watch(optionRef, render, { deep: true })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', resize)
    chart.value?.dispose()
  })

  return { elRef, chart, render }
}

export { echarts }
