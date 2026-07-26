<template>
  <div class="grid">
    <ChartPanel title="渐变堆叠面积图 · 年度病害样本" :option="optStacked" />
    <ChartPanel title="带背景色的柱状图 · 省份识别准确率" :option="optBarBg" />
    <ChartPanel title="柱状图标签旋转 · 地区严重度" :option="optRotate" />
    <ChartPanel title="嵌套环形图 · 病害类型结构" :option="optNest" />
    <ChartPanel title="饼图纹理 · 产区样本占比" :option="optPie" />
    <ChartPanel title="散点图 · 温湿度与严重度" :option="optScatter" />
    <ChartPanel title="单轴散点图 · 样本严重度分布" :option="optSingleAxis" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import ChartPanel from '@/components/ChartPanel.vue'
import { getChartsApi } from '@/api'
import { echarts } from '@/utils/echart'

const optStacked = ref(null)
const optBarBg = ref(null)
const optRotate = ref(null)
const optNest = ref(null)
const optPie = ref(null)
const optScatter = ref(null)
const optSingleAxis = ref(null)

onMounted(async () => {
  const { data } = await getChartsApi()
  const years = [...new Set(data.stacked.map((i) => i.year))].sort()
  const types = [...new Set(data.stacked.map((i) => i.disease_type))]
  const axisStyle = {
    axisLabel: { color: '#8eb8d4' },
    axisLine: { lineStyle: { color: '#3a6785' } },
    splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } }
  }

  optStacked.value = {
    tooltip: { trigger: 'axis' },
    legend: { textStyle: { color: '#9ec9e4' }, top: 0 },
    grid: { left: 40, right: 20, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: years, ...axisStyle },
    yAxis: { type: 'value', ...axisStyle },
    series: types.map((t, idx) => ({
      name: t,
      type: 'line',
      stack: 'total',
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: `hsla(${160 + idx * 35}, 80%, 55%, .55)` },
          { offset: 1, color: `hsla(${160 + idx * 35}, 80%, 35%, .05)` }
        ])
      },
      emphasis: { focus: 'series' },
      data: years.map((y) => data.stacked.find((i) => i.year === y && i.disease_type === t)?.samples || 0)
    }))
  }

  optBarBg.value = {
    grid: { left: 40, right: 20, top: 30, bottom: 60 },
    xAxis: { type: 'category', data: data.barBg.map((i) => i.name), axisLabel: { color: '#8eb8d4', rotate: 30 } },
    yAxis: { type: 'value', max: 100, ...axisStyle },
    series: [
      {
        type: 'bar',
        data: data.barBg.map(() => 100),
        barGap: '-100%',
        itemStyle: { color: 'rgba(64,196,255,.12)' },
        tooltip: { show: false },
        silent: true
      },
      {
        type: 'bar',
        data: data.barBg.map((i) => i.value),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#46e0a2' },
            { offset: 1, color: '#1f6f8b' }
          ])
        }
      }
    ]
  }

  optRotate.value = {
    grid: { left: 40, right: 20, top: 30, bottom: 70 },
    xAxis: {
      type: 'category',
      data: data.rotateBar.map((i) => i.name),
      axisLabel: { color: '#8eb8d4', rotate: 45 }
    },
    yAxis: { type: 'value', ...axisStyle },
    series: [{
      type: 'bar',
      data: data.rotateBar.map((i) => i.value),
      label: { show: true, position: 'top', color: '#9fe7ff', rotate: 45 },
      itemStyle: { color: '#3ec6ff', borderRadius: [4, 4, 0, 0] }
    }]
  }

  const half = Math.ceil(data.nestRing.length / 2)
  optNest.value = {
    tooltip: { trigger: 'item' },
    legend: { textStyle: { color: '#9ec9e4' }, bottom: 0 },
    series: [
      {
        type: 'pie',
        radius: [0, '38%'],
        label: { position: 'inner', color: '#fff', fontSize: 11 },
        data: data.nestRing.slice(0, half)
      },
      {
        type: 'pie',
        radius: ['50%', '72%'],
        label: { color: '#9ec9e4' },
        data: data.nestRing
      }
    ]
  }

  optPie.value = {
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: '65%',
      data: data.pieTexture.map((i, idx) => ({
        ...i,
        itemStyle: {
          color: {
            image: createTexture(idx),
            repeat: 'repeat'
          },
          borderColor: '#0b1d30',
          borderWidth: 2
        }
      })),
      label: { color: '#9ec9e4' }
    }]
  }

  optScatter.value = {
    tooltip: { formatter: (p) => `温度:${p.value[0]}℃<br/>湿度:${p.value[1]}%<br/>严重度:${p.value[2]}` },
    grid: { left: 50, right: 20, top: 30, bottom: 40 },
    xAxis: { name: '温度', ...axisStyle },
    yAxis: { name: '湿度', ...axisStyle },
    series: [{
      type: 'scatter',
      symbolSize: (val) => 8 + val[2] / 8,
      data: data.scatter,
      itemStyle: { color: '#46e0a2', shadowBlur: 10, shadowColor: 'rgba(70,224,162,.4)' }
    }]
  }

  const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`)
  const singleData = []
  hours.forEach((h, hi) => {
    for (let j = 0; j < 8; j++) {
      singleData.push([hi, (Math.random() * 0.6 + 0.2).toFixed(2), Math.round(20 + Math.random() * 80)])
    }
  })
  optSingleAxis.value = {
    tooltip: {
      formatter: (p) => `${hours[p.value[0]]}<br/>相对位置:${p.value[1]}<br/>严重度:${p.value[2]}`
    },
    singleAxis: {
      type: 'category',
      data: hours,
      top: '35%',
      height: 60,
      axisLabel: { color: '#8eb8d4', interval: 2 },
      axisLine: { lineStyle: { color: '#3a6785' } }
    },
    series: [{
      type: 'scatter',
      coordinateSystem: 'singleAxis',
      data: singleData,
      symbolSize: (dataItem) => dataItem[2] / 6,
      itemStyle: { color: '#3ec6ff', opacity: 0.75 }
    }]
  }
})

function createTexture(seed) {
  const canvas = document.createElement('canvas')
  canvas.width = 40
  canvas.height = 40
  const ctx = canvas.getContext('2d')
  const colors = ['#1f8f7a', '#2f6f9f', '#3ec6ff', '#46e0a2', '#7aa2ff', '#59c2a0', '#3aa0c8', '#68d4b0']
  ctx.fillStyle = colors[seed % colors.length]
  ctx.fillRect(0, 0, 40, 40)
  ctx.strokeStyle = 'rgba(255,255,255,.25)'
  for (let i = -40; i < 80; i += 8) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 40, 40)
    ctx.stroke()
  }
  return canvas
}
</script>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-auto-rows: minmax(280px, 30vh);
  gap: 12px;
}
.grid > :last-child {
  grid-column: span 3;
}
@media (max-width: 1200px) {
  .grid { grid-template-columns: 1fr 1fr; }
  .grid > :last-child { grid-column: span 2; }
}
@media (max-width: 800px) {
  .grid { grid-template-columns: 1fr; }
  .grid > :last-child { grid-column: span 1; }
}
</style>
