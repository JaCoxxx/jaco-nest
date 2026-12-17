import type { StepDurationMatch } from '../types'

const MIN_TIMER_SECONDS = 5
const MAX_TIMER_SECONDS = 6 * 3600

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
}

function normalizeUnitMultiplier(unitRaw: string): number {
  const unit = unitRaw.toLowerCase()
  if (unit.startsWith('小时') || unit === '时' || unit === 'h' || unit.startsWith('hr') || unit.startsWith('hour'))
    return 3600
  if (unit.startsWith('分') || unit === 'm' || unit.startsWith('min'))
    return 60
  return 1
}

function buildCompactLabel(value: number, multiplier: number, isEnglish: boolean): string {
  if (multiplier === 3600)
    return isEnglish ? `${value}h` : `${value} 小时`
  if (multiplier === 60)
    return isEnglish ? `${value} min` : `${value} 分钟`
  return isEnglish ? `${value}s` : `${value} 秒`
}

// 从中英文烹饪步骤中自动提取可执行倒计时的时长，例如：
// "焖煮 10-15 分钟"、"翻炒 30 秒"、"炖 1.5 小时"、"simmer for 15 minutes"。
export function extractStepDurations(text: string, isEnglish = false): StepDurationMatch[] {
  if (!text)
    return []

  const pattern = /(\d+(?:\.\d+)?)\s*(?:[-~～至到]\s*(\d+(?:\.\d+)?)\s*)?(小时|分钟|分|秒钟|秒|hours?|hrs?|minutes?|mins?|seconds?|secs?)/gi
  const seenSeconds = new Set<number>()
  const matches: StepDurationMatch[] = []

  for (const match of text.matchAll(pattern)) {
    const firstVal = Number.parseFloat(match[1])
    const secondVal = match[2] ? Number.parseFloat(match[2]) : Number.NaN
    const multiplier = normalizeUnitMultiplier(match[3])
    if (!Number.isFinite(firstVal) || firstVal <= 0)
      continue

    // 区间时长默认取下限，避免过度烹饪烧糊。
    const chosenVal = Number.isFinite(secondVal) && secondVal > firstVal ? firstVal : firstVal
    const seconds = Math.round(chosenVal * multiplier)
    if (seconds < MIN_TIMER_SECONDS || seconds > MAX_TIMER_SECONDS)
      continue
    if (seenSeconds.has(seconds))
      continue

    seenSeconds.add(seconds)
    matches.push({
      label: buildCompactLabel(chosenVal, multiplier, isEnglish),
      seconds,
    })
  }

  return matches.slice(0, 3)
}
