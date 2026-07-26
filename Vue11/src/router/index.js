import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  { path: '/', redirect: '/screen/map' },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { public: true }
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    redirect: '/admin/home',
    children: [
      { path: 'home', name: 'AdminHome', component: () => import('@/views/admin/Home.vue'), meta: { title: '系统概览' } },
      { path: 'users', name: 'Users', component: () => import('@/views/admin/Users.vue'), meta: { title: '用户管理', roles: ['admin'] } },
      { path: 'diseases', name: 'Diseases', component: () => import('@/views/admin/Diseases.vue'), meta: { title: '病害数据' } },
      { path: 'db', name: 'DbSettings', component: () => import('@/views/admin/DbSettings.vue'), meta: { title: '数据库设置', roles: ['admin'] } },
      { path: 'training', name: 'Training', component: () => import('@/views/admin/Training.vue'), meta: { title: '训练监控' } },
      { path: 'predict', name: 'Predict', component: () => import('@/views/admin/Predict.vue'), meta: { title: '病害识别预测' } },
      { path: 'theme', name: 'ThemeSettings', component: () => import('@/views/admin/ThemeSettings.vue'), meta: { title: '系统样式设置' } }
    ]
  },
  {
    path: '/screen',
    component: () => import('@/layouts/ScreenLayout.vue'),
    children: [
      { path: '', redirect: '/screen/map' },
      { path: 'map', name: 'ScreenMap', component: () => import('@/views/screen/PageMap.vue'), meta: { title: '全国监测地图' } },
      { path: 'charts', name: 'ScreenCharts', component: () => import('@/views/screen/PageCharts.vue'), meta: { title: '指标分析大屏' } },
      { path: 'advanced', name: 'ScreenAdvanced', component: () => import('@/views/screen/PageAdvanced.vue'), meta: { title: '统计与聚合大屏' } },
      { path: 'gl', name: 'ScreenGL', component: () => import('@/views/screen/PageGL.vue'), meta: { title: '三维与图谱大屏' } },
      { path: 'region/:name', name: 'RegionScreen', component: () => import('@/views/screen/RegionScreen.vue'), meta: { title: '地区专项大屏' } }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, _from, next) => {
  const store = useUserStore()
  if (to.path === '/login' && store.isLogin) {
    return next('/screen/map')
  }
  if (to.meta.public) return next()
  if (!store.isLogin) return next('/login')
  if (to.meta.roles && !to.meta.roles.includes(store.role)) {
    return next('/screen/map')
  }
  next()
})

export default router
