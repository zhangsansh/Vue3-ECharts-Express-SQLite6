import { Router } from 'express'
import { getDb } from '../db/index.js'
import { authRequired } from '../middleware/auth.js'

const router = Router()
router.use(authRequired)

router.get('/overview', (req, res) => {
  const db = getDb()
  const totalSamples = db.prepare('SELECT SUM(sample_count) as v FROM disease_records').get().v || 0
  const totalRecords = db.prepare('SELECT COUNT(*) as v FROM disease_records').get().v
  const avgAccuracy = db.prepare('SELECT AVG(accuracy) as v FROM disease_records').get().v || 0
  const diseaseTypes = db.prepare('SELECT COUNT(DISTINCT disease_type) as v FROM disease_records').get().v
  const regions = db.prepare('SELECT COUNT(DISTINCT province) as v FROM disease_records').get().v
  res.json({
    code: 0,
    data: {
      totalSamples,
      totalRecords,
      avgAccuracy: Number(avgAccuracy.toFixed(2)),
      diseaseTypes,
      regions
    }
  })
})

router.get('/map', (req, res) => {
  const db = getDb()
  const stats = db.prepare('SELECT * FROM region_stats ORDER BY disease_count DESC').all()
  const byProvince = db.prepare(`
    SELECT province as name,
      COUNT(*) as value,
      ROUND(AVG(severity), 2) as severity,
      ROUND(AVG(accuracy), 2) as accuracy,
      SUM(sample_count) as samples
    FROM disease_records
    WHERE province IS NOT NULL AND province != ''
    GROUP BY province
  `).all()
  res.json({ code: 0, data: { stats, byProvince } })
})

const PROVINCE_CODES = {
  北京市: '110000', 天津市: '120000', 河北省: '130000', 山西省: '140000', 内蒙古自治区: '150000',
  辽宁省: '210000', 吉林省: '220000', 黑龙江省: '230000', 上海市: '310000', 江苏省: '320000',
  浙江省: '330000', 安徽省: '340000', 福建省: '350000', 江西省: '360000', 山东省: '370000',
  河南省: '410000', 湖北省: '420000', 湖南省: '430000', 广东省: '440000', 广西壮族自治区: '450000',
  海南省: '460000', 重庆市: '500000', 四川省: '510000', 贵州省: '520000', 云南省: '530000',
  西藏自治区: '540000', 陕西省: '610000', 甘肃省: '620000', 青海省: '630000', 宁夏回族自治区: '640000',
  新疆维吾尔自治区: '650000', 台湾省: '710000', 香港特别行政区: '810000', 澳门特别行政区: '820000'
}

function resolveProvinceName(input, db) {
  if (PROVINCE_CODES[input]) return input
  const all = Object.keys(PROVINCE_CODES)
  const hit = all.find((p) => p.includes(input) || input.includes(p.replace(/(省|市|自治区|特别行政区|壮族|回族|维吾尔)/g, '')))
  if (hit) return hit
  const row = db.prepare(`
    SELECT province FROM disease_records
    WHERE province LIKE ? OR region = ?
    LIMIT 1
  `).get(`%${input}%`, input)
  return row?.province || input
}

router.get('/region/:name', (req, res) => {
  const rawName = decodeURIComponent(req.params.name)
  const db = getDb()
  const name = resolveProvinceName(rawName, db)
  const provinceCode = PROVINCE_CODES[name] || null

  const overview = db.prepare(`
    SELECT COUNT(*) as records,
      COALESCE(SUM(sample_count), 0) as samples,
      ROUND(COALESCE(AVG(severity), 0), 2) as severity,
      ROUND(COALESCE(AVG(accuracy), 0), 2) as accuracy
    FROM disease_records
    WHERE province = ? OR region = ?
  `).get(name, name)

  const diseasePie = db.prepare(`
    SELECT disease_type as name, COUNT(*) as value
    FROM disease_records WHERE province = ? OR region = ?
    GROUP BY disease_type
  `).all(name, name)

  const monthly = db.prepare(`
    SELECT year, month, ROUND(AVG(severity), 2) as severity, SUM(sample_count) as samples, ROUND(AVG(accuracy), 2) as accuracy
    FROM disease_records WHERE province = ? OR region = ?
    GROUP BY year, month ORDER BY year, month
  `).all(name, name)

  const env = db.prepare(`
    SELECT ROUND(AVG(temperature), 1) as temperature,
      ROUND(AVG(humidity), 1) as humidity,
      ROUND(AVG(rainfall), 1) as rainfall
    FROM disease_records WHERE province = ? OR region = ?
  `).get(name, name)

  const topRegions = db.prepare(`
    SELECT region as name, COUNT(*) as value,
      ROUND(AVG(severity), 2) as severity,
      ROUND(AVG(accuracy), 2) as accuracy,
      SUM(sample_count) as samples
    FROM disease_records WHERE province = ? OR region = ?
    GROUP BY region ORDER BY value DESC LIMIT 20
  `).all(name, name)

  const cityMap = topRegions.map((i) => ({
    name: i.name,
    value: i.value,
    severity: i.severity,
    accuracy: i.accuracy,
    samples: i.samples
  }))

  res.json({
    code: 0,
    data: {
      name,
      provinceCode,
      overview,
      diseasePie,
      monthly,
      env,
      topRegions,
      cityMap
    }
  })
})

