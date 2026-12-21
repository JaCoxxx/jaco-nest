export const KICKS_KEY = 'pregnancy-kicks-v1'
export const CONTRACTIONS_KEY = 'pregnancy-contractions-v1'

/** 5 分钟内连续胎动合并计为 1 次有效胎动 */
export const KICK_DEBOUNCE_MS = 5 * 60 * 1000

export interface KickSession {
  id: string
  startedAt: number
  endedAt: number
  durationSec: number
  effectiveCount: number
  totalTaps: number
}

export interface ContractionRecord {
  id: string
  startAt: number
  endAt: number
  durationSec: number
  /** 距上次宫缩开始的秒数 */
  intervalSec: number | null
}

function readList<T>(key: string): T[] {
  try {
    const raw = uni.getStorageSync(key)
    const parsed = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    return Array.isArray(parsed) ? parsed as T[] : []
  }
  catch {
    return []
  }
}

function writeList(key: string, list: unknown[]) {
  try {
    uni.setStorageSync(key, JSON.stringify(list))
  }
  catch {}
}

/**
 * 记录一次胎动点击，返回是否计为新的有效胎动。
 */
export function recordKickTimestamp(effectiveTimestamps: number[], now: number): { effective: boolean, next: number[] } {
  const last = effectiveTimestamps[effectiveTimestamps.length - 1]
  if (typeof last === 'number' && now - last < KICK_DEBOUNCE_MS)
    return { effective: false, next: effectiveTimestamps }
  return { effective: true, next: [...effectiveTimestamps, now] }
}

export function getKickSessions(): KickSession[] {
  return readList<KickSession>(KICKS_KEY)
    .filter(item => item && typeof item.id === 'string' && typeof item.startedAt === 'number')
    .sort((a, b) => b.startedAt - a.startedAt)
}

export function addKickSession(session: Omit<KickSession, 'id'>): KickSession[] {
  const item: KickSession = {
    ...session,
    id: `kick-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  }
  const next = [item, ...getKickSessions()]
  writeList(KICKS_KEY, next)
  return getKickSessions()
}

export function removeKickSession(id: string): KickSession[] {
  const next = getKickSessions().filter(item => item.id !== id)
  writeList(KICKS_KEY, next)
  return next
}

export function computeIntervalSec(prevStartAt: number | null, currentStartAt: number): number | null {
  if (prevStartAt === null || currentStartAt <= prevStartAt)
    return null
  return Math.round((currentStartAt - prevStartAt) / 1000)
}

/**
 * 临产参考指征：最近 3 次记录均在 2 小时内，平均间隔 ≤ 6 分钟且平均持续 ≥ 30 秒。
 */
export function shouldAlertLabor(records: ContractionRecord[], now: number = Date.now()): boolean {
  const recent = records
    .filter(item => now - item.startAt <= 2 * 60 * 60 * 1000)
    .sort((a, b) => b.startAt - a.startAt)
    .slice(0, 3)
  if (recent.length < 3)
    return false
  const intervals = recent.map(item => item.intervalSec).filter((v): v is number => typeof v === 'number' && v > 0)
  if (intervals.length < 2)
    return false
  const avgInterval = intervals.reduce((sum, v) => sum + v, 0) / intervals.length
  const avgDuration = recent.reduce((sum, item) => sum + item.durationSec, 0) / recent.length
  return avgInterval <= 360 && avgDuration >= 30
}

export function getContractions(): ContractionRecord[] {
  return readList<ContractionRecord>(CONTRACTIONS_KEY)
    .filter(item => item && typeof item.id === 'string' && typeof item.startAt === 'number')
    .sort((a, b) => b.startAt - a.startAt)
}

export function addContraction(record: Omit<ContractionRecord, 'id'>): ContractionRecord[] {
  const item: ContractionRecord = {
    ...record,
    id: `con-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  }
  const next = [item, ...getContractions()]
  writeList(CONTRACTIONS_KEY, next)
  return getContractions()
}

export function removeContraction(id: string): ContractionRecord[] {
  const next = getContractions().filter(item => item.id !== id)
  writeList(CONTRACTIONS_KEY, next)
  return next
}

export function clearContractions(): ContractionRecord[] {
  writeList(CONTRACTIONS_KEY, [])
  return []
}
