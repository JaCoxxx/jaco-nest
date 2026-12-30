import type { ReaderNote, ReaderPrefs, ReadingProgress, SavedExcerpt, TextMark, TextMarkStyle } from '../types'

export const BOOKMARKS_STORAGE_KEY = 'howtolivebetter-bookmarks-v1'
export const PROGRESS_STORAGE_KEY = 'howtolivebetter-progress-v1'
export const PREFS_STORAGE_KEY = 'howtolivebetter-prefs-v1'
export const NOTES_STORAGE_KEY = 'howtolivebetter-notes-v1'
export const EXCERPTS_STORAGE_KEY = 'howtolivebetter-excerpts-v1'
export const MARKS_STORAGE_KEY = 'howtolivebetter-marks-v1'

export const COMPLETE_THRESHOLD = 95

const DEFAULT_PROGRESS: ReadingProgress = {
  lastChapterNum: 0,
  lastEntryNum: undefined,
  readChapters: [],
  chapterProgress: {},
  updatedAt: 0,
}

const DEFAULT_PREFS: ReaderPrefs = {
  fontSize: 'md',
  compactMode: false,
}

export function loadBookmarks(): string[] {
  try {
    const raw = uni.getStorageSync(BOOKMARKS_STORAGE_KEY)
    return Array.isArray(raw) ? raw.filter(item => typeof item === 'string') : []
  }
  catch {
    return []
  }
}

export function saveBookmarks(ids: string[]): string[] {
  const unique = Array.from(new Set(ids))
  try {
    uni.setStorageSync(BOOKMARKS_STORAGE_KEY, unique)
  }
  catch {
    // 忽略存储受限异常
  }
  return unique
}

export function toggleBookmark(id: string): { ids: string[], bookmarked: boolean } {
  const current = loadBookmarks()
  const exists = current.includes(id)
  const next = exists ? current.filter(item => item !== id) : [id, ...current]
  saveBookmarks(next)
  return { ids: next, bookmarked: !exists }
}

function normalizeChapterProgress(raw: unknown): Record<number, number> {
  const map: Record<number, number> = {}
  if (!raw || typeof raw !== 'object')
    return map
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const num = Number.parseInt(k, 10)
    if (Number.isFinite(num) && num > 0 && typeof v === 'number' && Number.isFinite(v))
      map[num] = Math.max(0, Math.min(100, Math.round(v)))
  }
  return map
}

export function loadProgress(): ReadingProgress {
  try {
    const raw = uni.getStorageSync(PROGRESS_STORAGE_KEY)
    if (raw && typeof raw === 'object') {
      const readChapters = Array.isArray(raw.readChapters)
        ? raw.readChapters.filter((n: unknown): n is number => typeof n === 'number')
        : []
      const chapterProgress = normalizeChapterProgress(raw.chapterProgress)
      for (const num of readChapters)
        chapterProgress[num] = 100
      return {
        lastChapterNum: typeof raw.lastChapterNum === 'number' ? raw.lastChapterNum : 0,
        lastEntryNum: typeof raw.lastEntryNum === 'number' ? raw.lastEntryNum : undefined,
        readChapters,
        chapterProgress,
        updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
      }
    }
    return { ...DEFAULT_PROGRESS, chapterProgress: {} }
  }
  catch {
    return { ...DEFAULT_PROGRESS, chapterProgress: {} }
  }
}

function persistProgress(next: ReadingProgress): ReadingProgress {
  try {
    uni.setStorageSync(PROGRESS_STORAGE_KEY, next)
  }
  catch {
    // 忽略存储受限异常
  }
  return next
}

// 记录章节阅读进度（0-100）。仅当进度达到 COMPLETE_THRESHOLD（95%）及以上时才标记为完全已读。
export function recordChapterProgress(chapterNum: number, percent: number, entryNum?: number): ReadingProgress {
  const current = loadProgress()
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const prevPercent = current.chapterProgress[chapterNum] || 0
  const mergedPercent = Math.max(prevPercent, clamped)
  const isCompleted = mergedPercent >= COMPLETE_THRESHOLD || current.readChapters.includes(chapterNum)

  const readSet = new Set(current.readChapters)
  if (isCompleted)
    readSet.add(chapterNum)

  const chapterProgress: Record<number, number> = {
    ...current.chapterProgress,
    [chapterNum]: isCompleted ? 100 : mergedPercent,
  }

  return persistProgress({
    lastChapterNum: chapterNum,
    lastEntryNum: entryNum ?? (current.lastChapterNum === chapterNum ? current.lastEntryNum : undefined),
    readChapters: Array.from(readSet).sort((a, b) => a - b),
    chapterProgress,
    updatedAt: Date.now(),
  })
}

export function recordChapterRead(chapterNum: number, entryNum?: number): ReadingProgress {
  return recordChapterProgress(chapterNum, 100, entryNum)
}

export function getChapterProgressPercent(progress: ReadingProgress, chapterNum: number): number {
  if (progress.readChapters.includes(chapterNum))
    return 100
  return progress.chapterProgress[chapterNum] || 0
}

export function loadReaderPrefs(): ReaderPrefs {
  try {
    const raw = uni.getStorageSync(PREFS_STORAGE_KEY)
    if (raw && typeof raw === 'object') {
      return {
        fontSize: raw.fontSize === 'sm' || raw.fontSize === 'lg' ? raw.fontSize : 'md',
        compactMode: Boolean(raw.compactMode),
      }
    }
    return { ...DEFAULT_PREFS }
  }
  catch {
    return { ...DEFAULT_PREFS }
  }
}

