<template>
  <el-row :gutter="16">
    <el-col :span="10" :xs="24">
      <el-card>
        <template #header>机器学习预测 · 多类别茶叶病虫害识别</template>
        <el-alert
          type="info"
          :closable="false"
          show-icon
          style="margin-bottom: 12px"
          :title="`当前支持 ${catalog.total || 0} 类：病害 ${catalog.diseases.length} · 虫害 ${catalog.pests.length} · 其他 ${catalog.others.length}`"
        />
        <el-form label-width="110px">
          <el-form-item label="模型">
            <el-select v-model="params.model_type" style="width:100%">
              <el-option label="ResNet50" value="ResNet50" />
              <el-option label="EfficientNet-B0" value="EfficientNet-B0" />
              <el-option label="MobileNetV3" value="MobileNetV3" />
            </el-select>
          </el-form-item>
          <el-form-item label="学习率">
            <el-slider v-model="params.learning_rate" :min="0.00001" :max="0.01" :step="0.00001" show-input />
          </el-form-item>
          <el-form-item label="批次大小">
            <el-select v-model="params.batch_size" style="width:100%">
              <el-option v-for="b in [8,16,32,64]" :key="b" :label="String(b)" :value="b" />
            </el-select>
          </el-form-item>
          <el-form-item label="置信阈值">
            <el-slider v-model="params.threshold" :min="0.1" :max="0.95" :step="0.01" show-input />
          </el-form-item>
          <el-form-item label="Top-K">
            <el-input-number v-model="params.top_k" :min="3" :max="15" />
          </el-form-item>
          <el-form-item label="图像增强">
            <el-switch v-model="params.enhance" />
          </el-form-item>
          <el-form-item label="上传叶片图">
            <el-upload
              ref="uploadRef"
              drag
              :key="uploadKey"
              :auto-upload="false"
              :limit="1"
              accept="image/*"
              :on-change="onFile"
              :on-remove="onRemove"
              :on-exceed="onExceed"
              :file-list="fileList"
            >
              <div class="el-upload__text">拖拽或点击上传茶叶病虫害图像</div>
              <template #tip>
                <div class="el-upload__tip">
                  支持炭疽、饼病、叶蝉、尺蠖等；文件名含病虫害关键词可提升命中率
                </div>
              </template>
            </el-upload>
          </el-form-item>

          <el-descriptions v-if="fileMeta.name" :column="1" border size="small" class="meta-box" title="叶片图属性">
            <el-descriptions-item label="文件名">{{ fileMeta.name }}</el-descriptions-item>
            <el-descriptions-item label="类型">{{ fileMeta.type || '-' }}</el-descriptions-item>
            <el-descriptions-item label="大小">{{ fileMeta.sizeText }}</el-descriptions-item>
            <el-descriptions-item label="尺寸">
              {{ fileMeta.width && fileMeta.height ? `${fileMeta.width} × ${fileMeta.height}` : '读取中...' }}
            </el-descriptions-item>
            <el-descriptions-item label="修改时间">{{ fileMeta.lastModifiedText }}</el-descriptions-item>
          </el-descriptions>

          <el-button type="primary" :loading="loading" style="margin-top: 12px" @click="runPredict">
            重新识别
          </el-button>
        </el-form>
      </el-card>

      <el-card style="margin-top: 16px">
        <template #header>可识别病虫害目录</template>
        <div class="catalog-block">
          <div class="catalog-title">病害</div>
          <div class="tags">
            <el-tag v-for="n in catalog.diseases" :key="n" size="small" type="danger" effect="plain">{{ n }}</el-tag>
          </div>
          <div class="catalog-title">虫害</div>
          <div class="tags">
            <el-tag v-for="n in catalog.pests" :key="n" size="small" type="warning" effect="plain">{{ n }}</el-tag>
          </div>
          <div class="catalog-title">其他</div>
          <div class="tags">
            <el-tag v-for="n in catalog.others" :key="n" size="small" type="success" effect="plain">{{ n }}</el-tag>
          </div>
        </div>
      </el-card>
    </el-col>

    <el-col :span="14" :xs="24">
      <el-card>
        <template #header>
          <div class="result-head">
            <span>识别结果</span>
            <el-tag v-if="result" size="small" type="success">已覆盖 {{ result.catalog_size }} 类病虫害库</el-tag>
          </div>
        </template>
        <div v-if="preview" class="preview">
          <img :src="preview" alt="preview" />
        </div>
        <el-empty v-if="!result && !loading" description="上传图片后自动识别，尽量输出多种病虫害候选" />
        <div v-if="loading" class="loading-tip">正在对多类别茶叶病虫害模型进行推理...</div>
        <template v-if="result">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="文件">{{ result.filename }}</el-descriptions-item>
            <el-descriptions-item label="模型">{{ result.model_type }}</el-descriptions-item>
            <el-descriptions-item label="主识别结果">
              <el-tag :type="categoryTagType(result.category)">{{ result.prediction }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="类别">{{ result.category }}</el-descriptions-item>
            <el-descriptions-item label="置信度">{{ result.confidence }}%</el-descriptions-item>
            <el-descriptions-item label="图像尺寸">
              {{ result.image_width && result.image_height ? `${result.image_width}×${result.image_height}` : '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="建议" :span="2">{{ result.advice }}</el-descriptions-item>
          </el-descriptions>

          <div class="sub-title">Top-K 候选（含病害/虫害）</div>
          <el-table :data="result.topk" size="small" border>
            <el-table-column type="index" label="#" width="50" />
            <el-table-column prop="name" label="病虫害名称" />
            <el-table-column prop="category" label="类别" width="90">
              <template #default="{ row }">
                <el-tag size="small" :type="categoryTagType(row.category)">{{ row.category }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="confidence" label="置信度%" width="100" />
          </el-table>

          <el-row :gutter="12" style="margin-top: 12px">
            <el-col :span="12">
              <div class="sub-title">病害候选</div>
              <el-tag
                v-for="item in result.disease_candidates || []"
                :key="item.name"
                class="cand-tag"
                type="danger"
                effect="plain"
              >
                {{ item.name }} {{ item.confidence }}%
              </el-tag>
            </el-col>
            <el-col :span="12">
              <div class="sub-title">虫害候选</div>
              <el-tag
                v-for="item in result.pest_candidates || []"
                :key="item.name"
                class="cand-tag"
                type="warning"
                effect="plain"
              >
                {{ item.name }} {{ item.confidence }}%
              </el-tag>
            </el-col>
          </el-row>

          <div ref="elRef" class="chart"></div>
        </template>
      </el-card>

      <el-card style="margin-top: 16px">
        <template #header>最近识别记录</template>
        <el-table :data="logs" size="small" height="240">
          <el-table-column prop="created_at" label="时间" width="170" />
          <el-table-column prop="filename" label="文件" />
          <el-table-column prop="disease_type" label="结果" min-width="120" />
          <el-table-column prop="confidence" label="置信度" width="100" />
        </el-table>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getPredictCatalogApi, getPredictLogsApi, predictApi } from '@/api'
import { useChart } from '@/utils/echart'

const params = reactive({
  model_type: 'ResNet50',
  learning_rate: 0.001,
  batch_size: 32,
  threshold: 0.28,
  top_k: 8,
  enhance: true
})

const catalog = reactive({
  total: 0,
  diseases: [],
  pests: [],
  others: []
})

const uploadRef = ref(null)
const uploadKey = ref(0)
const fileList = ref([])
const file = ref(null)
const preview = ref('')
const loading = ref(false)
const result = ref(null)
const logs = ref([])
const option = ref(null)
const { elRef } = useChart(option)

const fileMeta = reactive({
  name: '',
  type: '',
  size: 0,
  sizeText: '',
  width: 0,
  height: 0,
  lastModifiedText: ''
})

let previewUrl = ''
let predictSeq = 0

function categoryTagType(category) {
  if (category === '病害') return 'danger'
  if (category === '虫害') return 'warning'
  if (category === '正常') return 'success'
  return 'info'
}

function formatSize(size) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`
  return `${(size / 1024 / 1024).toFixed(2)} MB`
}

function resetMeta() {
  Object.assign(fileMeta, {
    name: '', type: '', size: 0, sizeText: '', width: 0, height: 0, lastModifiedText: ''
  })
}

function clearPreview() {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl)
    previewUrl = ''
  }
  preview.value = ''
}

async function readImageSize(rawFile) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(rawFile)
    const img = new Image()
    img.onload = () => {
      const size = { width: img.naturalWidth, height: img.naturalHeight }
      URL.revokeObjectURL(url)
      resolve(size)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve({ width: 0, height: 0 })
    }
    img.src = url
  })
}

async function applyFile(rawFile) {
  if (!rawFile) return
  clearPreview()
  result.value = null
  option.value = null
  file.value = rawFile
  previewUrl = URL.createObjectURL(rawFile)
  preview.value = previewUrl
  fileList.value = [{ name: rawFile.name, raw: rawFile, status: 'ready', uid: Date.now() }]

  Object.assign(fileMeta, {
    name: rawFile.name,
    type: rawFile.type || pathExt(rawFile.name),
    size: rawFile.size,
    sizeText: formatSize(rawFile.size),
    width: 0,
    height: 0,
    lastModifiedText: rawFile.lastModified
      ? new Date(rawFile.lastModified).toLocaleString()
      : '-'
  })

  const size = await readImageSize(rawFile)
  if (file.value !== rawFile) return
  fileMeta.width = size.width
  fileMeta.height = size.height
  await runPredict()
}

function pathExt(name = '') {
  const i = name.lastIndexOf('.')
  return i >= 0 ? name.slice(i + 1).toUpperCase() : '-'
}

async function onFile(uploadFile, uploadFiles) {
  const raw = uploadFile.raw
  if (!raw) return
  const latest = uploadFiles[uploadFiles.length - 1]
  if (latest && latest.uid !== uploadFile.uid) return
  await applyFile(raw)
}

function onRemove() {
  file.value = null
  fileList.value = []
  clearPreview()
  resetMeta()
  result.value = null
  option.value = null
}

async function onExceed(files) {
  const raw = files?.[0]
  if (!raw) return
  uploadKey.value += 1
  await applyFile(raw)
}

async function runPredict() {
  if (!file.value) {
    ElMessage.warning('请先上传叶片图像')
    return
  }
  const currentFile = file.value
  const seq = ++predictSeq
  loading.value = true
  try {
    const fd = new FormData()
    fd.append('file', currentFile)
    Object.entries(params).forEach(([k, v]) => fd.append(k, v))
    fd.append('image_width', String(fileMeta.width || 0))
    fd.append('image_height', String(fileMeta.height || 0))
    const res = await predictApi(fd)
    if (seq !== predictSeq || file.value !== currentFile) return
    result.value = res.data
    option.value = {
      tooltip: { trigger: 'item' },
      legend: { type: 'scroll', bottom: 0, textStyle: { fontSize: 11 } },
      series: [{
        type: 'pie',
        radius: ['30%', '58%'],
        center: ['50%', '45%'],
        data: res.data.topk.map((i) => ({
          name: `${i.name}(${i.category})`,
          value: i.confidence
        })),
        label: { formatter: '{b}\n{c}%', fontSize: 11 },
        animationDuration: 600
      }]
    }
    loadLogs()
  } finally {
    if (seq === predictSeq) loading.value = false
  }
}

async function loadLogs() {
  const res = await getPredictLogsApi()
  logs.value = res.data
}

async function loadCatalog() {
  const res = await getPredictCatalogApi()
  catalog.total = res.data.total
  catalog.diseases = res.data.diseases
  catalog.pests = res.data.pests
  catalog.others = res.data.others
}

onMounted(() => {
  loadLogs()
  loadCatalog()
})
onBeforeUnmount(() => {
  clearPreview()
  predictSeq += 1
})
</script>

<style scoped>
.meta-box { margin-top: 8px; }
.result-head { display: flex; justify-content: space-between; align-items: center; }
.preview { margin-bottom: 12px; }
.preview img { max-width: 100%; max-height: 220px; border-radius: 8px; border: 1px solid #e5e7eb; }
.chart { height: 320px; margin-top: 12px; }
.loading-tip { color: #64748b; margin: 12px 0; }
.sub-title { margin: 14px 0 8px; font-weight: 600; color: #334155; }
.cand-tag { margin: 0 8px 8px 0; }
.catalog-block { max-height: 320px; overflow: auto; }
.catalog-title { margin: 8px 0 6px; font-size: 13px; color: #64748b; }
.tags { display: flex; flex-wrap: wrap; gap: 6px; }
</style>
