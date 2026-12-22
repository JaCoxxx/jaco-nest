import type { GestationInfo, PregnancyProfile } from './calc'
import type { CheckupItem, CheckupRecord } from './checkups'
import type { PregnancyStage } from './stages'
import type { JournalEntry, TodoStatus } from './storage'
import { formatDate, getGestationInfo, parseDate, resolveLmp } from './calc'
import { CHECKUP_SCHEDULE } from './checkups'
import { findStageByWeek, PREGNANCY_STAGES } from './stages'
import { getNextTodoStatus } from './storage'

export const CALENDAR_TODOS_KEY = 'pregnancy-calendar-todos-v1'

export interface DailyTodo {
  id: string
  /** YYYY-MM-DD（每天重复时为起始日期） */
  date: string
  text: string
  done: boolean
  /** 三态进度：未开始 / 进行中 / 已完成（缺省按 done 推断） */
  status?: TodoStatus
  /** 是否开启当天微信订阅消息提醒 */
  remind?: boolean
  /** 提示时间 HH:mm */
  remindTime?: string
  /** 是否每天重复提示 */
  repeatDaily?: boolean
}

export interface AddDailyTodoOptions {
  remind?: boolean
  remindTime?: string
  repeatDaily?: boolean
}

export interface CalendarCell {
  dateStr: string
  day: number
  inMonth: boolean
}

export interface MatchedCheckup {
  checkup: CheckupItem
  record: CheckupRecord | null
  booked: boolean
}

export interface DaySummary {
  dateStr: string
  gestation: GestationInfo | null
  stage: PregnancyStage | null
  isLmp: boolean
  isDueDate: boolean
  isStageStart: boolean
  matchedCheckups: MatchedCheckup[]
  dayTodos: DailyTodo[]
  dayJournals: JournalEntry[]
  markers: {
    hasTodo: boolean
    hasCheckup: boolean
    hasMilestone: boolean
    hasJournal: boolean
  }
}

export function getDailyTodos(): DailyTodo[] {
  try {
    const raw = uni.getStorageSync(CALENDAR_TODOS_KEY)
    const parsed = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed))
      return []
    return parsed.filter(
      (i: any): i is DailyTodo =>
        i && typeof i.id === 'string' && typeof i.date === 'string' && typeof i.text === 'string' && typeof i.done === 'boolean',
    )
  }
  catch {
    return []
  }
}

function saveDailyTodos(list: DailyTodo[]) {
  try {
    uni.setStorageSync(CALENDAR_TODOS_KEY, JSON.stringify(list))
  }
  catch {}
}

