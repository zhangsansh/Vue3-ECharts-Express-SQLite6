import { defineStore } from 'pinia'

const STORAGE_KEY = 'tea-system-theme'

export const defaultTheme = {
  primaryColor: '#e1251b',
  accentColor: '#46e0a2',
  accentColor2: '#3ec6ff',
  textColor: '#d9f3ff',
  mutedColor: '#7fa7c2',
  adminBg: '#f3f6f9',
  adminText: '#203040',
  panelBg: 'rgba(8, 36, 58, 0.72)',
  panelBorder: 'rgba(64, 196, 255, 0.35)',
  screenBg1: '#06101a',
  screenBg2: '#0b1d30',
  screenBg3: '#082033',
  pageBg: '#0a1624',
  fontFamily: '"Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif',
  fontSize: 14,
  titleFontSize: 22,
  borderRadius: 10,
  loginBanner:
    'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=1600&q=80',
  screenBgImage: '',
  compactMode: false
}

function loadTheme() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaultTheme }
    return { ...defaultTheme, ...JSON.parse(raw) }
  } catch {
    return { ...defaultTheme }
  }
}

export function applyTheme(theme) {
  const root = document.documentElement
  root.style.setProperty('--theme-primary', theme.primaryColor)
  root.style.setProperty('--theme-accent', theme.accentColor)
  root.style.setProperty('--theme-accent-2', theme.accentColor2)
  root.style.setProperty('--theme-text', theme.textColor)
  root.style.setProperty('--theme-muted', theme.mutedColor)
  root.style.setProperty('--theme-admin-bg', theme.adminBg)
  root.style.setProperty('--theme-admin-text', theme.adminText)
  root.style.setProperty('--theme-panel', theme.panelBg)
  root.style.setProperty('--theme-border', theme.panelBorder)
  root.style.setProperty('--theme-screen-1', theme.screenBg1)
  root.style.setProperty('--theme-screen-2', theme.screenBg2)
  root.style.setProperty('--theme-screen-3', theme.screenBg3)
  root.style.setProperty('--theme-page-bg', theme.pageBg)
  root.style.setProperty('--theme-font', theme.fontFamily)
  root.style.setProperty('--theme-font-size', `${theme.fontSize}px`)
  root.style.setProperty('--theme-title-size', `${theme.titleFontSize}px`)
  root.style.setProperty('--theme-radius', `${theme.borderRadius}px`)
  root.style.setProperty('--theme-login-banner', `url(${theme.loginBanner})`)
  root.style.setProperty(
    '--theme-screen-image',
    theme.screenBgImage ? `url(${theme.screenBgImage})` : 'none'
  )
  root.style.setProperty('--tea-bg', theme.pageBg)
  root.style.setProperty('--tea-panel', theme.panelBg)
  root.style.setProperty('--tea-border', theme.panelBorder)
  root.style.setProperty('--tea-accent', theme.accentColor2)
  root.style.setProperty('--tea-accent-2', theme.accentColor)
  root.style.setProperty('--tea-text', theme.textColor)
  root.style.setProperty('--tea-muted', theme.mutedColor)
  root.style.setProperty('--admin-bg', theme.adminBg)
  document.body.style.fontFamily = theme.fontFamily
  document.body.style.fontSize = `${theme.fontSize}px`
  document.body.style.background = theme.pageBg
  document.body.classList.toggle('theme-compact', !!theme.compactMode)
}

export const useThemeStore = defineStore('theme', {
  state: () => ({
    theme: loadTheme()
  }),
  actions: {
    init() {
      applyTheme(this.theme)
    },
    update(partial) {
      this.theme = { ...this.theme, ...partial }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.theme))
      applyTheme(this.theme)
    },
    reset() {
      this.theme = { ...defaultTheme }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.theme))
      applyTheme(this.theme)
    }
  }
})