export function saveReaderPrefs(prefs: ReaderPrefs): ReaderPrefs {
  try {
    uni.setStorageSync(PREFS_STORAGE_KEY, prefs)
  }
  catch {
    // 忽略存储受限异常
  }
  return prefs
}

function makeLocalId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function loadNotes(targetKey?: string): ReaderNote[] {
  try {
    const raw = uni.getStorageSync(NOTES_STORAGE_KEY)
    const list = Array.isArray(raw) ? raw.filter((item): item is ReaderNote => Boolean(item && typeof item.id === 'string' && typeof item.content === 'string')) : []
    return targetKey ? list.filter(item => item.targetKey === targetKey) : list
  }
  catch {
    return []
  }
}

export function addNote(input: { targetKey: string, entryNum?: number, quote?: string, content: string }): ReaderNote[] {
  const content = input.content.trim()
  if (!content)
    return loadNotes()
  const current = loadNotes()
  const quote = input.quote?.trim()
  const item: ReaderNote = {
    id: makeLocalId('note'),
    targetKey: input.targetKey,
    entryNum: input.entryNum,
    ...(quote ? { quote: quote.slice(0, 300) } : {}),
    content: content.slice(0, 600),
    createdAt: Date.now(),
  }
  const next = [item, ...current]
  try {
    uni.setStorageSync(NOTES_STORAGE_KEY, next)
  }
  catch {
    // 忽略存储受限异常
  }
  return next
}

export function removeNote(id: string): ReaderNote[] {
  const next = loadNotes().filter(item => item.id !== id)
  try {
    uni.setStorageSync(NOTES_STORAGE_KEY, next)
  }
  catch {
    // 忽略存储受限异常
  }
  return next
}

export function likeNote(id: string): ReaderNote[] {
  const next = loadNotes().map(item =>
    item.id === id ? { ...item, likes: (item.likes || 0) + 1 } : item,
  )
  try {
    uni.setStorageSync(NOTES_STORAGE_KEY, next)
  }
  catch {
    // 忽略存储受限异常
  }
  return next
}

export function loadExcerpts(): SavedExcerpt[] {
  try {
    const raw = uni.getStorageSync(EXCERPTS_STORAGE_KEY)
    return Array.isArray(raw)
      ? raw.filter((item): item is SavedExcerpt => Boolean(item && typeof item.id === 'string' && typeof item.text === 'string'))
      : []
  }
  catch {
    return []
  }
}

export function addExcerpt(input: { targetKey: string, entryNum?: number, text: string, sourceLabel: string }): SavedExcerpt[] {
  const text = input.text.trim().slice(0, 300)
  if (!text)
    return loadExcerpts()
  const current = loadExcerpts()
  const exists = current.some(item => item.targetKey === input.targetKey && item.text === text)
  if (exists)
    return current
  const item: SavedExcerpt = {
    id: makeLocalId('excerpt'),
    targetKey: input.targetKey,
    entryNum: input.entryNum,
    text,
    sourceLabel: input.sourceLabel,
    createdAt: Date.now(),
  }
  const next = [item, ...current]
  try {
    uni.setStorageSync(EXCERPTS_STORAGE_KEY, next)
  }
  catch {
    // 忽略存储受限异常
  }
  return next
}

export function removeExcerpt(id: string): SavedExcerpt[] {
  const next = loadExcerpts().filter(item => item.id !== id)
  try {
    uni.setStorageSync(EXCERPTS_STORAGE_KEY, next)
  }
  catch {
    // 忽略存储受限异常
  }
  return next
}

export function loadTextMarks(targetKey?: string): TextMark[] {
  try {
    const raw = uni.getStorageSync(MARKS_STORAGE_KEY)
    const list = Array.isArray(raw)
      ? raw.filter((item): item is TextMark =>
          Boolean(
            item
            && typeof item.id === 'string'
            && typeof item.targetKey === 'string'
            && typeof item.text === 'string'
            && (item.style === 'bold' || item.style === 'underline'),
          ),
        )
      : []
    return targetKey ? list.filter(item => item.targetKey === targetKey) : list
  }
  catch {
    return []
  }
}

export function toggleTextMark(input: {
  targetKey: string
  entryNum?: number
  text: string
  style: TextMarkStyle
}): { marks: TextMark[], active: boolean } {
  const text = input.text.trim().slice(0, 300)
  const current = loadTextMarks()
  if (!text)
    return { marks: current.filter(i => i.targetKey === input.targetKey), active: false }

  const idx = current.findIndex(
    item =>
      item.targetKey === input.targetKey
      && item.entryNum === input.entryNum
      && item.text === text
      && item.style === input.style,
  )

  let next: TextMark[]
  let active = false
  if (idx >= 0) {
    next = current.filter((_, i) => i !== idx)
    active = false
  }
  else {
    next = [
      {
        id: makeLocalId('mark'),
        targetKey: input.targetKey,
        entryNum: input.entryNum,
        text,
        style: input.style,
        createdAt: Date.now(),
      },
      ...current,
    ]
    active = true
  }

  try {
    uni.setStorageSync(MARKS_STORAGE_KEY, next)
  }
  catch {
    // 忽略存储受限异常
  }
  return { marks: next.filter(i => i.targetKey === input.targetKey), active }
}

export function removeTextMark(id: string): TextMark[] {
  const next = loadTextMarks().filter(item => item.id !== id)
  try {
    uni.setStorageSync(MARKS_STORAGE_KEY, next)
  }
  catch {
    // 忽略存储受限异常
  }
  return next
}
