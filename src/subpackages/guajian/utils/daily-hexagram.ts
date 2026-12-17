import type { Hexagram, LineValue } from './divination'
import { getHexagram } from './divination'
import { setStorage } from './storage'

export type DailyReflectionStatus = 'done' | 'partial' | 'pending'

export interface DailyHexagramRecord {
  date: string
  createdAt: string
  lines: LineValue[]
  hexagram: Hexagram
  changedHexagram: Hexagram
  movingLines: number[]
  reflection?: {
    status?: DailyReflectionStatus
    note?: string
    updatedAt: string
  }
}

export interface DailyInterpretation {
  theme: string
  action: string
  watch: string
}

const storageKey = 'guajian-daily-records'
const maximumRecords = 30

const dailyRules: Record<string, DailyInterpretation> = {
  承载: { theme: '给重要的事留出空间', action: '整理眼前最常使用的一小块地方，只留下今天真正需要的东西。', watch: '留意清理之后，哪件事自然变得更容易开始。' },
  行动: { theme: '从一个清楚的动作开始', action: '选一件停滞的小事，只完成第一个十分钟内能结束的步骤。', watch: '留意开始之后的阻力来自事情本身，还是步骤仍然太大。' },
  洞察: { theme: '先看清，再向前一步', action: '写下当前最不确定的一点，并找一个可以核实它的现实信息。', watch: '留意新信息是否改变了你原先的判断。' },
  沟通: { theme: '让重要的话被听见', action: '给一位相关的人发出一句明确、无责备的确认或询问。', watch: '留意对方真正回应的内容，而不只关注语气。' },
  止定: { theme: '停一下，守住必要边界', action: '暂停一项非必要投入十分钟，重新写下今天最重要的边界。', watch: '留意停下来后，焦虑是否减轻、重点是否更清楚。' },
  明辨: { theme: '把模糊之处照亮', action: '把一个两难选择各写一条事实与一条猜测，先分清两者。', watch: '留意哪项判断缺少事实支撑。' },
  渗透: { theme: '用小而持续的方式推进', action: '为正在推进的事设置一个十分钟的小任务，并完成一次。', watch: '留意轻量推进是否比一次用力更容易持续。' },
  进取: { theme: '把力量放在关键处', action: '从待办中圈出最有影响的一件事，为它完成一个可见的小结果。', watch: '留意投入增加后，结果是否也在同步变清楚。' },
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function createLine(): LineValue {
  return Array.from({ length: 3 }, () => Math.random() < 0.5 ? 3 : 2)
    .reduce<number>((total, value) => total + value, 0) as LineValue
}

function normalizeRecord(value: unknown): DailyHexagramRecord | null {
  if (!value || typeof value !== 'object')
    return null
  const record = value as Partial<DailyHexagramRecord>
  if (typeof record.date !== 'string' || typeof record.createdAt !== 'string' || !Array.isArray(record.lines) || record.lines.length !== 6)
    return null
  if (!record.lines.every(line => [6, 7, 8, 9].includes(line)))
    return null
  const lines = record.lines as LineValue[]
  const movingLines = lines.reduce<number[]>((result, line, index) => {
    if (line === 6 || line === 9)
      result.push(index + 1)
    return result
  }, [])
  return { ...record, lines, movingLines, hexagram: getHexagram(lines), changedHexagram: getHexagram(lines, true) } as DailyHexagramRecord
}

export function getDailyRecords(): DailyHexagramRecord[] {
  try {
    const saved = uni.getStorageSync(storageKey)
    if (!Array.isArray(saved))
      return []
    return saved.map(normalizeRecord).filter((item): item is DailyHexagramRecord => Boolean(item)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, maximumRecords)
  }
  catch {
    return []
  }
}

function saveDailyRecords(records: DailyHexagramRecord[]) {
  setStorage(storageKey, records.sort((a, b) => b.date.localeCompare(a.date)).slice(0, maximumRecords))
}

export function getTodayDailyRecord(date = new Date()) {
  return getDailyRecords().find(record => record.date === localDateKey(date)) || null
}

export function getOrCreateTodayDailyRecord(date = new Date()): DailyHexagramRecord {
  const existing = getTodayDailyRecord(date)
  if (existing)
    return existing
  const lines = Array.from({ length: 6 }, createLine)
  const record: DailyHexagramRecord = {
    date: localDateKey(date),
    createdAt: date.toISOString(),
    lines,
    hexagram: getHexagram(lines),
    changedHexagram: getHexagram(lines, true),
    movingLines: lines.reduce<number[]>((result, line, index) => {
      if (line === 6 || line === 9)
        result.push(index + 1)
      return result
    }, []),
  }
  saveDailyRecords([record, ...getDailyRecords().filter(item => item.date !== record.date)])
  return record
}

export function saveDailyReflection(date: string, status?: DailyReflectionStatus | null, note?: string) {
  const records = getDailyRecords()
  const target = records.find(record => record.date === date)
  if (!target)
    return
  const trimmedNote = note?.trim() || undefined
  const nextStatus = status || target.reflection?.status
  if (!nextStatus && !trimmedNote) {
    target.reflection = undefined
  }
  else {
    target.reflection = {
      status: nextStatus,
      note: trimmedNote,
      updatedAt: new Date().toISOString(),
    }
  }
  saveDailyRecords(records)
}

export function createDailyInterpretation(record: DailyHexagramRecord): DailyInterpretation {
  if (record.hexagram.number === 24) {
    return {
      theme: '从小处重新开始',
      action: '选一件最近中断的小事，只恢复第一步，不急着一次完成。',
      watch: '如果重新开始后阻力仍然很大，可以先调整节奏，而不是继续增加投入。',
    }
  }
  const base = dailyRules[record.hexagram.keywords[0]] || dailyRules.承载
  if (!record.movingLines.length)
    return base
  return {
    ...base,
    watch: `${base.watch}今日也适合关注过程中出现的新变化，必要时及时校准。`,
  }
}

export function formatDailyDate(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}