router.get('/charts', (req, res) => {
  const db = getDb()
  const stacked = db.prepare(`
    SELECT year, disease_type, SUM(sample_count) as samples
    FROM disease_records GROUP BY year, disease_type ORDER BY year
  `).all()

  const barBg = db.prepare(`
    SELECT province as name, ROUND(AVG(accuracy), 2) as value
    FROM disease_records GROUP BY province ORDER BY value DESC
  `).all()

  const rotateBar = db.prepare(`
    SELECT region as name, ROUND(AVG(severity), 2) as value
    FROM disease_records GROUP BY region ORDER BY value DESC LIMIT 15
  `).all()

  const nestRing = db.prepare(`
    SELECT disease_type as name, COUNT(*) as value FROM disease_records GROUP BY disease_type
  `).all()

  const pieTexture = db.prepare(`
    SELECT province as name, SUM(sample_count) as value
    FROM disease_records GROUP BY province ORDER BY value DESC LIMIT 8
  `).all()

  const scatter = []
  for (let i = 0; i < 80; i++) {
    scatter.push([
      Number((10 + Math.random() * 25).toFixed(1)),
      Number((30 + Math.random() * 60).toFixed(1)),
      Number((Math.random() * 100).toFixed(1))
    ])
  }

  const regression = Array.from({ length: 40 }, (_, i) => {
    const x = i + 1
    const y = 20 + 1.8 * x + (Math.random() - 0.5) * 12
    return [x, Number(y.toFixed(2))]
  })

  const heatmap = []
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 24; j++) {
      heatmap.push([j, i, Math.floor(Math.random() * 100)])
    }
  }

  const calendar = []
  const start = new Date('2025-01-01').getTime()
  for (let i = 0; i < 365; i++) {
    const d = new Date(start + i * 86400000)
    const key = d.toISOString().slice(0, 10)
    calendar.push([key, Math.floor(Math.random() * 100)])
  }

  const boxplotSource = Array.from({ length: 6 }, () =>
    Array.from({ length: 20 }, () => Number((Math.random() * 100).toFixed(2)))
  )

  const aqiRadar = [
    { name: '病害严重度', value: 72 },
    { name: '湿度压力', value: 68 },
    { name: '温度适宜度', value: 81 },
    { name: '识别准确率', value: 91 },
    { name: '样本覆盖', value: 76 },
    { name: '传播风险', value: 64 }
  ]

  const aggregation = db.prepare(`
    SELECT year as name, SUM(sample_count) as samples, ROUND(AVG(accuracy), 2) as accuracy
    FROM disease_records GROUP BY year ORDER BY year
  `).all()

  res.json({
    code: 0,
    data: {
      stacked,
      barBg,
      rotateBar,
      nestRing,
      pieTexture,
      scatter,
      regression,
      heatmap,
      calendar,
      boxplotSource,
      aqiRadar,
      aggregation
    }
  })
})

