<template>
  <div class="theme-page">
    <el-row :gutter="16">
      <el-col :span="14" :xs="24">
        <el-card>
          <template #header>
            <div class="head">
              <span>系统样式设置</span>
              <div>
                <el-button @click="reset">恢复默认</el-button>
                <el-button type="primary" @click="save">保存并应用</el-button>
              </div>
            </div>
          </template>

          <el-form label-width="120px">
            <el-divider content-position="left">品牌与颜色</el-divider>
            <el-form-item label="主色（京东红）">
              <el-color-picker v-model="form.primaryColor" :show-alpha="false" />
              <el-input v-model="form.primaryColor" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="强调色">
              <el-color-picker v-model="form.accentColor" />
              <el-input v-model="form.accentColor" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="辅助强调色">
              <el-color-picker v-model="form.accentColor2" />
              <el-input v-model="form.accentColor2" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="大屏文字色">
              <el-color-picker v-model="form.textColor" />
              <el-input v-model="form.textColor" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="次要文字色">
              <el-color-picker v-model="form.mutedColor" />
              <el-input v-model="form.mutedColor" style="width: 160px; margin-left: 12px" />
            </el-form-item>

            <el-divider content-position="left">背景</el-divider>
            <el-form-item label="全局背景色">
              <el-color-picker v-model="form.pageBg" />
              <el-input v-model="form.pageBg" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="后台背景色">
              <el-color-picker v-model="form.adminBg" />
              <el-input v-model="form.adminBg" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="后台文字色">
              <el-color-picker v-model="form.adminText" />
              <el-input v-model="form.adminText" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="大屏背景色1">
              <el-color-picker v-model="form.screenBg1" />
              <el-input v-model="form.screenBg1" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="大屏背景色2">
              <el-color-picker v-model="form.screenBg2" />
              <el-input v-model="form.screenBg2" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="大屏背景色3">
              <el-color-picker v-model="form.screenBg3" />
              <el-input v-model="form.screenBg3" style="width: 160px; margin-left: 12px" />
            </el-form-item>
            <el-form-item label="面板背景">
              <el-input v-model="form.panelBg" placeholder="支持 rgba()" />
            </el-form-item>
            <el-form-item label="面板边框色">
              <el-input v-model="form.panelBorder" placeholder="支持 rgba()" />
            </el-form-item>
            <el-form-item label="登录页横幅图">
              <el-input v-model="form.loginBanner" placeholder="图片 URL" />
            </el-form-item>
            <el-form-item label="大屏背景图">
              <el-input v-model="form.screenBgImage" placeholder="可选，图片 URL" />
            </el-form-item>

            <el-divider content-position="left">字体与布局</el-divider>
            <el-form-item label="字体族">
              <el-select v-model="form.fontFamily" style="width: 100%" filterable allow-create>
                <el-option
                  v-for="f in fontOptions"
                  :key="f.value"
                  :label="f.label"
                  :value="f.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="正文字号">
              <el-slider v-model="form.fontSize" :min="12" :max="20" show-input />
            </el-form-item>
            <el-form-item label="标题字号">
              <el-slider v-model="form.titleFontSize" :min="16" :max="32" show-input />
            </el-form-item>
            <el-form-item label="圆角大小">
              <el-slider v-model="form.borderRadius" :min="0" :max="24" show-input />
            </el-form-item>
            <el-form-item label="紧凑模式">
              <el-switch v-model="form.compactMode" />
            </el-form-item>

            <el-divider content-position="left">预设主题</el-divider>
            <el-form-item label="一键切换">
              <el-space wrap>
                <el-button v-for="p in presets" :key="p.name" @click="applyPreset(p)">{{ p.name }}</el-button>
              </el-space>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <el-col :span="10" :xs="24">
        <el-card class="preview-card">
          <template #header>实时预览</template>
          <div class="preview-screen" :style="previewScreenStyle">
            <div class="preview-title">可视化大屏标题</div>
            <div class="preview-panel">
              <div class="preview-panel-title">面板样式</div>
              <div class="preview-body">强调色 / 边框 / 背景实时生效</div>
            </div>
            <el-button :style="{ background: form.primaryColor, borderColor: form.primaryColor, color: '#fff' }">
              主色按钮
            </el-button>
          </div>
          <div class="preview-admin" :style="{ background: form.adminBg, color: form.adminText, fontFamily: form.fontFamily }">
            <div class="admin-line">后台背景与文字预览</div>
            <div class="admin-line muted">字号 {{ form.fontSize }}px · 圆角 {{ form.borderRadius }}px</div>
          </div>
          <el-alert
            style="margin-top: 12px"
            type="info"
            :closable="false"
            title="样式会保存到本地浏览器，刷新后仍会生效；点击“保存并应用”立即更新全站。"
          />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { defaultTheme, useThemeStore } from '@/stores/theme'

