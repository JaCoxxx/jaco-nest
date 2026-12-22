import type { PregnancyProfile } from './calc'
import { formatDate, resolveLmp } from './calc'
import { getRemindableTodosForCloud } from './calendar'
import { getRemindableCheckupsForCloud } from './checkups'

/**
 * 支付宝云服务空间配置，从 Vite 环境变量读取。
 * 请在 .env.local 中设置 VITE_PREGNANCY_CLOUD_*（参考 .env.example），勿提交真实密钥。
 */
export interface CloudSpaceConfig {
  provider: 'alipay'
  spaceId: string
  spaceAppId: string
  accessKey: string
  secretKey: string
}

function readEnv(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

export const CLOUD_SPACE: CloudSpaceConfig = {
  provider: 'alipay',
  spaceId: readEnv(import.meta.env.VITE_PREGNANCY_CLOUD_SPACE_ID),
  spaceAppId: readEnv(import.meta.env.VITE_PREGNANCY_CLOUD_SPACE_APP_ID),
  accessKey: readEnv(import.meta.env.VITE_PREGNANCY_CLOUD_ACCESS_KEY),
  secretKey: readEnv(import.meta.env.VITE_PREGNANCY_CLOUD_SECRET_KEY),
}

/** 云端单用户累计推送次数上限（微信对同一模板的累计授权也有上限） */
export const MAX_QUOTA = 20

export type CloudSyncResult = 'ok' | 'unconfigured' | 'unsupported' | 'full' | 'error'
export type CloudAction = 'subscribe' | 'update' | 'unsubscribe' | 'status'

export interface CloudCalendarTodo {
  id: string
  date: string
  text: string
  remindTime?: string
  repeatDaily?: boolean
}

export interface CloudResponse {
  status: CloudSyncResult
  /** 云端剩余推送次数 */
  quota?: number
}

let space: any = null

// 条件编译常量：避免在函数体内出现不可达代码影响类型收窄
let IS_WEIXIN = false
// #ifdef MP-WEIXIN
IS_WEIXIN = true
// #endif

function isValidField(value: string | undefined): boolean {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  return Boolean(trimmed) && !trimmed.startsWith('REPLACE_')
}

export function isCloudConfigured(config: Partial<CloudSpaceConfig> = CLOUD_SPACE): boolean {
  return isValidField(config.spaceId)
    && isValidField(config.spaceAppId)
    && isValidField(config.accessKey)
    && isValidField(config.secretKey)
}

function getSpace() {
  const cloud = (globalThis as any).uniCloud
  if (!cloud)
    return null
  space = space || cloud.init(CLOUD_SPACE)
  return space
}

function getLoginCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    uni.login({
      provider: 'weixin',
      success: res => (res.code ? resolve(res.code) : reject(new Error('no code'))),
      fail: reject,
    })
  })
}

/**
 * 调用云函数 pregnancy-sync。
 * 云端用 code 换取 openid，客户端不接触 openid / secret。
 */
export async function callCloud(
  action: CloudAction,
  profile: PregnancyProfile | null = null,
  calendarTodos?: CloudCalendarTodo[],
): Promise<CloudResponse> {
  if (!IS_WEIXIN)
    return { status: 'unsupported' }
  if (!isCloudConfigured())
    return { status: 'unconfigured' }
  const cloud = getSpace()
  if (!cloud)
    return { status: 'unsupported' }
  try {
    const lmpDate = profile ? resolveLmp(profile) : null
    const code = await getLoginCode()
    const payload: Record<string, unknown> = {
      action,
      code,
      lmp: lmpDate ? formatDate(lmpDate) : undefined,
    }
    if (Array.isArray(calendarTodos))
      payload.calendarTodos = calendarTodos
    const res = await cloud.callFunction({
      name: 'pregnancy-sync',
      data: payload,
    })
    const result = res?.result
    const quota = typeof result?.quota === 'number' ? result.quota : undefined
    if (result?.code === 'OK')
      return { status: 'ok', quota }
    if (result?.code === 'QUOTA_FULL')
      return { status: 'full', quota }
    return { status: 'error' }
  }
  catch {
    return { status: 'error' }
  }
}

export async function syncToCloud(action: CloudAction, profile: PregnancyProfile | null): Promise<CloudSyncResult> {
  return (await callCloud(action, profile)).status
}

export async function syncCalendarTodos(
  action: 'subscribe' | 'update',
  profile: PregnancyProfile | null,
  calendarTodos: CloudCalendarTodo[],
): Promise<CloudSyncResult> {
  return (await callCloud(action, profile, calendarTodos)).status
}

/** 汇总所有开启微信提醒的未来/当日日历待办与产检提醒 */
export function collectAllCloudReminders(
  todayStr: string,
  profile: PregnancyProfile | null,
  locale = 'zh-CN',
): CloudCalendarTodo[] {
  return [
    ...getRemindableTodosForCloud(todayStr),
    ...getRemindableCheckupsForCloud(todayStr, profile, locale),
  ]
}
