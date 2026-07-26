<template>
  <div class="grid">
    <ChartPanel title="数据聚合 · 年度样本与准确率" :option="optAgg" />
    <ChartPanel title="聚合过程可视化 · 分阶段汇聚" :option="optAggProcess" />
    <ChartPanel title="线性回归（ecStat统计插件）· 月份-严重度" :option="optReg" />
    <ChartPanel title="AQI风格雷达图 · 病害综合风险" :option="optRadar" />
    <ChartPanel title="数据聚合盒须图 · 病害严重度分布" :option="optBox" />
    <ChartPanel title="热力图 · 周×时段监测强度" :option="optHeat" />
    <ChartPanel title="日历热力图 · 全年发病强度" :option="optCalendar" height="320px" />
    <ChartPanel title="笛卡尔坐标系 Graph · 茶叶病害识别关联网络" :option="optGraph" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import * as ecStat from 'echarts-stat'
import ChartPanel from '@/components/ChartPanel.vue'
import { getChartsApi, getGlDataApi } from '@/api'
import { echarts } from '@/utils/echart'

echarts.registerTransform(ecStat.transform.regression)

const optAgg = ref(null)
const optAggProcess = ref(null)
const optReg = ref(null)
const optRadar = ref(null)
const optBox = ref(null)
const optHeat = ref(null)
const optCalendar = ref(null)
const optGraph = ref(null)

const axisStyle = {
  axisLabel: { color: '#8eb8d4' },
  axisLine: { lineStyle: { color: '#3a6785' } },
  splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } }
}

