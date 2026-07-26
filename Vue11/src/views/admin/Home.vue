<template>
  <div class="home">
    <el-row :gutter="16">
      <el-col v-for="item in cards" :key="item.label" :span="4" :xs="12">
        <el-card shadow="hover" class="kpi">
          <div class="label">{{ item.label }}</div>
          <div class="value">{{ item.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="16" :xs="24">
        <el-card>
          <template #header>系统能力概览</template>
          <ul class="list">
            <li>实时监控训练 Loss / Accuracy，支持动态调整学习率与批次大小</li>
            <li>SQLite 数据存储，支持前端增删改查、导入导出与数据库连接配置</li>
            <li>角色权限：管理员 / 操作员 / 观察员，支持手机号登录</li>
            <li>四页可视化大屏：地图、二维图表、统计聚合、三维图谱</li>
            <li>点击地图省份可跳转地区专项可视化大屏</li>
            <li>机器学习预测支持手动调参与图片上传识别</li>
          </ul>
        </el-card>
      </el-col>
      <el-col :span="8" :xs="24">
        <el-card>
          <template #header>快捷入口</template>
          <div class="actions">
            <el-button type="primary" @click="$router.push('/screen/map')">返回可视化主页</el-button>
            <el-button @click="$router.push('/admin/training')">训练监控</el-button>
            <el-button @click="$router.push('/admin/predict')">图像识别</el-button>
            <el-button @click="$router.push('/admin/diseases')">数据管理</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { getOverviewApi } from '@/api'

const cards = ref([
  { label: '监测样本', value: '-' },
  { label: '数据记录', value: '-' },
  { label: '平均准确率', value: '-' },
  { label: '病害类型', value: '-' },
  { label: '覆盖省份', value: '-' }
])

onMounted(async () => {
  const res = await getOverviewApi()
  const d = res.data
  cards.value = [
    { label: '监测样本', value: d.totalSamples },
    { label: '数据记录', value: d.totalRecords },
    { label: '平均准确率', value: d.avgAccuracy + '%' },
    { label: '病害类型', value: d.diseaseTypes },
    { label: '覆盖省份', value: d.regions }
  ]
})
</script>

<style scoped>
.kpi { text-align: center; }
.label { color: #738396; font-size: 13px; }
.value { margin-top: 8px; font-size: 26px; font-weight: 700; color: #14532d; }
.list { margin: 0; padding-left: 18px; line-height: 2; color: #334155; }
.actions { display: grid; gap: 10px; }
</style>
