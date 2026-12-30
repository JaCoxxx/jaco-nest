import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  extractCrossReferences,
  filterEntries,
  getAllChapters,
  getAllDocs,
  getAllEntrySummaries,
  getGuideMeta,
  loadChapterByNum,
} from '@/subpackages/howtolivebetter/utils/catalog'
import { drawSharePoster, POSTER_STYLES, wrapPosterText } from '@/subpackages/howtolivebetter/utils/poster'
import { buildEntrySharePayload, buildQuoteSharePayload, DATA_SOURCE_LABEL } from '@/subpackages/howtolivebetter/utils/share'
import {
  addNote,
  COMPLETE_THRESHOLD,
  getChapterProgressPercent,
  loadNotes,
  loadTextMarks,
  recordChapterProgress,
  removeNote,
  toggleTextMark,
} from '@/subpackages/howtolivebetter/utils/storage'

describe('paper-book theme', () => {
  it('registers paper-book theme metadata and CSS variables', () => {
    const storeSource = readFileSync(resolve(__dirname, '../src/stores/theme.ts'), 'utf8')
    const cssSource = readFileSync(resolve(__dirname, '../src/theme/themes.css'), 'utf8')
    expect(storeSource).toContain('\'paper-book\'')
    expect(cssSource).toContain('.jn-theme-paper-book')
    expect(cssSource).toContain('--jn-color-page-bg: #efe6d5')
  })
})

