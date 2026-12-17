// 主题 Pinia store：状态 + 缓存持久化 + 原生窗口背景/状态栏同步（防止小程序深色切换闪白）。
// H5 应用到 <html>；小程序与 App 由页面根节点承载 themeClass 并同步原生窗口底色。
export type ThemeName
  = | 'morning-mist'
    | 'deep-ocean'
    | 'amber-night'
    | 'dusk-blush'
    | 'obsidian-gold'
    | 'jade-paper'
    | 'violet-dawn'
    | 'azure-breeze'
    | 'citrus-cream'
    | 'rosewater'
    | 'coral-sand'
    | 'slate-paper'
    | 'pure-white'
    | 'midnight-mono'
    | 'aurora-glass'
    | 'terminal-grid'
    | 'candy-pop'
    | 'ink-landscape'
    | 'vermilion-palace'
    | 'jade-scroll'
    | 'neon-matrix'
    | 'quantum-violet'
    | 'arctic-circuit'
    | 'sapphire-orbit'
    | 'bagua-taoist'
    | 'paper-book'

export type ThemeKind = 'light' | 'heavy' | 'classic' | 'tech' | 'taoist'

export interface ThemeMetaItem {
  name: ThemeName
  label: string
  kind: ThemeKind
  bgColor: string
  isDark: boolean
}

export const themeList: readonly ThemeMetaItem[] = [
  { name: 'morning-mist', label: '晨雾青绿', kind: 'heavy', bgColor: '#f3f8f1', isDark: false },
  { name: 'deep-ocean', label: '深海蓝紫', kind: 'heavy', bgColor: '#071633', isDark: true },
  { name: 'amber-night', label: '琥珀暖夜', kind: 'heavy', bgColor: '#25100e', isDark: true },
  { name: 'dusk-blush', label: '暮樱粉雾', kind: 'heavy', bgColor: '#fff3f1', isDark: false },
  { name: 'obsidian-gold', label: '曜石黑金', kind: 'heavy', bgColor: '#090a0c', isDark: true },
  { name: 'jade-paper', label: '青玉纸感', kind: 'light', bgColor: '#f6fbf7', isDark: false },
  { name: 'violet-dawn', label: '紫罗兰晨曦', kind: 'light', bgColor: '#faf8ff', isDark: false },
  { name: 'azure-breeze', label: '蔚蓝微风', kind: 'light', bgColor: '#f5faff', isDark: false },
  { name: 'citrus-cream', label: '柑橘奶油', kind: 'light', bgColor: '#fffaf0', isDark: false },
  { name: 'rosewater', label: '玫瑰水色', kind: 'light', bgColor: '#fff7fa', isDark: false },
  { name: 'coral-sand', label: '珊瑚沙丘', kind: 'light', bgColor: '#fff8f2', isDark: false },
  { name: 'slate-paper', label: '岩灰纸张', kind: 'light', bgColor: '#f7f9fc', isDark: false },
  { name: 'pure-white', label: '纯白极简', kind: 'light', bgColor: '#f6f8fa', isDark: false },
  { name: 'midnight-mono', label: '黑夜单色', kind: 'light', bgColor: '#101617', isDark: true },
  { name: 'aurora-glass', label: '极光玻璃', kind: 'heavy', bgColor: '#061a28', isDark: true },
  { name: 'terminal-grid', label: '终端网格', kind: 'heavy', bgColor: '#07100c', isDark: true },
  { name: 'candy-pop', label: '糖果波普', kind: 'heavy', bgColor: '#fff3fc', isDark: false },
  { name: 'ink-landscape', label: '水墨山岚', kind: 'classic', bgColor: '#e8ece6', isDark: false },
  { name: 'vermilion-palace', label: '朱墙金阙', kind: 'classic', bgColor: '#230f0d', isDark: true },
  { name: 'jade-scroll', label: '青玉书卷', kind: 'classic', bgColor: '#dce8d9', isDark: false },
  { name: 'paper-book', label: '实体书页', kind: 'classic', bgColor: '#f4ecdc', isDark: false },
  { name: 'bagua-taoist', label: '太极八卦', kind: 'taoist', bgColor: '#e8e7e1', isDark: false },
  { name: 'neon-matrix', label: '霓虹矩阵', kind: 'tech', bgColor: '#070a19', isDark: true },
  { name: 'quantum-violet', label: '量子紫光', kind: 'tech', bgColor: '#130d2e', isDark: true },
  { name: 'arctic-circuit', label: '冰川电路', kind: 'tech', bgColor: '#061927', isDark: true },
  { name: 'sapphire-orbit', label: '深蓝星轨', kind: 'tech', bgColor: '#2368b8', isDark: true },
]