onMounted(async () => {
  const [{ data }, gl] = await Promise.all([getChartsApi(), getGlDataApi()])

  optAgg.value = {
    tooltip: { trigger: 'axis' },
    legend: { textStyle: { color: '#9ec9e4' } },
    grid: { left: 45, right: 45, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: data.aggregation.map((i) => i.name), ...axisStyle },
    yAxis: [
      { type: 'value', name: '样本', ...axisStyle },
      { type: 'value', name: '准确率', min: 0, max: 100, ...axisStyle }
    ],
    series: [
      { name: '样本聚合', type: 'bar', data: data.aggregation.map((i) => i.samples), itemStyle: { color: '#3ec6ff' } },
      { name: '准确率', type: 'line', yAxisIndex: 1, smooth: true, data: data.aggregation.map((i) => i.accuracy), itemStyle: { color: '#46e0a2' } }
    ]
  }

  optAggProcess.value = {
    tooltip: { trigger: 'axis' },
    legend: { textStyle: { color: '#9ec9e4' } },
    grid: { left: 40, right: 20, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: ['原始采集', '清洗去噪', '特征聚合', '省级汇总', '模型输入'], ...axisStyle },
    yAxis: { type: 'value', ...axisStyle },
    series: [
      {
        name: '数据量',
        type: 'line',
        areaStyle: { color: 'rgba(62,198,255,.2)' },
        data: [12000, 9800, 6400, 2100, 800],
        itemStyle: { color: '#3ec6ff' }
      },
      {
        name: '信息密度',
        type: 'bar',
        data: [30, 45, 62, 78, 91],
        itemStyle: { color: '#46e0a2' }
      }
    ]
  }

  optReg.value = {
    dataset: [
      { source: data.regression },
      {
        transform: {
          type: 'ecStat:regression',
          config: { method: 'linear' }
        }
      }
    ],
    tooltip: { trigger: 'axis' },
    legend: { textStyle: { color: '#9ec9e4' } },
    xAxis: { type: 'value', name: '月份序', ...axisStyle },
    yAxis: { type: 'value', name: '严重度', ...axisStyle },
    series: [
      { name: '观测点', type: 'scatter', datasetIndex: 0, symbolSize: 8, itemStyle: { color: '#7dffc3' } },
      {
        name: '线性回归',
        type: 'line',
        datasetIndex: 1,
        symbolSize: 0.1,
        encode: { x: 0, y: 1 },
        lineStyle: { color: '#ffb454', width: 2 }
      }
    ]
  }

  optRadar.value = {
    tooltip: {},
    radar: {
      indicator: data.aqiRadar.map((i) => ({ name: i.name, max: 100 })),
      axisName: { color: '#9ec9e4' },
      splitArea: { areaStyle: { color: ['rgba(20,60,90,.3)', 'rgba(20,80,100,.25)'] } }
    },
    series: [{
      type: 'radar',
      data: [{
        value: data.aqiRadar.map((i) => i.value),
        name: '综合风险',
        areaStyle: { color: 'rgba(70,224,162,.25)' },
        lineStyle: { color: '#46e0a2' },
        itemStyle: { color: '#3ec6ff' }
      }]
    }]
  }

  const boxData = data.boxplotSource.map((arr) => {
    const sorted = [...arr].sort((a, b) => a - b)
    const q = (p) => sorted[Math.floor((sorted.length - 1) * p)]
    return [q(0), q(0.25), q(0.5), q(0.75), q(1)]
  })
  optBox.value = {
    tooltip: { trigger: 'item' },
    grid: { left: 40, right: 20, top: 30, bottom: 30 },
    xAxis: { type: 'category', data: ['茶饼病', '炭疽病', '白星病', '云纹叶枯', '轮斑病', '健康'], ...axisStyle },
    yAxis: { type: 'value', ...axisStyle },
    series: [{
      type: 'boxplot',
      data: boxData,
      itemStyle: { color: '#1f6f8b', borderColor: '#46e0a2' }
    }]
  }

  optHeat.value = {
    tooltip: { position: 'top' },
    grid: { left: 60, right: 20, top: 20, bottom: 40 },
    xAxis: { type: 'category', data: Array.from({ length: 24 }, (_, i) => `${i}时`), ...axisStyle },
    yAxis: { type: 'category', data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'], ...axisStyle },
    visualMap: {
      min: 0, max: 100, calculable: true, orient: 'horizontal', left: 'center', bottom: 0,
      inRange: { color: ['#0b3b4d', '#1f8f7a', '#7dffc3'] },
      textStyle: { color: '#9ec9e4' }
    },
    series: [{
      type: 'heatmap',
      data: data.heatmap,
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,.4)' } }
    }]
  }

  optCalendar.value = {
    tooltip: { formatter: (p) => `${p.data[0]}<br/>强度：${p.data[1]}` },
    visualMap: {
      min: 0, max: 100, orient: 'horizontal', left: 'center', top: 0,
      inRange: { color: ['#12384f', '#1f8f7a', '#7dffc3'] },
      textStyle: { color: '#9ec9e4' }
    },
    calendar: {
      top: 50, left: 40, right: 20, cellSize: ['auto', 14],
      range: '2025',
      itemStyle: { borderWidth: 0.5, borderColor: '#0b1d30' },
      yearLabel: { show: false },
      dayLabel: { color: '#8eb8d4' },
      monthLabel: { color: '#9ec9e4' }
    },
    series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: data.calendar }]
  }

  const g = gl.data.cartesianGraph
  const graphColors = ['#46e0a2', '#3ec6ff', '#ffb454', '#a78bfa', '#f472b6']
  optGraph.value = {
    tooltip: {
      formatter: (p) => (p.dataType === 'edge'
        ? '茶叶病害识别关联'
        : `${p.name}<br/>关联强度：${Math.round(p.data.symbolSize || 0)}`)
    },
    legend: {
      data: ['病害', '产区', '模型', '特征', '防控'],
      textStyle: { color: '#9ec9e4' },
      top: 0
    },
    xAxis: { show: false, min: 0, max: 100 },
    yAxis: { show: false, min: 0, max: 100 },
    series: [{
      type: 'graph',
      coordinateSystem: 'cartesian2d',
      categories: [
        { name: '病害', itemStyle: { color: graphColors[0] } },
        { name: '产区', itemStyle: { color: graphColors[1] } },
        { name: '模型', itemStyle: { color: graphColors[2] } },
        { name: '特征', itemStyle: { color: graphColors[3] } },
        { name: '防控', itemStyle: { color: graphColors[4] } }
      ],
      data: g.nodes.map((n) => ({
        ...n,
        category: n.category ?? 0,
        itemStyle: { color: graphColors[n.category ?? 0] }
      })),
      links: g.links,
      lineStyle: { color: 'rgba(62,198,255,.45)', curveness: 0.2 },
      label: { show: true, color: '#d9f3ff', fontSize: 10 }
    }]
  }
})
</script>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: minmax(300px, 34vh);
  gap: 12px;
}
.grid > :nth-child(7),
.grid > :nth-child(8) {
  grid-column: span 2;
}
@media (max-width: 1400px) {
  .grid { grid-template-columns: repeat(2, 1fr); }
  .grid > :nth-child(7),
  .grid > :nth-child(8) { grid-column: span 1; }
}
</style>