describe('howtolivebetter catalog & parser', () => {
  it('contains all chapters, entries, and docs consistently', () => {
    const meta = getGuideMeta()
    expect(meta.chapterCount).toBeGreaterThanOrEqual(35)
    expect(meta.entryCount).toBeGreaterThanOrEqual(700)
    expect(meta.docCount).toBeGreaterThanOrEqual(8)
    expect(meta.evidenceCounts.A).toBeGreaterThan(0)
    expect(meta.evidenceCounts.B).toBeGreaterThan(0)
    expect(meta.evidenceCounts.C).toBeGreaterThan(0)
    expect(meta.evidenceCounts.A + meta.evidenceCounts.B + meta.evidenceCounts.C).toBe(meta.entryCount)
    expect(getAllChapters()).toHaveLength(meta.chapterCount)
    expect(getAllEntrySummaries()).toHaveLength(meta.entryCount)
    expect(getAllDocs()).toHaveLength(meta.docCount)
  })

  it('loads individual chapter details on demand', async () => {
    const ch1 = await loadChapterByNum(1)
    expect(ch1).not.toBeNull()
    expect(ch1?.num).toBe(1)
    expect(ch1?.entries.length).toBeGreaterThan(0)
    expect(ch1?.entries[0]?.title).toContain('安全带')
    expect(ch1?.entries[0]?.evidence).toBe('A')
  })

  it('filters entries by keyword, evidence grade, and cost tags', () => {
    const meta = getGuideMeta()
    const gradeA = filterEntries({ evidence: 'A' })
    expect(gradeA.length).toBe(meta.evidenceCounts.A)
    expect(gradeA.every(item => item.evidence === 'A')).toBe(true)

    const seatbelt = filterEntries({ keyword: '安全带', freeOnly: true, highGainOnly: true })
    expect(seatbelt.some(item => item.id === '1-1')).toBe(true)
  })

  it('extracts cross-chapter and same-chapter references', () => {
    const refs = extractCrossReferences(
      '见第 34 节第 12 条（氯苯那敏）。同节内容见第 18 条（借钱写清借条）。',
      8,
    )
    expect(refs).toEqual([
      { label: '第34节第12条 · 氯苯那敏', chapterNum: 34, entryNum: 12 },
      { label: '本节第18条 · 借钱写清借条', chapterNum: 8, entryNum: 18 },
    ])
  })

  it('tracks chapter progress without marking complete until threshold', () => {
    const store = new Map<string, unknown>()
    ;(globalThis as unknown as { uni?: Record<string, unknown> }).uni = {
      getStorageSync: (key: string) => store.get(key),
      setStorageSync: (key: string, val: unknown) => store.set(key, val),
    }

    const p1 = recordChapterProgress(1, 42)
    expect(p1.readChapters).toEqual([])
    expect(getChapterProgressPercent(p1, 1)).toBe(42)

    // 进度回退不会覆盖更高进度
    const p2 = recordChapterProgress(1, 20)
    expect(getChapterProgressPercent(p2, 1)).toBe(42)

    // 达到阈值后才标记为完全已读（100%）
    const p3 = recordChapterProgress(1, COMPLETE_THRESHOLD)
    expect(p3.readChapters).toEqual([1])
    expect(getChapterProgressPercent(p3, 1)).toBe(100)
  })

  it('builds share payload for an individual entry', async () => {
    const ch1 = await loadChapterByNum(1)
    const entry = ch1!.entries[0]
    const payload = buildEntrySharePayload(entry, ch1!.shortTitle, '问序')
    expect(payload.path).toBe('/subpackages/howtolivebetter/chapter?num=1&entry=1')
    expect(payload.title).toContain('问序')
    expect(payload.copyText).toContain(entry.title)
    expect(payload.copyText).toContain('问序')
    expect(payload.copyText).toContain(DATA_SOURCE_LABEL)
    expect(payload.copyText).toContain('证据等级：A')
  })

  it('stores and removes local notes and builds quote share payload', () => {
    const store = new Map<string, unknown>()
    ;(globalThis as unknown as { uni?: Record<string, unknown> }).uni = {
      getStorageSync: (key: string) => store.get(key),
      setStorageSync: (key: string, val: unknown) => store.set(key, val),
    }

    addNote({ targetKey: 'chapter:1', entryNum: 1, quote: '后排也要系', content: '提醒家里人后排系安全带' })
    const notes = loadNotes('chapter:1')
    expect(notes).toHaveLength(1)
    expect(notes[0].content).toBe('提醒家里人后排系安全带')

    removeNote(notes[0].id)
    expect(loadNotes('chapter:1')).toHaveLength(0)

    const quotePayload = buildQuoteSharePayload('后排也要系', '《高性价比人生指南》第1节', '/subpackages/howtolivebetter/chapter?num=1&entry=1')
    expect(quotePayload.copyText).toContain('「后排也要系」')
    expect(quotePayload.copyText).toContain('问序')
    expect(quotePayload.copyText).toContain(DATA_SOURCE_LABEL)
  })

  it('toggles persistent bold and underline text marks independently', () => {
    const store = new Map<string, unknown>()
    ;(globalThis as unknown as { uni?: Record<string, unknown> }).uni = {
      getStorageSync: (key: string) => store.get(key),
      setStorageSync: (key: string, val: unknown) => store.set(key, val),
    }

    const r1 = toggleTextMark({ targetKey: 'chapter:1', entryNum: 1, text: '安全带', style: 'bold' })
    expect(r1.active).toBe(true)
    expect(loadTextMarks('chapter:1')).toHaveLength(1)

    const r2 = toggleTextMark({ targetKey: 'chapter:1', entryNum: 1, text: '安全带', style: 'underline' })
    expect(r2.active).toBe(true)
    expect(loadTextMarks('chapter:1')).toHaveLength(2)

    const r3 = toggleTextMark({ targetKey: 'chapter:1', entryNum: 1, text: '安全带', style: 'bold' })
    expect(r3.active).toBe(false)
    expect(loadTextMarks('chapter:1')).toHaveLength(1)
    expect(loadTextMarks('chapter:1')[0].style).toBe('underline')
  })

  it('wraps text and draws Moments text poster without error', () => {
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'top',
      fillRect: () => {},
      strokeRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      stroke: () => {},
      fillText: () => {},
      measureText: (s: string) => ({ width: s.length * 20 }),
    }
    const lines = wrapPosterText(mockCtx, '第一段非常长的中文句子用于测试自动折行能力\n第二段内容', 160, 3)
    expect(lines.length).toBe(3)
    expect(lines[2].endsWith('…')).toBe(true)

    for (const styleKey of Object.keys(POSTER_STYLES) as Array<keyof typeof POSTER_STYLES>) {
      expect(() => drawSharePoster(mockCtx, 750, 1040, {
        eyebrow: 'HOW TO LIVE BETTER · 书摘',
        title: '坐轿车前排系上安全带，出车祸时被撞死的概率降四成多。',
        body: '美国 2022 年死在车里的人，能查到系没系带的，有一半没系。',
        footer: '高性价比人生指南 · 第 1 节',
        styleKey,
      })).not.toThrow()
    }
  })
})
