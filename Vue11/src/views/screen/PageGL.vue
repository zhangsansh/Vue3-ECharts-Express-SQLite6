<template>
  <div class="gl-wrap">
    <div class="subnav">
      <button
        v-for="(item, idx) in tabs"
        :key="item"
        class="subnav-item"
        :class="{ active: activeTab === idx }"
        @click="activeTab = idx"
      >
        {{ item }}
      </button>
    </div>

    <!-- 第一页：病害特征 -->
    <div v-show="activeTab === 0" class="grid page-a">
      <ChartPanel title="三维散点图 · 茶叶病害特征空间" :option="optScatter3d" height="360px" />
      <ChartPanel title="三维建筑 · 茶园监测站高度" :option="optBuilding" height="360px" />
      <ChartPanel title="三维散点 + 散点矩阵 · 严重度/湿度/准确率" :option="optMatrix" height="420px" />
    </div>

    <!-- 中间页：Flights 跨产区协同路径（默认） -->
    <div v-show="activeTab === 1" class="grid page-mid">
      <ChartPanel
        class="hero"
        title="Flights · 跨产区协同路径（茶叶病害样本/模型调度）"
        :option="optFlights"
        height="520px"
      />
      <ChartPanel title="相关矩阵（热力图）· 茶叶病害影响因子关联" :option="optCorrMatrix" height="360px" />
      <ChartPanel title="象形柱图 · 主产茶区监测样本规模" :option="optPictorialBar" height="360px" />
    </div>

    <!-- 第三页：知识图谱与热力 -->
    <div v-show="activeTab === 2" class="grid page-c">
      <ChartPanel title="GraphGL · 茶叶病害识别知识图谱" :option="optGraphGL" height="420px" />
      <ChartPanel title="热力补充 · 2w级茶叶病害采样点云强度" :option="optDense" height="420px" />
    </div>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import ChartPanel from '@/components/ChartPanel.vue'
import { getGlDataApi } from '@/api'
import { echarts } from '@/utils/echart'

const tabs = ['病害特征', '跨产区协同（中间页）', '知识图谱与热力']
const activeTab = ref(1) // 默认打开中间页：Flights

const optScatter3d = ref(null)
const optMatrix = ref(null)
const optBuilding = ref(null)
const optCorrMatrix = ref(null)
const optFlights = ref(null)
const optPictorialBar = ref(null)
const optGraphGL = ref(null)
const optDense = ref(null)

watch(activeTab, async () => {
  await nextTick()
  window.dispatchEvent(new Event('resize'))
})

