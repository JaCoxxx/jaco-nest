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

const chapterModules = import.meta.glob('../data/generated/chapters/ch-*.json')
const chapterCache = new Map<number, ChapterDetail>()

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

  const padded = String(num).padStart(2, '0')
  const key = `../data/generated/chapters/ch-${padded}.json`
  const loader = chapterModules[key]
  if (loader) {
    const mod = await loader() as { default?: ChapterDetail } | ChapterDetail
    const data = ('default' in mod && mod.default ? mod.default : mod) as ChapterDetail
    chapterCache.set(num, data)
    return data
  }

  // 第 11~35 章拆分在独立分包 howtolivebetter-chapters 中，小程序端通过原生分包异步化加载
  let extendedData: ChapterDetail | null = null
  // #ifdef MP-WEIXIN
  const wxRequire = require as unknown as { async?: (path: string) => Promise<{ loadExtendedChapterByNum?: (n: number) => Promise<ChapterDetail | null> }> }
  if (typeof wxRequire.async === 'function') {
    const extMod = await wxRequire.async('../../howtolivebetter-chapters/loader.js')
    const fn = extMod?.loadExtendedChapterByNum || (globalThis as any).__htlbExtendedChapterLoader
    extendedData = typeof fn === 'function' ? await fn(num) : null
  }
  // #endif
  // #ifndef MP-WEIXIN
  const extMod = await import('../../howtolivebetter-chapters/loader')
  extendedData = await extMod.loadExtendedChapterByNum(num)
  // #endif

  if (extendedData)
    chapterCache.set(num, extendedData)
  return extendedData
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
