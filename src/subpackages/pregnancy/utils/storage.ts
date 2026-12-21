import type { PregnancyProfile } from './calc'
import { parseDate } from './calc'

export const PROFILE_KEY = 'pregnancy-profile-v1'
export const TODOS_KEY = 'pregnancy-todos-v1'
export const JOURNAL_KEY = 'pregnancy-journal-v1'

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

export function toggleTodo(id: string): string[] {
  const current = getDoneTodoIds()
  const next = current.includes(id) ? current.filter(i => i !== id) : [...current, id]
  write(TODOS_KEY, next)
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