export function addDailyTodo(date: string, text: string, options: AddDailyTodoOptions | boolean = false): DailyTodo[] {
  const trimmed = text.trim()
  if (!trimmed)
    return getDailyTodos()
  const opts: AddDailyTodoOptions = typeof options === 'boolean' ? { remind: options } : options
  const item: DailyTodo = {
    id: `dt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date,
    text: trimmed,
    done: false,
    status: 'todo',
    remind: opts.remind || undefined,
    remindTime: opts.remindTime || undefined,
    repeatDaily: opts.repeatDaily || undefined,
  }
  const next = [...getDailyTodos(), item]
  saveDailyTodos(next)
  return next
}

export function toggleDailyTodoRemind(id: string): DailyTodo[] {
  const next = getDailyTodos().map(item => (item.id === id ? { ...item, remind: !item.remind || undefined } : item))
  saveDailyTodos(next)
  return next
}

export function getRemindableTodosForCloud(
  todayStr: string,
): Array<{ id: string, date: string, text: string, remindTime: string, repeatDaily: boolean }> {
  return getDailyTodos()
    .filter(item => !item.done && item.remind && (item.repeatDaily || item.date >= todayStr))
    .map(item => ({
      id: item.id,
      date: item.date,
      text: item.text,
      remindTime: item.remindTime || '09:00',
      repeatDaily: Boolean(item.repeatDaily),
    }))
}

export function getDailyTodoStatus(todo: Pick<DailyTodo, 'done' | 'status'>): TodoStatus {
  if (todo.status === 'todo' || todo.status === 'in_progress' || todo.status === 'done')
    return todo.status
  return todo.done ? 'done' : 'todo'
}

export function cycleDailyTodoStatus(id: string): DailyTodo[] {
  const next = getDailyTodos().map((item) => {
    if (item.id !== id)
      return item
    const status = getNextTodoStatus(getDailyTodoStatus(item))
    return { ...item, status, done: status === 'done' }
  })
  saveDailyTodos(next)
  return next
}

export function toggleDailyTodo(id: string): DailyTodo[] {
  const next = getDailyTodos().map((item) => {
    if (item.id !== id)
      return item
    const done = !item.done
    return { ...item, done, status: (done ? 'done' : 'todo') as TodoStatus }
  })
  saveDailyTodos(next)
  return next
}

export function removeDailyTodo(id: string): DailyTodo[] {
  const next = getDailyTodos().filter(item => item.id !== id)
  saveDailyTodos(next)
  return next
}

/**
 * 构建以周一为起点的标准月历网格（month: 1-12）。
 */
export function buildMonthGrid(year: number, month: number): CalendarCell[] {
  const firstOfMonth = new Date(year, month - 1, 1, 12)
  const daysInMonth = new Date(year, month, 0, 12).getDate()
  // 周日 0 → 6，周一 1 → 0
  const startOffset = (firstOfMonth.getDay() + 6) % 7
  const cells: CalendarCell[] = []

  // 上月补齐
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, -i, 12)
    cells.push({ dateStr: formatDate(d), day: d.getDate(), inMonth: false })
  }
  // 本月
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month - 1, day, 12)
    cells.push({ dateStr: formatDate(d), day, inMonth: true })
  }
  // 下月补齐至 7 的倍数
  let nextDay = 1
  while (cells.length % 7 !== 0) {
    const d = new Date(year, month, nextDay++, 12)
    cells.push({ dateStr: formatDate(d), day: d.getDate(), inMonth: false })
  }
  return cells
}

export function getDaySummary(
  dateStr: string,
  ctx: {
    profile: PregnancyProfile | null
    checkupRecords: Record<string, CheckupRecord>
    journalEntries: JournalEntry[]
    dailyTodos: DailyTodo[]
  },
): DaySummary {
  const date = parseDate(dateStr)
  const gestation = ctx.profile && date ? getGestationInfo(ctx.profile, date) : null
  const lmp = ctx.profile ? resolveLmp(ctx.profile) : null
  const isLmp = Boolean(lmp && formatDate(lmp) === dateStr)
  const isDueDate = Boolean(gestation && gestation.dueDate === dateStr)
  const stage = gestation && gestation.weeks <= 42 ? findStageByWeek(gestation.weeks) : null
  const isStageStart = Boolean(
    gestation
    && gestation.days === 0
    && gestation.weeks > 0
    && PREGNANCY_STAGES.some(s => s.startWeek === gestation.weeks),
  )

  const matchedCheckups: MatchedCheckup[] = []
  for (const checkup of CHECKUP_SCHEDULE) {
    const record = ctx.checkupRecords[checkup.id] ?? null
    const booked = record?.visitDate === dateStr
    const estimated = Boolean(
      gestation
      && gestation.days === 0
      && gestation.weeks === checkup.startWeek
      && !record?.visitDate,
    )
    if (booked || estimated)
      matchedCheckups.push({ checkup, record, booked })
  }

  const dayTodos = ctx.dailyTodos.filter(item => (item.repeatDaily ? item.date <= dateStr : item.date === dateStr))
  const dayJournals = ctx.journalEntries.filter(item => item.date === dateStr)

  return {
    dateStr,
    gestation,
    stage,
    isLmp,
    isDueDate,
    isStageStart,
    matchedCheckups,
    dayTodos,
    dayJournals,
    markers: {
      hasTodo: dayTodos.length > 0,
      hasCheckup: matchedCheckups.length > 0,
      hasMilestone: isLmp || isDueDate || isStageStart,
      hasJournal: dayJournals.length > 0,
    },
  }
}
