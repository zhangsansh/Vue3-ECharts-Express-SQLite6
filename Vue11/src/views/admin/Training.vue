<template>
  <div class="training">
    <el-row :gutter="16">
      <el-col :span="8" :xs="24">
        <el-card>
          <template #header>启动训练 / 动态调参</template>
          <el-form label-width="100px">
            <el-form-item label="任务名称"><el-input v-model="createForm.name" /></el-form-item>
            <el-form-item label="模型">
              <el-select v-model="createForm.model_type" style="width:100%">
                <el-option label="ResNet50" value="ResNet50" />
                <el-option label="EfficientNet-B0" value="EfficientNet-B0" />
                <el-option label="MobileNetV3" value="MobileNetV3" />
                <el-option label="VisionTransformer" value="ViT" />
              </el-select>
            </el-form-item>
            <el-form-item label="学习率">
              <el-slider v-model="createForm.learning_rate" :min="0.00001" :max="0.01" :step="0.00001" show-input />
            </el-form-item>
            <el-form-item label="批次大小">
              <el-select v-model="createForm.batch_size" style="width:100%">
                <el-option v-for="b in [8,16,32,64,128]" :key="b" :label="b" :value="b" />
              </el-select>
            </el-form-item>
            <el-form-item label="Epochs">
              <el-input-number v-model="createForm.epochs" :min="5" :max="100" style="width:100%" />
            </el-form-item>
            <el-button type="primary" :disabled="!store.canEdit" @click="startTrain">启动训练</el-button>
          </el-form>

          <el-divider />
          <el-form label-width="100px">
            <el-form-item label="当前任务">
              <el-select v-model="activeId" style="width:100%" @change="loadMetrics">
                <el-option v-for="s in sessions" :key="s.id" :label="`#${s.id} ${s.name} (${s.status})`" :value="s.id" />
              </el-select>
            </el-form-item>
            <el-form-item label="动态学习率">
              <el-slider v-model="tune.learning_rate" :min="0.00001" :max="0.01" :step="0.00001" show-input />
            </el-form-item>
            <el-form-item label="动态Batch">
              <el-select v-model="tune.batch_size" style="width:100%">
                <el-option v-for="b in [8,16,32,64,128]" :key="b" :label="b" :value="b" />
              </el-select>
            </el-form-item>
            <el-button type="warning" :disabled="!store.canEdit" @click="applyTune">应用调参</el-button>
            <el-button type="danger" :disabled="!store.canEdit" @click="stopTrain">停止训练</el-button>
          </el-form>
        </el-card>
      </el-col>

      <el-col :span="16" :xs="24">
        <el-card>
          <template #header>
            <div class="head">
              <span>实时训练指标监控</span>
              <el-tag v-if="session">{{ session.status }} · epoch {{ session.current_epoch }}/{{ session.epochs }}</el-tag>
            </div>
          </template>
          <div class="metrics">
            <div>Train Loss: <b>{{ session?.train_loss ?? '-' }}</b></div>
            <div>Val Loss: <b>{{ session?.val_loss ?? '-' }}</b></div>
            <div>Train Acc: <b>{{ pct(session?.train_acc) }}</b></div>
            <div>Val Acc: <b>{{ pct(session?.val_acc) }}</b></div>
            <div>Best Acc: <b>{{ pct(session?.best_acc) }}</b></div>
            <div>LR: <b>{{ session?.learning_rate ?? '-' }}</b></div>
            <div>Batch: <b>{{ session?.batch_size ?? '-' }}</b></div>
          </div>
          <div ref="elRef" class="chart"></div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  createSessionApi, getSessionMetricsApi, getSessionsApi, stopSessionApi, updateSessionParamsApi
} from '@/api'
import { useChart } from '@/utils/echart'
import { useUserStore } from '@/stores/user'

const store = useUserStore()
const sessions = ref([])
const activeId = ref(null)
const session = ref(null)
const option = ref(null)
const { elRef } = useChart(option)
let timer

const createForm = reactive({
  name: '茶叶病害深度模型训练',
  model_type: 'ResNet50',
  learning_rate: 0.001,
  batch_size: 32,
  epochs: 30
})
const tune = reactive({ learning_rate: 0.001, batch_size: 32 })

function pct(v) {
  if (v == null) return '-'
  return (Number(v) * 100).toFixed(2) + '%'
}

async function loadSessions() {
  const res = await getSessionsApi()
  sessions.value = res.data
  if (!activeId.value && sessions.value.length) {
    activeId.value = sessions.value[0].id
  }
  if (activeId.value) await loadMetrics()
}

async function loadMetrics() {
  if (!activeId.value) return
  const res = await getSessionMetricsApi(activeId.value)
  session.value = res.data.session
  tune.learning_rate = session.value.learning_rate
  tune.batch_size = session.value.batch_size
  const metrics = res.data.metrics
  option.value = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { data: ['Train Loss', 'Val Loss', 'Train Acc', 'Val Acc'] },
    grid: { left: 50, right: 50, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: metrics.map((m) => m.epoch) },
    yAxis: [
      { type: 'value', name: 'Loss' },
      { type: 'value', name: 'Acc', min: 0, max: 1 }
    ],
    series: [
      { name: 'Train Loss', type: 'line', smooth: true, data: metrics.map((m) => m.train_loss) },
      { name: 'Val Loss', type: 'line', smooth: true, data: metrics.map((m) => m.val_loss) },
      { name: 'Train Acc', type: 'line', smooth: true, yAxisIndex: 1, data: metrics.map((m) => m.train_acc) },
      { name: 'Val Acc', type: 'line', smooth: true, yAxisIndex: 1, data: metrics.map((m) => m.val_acc) }
    ]
  }
}

async function startTrain() {
  const res = await createSessionApi(createForm)
  ElMessage.success('训练已启动')
  activeId.value = res.data.id
  await loadSessions()
}

async function applyTune() {
  if (!activeId.value) return
  await updateSessionParamsApi(activeId.value, tune)
  ElMessage.success('已动态更新学习率与批次大小')
  loadMetrics()
}

async function stopTrain() {
  if (!activeId.value) return
  await stopSessionApi(activeId.value)
  ElMessage.success('训练已停止')
  loadSessions()
}

onMounted(() => {
  loadSessions()
  timer = setInterval(loadSessions, 1500)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; }
.metrics {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 12px;
  color: #334155; font-size: 13px;
}
.chart { height: 420px; }
@media (max-width: 900px) {
  .metrics { grid-template-columns: repeat(2, 1fr); }
}
</style>
