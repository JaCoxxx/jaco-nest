import type { PregnancyProfile } from './calc'
import { parseDate } from './calc'

export const PROFILE_KEY = 'pregnancy-profile-v1'
export const TODOS_KEY = 'pregnancy-todos-v1'
export const IN_PROGRESS_TODOS_KEY = 'pregnancy-todos-in-progress-v1'
export const STAGE_CUSTOM_TODOS_KEY = 'pregnancy-stage-custom-todos-v1'
export const JOURNAL_KEY = 'pregnancy-journal-v1'

export type TodoStatus = 'todo' | 'in_progress' | 'done'

export interface CustomStageTodo {
  id: string
  stageId: string
  text: string
}

export interface StageTodoOverrides {
  customTodos: CustomStageTodo[]
  hiddenTodoIds: string[]
}

export interface JournalEntry {
  id: string
  /** YYYY-MM-DD */
  date: string
  /** 体重（kg），可空 */
  weight?: number
  /** 快捷症状/情绪标签 key */
  tags?: string[]
  note: string
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = uni.getStorageSync(key)
    if (raw === '' || raw === null || raw === undefined)
      return fallback
    return typeof raw === 'string' ? JSON.parse(raw) as T : raw as T
  }
  catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    uni.setStorageSync(key, JSON.stringify(value))
  }
  catch {
    // 忽略受限环境的持久化异常
  }
}

export function getProfile(): PregnancyProfile | null {
  const raw = read<any>(PROFILE_KEY, null)
  if (!raw || (raw.basis !== 'lmp' && raw.basis !== 'due') || typeof raw.date !== 'string' || !parseDate(raw.date))
    return null
  return { basis: raw.basis, date: raw.date }
}

export function saveProfile(profile: PregnancyProfile) {
  write(PROFILE_KEY, profile)
}

export function clearProfile() {
  write(PROFILE_KEY, null)
}

export function getDoneTodoIds(): string[] {
  const list = read<unknown>(TODOS_KEY, [])
  return Array.isArray(list) ? list.filter((i): i is string => typeof i === 'string') : []
}

export function getInProgressTodoIds(): string[] {
  const list = read<unknown>(IN_PROGRESS_TODOS_KEY, [])
  return Array.isArray(list) ? list.filter((i): i is string => typeof i === 'string') : []
}

export function getNextTodoStatus(status: TodoStatus): TodoStatus {
  if (status === 'todo')
    return 'in_progress'
  if (status === 'in_progress')
    return 'done'
  return 'todo'
}

export function getStageTodoStatus(id: string, doneIds: string[], inProgressIds: string[]): TodoStatus {
  if (doneIds.includes(id))
    return 'done'
  if (inProgressIds.includes(id))
    return 'in_progress'
  return 'todo'
}

export function cycleStageTodoStatus(id: string): { doneIds: string[], inProgressIds: string[], status: TodoStatus } {
  const doneIds = getDoneTodoIds()
  const inProgressIds = getInProgressTodoIds()
  const nextStatus = getNextTodoStatus(getStageTodoStatus(id, doneIds, inProgressIds))

  const nextDone = nextStatus === 'done'
    ? (doneIds.includes(id) ? doneIds : [...doneIds, id])
    : doneIds.filter(i => i !== id)
  const nextInProgress = nextStatus === 'in_progress'
    ? (inProgressIds.includes(id) ? inProgressIds : [...inProgressIds, id])
    : inProgressIds.filter(i => i !== id)

  write(TODOS_KEY, nextDone)
  write(IN_PROGRESS_TODOS_KEY, nextInProgress)
  return { doneIds: nextDone, inProgressIds: nextInProgress, status: nextStatus }
}

export function toggleTodo(id: string): string[] {
  const current = getDoneTodoIds()
  const willDone = !current.includes(id)
  const next = willDone ? [...current, id] : current.filter(i => i !== id)
  write(TODOS_KEY, next)
  if (willDone) {
    const inProgress = getInProgressTodoIds()
    if (inProgress.includes(id))
      write(IN_PROGRESS_TODOS_KEY, inProgress.filter(i => i !== id))
  }
  return next
}

export function getStageTodoOverrides(): StageTodoOverrides {
  const raw = read<any>(STAGE_CUSTOM_TODOS_KEY, null)
  if (!raw || typeof raw !== 'object')
    return { customTodos: [], hiddenTodoIds: [] }
  return {
    customTodos: Array.isArray(raw.customTodos)
      ? raw.customTodos.filter((i: any) => i && typeof i.id === 'string' && typeof i.stageId === 'string' && typeof i.text === 'string')
      : [],
    hiddenTodoIds: Array.isArray(raw.hiddenTodoIds)
      ? raw.hiddenTodoIds.filter((i: any) => typeof i === 'string')
      : [],
  }
}

export function addCustomStageTodo(stageId: string, text: string): StageTodoOverrides {
  const trimmed = text.trim()
  const current = getStageTodoOverrides()
  if (!trimmed)
    return current
  const item: CustomStageTodo = {
    id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    stageId,
    text: trimmed,
  }
  const next: StageTodoOverrides = {
    ...current,
    customTodos: [...current.customTodos, item],
  }
  write(STAGE_CUSTOM_TODOS_KEY, next)
  return next
}

export function removeStageTodo(id: string): StageTodoOverrides {
  const current = getStageTodoOverrides()
  const isCustom = current.customTodos.some(item => item.id === id)
  const next: StageTodoOverrides = isCustom
    ? { ...current, customTodos: current.customTodos.filter(item => item.id !== id) }
    : { ...current, hiddenTodoIds: current.hiddenTodoIds.includes(id) ? current.hiddenTodoIds : [...current.hiddenTodoIds, id] }
  write(STAGE_CUSTOM_TODOS_KEY, next)

  const done = getDoneTodoIds()
  if (done.includes(id))
    write(TODOS_KEY, done.filter(item => item !== id))
  const inProgress = getInProgressTodoIds()
  if (inProgress.includes(id))
    write(IN_PROGRESS_TODOS_KEY, inProgress.filter(item => item !== id))
  return next
}

export function getJournal(): JournalEntry[] {
  const list = read<unknown>(JOURNAL_KEY, [])
  if (!Array.isArray(list))
    return []
  return list
    .filter((i: any) => i && typeof i.id === 'string' && typeof i.date === 'string' && typeof i.note === 'string')
    .sort((a: JournalEntry, b: JournalEntry) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
}

export function addJournalEntry(entry: Omit<JournalEntry, 'id'>): JournalEntry[] {
  const item: JournalEntry = { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }
  const next = [item, ...getJournal()]
  write(JOURNAL_KEY, next)
  return getJournal()
}

export function removeJournalEntry(id: string): JournalEntry[] {
  write(JOURNAL_KEY, getJournal().filter(i => i.id !== id))
  return getJournal()
}
