import type {
  ChapterDetail,
  ChapterGroupKey,
  ChapterMeta,
  CrossReference,
  EntrySummary,
  EvidenceGrade,
  GuideMeta,
  LongDoc,
} from '../types'
import catalogRaw from '../data/generated/catalog.json'
import docsRaw from '../data/generated/docs.json'
import metaRaw from '../data/generated/meta.json'

interface CatalogData {
  chapters: ChapterMeta[]
  entries: EntrySummary[]
}

const catalogData = catalogRaw as unknown as CatalogData
const docsData = docsRaw as unknown as LongDoc[]
const metaData = metaRaw as unknown as GuideMeta

const chapterCache = new Map<number, ChapterDetail>()
let chapterPreloadTriggered = false

export function preloadChapterSubpackages(): void {
  if (chapterPreloadTriggered)
    return
  chapterPreloadTriggered = true
  // #ifdef MP-WEIXIN
  try {
    const wxRequire = require as unknown as {
      async?: (path: string) => Promise<unknown>
    }
    if (typeof wxRequire.async === 'function') {
      wxRequire.async('../../howtolivebetter-chapters-core/loader.js').catch(() => {})
      wxRequire.async('../../howtolivebetter-chapters/loader.js').catch(() => {})
    }
  }
  catch {
    // 预加载失败不影响正常点击章节时的按需加载
  }
  // #endif
}

export const CHAPTER_GROUP_ORDER: ChapterGroupKey[] = [
  'life',
  'money',
  'law',
  'work',
  'family',
  'crisis',
]

export function getGuideMeta(): GuideMeta {
  return metaData
}

export function getAllChapters(): ChapterMeta[] {
  return catalogData.chapters
}

export function getChapterMeta(num: number): ChapterMeta | undefined {
  return catalogData.chapters.find(ch => ch.num === num)
}

export function getAllEntrySummaries(): EntrySummary[] {
  return catalogData.entries
}

export function getEntrySummaryById(id: string): EntrySummary | undefined {
  return catalogData.entries.find(item => item.id === id)
}

export function getAllDocs(): LongDoc[] {
  return docsData
}

export function getDocById(id: string): LongDoc | undefined {
  return docsData.find(doc => doc.id === id)
}

export async function loadChapterByNum(num: number): Promise<ChapterDetail | null> {
  if (chapterCache.has(num))
    return chapterCache.get(num)!

  // 第 1~10 章拆分在 howtolivebetter-chapters-core，第 11~35 章在 howtolivebetter-chapters，均通过分包异步化加载
  const isCore = num >= 1 && num <= 10
  let loadedData: ChapterDetail | null = null
  // #ifdef MP-WEIXIN
  const wxRequire = require as unknown as {
    async?: (path: string) => Promise<{
      loadCoreChapterByNum?: (n: number) => Promise<ChapterDetail | null>
      loadExtendedChapterByNum?: (n: number) => Promise<ChapterDetail | null>
    }>
  }
  if (typeof wxRequire.async === 'function') {
    const loaderPath = isCore
      ? '../../howtolivebetter-chapters-core/loader.js'
      : '../../howtolivebetter-chapters/loader.js'
    const mod = await wxRequire.async(loaderPath)
    const fn = isCore
      ? (mod?.loadCoreChapterByNum || (globalThis as any).__htlbCoreChapterLoader)
      : (mod?.loadExtendedChapterByNum || (globalThis as any).__htlbExtendedChapterLoader)
    loadedData = typeof fn === 'function' ? await fn(num) : null
  }
  // #endif
  // #ifndef MP-WEIXIN
  if (isCore) {
    const coreMod = await import('../../howtolivebetter-chapters-core/loader')
    loadedData = await coreMod.loadCoreChapterByNum(num)
  }
  else {
    const extMod = await import('../../howtolivebetter-chapters/loader')
    loadedData = await extMod.loadExtendedChapterByNum(num)
  }
  // #endif

  if (loadedData)
    chapterCache.set(num, loadedData)
  return loadedData
}

export interface SearchFilterOptions {
  keyword?: string
  evidence?: EvidenceGrade | 'all'
  freeOnly?: boolean
  lowTimeOnly?: boolean
  noWillpowerOnly?: boolean
  highGainOnly?: boolean
  group?: ChapterGroupKey | 'all'
}

export function filterEntries(options: SearchFilterOptions): EntrySummary[] {
  const kw = (options.keyword || '').trim().toLowerCase()
  const allowedChapters = options.group && options.group !== 'all'
    ? new Set(catalogData.chapters.filter(c => c.group === options.group).map(c => c.num))
    : null

  return catalogData.entries.filter((entry) => {
    if (allowedChapters && !allowedChapters.has(entry.chapterNum))
      return false
    if (options.evidence && options.evidence !== 'all' && entry.evidence !== options.evidence)
      return false
    if (options.freeOnly && entry.tags.money !== '0')
      return false
    if (options.lowTimeOnly && entry.tags.time !== '少')
      return false
    if (options.noWillpowerOnly && entry.tags.willpower !== '否')
      return false
    if (options.highGainOnly && entry.tags.gain !== '大')
      return false
    if (kw) {
      const hay = `${entry.title} ${entry.plain} ${entry.tags.metric || ''} ${(entry.tags.audience || []).join(' ')}`.toLowerCase()
      return hay.includes(kw)
    }
    return true
  })
}

// 解析正文/备注中的书内交叉引用（例如「见第 34 节第 12 条（氯苯那敏）」「见第 18 条（借条）」）。
export function extractCrossReferences(text: string, currentChapterNum: number): CrossReference[] {
  if (!text)
    return []

  const results: CrossReference[] = []
  const seen = new Set<string>()

  const fullPattern = /第\s*(\d+)\s*节第\s*(\d+)\s*条(?:\s*[（(]([^）)]+)[）)])?/g
  for (const match of text.matchAll(fullPattern)) {
    const chapterNum = Number.parseInt(match[1], 10)
    const entryNum = Number.parseInt(match[2], 10)
    const key = `${chapterNum}-${entryNum}`
    if (!seen.has(key) && getChapterMeta(chapterNum)) {
      seen.add(key)
      const hint = match[3]?.trim()
      results.push({
        label: hint ? `第${chapterNum}节第${entryNum}条 · ${hint}` : `第${chapterNum}节第${entryNum}条`,
        chapterNum,
        entryNum,
      })
    }
  }

  // 同章引用：「见第 18 条（...）」且前面不紧跟「节」
  const localPattern = /(?<!节)第\s*(\d+)\s*条(?:\s*[（(]([^）)]+)[）)])?/g
  for (const match of text.matchAll(localPattern)) {
    const entryNum = Number.parseInt(match[1], 10)
    const key = `${currentChapterNum}-${entryNum}`
    if (!seen.has(key)) {
      seen.add(key)
      const hint = match[2]?.trim()
      results.push({
        label: hint ? `本节第${entryNum}条 · ${hint}` : `本节第${entryNum}条`,
        chapterNum: currentChapterNum,
        entryNum,
      })
    }
  }

  return results.slice(0, 6)
}
