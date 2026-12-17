import { i18n } from '@/i18n'
import enUS from './en-US.json'
import zhCN from './zh-CN.json'

type CopyDictionary = typeof zhCN

function getActiveCopy(): CopyDictionary {
  return i18n.global.locale.value === 'en-US' ? enUS : zhCN
}

// 使用 Proxy 代理所有属性访问，Vue 模板与 computed 读取 copy.* 时自动追踪
// i18n.global.locale.value，切换语言后问序与器鉴所有页面即时同步。
export const copy: CopyDictionary = new Proxy(zhCN, {
  get(_target, prop, receiver) {
    return Reflect.get(getActiveCopy(), prop, receiver)
  },
  ownKeys() {
    return Reflect.ownKeys(getActiveCopy())
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Reflect.getOwnPropertyDescriptor(getActiveCopy(), prop)
  },
})

export function formatCopy(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
}