const STORAGE_KEY = 'jn-theme'
const FALLBACK_THEME: ThemeName = 'morning-mist'

function resolveDefaultTheme(): ThemeName {
  const configured = typeof __DEFAULT_THEME__ !== 'undefined' ? __DEFAULT_THEME__ : ''
  return themeList.some(item => item.name === configured)
    ? (configured as ThemeName)
    : FALLBACK_THEME
}

const DEFAULT_THEME: ThemeName = resolveDefaultTheme()

function getThemeMeta(name: ThemeName): ThemeMetaItem {
  return themeList.find(item => item.name === name) || themeList[0]
}

function getSavedTheme(): ThemeName {
  try {
    return (uni.getStorageSync(STORAGE_KEY) || DEFAULT_THEME) as ThemeName
  }
  catch {
    return DEFAULT_THEME
  }
}

function syncNativeWindow(theme: ThemeName) {
  const meta = getThemeMeta(theme)

  // #ifdef H5
  if (typeof document !== 'undefined') {
    const root = document.documentElement as unknown as HTMLElement & { style?: { backgroundColor?: string } }
    themeList.forEach((t) => {
      root.classList.remove(`jn-theme-${t.name}`)
    })
    root.classList.add(`jn-theme-${theme}`)
    if (root.style)
      root.style.backgroundColor = meta.bgColor
    const body = document.body as unknown as { style?: { backgroundColor?: string } } | null
    if (body?.style)
      body.style.backgroundColor = meta.bgColor
  }
  // #endif

  // #ifdef MP-WEIXIN
  try {
    uni.setBackgroundColor?.({
      backgroundColor: meta.bgColor,
      backgroundColorTop: meta.bgColor,
      backgroundColorBottom: meta.bgColor,
    })
  }
  catch {
    // 忽略非页面上下文调用异常
  }
  try {
    uni.setNavigationBarColor?.({
      frontColor: meta.isDark ? '#ffffff' : '#000000',
      backgroundColor: meta.bgColor,
      animation: { duration: 0, timingFunc: 'linear' },
    })
  }
  catch {
    // 忽略非页面上下文调用异常
  }
  // #endif
}

export const useThemeStore = defineStore('theme', () => {
  const currentTheme = ref<ThemeName>(getSavedTheme())
  const themeClass = computed(() => `jn-theme-${currentTheme.value}`)
  const currentThemeMeta = computed(() => getThemeMeta(currentTheme.value))

  watch(currentTheme, (theme) => {
    try {
      uni.setStorageSync(STORAGE_KEY, theme)
    }
    catch {
      // 忽略受限存储异常
    }
    syncNativeWindow(theme)
  })

  function setTheme(theme: ThemeName) {
    currentTheme.value = theme
  }

  function syncNativeChrome() {
    syncNativeWindow(currentTheme.value)
  }

  function initTheme() {
    syncNativeWindow(currentTheme.value)
  }

  return {
    currentTheme,
    themeClass,
    currentThemeMeta,
    setTheme,
    syncNativeChrome,
    initTheme,
  }
})
