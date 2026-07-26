<template>
  <div class="page">
    <div class="left">
      <div class="panel kpi" v-for="item in kpis" :key="item.label">
        <div class="k">{{ item.label }}</div>
        <div class="v">{{ item.value }}</div>
      </div>
      <div class="panel rank">
        <div class="panel-title">病害样本省份排行</div>
        <div class="rank-list">
          <div v-for="(item, idx) in rank" :key="item.name" class="rank-item" @click="goRegion(item.name)">
            <span class="idx">{{ idx + 1 }}</span>
            <span class="name">{{ item.name }}</span>
            <span class="val">{{ item.samples }}</span>
          </div>
        </div>
      </div>
    </div>
    <div class="center panel">
      <div class="panel-title">全国茶叶产区病害监测地图（点击省份进入地区大屏）</div>
      <div ref="elRef" class="map"></div>
    </div>
    <div class="right">
      <div class="panel">
        <div class="panel-title">产区健康率</div>
        <div ref="barRef" class="side-chart"></div>
      </div>
      <div class="panel">
        <div class="panel-title">严重度分布</div>
        <div ref="pieRef" class="side-chart"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { getMapDataApi, getOverviewApi } from '@/api'
import { echarts } from '@/utils/echart'

const router = useRouter()
const elRef = ref(null)
const barRef = ref(null)
const pieRef = ref(null)
const mapChart = shallowRef(null)
const overview = ref({})
const byProvince = ref([])
const stats = ref([])

const kpis = computed(() => [
  { label: '监测样本总量', value: overview.value.totalSamples ?? '-' },
  { label: '数据记录数', value: overview.value.totalRecords ?? '-' },
  { label: '平均识别准确率', value: (overview.value.avgAccuracy ?? '-') + '%' },
  { label: '覆盖省份', value: overview.value.regions ?? '-' }
])

const rank = computed(() =>
  [...byProvince.value].sort((a, b) => b.samples - a.samples).slice(0, 20)
)

function goRegion(name) {
  if (!name) return
  router.push(`/screen/region/${encodeURIComponent(name)}`)
}

async function ensureChinaMap() {
  try {
    const res = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json')
    const geo = await res.json()
    echarts.registerMap('china', geo)
  } catch {
    // offline fallback: empty map registration skipped
  }
}

onMounted(async () => {
  const [ov, mapRes] = await Promise.all([getOverviewApi(), getMapDataApi(), ensureChinaMap()])
  overview.value = ov.data
  byProvince.value = mapRes.data.byProvince
  stats.value = mapRes.data.stats

  mapChart.value = echarts.init(elRef.value)
  mapChart.value.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (p) => {
        const d = byProvince.value.find((i) => i.name === p.name)
        if (!d) return `${p.name}<br/>暂无数据`
        return `${p.name}<br/>记录数：${d.value}<br/>样本：${d.samples}<br/>严重度：${d.severity}<br/>准确率：${d.accuracy}%`
      }
    },
    visualMap: {
      min: 0,
      max: Math.max(...byProvince.value.map((i) => i.value), 10),
      left: 20,
      bottom: 20,
      text: ['高', '低'],
      inRange: { color: ['#0b3b4d', '#1f8f7a', '#7dffc3'] },
      textStyle: { color: '#9ec9e4' }
    },
    series: [{
      type: 'map',
      map: 'china',
      roam: true,
      emphasis: {
        label: { show: true, color: '#fff' },
        itemStyle: { areaColor: '#46e0a2' }
      },
      itemStyle: {
        areaColor: '#12384f',
        borderColor: '#3ec6ff',
        borderWidth: 1
      },
      data: byProvince.value.map((i) => ({ name: i.name, value: i.value }))
    }]
  })
  mapChart.value.on('click', (params) => {
    if (params.name) goRegion(params.name)
  })

  const bar = echarts.init(barRef.value)
  bar.setOption({
    grid: { left: 70, right: 20, top: 20, bottom: 20 },
    xAxis: { type: 'value', axisLabel: { color: '#8eb8d4' }, splitLine: { lineStyle: { color: 'rgba(80,140,180,.2)' } } },
    yAxis: {
      type: 'category',
      data: stats.value.map((i) => i.region_name),
      axisLabel: { color: '#8eb8d4', fontSize: 11 }
    },
    series: [{
      type: 'bar',
      data: stats.value.map((i) => i.healthy_rate),
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#1f6f8b' },
          { offset: 1, color: '#46e0a2' }
        ])
      }
    }]
  })

  const pie = echarts.init(pieRef.value)
  pie.setOption({
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['35%', '65%'],
      data: stats.value.map((i) => ({ name: i.region_name, value: i.avg_severity })),
      label: { color: '#9ec9e4', fontSize: 11 }
    }]
  })

  window.addEventListener('resize', () => {
    mapChart.value?.resize()
    bar.resize()
    pie.resize()
  })
})
</script>

<style scoped lang="scss">
.page {
  display: grid;
  grid-template-columns: 280px 1fr 300px;
  gap: 12px;
  min-height: calc(100vh - 100px);
}
.left, .right { display: grid; gap: 12px; align-content: start; }
.kpi { padding: 14px; }
.k { color: #7fa7c2; font-size: 13px; }
.v { margin-top: 6px; font-size: 26px; color: #7dffc3; font-weight: 700; }
.rank { min-height: 360px; max-height: calc(100vh - 380px); overflow: auto; }
.rank-list { padding: 8px 10px; }
.rank-item {
  display: grid; grid-template-columns: 28px 1fr auto; gap: 8px;
  padding: 8px 6px; border-bottom: 1px dashed rgba(80,140,180,.25); cursor: pointer;
}
.rank-item:hover { color: #7dffc3; }
.idx { color: #3ec6ff; }
.map { height: calc(100vh - 170px); min-height: 520px; }
.side-chart { height: 280px; }
@media (max-width: 1200px) {
  .page { grid-template-columns: 1fr; }
  .map { height: 480px; }
}
</style>
