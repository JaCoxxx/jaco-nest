import type { MessageContext, MessageFunction } from 'vue-i18n'
import { createI18n } from 'vue-i18n'
import enUS from './locales/en-US'
import zhCN from './locales/zh-CN'

export type AppLocale = 'zh-CN' | 'en-US'

export const SUPPORTED_LOCALES: ReadonlyArray<{ code: AppLocale, label: string, shortLabel: string }> = [
  { code: 'zh-CN', label: '简体中文', shortLabel: '中文' },
  { code: 'en-US', label: 'English', shortLabel: 'EN' },
]

const STORAGE_KEY = 'jn-locale'

function normalizeLocale(raw?: string | null): AppLocale {
  if (!raw)
    return 'zh-CN'
  return raw.toLowerCase().startsWith('en') ? 'en-US' : 'zh-CN'
}

export function getSavedLocale(): AppLocale {
  try {
    const cached = uni.getStorageSync(STORAGE_KEY)
    if (cached === 'zh-CN' || cached === 'en-US')
      return cached
  }
  catch {
    // 忽略测试环境或无 storage 时的异常
  }

  try {
    if (typeof uni.getLocale === 'function')
      return normalizeLocale(uni.getLocale())
  }
  catch {
    // 忽略不支持 getLocale 的环境
  }

  return 'zh-CN'
}

function createInterpolator(template: string): MessageFunction<string> {
  return (ctx: MessageContext) => {
    return template.replace(/\{(\w+)\}/g, (_, key: string) => {
      const value = ctx.named(key)
      return value === undefined || value === null ? '' : String(value)
    })
  }
}

interface CompiledMessageTree {
  [key: string]: string | MessageFunction<string> | CompiledMessageTree
}

// 将含 {param} 占位符的文案预先转换为纯函数，使 vue-i18n runtime 版在微信小程序与 H5
// 均无需运行时编译器（也不依赖 eval/new Function），确保所有插值参数准确渲染。
function compileMessages(node: Record<string, unknown>): CompiledMessageTree {
  const result: CompiledMessageTree = {}
  for (const [key, value] of Object.entries(node)) {
    if (typeof value === 'string') {
      result[key] = value.includes('{') ? createInterpolator(value) : value
    }
    else if (value && typeof value === 'object') {
      result[key] = compileMessages(value as Record<string, unknown>)
    }
  }
  return result
}

export const i18n = createI18n({
  legacy: false,
  locale: getSavedLocale(),
  fallbackLocale: 'zh-CN',
  messages: {
    'zh-CN': compileMessages(zhCN) as unknown as typeof zhCN,
    'en-US': compileMessages(enUS) as unknown as typeof enUS,
  },
})

export function persistLocale(locale: AppLocale) {
  i18n.global.locale.value = locale
  try {
    uni.setStorageSync(STORAGE_KEY, locale)
  }
  catch {
    // 忽略存储异常
  }
}