const themeStore = useThemeStore()
const form = reactive({ ...themeStore.theme })

const fontOptions = [
  { label: '微软雅黑', value: '"Microsoft YaHei", "PingFang SC", sans-serif' },
  { label: '苹方 / 系统黑体', value: '"PingFang SC", "Hiragino Sans GB", sans-serif' },
  { label: '思源黑体', value: '"Noto Sans SC", "Source Han Sans SC", sans-serif' },
  { label: '宋体风格', value: '"SimSun", "Songti SC", serif' },
  { label: '等宽编程体', value: '"JetBrains Mono", Consolas, monospace' },
  { label: '圆润无衬线', value: '"Nunito", "Segoe UI", sans-serif' }
]

const presets = [
  {
    name: '科技青绿',
    value: {
      ...defaultTheme,
      primaryColor: '#0f766e',
      accentColor: '#46e0a2',
      accentColor2: '#3ec6ff'
    }
  },
  {
    name: '京东红色',
    value: {
      ...defaultTheme,
      primaryColor: '#e1251b',
      accentColor: '#ff6b3d',
      accentColor2: '#ffb454',
      screenBg1: '#1a0a0a',
      screenBg2: '#2a1010',
      screenBg3: '#3a1515'
    }
  },
  {
    name: '商务深蓝',
    value: {
      ...defaultTheme,
      primaryColor: '#1d4ed8',
      accentColor: '#60a5fa',
      accentColor2: '#38bdf8',
      screenBg1: '#020617',
      screenBg2: '#0f172a',
      screenBg3: '#1e293b'
    }
  },
  {
    name: '清新浅色',
    value: {
      ...defaultTheme,
      primaryColor: '#059669',
      accentColor: '#34d399',
      accentColor2: '#2dd4bf',
      pageBg: '#f0fdf4',
      adminBg: '#ffffff',
      adminText: '#14532d',
      textColor: '#064e3b',
      mutedColor: '#6b7280',
      panelBg: 'rgba(255,255,255,0.85)',
      panelBorder: 'rgba(16,185,129,0.35)',
      screenBg1: '#ecfdf5',
      screenBg2: '#d1fae5',
      screenBg3: '#a7f3d0'
    }
  }
]

const previewScreenStyle = computed(() => ({
  background: `linear-gradient(160deg, ${form.screenBg1}, ${form.screenBg2}, ${form.screenBg3})`,
  color: form.textColor,
  fontFamily: form.fontFamily,
  fontSize: form.fontSize + 'px',
  borderRadius: form.borderRadius + 'px'
}))

function applyPreset(p) {
  Object.assign(form, p.value)
  themeStore.update({ ...form })
  ElMessage.success(`已应用预设：${p.name}`)
}

function save() {
  themeStore.update({ ...form })
  ElMessage.success('样式已保存并应用到全站')
}

function reset() {
  Object.assign(form, defaultTheme)
  themeStore.reset()
  ElMessage.success('已恢复默认样式')
}
</script>

<style scoped lang="scss">
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.preview-card {
  position: sticky;
  top: 12px;
}
.preview-screen {
  padding: 16px;
  min-height: 220px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.preview-title {
  font-size: var(--theme-title-size, 22px);
  font-weight: 700;
  margin-bottom: 12px;
}
.preview-panel {
  border: 1px solid v-bind('form.panelBorder');
  background: v-bind('form.panelBg');
  border-radius: v-bind('form.borderRadius + "px"');
  margin-bottom: 12px;
  overflow: hidden;
}
.preview-panel-title {
  padding: 8px 12px;
  border-bottom: 1px solid v-bind('form.panelBorder');
  font-weight: 600;
}
.preview-body {
  padding: 12px;
  color: v-bind('form.mutedColor');
}
.preview-admin {
  margin-top: 12px;
  padding: 14px;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}
.admin-line {
  line-height: 1.8;
}
.admin-line.muted {
  opacity: 0.7;
  font-size: 13px;
}
</style>
