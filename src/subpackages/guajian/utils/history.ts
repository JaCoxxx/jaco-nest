import type { DivinationRecord } from './divination'
import { rehydrateRecord } from './divination'
import { setStorage } from './storage'

const historyKey = 'guajian-history'

function normalizeHistoryItem(value: unknown): DivinationRecord | null {
  if (!value || typeof value !== 'object')
    return null
  const source = value as Partial<DivinationRecord>
  if (typeof source.id !== 'string' || !Array.isArray(source.lines) || source.lines.length !== 6)
    return null
  if (!source.lines.every(line => [6, 7, 8, 9].includes(line)))
    return null
  return rehydrateRecord(source as DivinationRecord)
}

export function getHistory(): DivinationRecord[] {
  try {
    const saved = uni.getStorageSync(historyKey)
    if (!Array.isArray(saved))
      return []
    return saved
      .map(normalizeHistoryItem)
      .filter((item): item is DivinationRecord => Boolean(item))
  }
  catch {
    return []
  }
}

export function getHistoryById(id: string): DivinationRecord | null {
  if (!id)
    return null
  return getHistory().find(item => item.id === id) || null
}

export function saveHistory(record: DivinationRecord) {
  const records = getHistory().filter(item => item.id !== record.id)
  setStorage(historyKey, [record, ...records].slice(0, 50))
}

export function deleteHistory(id: string): DivinationRecord[] {
  const records = getHistory().filter(item => item.id !== id)
  setStorage(historyKey, records)
  return records
}

export function clearHistory() {
  setStorage(historyKey, [])
}

export function updateHistoryReview(id: string, note: string) {
  const trimmed = note.trim() || undefined
  const records = getHistory().map((item) => {
    if (item.id !== id)
      return item
    return {
      ...item,
      reviewNote: trimmed,
      reviewUpdatedAt: trimmed ? new Date().toISOString() : undefined,
    }
  })
  setStorage(historyKey, records)
}
