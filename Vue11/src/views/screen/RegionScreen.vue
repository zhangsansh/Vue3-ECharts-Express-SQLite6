<template>
  <div class="region">
    <div class="banner panel">
      <div>
        <h2>{{ displayName }} 茶叶病害专项可视化大屏</h2>
        <p>省级监测地图居中展示 · 点击地市可查看对应排行高亮</p>
      </div>
      <el-button type="primary" plain @click="$router.push('/screen/map')">返回全国地图</el-button>
    </div>

    <div class="kpis">
      <div class="panel kpi" v-for="item in kpis" :key="item.label">
        <div class="k">{{ item.label }}</div>
        <div class="v">{{ item.value }}</div>
      </div>
    </div>

    <div class="layout">
      <div class="side">
        <ChartPanel title="病害类型结构" :option="optPie" height="280px" />
        <ChartPanel title="月度严重度与准确率趋势" :option="optLine" height="300px" />
      </div>

      <div class="center panel">
        <div class="panel-title">{{ displayName }} 省级病害监测地图</div>
        <div ref="mapRef" class="province-map"></div>
        <div v-if="activeCity" class="city-tip">
          当前选中：{{ activeCity }} · 样本 {{ activeCityStat?.samples ?? '-' }} · 严重度 {{ activeCityStat?.severity ?? '-' }}
        </div>
      </div>

      <div class="side">
        <ChartPanel title="地市/产区排行" :option="optBar" height="280px" />
        <ChartPanel title="环境因子雷达" :option="optRadar" height="300px" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import ChartPanel from '@/components/ChartPanel.vue'
import { getRegionDataApi } from '@/api'
import { echarts } from '@/utils/echart'
import { provinceGeoUrl, resolveProvince } from '@/utils/province'

const route = useRoute()
const rawName = computed(() => decodeURIComponent(route.params.name))
const data = ref(null)
const displayName = computed(() => data.value?.name || rawName.value)
const optPie = ref(null)
const optLine = ref(null)
const optBar = ref(null)
const optRadar = ref(null)
const mapRef = ref(null)
const mapChart = shallowRef(null)
const activeCity = ref('')
const activeCityStat = computed(() =>
  (data.value?.cityMap || []).find((i) => i.name === activeCity.value)
)

const kpis = computed(() => {
  const o = data.value?.overview || {}
  return [
    { label: '记录数', value: o.records ?? '-' },
    { label: '样本数', value: o.samples ?? '-' },
    { label: '平均严重度', value: o.severity ?? '-' },
    { label: '平均准确率', value: (o.accuracy ?? '-') + '%' }
  ]
})

function matchCityName(mapName, cities = []) {
  if (!mapName) return null
  const exact = cities.find((c) => c.name === mapName)
  if (exact) return exact.name
  const fuzzy = cities.find((c) =>
    mapName.includes(c.name) ||
    c.name.includes(mapName.replace(/(市|地区|自治州|盟|县|区)$/g, ''))
  )
  return fuzzy?.name || mapName
}

async function renderProvinceMap(d) {
  await nextTick()
  if (!mapRef.value) return
  if (!mapChart.value) mapChart.value = echarts.init(mapRef.value)

  const meta = resolveProvince(d.name) || resolveProvince(rawName.value)
  const code = d.provinceCode || meta?.code
  const mapKey = `province-${code || d.name}`

  if (code) {
    try {
      const res = await fetch(provinceGeoUrl(code))
      if (res.ok) {
        const geo = await res.json()
        echarts.registerMap(mapKey, geo)
      }
    } catch {
      // 网络失败时仍展示空地图提示
    }
  }

  const cityData = (d.cityMap || []).map((i) => ({
    name: i.name,
    value: i.value,
    severity: i.severity,
    accuracy: i.accuracy,
    samples: i.samples
  }))

  // 为 geo 中可能的全称补充映射值
  const registered = echarts.getMap(mapKey)
  if (registered?.geoJSON?.features) {
    for (const f of registered.geoJSON.features) {
      const fname = f.properties?.name
      if (!fname) continue
      if (cityData.some((c) => c.name === fname)) continue
      const hit = (d.cityMap || []).find((c) =>
        fname.includes(c.name) || c.name.includes(fname.replace(/(市|地区|自治州|盟|县|区)$/g, ''))
      )
      if (hit) {
        cityData.push({
          name: fname,
          value: hit.value,
          severity: hit.severity,
          accuracy: hit.accuracy,
          samples: hit.samples
        })
      }
    }
  }

  const maxVal = Math.max(...cityData.map((i) => i.value), 1)
  mapChart.value.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (p) => {
        const item = cityData.find((i) => i.name === p.name)
        if (!item) return `${p.name}<br/>暂无区县监测数据`
        return `${p.name}<br/>记录数：${item.value}<br/>样本：${item.samples}<br/>严重度：${item.severity}<br/>准确率：${item.accuracy}%`
      }
    },
    visualMap: {
      min: 0,
      max: maxVal,
      left: 16,
      bottom: 16,
      text: ['高', '低'],
      inRange: { color: ['#0b3b4d', '#1f8f7a', '#7dffc3'] },
      textStyle: { color: '#9ec9e4' }
    },
    series: [{
      type: 'map',
      map: mapKey,
      roam: true,
      nameProperty: 'name',
      emphasis: {
        label: { show: true, color: '#fff' },
        itemStyle: { areaColor: '#46e0a2' }
      },
      select: {
        itemStyle: { areaColor: '#ffb454' },
        label: { show: true, color: '#fff' }
      },
      itemStyle: {
        areaColor: '#12384f',
        borderColor: '#3ec6ff',
        borderWidth: 1
      },
      label: { show: false, color: '#d9f3ff' },
      data: cityData
    }]
  }, true)

  mapChart.value.off('click')
  mapChart.value.on('click', (params) => {
    if (!params.name) return
    activeCity.value = matchCityName(params.name, d.cityMap || [])
  })
}

