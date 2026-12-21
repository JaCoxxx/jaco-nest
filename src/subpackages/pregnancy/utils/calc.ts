export type PregnancyBasis = 'lmp' | 'due'

export interface PregnancyProfile {
  basis: PregnancyBasis
  /** YYYY-MM-DD：末次月经首日或预产期，取决于 basis */
  date: string
}

export interface GestationInfo {
  /** 已满孕周 */
  weeks: number
  /** 周内天数 0-6 */
  days: number
  /** 自末次月经起的总天数 */
  totalDays: number
  /** 预产期 YYYY-MM-DD */
  dueDate: string
  /** 距预产期天数，过期为负 */
  daysToDue: number
  /** 0-1 */
  progress: number
  trimester: 1 | 2 | 3
}

export const FULL_TERM_DAYS = 280
const DAY_MS = 24 * 60 * 60 * 1000

export function parseDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match)
    return null
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  // 使用本地正午，规避夏令时与时区造成的日期偏移
  const date = new Date(year, month - 1, day, 12)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day)
    return null
  return date
}

export function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime())
  next.setDate(next.getDate() + days)
  return next
}

export function diffDays(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime()
  return Math.round((b - a) / DAY_MS)
}

/** 由档案换算出末次月经首日 */
export function resolveLmp(profile: PregnancyProfile): Date | null {
  const base = parseDate(profile.date)
  if (!base)
    return null
  return profile.basis === 'lmp' ? base : addDays(base, -FULL_TERM_DAYS)
}

export function trimesterOfWeek(week: number): 1 | 2 | 3 {
  if (week < 14)
    return 1
  if (week < 28)
    return 2
  return 3
}

/**
 * 计算孕周信息。尚未到末次月经日（totalDays < 0）视为无效，返回 null。
 */
export function getGestationInfo(profile: PregnancyProfile, today: Date = new Date()): GestationInfo | null {
  const lmp = resolveLmp(profile)
  if (!lmp)
    return null
  const totalDays = diffDays(lmp, today)
  if (totalDays < 0)
    return null
  const weeks = Math.floor(totalDays / 7)
  const dueDate = addDays(lmp, FULL_TERM_DAYS)
  return {
    weeks,
    days: totalDays % 7,
    totalDays,
    dueDate: formatDate(dueDate),
    daysToDue: diffDays(today, dueDate),
    progress: Math.min(1, totalDays / FULL_TERM_DAYS),
    trimester: trimesterOfWeek(weeks),
  }
}

/** 某孕周起始日期 */
export function getWeekStartDate(profile: PregnancyProfile, week: number): string | null {
  const lmp = resolveLmp(profile)
  return lmp ? formatDate(addDays(lmp, week * 7)) : null
}