router.get('/gl', (req, res) => {
  // 全球主要茶叶产区监测点（经度, 纬度, 病害样本强度）
  const teaOrigins = [
    [120.15, 30.27, 28], [119.3, 26.08, 32], [102.71, 25.04, 36], [104.06, 30.67, 24],
    [117.28, 31.86, 22], [112.98, 28.21, 20], [114.3, 30.58, 18], [115.86, 28.68, 21],
    [106.63, 26.65, 19], [113.26, 23.13, 16], [108.37, 22.82, 23], [106.55, 29.56, 17],
    [80.27, 13.08, 14], [90.41, 23.81, 18], [85.32, 27.72, 12], [100.99, 18.79, 15],
    [139.69, 35.68, 10], [127.02, 37.56, 9], [103.82, 1.35, 11], [106.63, -6.2, 13]
  ].map(([lng, lat, value]) => ({ value: [lng, lat, value] }))

  const scatter3d = Array.from({ length: 120 }, () => {
    const severity = Math.random() * 100
    const humidity = 40 + Math.random() * 55
    const accuracy = 70 + Math.random() * 28
    return {
      value: [
        Number(severity.toFixed(2)),
        Number(humidity.toFixed(2)),
        Number(accuracy.toFixed(2))
      ]
    }
  })

  const buildings = Array.from({ length: 40 }, (_, i) => ({
    name: `茶园监测站-${i + 1}`,
    value: [
      Number((-20 + Math.random() * 40).toFixed(2)),
      Number((-20 + Math.random() * 40).toFixed(2)),
      Number((5 + Math.random() * 40).toFixed(2))
    ]
  }))

  const flights = [
    { coords: [[120.15, 30.27], [119.3, 26.08]], from: '杭州', to: '福州', name: '茶饼病样本协同' },
    { coords: [[102.71, 25.04], [104.06, 30.67]], from: '昆明', to: '成都', name: '炭疽病联防调度' },
    { coords: [[117.28, 31.86], [112.98, 28.21]], from: '合肥', to: '长沙', name: '白星病预警共享' },
    { coords: [[114.3, 30.58], [115.86, 28.68]], from: '武汉', to: '南昌', name: '云纹叶枯复核' },
    { coords: [[106.63, 26.65], [113.26, 23.13]], from: '贵阳', to: '广州', name: '轮斑病模型同步' },
    { coords: [[108.37, 22.82], [106.55, 29.56]], from: '南宁', to: '重庆', name: '健康叶片对比集' },
    { coords: [[120.15, 30.27], [102.71, 25.04]], from: '杭州', to: '昆明', name: '跨区识别校准' },
    { coords: [[119.3, 26.08], [104.06, 30.67]], from: '福州', to: '成都', name: '深度模型迁移' },
    { coords: [[112.98, 28.21], [106.55, 29.56]], from: '长沙', to: '重庆', name: '病害知识回流' },
    { coords: [[115.86, 28.68], [108.37, 22.82]], from: '南昌', to: '南宁', name: '样本标注协作' }
  ]

  const diseaseNames = ['茶饼病', '炭疽病', '白星病', '云纹叶枯病', '茶轮斑病', '健康叶片']
  const regionNames = ['浙茶', '闽茶', '滇茶', '川茶', '徽茶', '湘茶', '鄂茶', '赣茶', '黔茶', '粤茶', '桂茶', '渝茶']
  const modelNames = ['ResNet50', 'EfficientNet', 'MobileNet', 'ViT', 'YOLO-Leaf']
  const featureNames = ['色斑纹理', '叶缘破损', '病斑密度', '湿度响应', '温度敏感', '光谱反射']
  const controlNames = ['药剂防控', '修剪清园', '温湿度调控', '隔离移栽', '模型复训']
  const allNames = [
    ...diseaseNames.map((n) => ({ name: n, category: 0 })),
    ...regionNames.map((n) => ({ name: n, category: 1 })),
    ...modelNames.map((n) => ({ name: n, category: 2 })),
    ...featureNames.map((n) => ({ name: n, category: 3 })),
    ...controlNames.map((n) => ({ name: n, category: 4 }))
  ]
  while (allNames.length < 60) {
    allNames.push({ name: `样本簇-${allNames.length}`, category: allNames.length % 5 })
  }
  const graphNodes = allNames.slice(0, 60).map((item, i) => ({
    id: String(i),
    name: item.name,
    symbolSize: 10 + Math.random() * 18,
    value: Math.floor(40 + Math.random() * 60),
    category: item.category
  }))
  const graphLinks = Array.from({ length: 90 }, () => {
    const s = Math.floor(Math.random() * 60)
    let t = Math.floor(Math.random() * 60)
    if (t === s) t = (t + 1) % 60
    return { source: String(s), target: String(t) }
  })

  const teaGraphNames = [
    '茶饼病', '炭疽病', '白星病', '云纹叶枯', '茶轮斑', '健康叶',
    '杭州', '福州', '昆明', '成都', '黄山', '恩施',
    'ResNet', 'EfficientNet', 'MobileNet', '色斑特征', '湿度因子',
    '药剂防控', '清园修剪', '模型复训'
  ]
  const cartesianGraph = {
    nodes: teaGraphNames.map((name, i) => ({
      name,
      value: [10 + (i % 5) * 18 + Math.random() * 8, 10 + Math.floor(i / 5) * 20 + Math.random() * 8],
      symbolSize: 18 + Math.random() * 22,
      category: i < 6 ? 0 : i < 12 ? 1 : i < 15 ? 2 : i < 17 ? 3 : 4
    })),
    links: [
      { source: 0, target: 6 }, { source: 0, target: 7 }, { source: 1, target: 8 }, { source: 1, target: 9 },
      { source: 2, target: 10 }, { source: 3, target: 11 }, { source: 4, target: 6 }, { source: 5, target: 8 },
      { source: 0, target: 12 }, { source: 1, target: 13 }, { source: 2, target: 14 }, { source: 12, target: 15 },
      { source: 13, target: 16 }, { source: 0, target: 17 }, { source: 1, target: 18 }, { source: 12, target: 19 },
      { source: 6, target: 8 }, { source: 7, target: 9 }, { source: 10, target: 11 }, { source: 15, target: 16 },
      { source: 17, target: 18 }, { source: 3, target: 12 }, { source: 4, target: 13 }, { source: 5, target: 19 }
    ]
  }

  res.json({
    code: 0,
    data: {
      worldPopulation: teaOrigins,
      teaOrigins,
      scatter3d,
      buildings,
      flights,
      graphNodes,
      graphLinks,
      cartesianGraph
    }
  })
})

export default router
