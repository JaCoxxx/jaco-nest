/**
 * 微信订阅消息（一次性订阅）。
 * 小程序端只负责向用户申请授权；真正的推送必须由服务端/云函数
 * 调用 subscribeMessage.send 发出，客户端无法自行下发。
 */

function parseTemplateIds(raw: string | undefined): string[] {
  if (typeof raw !== 'string')
    return []
  return raw
    .split(',')
    .map(id => id.trim())
    .filter(Boolean)
}

/** 在 .env.local 中通过 VITE_PREGNANCY_SUBSCRIBE_TEMPLATE_ID 配置，多个以逗号分隔 */
export const PREGNANCY_TEMPLATE_IDS: string[] = parseTemplateIds(import.meta.env.VITE_PREGNANCY_SUBSCRIBE_TEMPLATE_ID)

export const SUBSCRIBE_STATE_KEY = 'pregnancy-subscribe-v1'
export const REMINDER_DISMISS_KEY = 'pregnancy-reminder-dismissed-v1'

export type SubscribeResult = 'accepted' | 'rejected' | 'unconfigured' | 'unsupported' | 'error'

export function isTemplateConfigured(ids: string[] = PREGNANCY_TEMPLATE_IDS): boolean {
  return ids.length > 0 && ids.every(id => id && !id.startsWith('REPLACE_'))
}

export function getSubscribeState(): { lastResult: SubscribeResult, at: number } | null {
  try {
    const raw = uni.getStorageSync(SUBSCRIBE_STATE_KEY)
    const value = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    return value && typeof value.at === 'number' ? value : null
  }
  catch {
    return null
  }
}

export function saveSubscribeResult(lastResult: SubscribeResult) {
  try {
    uni.setStorageSync(SUBSCRIBE_STATE_KEY, JSON.stringify({ lastResult, at: Date.now() }))
  }
  catch {}
}

export function clearSubscribeState() {
  try {
    uni.removeStorageSync(SUBSCRIBE_STATE_KEY)
  }
  catch {}
}

/** 必须在用户点击事件中调用，否则微信会拒绝弹出授权框。 */
export function requestPregnancySubscribe(ids: string[] = PREGNANCY_TEMPLATE_IDS): Promise<SubscribeResult> {
  return new Promise((resolve) => {
    const finish = (result: SubscribeResult) => {
      if (result === 'accepted' || result === 'rejected')
        saveSubscribeResult(result)
      resolve(result)
    }
    if (!isTemplateConfigured(ids))
      return finish('unconfigured')
    // #ifdef MP-WEIXIN
    uni.requestSubscribeMessage({
      tmplIds: ids,
      success: (res: any) => finish(ids.some(id => res?.[id] === 'accept') ? 'accepted' : 'rejected'),
      fail: () => finish('error'),
    })
    // #endif
    // #ifndef MP-WEIXIN
    finish('unsupported')
    // #endif
  })
}

export function getDismissedKey(): string {
  try {
    const raw = uni.getStorageSync(REMINDER_DISMISS_KEY)
    return typeof raw === 'string' ? raw : ''
  }
  catch {
    return ''
  }
}

export function dismissReminder(key: string) {
  try {
    uni.setStorageSync(REMINDER_DISMISS_KEY, key)
  }
  catch {}
}
