<template>
  <el-container class="admin-layout">
    <el-aside width="230px" class="aside">
      <div class="logo">茶叶病害识别系统</div>
      <el-menu :default-active="route.path" router background-color="#0f2438" text-color="#cfe7f8" active-text-color="#46e0a2">
        <el-menu-item index="/screen/map"><el-icon><Monitor /></el-icon><span>可视化大屏（主页）</span></el-menu-item>
        <el-menu-item index="/admin/home"><el-icon><Odometer /></el-icon><span>系统概览</span></el-menu-item>
        <el-menu-item index="/admin/diseases"><el-icon><Document /></el-icon><span>病害数据管理</span></el-menu-item>
        <el-menu-item v-if="store.isAdmin" index="/admin/users"><el-icon><User /></el-icon><span>用户管理</span></el-menu-item>
        <el-menu-item v-if="store.isAdmin" index="/admin/db"><el-icon><Coin /></el-icon><span>数据库连接</span></el-menu-item>
        <el-menu-item index="/admin/training"><el-icon><Cpu /></el-icon><span>训练监控调参</span></el-menu-item>
        <el-menu-item index="/admin/predict"><el-icon><Camera /></el-icon><span>图像识别预测</span></el-menu-item>
        <el-menu-item index="/admin/theme"><el-icon><Brush /></el-icon><span>系统样式设置</span></el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <div>{{ route.meta.title || '管理后台' }}</div>
        <div class="right">
          <el-tag size="small">{{ roleLabel }}</el-tag>
          <span>{{ store.user?.real_name || store.user?.username }}</span>
          <el-button link type="danger" @click="logout">退出</el-button>
        </div>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const store = useUserStore()

const roleLabel = computed(() => ({
  admin: '管理员',
  operator: '操作员',
  viewer: '观察员',
  user: '普通用户'
}[store.role] || store.role))

function logout() {
  store.logout()
  router.push('/login')
}
</script>

<style scoped lang="scss">
.admin-layout { min-height: 100vh; background: var(--admin-bg); color: var(--theme-admin-text, #203040); font-family: var(--theme-font); }
.aside { background: #0f2438; }
.logo {
  height: 60px; display: grid; place-items: center;
  color: var(--theme-accent, #9fe7c4); font-weight: 700; border-bottom: 1px solid rgba(255,255,255,.08);
}
.header {
  display: flex; justify-content: space-between; align-items: center;
  background: #fff; border-bottom: 1px solid #e6eef5;
}
.right { display: flex; align-items: center; gap: 12px; }
.main { padding: 16px; }
</style>
