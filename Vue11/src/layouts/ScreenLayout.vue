<template>
  <div class="screen-page">
    <header class="top">
      <div class="title">基于深度学习的茶叶叶部病害图像识别 · 数据可视化大屏</div>
      <nav class="nav">
        <router-link v-for="item in menus" :key="item.path" :to="item.path" class="nav-item" :class="{ active: route.path.startsWith(item.path) }">
          {{ item.label }}
        </router-link>
        <router-link to="/admin/diseases" class="nav-item back">管理后台</router-link>
      </nav>
      <div class="clock">{{ now }}</div>
    </header>
    <main class="body">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'

const route = useRoute()
const now = ref(dayjs().format('YYYY-MM-DD HH:mm:ss'))
let timer
const menus = [
  { path: '/screen/map', label: '地图总览' },
  { path: '/screen/charts', label: '图表分析' },
  { path: '/screen/advanced', label: '统计聚合' },
  { path: '/screen/gl', label: '三维图谱' }
]

onMounted(() => {
  timer = setInterval(() => {
    now.value = dayjs().format('YYYY-MM-DD HH:mm:ss')
  }, 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped lang="scss">
.top {
  height: 72px;
  display: grid;
  grid-template-columns: 1fr auto 220px;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid rgba(64, 196, 255, 0.25);
  background: linear-gradient(180deg, rgba(20, 70, 110, 0.35), transparent);
}
.title {
  font-size: var(--theme-title-size, 22px);
  font-weight: 700;
  letter-spacing: 2px;
  background: linear-gradient(90deg, var(--theme-accent-2), var(--theme-accent));
  -webkit-background-clip: text;
  color: transparent;
}
.nav { display: flex; gap: 10px; }
.nav-item {
  padding: 8px 14px;
  border: 1px solid rgba(64, 196, 255, 0.3);
  border-radius: 999px;
  color: #9ec9e4;
  font-size: 13px;
}
.nav-item.active, .nav-item:hover {
  color: #fff;
  border-color: #46e0a2;
  background: rgba(70, 224, 162, 0.15);
}
.nav-item.back { border-color: rgba(255,180,80,.4); color: #ffd29a; }
.clock { text-align: right; color: #8eb8d4; font-variant-numeric: tabular-nums; }
.body { padding: 14px; min-height: calc(100vh - 72px); }
@media (max-width: 1100px) {
  .top { grid-template-columns: 1fr; gap: 8px; height: auto; padding: 12px; }
  .title { font-size: 16px; }
  .nav { flex-wrap: wrap; }
  .clock { text-align: left; }
}
</style>