async function load() {
  const res = await getRegionDataApi(rawName.value)
  data.value = res.data
  const d = res.data
  activeCity.value = ''

  optPie.value = {
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['35%', '65%'],
      data: d.diseasePie,
      label: { color: '#9ec9e4' }
    }]
  }
  optLine.value = {
    tooltip: { trigger: 'axis' },
    legend: { textStyle: { color: '#9ec9e4' } },
    grid: { left: 40, right: 40, top: 40, bottom: 40 },
    xAxis: {
      type: 'category',
      data: d.monthly.map((i) => `${i.year}-${i.month}`),
      axisLabel: { color: '#8eb8d4', rotate: 30 }
    },
    yAxis: [
      { type: 'value', axisLabel: { color: '#8eb8d4' } },
      { type: 'value', axisLabel: { color: '#8eb8d4' } }
    ],
    series: [
      { name: '严重度', type: 'line', smooth: true, areaStyle: {}, data: d.monthly.map((i) => i.severity) },
      { name: '准确率', type: 'line', yAxisIndex: 1, smooth: true, data: d.monthly.map((i) => i.accuracy) }
    ]
  }
  optBar.value = {
    grid: { left: 70, right: 20, top: 20, bottom: 20 },
    xAxis: { type: 'value', axisLabel: { color: '#8eb8d4' } },
    yAxis: {
      type: 'category',
      data: d.topRegions.map((i) => i.name),
      axisLabel: { color: '#8eb8d4' }
    },
    series: [{
      type: 'bar',
      data: d.topRegions.map((i) => ({
        value: i.value,
        itemStyle: {
          color: activeCity.value && i.name === activeCity.value ? '#ffb454' : '#46e0a2'
        }
      }))
    }]
  }
  optRadar.value = {
    radar: {
      indicator: [
        { name: '温度', max: 40 },
        { name: '湿度', max: 100 },
        { name: '降雨', max: 300 },
        { name: '严重度', max: 100 },
        { name: '准确率', max: 100 }
      ],
      axisName: { color: '#9ec9e4' }
    },
    series: [{
      type: 'radar',
      data: [{
        value: [
          d.env?.temperature || 0,
          d.env?.humidity || 0,
          d.env?.rainfall || 0,
          d.overview?.severity || 0,
          d.overview?.accuracy || 0
        ],
        areaStyle: { color: 'rgba(62,198,255,.25)' }
      }]
    }]
  }

  await renderProvinceMap(d)
}

watch(activeCity, (city) => {
  if (!data.value) return
  optBar.value = {
    ...optBar.value,
    series: [{
      type: 'bar',
      data: data.value.topRegions.map((i) => ({
        value: i.value,
        itemStyle: { color: city && i.name === city ? '#ffb454' : '#46e0a2' }
      }))
    }]
  }
})

function onResize() {
  mapChart.value?.resize()
}

onMounted(async () => {
  await load()
  window.addEventListener('resize', onResize)
})
watch(() => route.params.name, load)
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  mapChart.value?.dispose()
  mapChart.value = null
})
</script>

<style scoped lang="scss">
.banner {
  padding: 16px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  h2 { margin: 0; font-size: 22px; color: #7dffc3; }
  p { margin: 6px 0 0; color: #8eb8d4; font-size: 13px; }
}
.kpis {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}
.kpi { padding: 14px; }
.k { color: #7fa7c2; }
.v { margin-top: 6px; font-size: 24px; color: #9fe7ff; font-weight: 700; }
.layout {
  display: grid;
  grid-template-columns: 1fr 1.35fr 1fr;
  gap: 12px;
  min-height: calc(100vh - 250px);
}
.side {
  display: grid;
  gap: 12px;
  align-content: start;
}
.center {
  min-height: 620px;
  display: flex;
  flex-direction: column;
}
.province-map {
  flex: 1;
  min-height: 520px;
}
.city-tip {
  padding: 8px 14px 12px;
  color: #9fe7ff;
  font-size: 13px;
  border-top: 1px solid rgba(64, 196, 255, 0.2);
}
@media (max-width: 1200px) {
  .layout { grid-template-columns: 1fr; }
  .kpis { grid-template-columns: repeat(2, 1fr); }
  .province-map { min-height: 420px; }
}
</style>
