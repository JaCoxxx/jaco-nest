export const BACKUP_STORAGE_KEYS = [
  'jn-theme',
  'jn-locale',
  'howtocook-favorites-v1',
  'howtocook-cooked-v1',
  'howtocook-shopping-v1',
  'howtocook-dietary-v1',
  'guajian-history',
  'guajian-daily-records',
  'guajian-catalog-favorites',
  'guajian-catalog-viewed',
  'daily-color-profile',
  'daily-color-last-context',
  'daily-color-saved-outfits',
  'howtolivebetter-bookmarks-v1',
  'howtolivebetter-progress-v1',
  'howtolivebetter-prefs-v1',
  'howtolivebetter-notes-v1',
  'pregnancy-profile-v1',
  'pregnancy-todos-v1',
  'pregnancy-stage-custom-todos-v1',
  'pregnancy-journal-v1',
  'pregnancy-subscribe-v1',
  'pregnancy-reminder-dismissed-v1',
  'pregnancy-checkups-v1',
  'pregnancy-checkups-custom-v1',
  'pregnancy-checkup-records-v1',
  'pregnancy-bag-v1',
  'pregnancy-kicks-v1',
  'pregnancy-contractions-v1',
  'pregnancy-body-v1',
  'pregnancy-calendar-todos-v1',
  'pregnancy-dad-todos-v1',
] as const

export interface BackupPayload {
  app: 'daybox'
  version: 1
  exportedAt: string
  data: Record<string, unknown>
}

export function exportBackupJson(): string {
  const data: Record<string, unknown> = {}
  for (const key of BACKUP_STORAGE_KEYS) {
    try {
      const value = uni.getStorageSync(key)
      if (value !== '' && value !== undefined && value !== null)
        data[key] = value
    }
    catch {
      // 忽略单个 key 读取异常
    }
  }
  const payload: BackupPayload = {
    app: 'daybox',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  }
  return JSON.stringify(payload)
}

export function importBackupJson(rawText: string): { ok: true, count: number } | { ok: false } {
  const trimmed = rawText.trim()
  if (!trimmed)
    return { ok: false }

  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  }
  catch {
    return { ok: false }
  }

  if (!parsed || typeof parsed !== 'object')
    return { ok: false }

  const candidate = parsed as Partial<BackupPayload>
  if (candidate.app !== 'daybox' || !candidate.data || typeof candidate.data !== 'object')
    return { ok: false }

  const allowed = new Set<string>(BACKUP_STORAGE_KEYS)
  let restoredCount = 0
  for (const [key, value] of Object.entries(candidate.data)) {
    if (!allowed.has(key))
      continue
    try {
      uni.setStorageSync(key, value)
      restoredCount += 1
    }
    catch {
      // 忽略单个 key 写入异常
    }
  }

  return { ok: true, count: restoredCount }
}