onMounted(async () => {
  try {
    const res = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json')
    const geo = await res.json()
    echarts.registerMap('china', geo)
  } catch { /* ignore offline */ }

  const { data } = await getGlDataApi()
  const teaPoints = data.teaOrigins || data.worldPopulation || []

  optScatter3d.value = {
    tooltip: {
      formatter: (p) => `严重度:${p.value[0]}<br/>湿度:${p.value[1]}%<br/>识别准确率:${p.value[2]}%`
    },
    grid3D: {
      boxWidth: 100,
      boxDepth: 80,
      viewControl: { projection: 'perspective', autoRotate: true, autoRotateSpeed: 6 }
    },
    xAxis3D: { type: 'value', name: '严重度' },
    yAxis3D: { type: 'value', name: '湿度' },
    zAxis3D: { type: 'value', name: '准确率' },
    series: [{
      type: 'scatter3D',
      data: data.scatter3d.map((i) => i.value),
      symbolSize: 6,
      itemStyle: { color: '#3ec6ff' }
    }]
  }

  const matrixPoints = data.scatter3d.slice(0, 60).map((i) => i.value)
  // 左侧三块二维散点矩阵，右侧独立三维散点，互不重叠
  optMatrix.value = {
    tooltip: {},
    title: [
      { text: '严重度-湿度', left: '14%', top: '2%', textStyle: { color: '#8eb8d4', fontSize: 12, fontWeight: 400 } },
      { text: '严重度-准确率', left: '14%', top: '50%', textStyle: { color: '#8eb8d4', fontSize: 12, fontWeight: 400 } },
      { text: '湿度-准确率', left: '40%', top: '2%', textStyle: { color: '#8eb8d4', fontSize: 12, fontWeight: 400 } },
      { text: '三维特征空间', right: '8%', top: '2%', textStyle: { color: '#8eb8d4', fontSize: 12, fontWeight: 400 } }
    ],
    grid: [
      { left: '4%', top: '10%', width: '30%', height: '36%' },
      { left: '4%', top: '58%', width: '30%', height: '36%' },
      { left: '36%', top: '10%', width: '28%', height: '36%' }
    ],
    xAxis: [
      { gridIndex: 0, name: '严重度', nameTextStyle: { color: '#8eb8d4' }, axisLabel: { color: '#8eb8d4' }, splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } } },
      { gridIndex: 1, name: '严重度', nameTextStyle: { color: '#8eb8d4' }, axisLabel: { color: '#8eb8d4' }, splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } } },
      { gridIndex: 2, name: '湿度', nameTextStyle: { color: '#8eb8d4' }, axisLabel: { color: '#8eb8d4' }, splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } } }
    ],
    yAxis: [
      { gridIndex: 0, name: '湿度', nameTextStyle: { color: '#8eb8d4' }, axisLabel: { color: '#8eb8d4' }, splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } } },
      { gridIndex: 1, name: '准确率', nameTextStyle: { color: '#8eb8d4' }, axisLabel: { color: '#8eb8d4' }, splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } } },
      { gridIndex: 2, name: '准确率', nameTextStyle: { color: '#8eb8d4' }, axisLabel: { color: '#8eb8d4' }, splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } } }
    ],
    grid3D: {
      left: '66%',
      top: '12%',
      width: '30%',
      height: '78%',
      boxWidth: 70,
      boxDepth: 55,
      boxHeight: 55,
      viewControl: { distance: 180, alpha: 25, beta: 40 },
      light: { main: { intensity: 1.1 }, ambient: { intensity: 0.35 } }
    },
    xAxis3D: { type: 'value', name: '严重度', nameTextStyle: { color: '#9ec9e4' } },
    yAxis3D: { type: 'value', name: '湿度', nameTextStyle: { color: '#9ec9e4' } },
    zAxis3D: { type: 'value', name: '准确率', nameTextStyle: { color: '#9ec9e4' } },
    series: [
      {
        type: 'scatter',
        xAxisIndex: 0,
        yAxisIndex: 0,
        symbolSize: 5,
        data: matrixPoints.map((p) => [p[0], p[1]]),
        itemStyle: { color: '#46e0a2' }
      },
      {
        type: 'scatter',
        xAxisIndex: 1,
        yAxisIndex: 1,
        symbolSize: 5,
        data: matrixPoints.map((p) => [p[0], p[2]]),
        itemStyle: { color: '#3ec6ff' }
      },
      {
        type: 'scatter',
        xAxisIndex: 2,
        yAxisIndex: 2,
        symbolSize: 5,
        data: matrixPoints.map((p) => [p[1], p[2]]),
        itemStyle: { color: '#ffb454' }
      },
      {
        type: 'scatter3D',
        data: matrixPoints,
        symbolSize: 5,
        itemStyle: { color: '#7dffc3' }
      }
    ]
  }

  optBuilding.value = {
    tooltip: { formatter: (p) => `茶园监测站<br/>高度指数: ${p.value[2]}` },
    xAxis3D: { type: 'value', name: '经向' },
    yAxis3D: { type: 'value', name: '纬向' },
    zAxis3D: { type: 'value', name: '监测强度' },
    grid3D: { boxWidth: 120, boxDepth: 120, viewControl: { distance: 220 }, light: { main: { intensity: 1.2 } } },
    series: [{
      type: 'bar3D',
      data: data.buildings.map((b) => b.value),
      shading: 'lambert',
      bevelSize: 0.2,
      itemStyle: { color: '#2aa889' },
      label: { show: false }
    }]
  }

  // 相关矩阵热力图：茶叶病害影响因子两两相关系数（示意）
  const corrFactors = ['严重度', '湿度', '温度', '降雨', '样本密度', '识别准确率']
  const corrBase = [
    [1.00, 0.72, 0.38, 0.65, 0.54, -0.46],
    [0.72, 1.00, 0.21, 0.78, 0.41, -0.33],
    [0.38, 0.21, 1.00, 0.18, 0.26, 0.12],
    [0.65, 0.78, 0.18, 1.00, 0.36, -0.28],
    [0.54, 0.41, 0.26, 0.36, 1.00, 0.48],
    [-0.46, -0.33, 0.12, -0.28, 0.48, 1.00]
  ]
  const corrData = []
  for (let i = 0; i < corrFactors.length; i++) {
    for (let j = 0; j < corrFactors.length; j++) {
      corrData.push([j, i, Number(corrBase[i][j].toFixed(2))])
    }
  }
  optCorrMatrix.value = {
    tooltip: {
      position: 'top',
      formatter: (p) => `${corrFactors[p.value[1]]} × ${corrFactors[p.value[0]]}<br/>相关系数：${p.value[2]}`
    },
    grid: { left: 90, right: 30, top: 30, bottom: 60 },
    xAxis: {
      type: 'category',
      data: corrFactors,
      splitArea: { show: true },
      axisLabel: { color: '#8eb8d4', rotate: 30 }
    },
    yAxis: {
      type: 'category',
      data: corrFactors,
      splitArea: { show: true },
      axisLabel: { color: '#8eb8d4' }
    },
    visualMap: {
      min: -1,
      max: 1,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      inRange: { color: ['#3b82f6', '#0b3b4d', '#7dffc3'] },
      text: ['正相关', '负相关'],
      textStyle: { color: '#9ec9e4' }
    },
    series: [{
      name: '相关矩阵',
      type: 'heatmap',
      data: corrData,
      label: {
        show: true,
        color: '#e8f6ff',
        fontSize: 11,
        formatter: (p) => p.value[2]
      },
      emphasis: {
        itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,.45)' }
      }
    }]
  }

  // 象形柱图：主产茶区监测样本规模
  const pictorialSource = [
    { name: '云南', value: 35 },
    { name: '福建', value: 30 },
    { name: '浙江', value: 28 },
    { name: '四川', value: 24 },
    { name: '湖北', value: 21 },
    { name: '安徽', value: 19 },
    { name: '贵州', value: 18 },
    { name: '湖南', value: 17 }
  ]
  // 若接口有产区强度数据则优先换算展示
  if (teaPoints.length) {
    const ranked = [...teaPoints]
      .map((p) => ({ value: p.value?.[2] || 0 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
    ranked.forEach((item, idx) => {
      if (pictorialSource[idx]) pictorialSource[idx].value = Math.max(8, Math.round(item.value))
    })
  }
  const maxPictorial = Math.max(...pictorialSource.map((i) => i.value), 1)
  optPictorialBar.value = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'none' },
      formatter: (params) => {
        const p = params[0]
        return `${p.name}<br/>监测样本指数：${p.value}`
      }
    },
    grid: { left: 50, right: 30, top: 30, bottom: 40 },
    xAxis: {
      type: 'category',
      data: pictorialSource.map((i) => i.name),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#3a6785' } },
      axisLabel: { color: '#8eb8d4' }
    },
    yAxis: {
      type: 'value',
      name: '样本指数',
      nameTextStyle: { color: '#9ec9e4' },
      splitLine: { lineStyle: { color: 'rgba(80,140,180,.15)' } },
      axisLabel: { color: '#8eb8d4' }
    },
    series: [
      {
        name: '监测样本',
        type: 'pictorialBar',
        symbol: 'path://M0,10 L10,10 C5.5,10 5.5,5 5,0 C4.5,5 4.5,10 0,10 z',
        symbolRepeat: true,
        symbolMargin: '15%',
        symbolClip: true,
        symbolSize: ['55%', '12'],
        data: pictorialSource.map((i) => i.value),
        z: 10,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#7dffc3' },
            { offset: 1, color: '#1f8f7a' }
          ])
        }
      },
      {
        name: '背景',
        type: 'pictorialBar',
        symbol: 'path://M0,10 L10,10 C5.5,10 5.5,5 5,0 C4.5,5 4.5,10 0,10 z',
        symbolRepeat: true,
        symbolMargin: '15%',
        symbolSize: ['55%', '12'],
        data: pictorialSource.map(() => maxPictorial),
        z: 5,
        itemStyle: { color: 'rgba(64,196,255,.12)' },
        tooltip: { show: false },
        animation: false
      }
    ]
  }

  optFlights.value = {
    tooltip: {
      formatter: (p) => {
        const item = data.flights[p.dataIndex]
        if (!item) return '跨产区协同路径'
        return `${item.name || '协同路径'}<br/>${item.from || ''} → ${item.to || ''}`
      }
    },
    geo3D: {
      map: 'china',
      shading: 'realistic',
      realisticMaterial: { roughness: 0.8 },
      light: { main: { intensity: 1.2 }, ambient: { intensity: 0.3 } },
      viewControl: { distance: 100, alpha: 38, beta: 16, autoRotate: true, autoRotateSpeed: 4 },
      itemStyle: { color: '#12384f', borderColor: '#3ec6ff' },
      regionHeight: 2
    },
    series: [{
      type: 'lines3D',
      coordinateSystem: 'geo3D',
      effect: { show: true, trailWidth: 3, trailLength: 0.35, trailColor: '#7dffc3' },
      lineStyle: { width: 1.2, color: '#46e0a2' },
      data: data.flights
    }]
  }

  optGraphGL.value = {
    tooltip: {},
    legend: {
      data: ['病害类型', '茶产区', '识别模型', '叶片特征', '防控策略'],
      textStyle: { color: '#9ec9e4' },
      top: 8
    },
    series: [{
      type: 'graphGL',
      nodes: data.graphNodes,
      edges: data.graphLinks,
      categories: [
        { name: '病害类型' },
        { name: '茶产区' },
        { name: '识别模型' },
        { name: '叶片特征' },
        { name: '防控策略' }
      ],
      lineStyle: { color: 'rgba(62,198,255,.35)' },
      itemStyle: { opacity: 0.9 },
      forceAtlas2: {
        steps: 5,
        jitterTolerance: 10,
        edgeWeight: [0.2, 1],
        gravity: 5,
        edgeWeightInfluence: 0
      }
    }]
  }

  // 2w 采样：模拟叶片图像特征点云强度（病斑密度 x 光谱响应）
  const heat2w = []
  for (let i = 0; i < 20000; i++) {
    const x = Math.floor(Math.random() * 40)
    const y = Math.floor(Math.random() * 25)
    const lesion = Math.random()
    const spectrum = Math.random()
    const intensity = Math.floor((lesion * 0.65 + spectrum * 0.35) * 100)
    heat2w.push([x, y, intensity])
  }
  optDense.value = {
    tooltip: {
      formatter: (p) => `病斑密度带:${p.value[0]}<br/>光谱响应带:${p.value[1]}<br/>采样强度:${p.value[2]}`
    },
    grid: { left: 50, right: 20, top: 30, bottom: 50 },
    xAxis: {
      type: 'category',
      name: '病斑密度分箱',
      data: Array.from({ length: 40 }, (_, i) => i),
      axisLabel: { color: '#8eb8d4' },
      nameTextStyle: { color: '#9ec9e4' }
    },
    yAxis: {
      type: 'category',
      name: '光谱响应分箱',
      data: Array.from({ length: 25 }, (_, i) => i),
      axisLabel: { color: '#8eb8d4' },
      nameTextStyle: { color: '#9ec9e4' }
    },
    visualMap: {
      min: 0,
      max: 100,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      inRange: { color: ['#0b3b4d', '#1f8f7a', '#7dffc3'] },
      textStyle: { color: '#9ec9e4' }
    },
    series: [{ type: 'heatmap', data: heat2w, progressive: 1000 }]
  }
})
</script>

<style scoped>
.gl-wrap { display: grid; gap: 12px; }
.subnav {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.subnav-item {
  border: 1px solid rgba(64, 196, 255, 0.35);
  background: rgba(8, 36, 58, 0.55);
  color: #9ec9e4;
  border-radius: 999px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 13px;
}
.subnav-item.active,
.subnav-item:hover {
  color: #fff;
  border-color: #46e0a2;
  background: rgba(70, 224, 162, 0.18);
}
.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}
.page-a > :last-child,
.page-mid > .hero {
  grid-column: 1 / -1;
}
@media (max-width: 1000px) {
  .grid { grid-template-columns: 1fr; }
}
</style>
