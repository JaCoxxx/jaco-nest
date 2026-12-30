export type ChapterGroupKey = 'life' | 'money' | 'law' | 'work' | 'family' | 'crisis'

export type EvidenceGrade = 'A' | 'B' | 'C'

export type ReaderFontSize = 'sm' | 'md' | 'lg'

export interface EntryCostTags {
  money?: string
  time?: string
  willpower?: string
  gain?: string
  metric?: string
  audience?: string[]
}

export interface ChapterGuideGroup {
  label: string
  summary: string
}

export interface ChapterMeta {
  num: number
  id: string
  title: string
  shortTitle: string
  group: ChapterGroupKey
  entryCount: number
  intro: string
  guideGroups: ChapterGuideGroup[]
  sourcePath: string
}

export interface EntrySummary {
  id: string
  chapterNum: number
  entryNum: number
  title: string
  plain: string
  evidence: EvidenceGrade
  tags: EntryCostTags
}

export interface ChapterEntry extends EntrySummary {
  cost: string
  benefit: string
  source: string
  note: string
}

export interface ChapterDetail extends ChapterMeta {
  entries: ChapterEntry[]
}

export interface DocSection {
  heading: string
  items: string[]
}

export interface LongDoc {
  id: string
  title: string
  shortTitle: string
  group: 'guide' | 'timeline'
  summary: string
  sections: DocSection[]
  sourcePath: string
}

export interface GuideMeta {
  sourceRepo: string
  license: string
  sourceUpdatedAt: string
  sourceCommit: string
  syncedAt: string
  chapterCount: number
  entryCount: number
  docCount: number
  evidenceCounts: Record<EvidenceGrade, number>
}

export interface CrossReference {
  label: string
  chapterNum: number
  entryNum: number
}

export interface ReadingProgress {
  lastChapterNum: number
  lastEntryNum?: number
  readChapters: number[]
  chapterProgress: Record<number, number>
  updatedAt: number
}

export interface ReaderPrefs {
  fontSize: ReaderFontSize
  compactMode: boolean
}

export interface ReaderNote {
  id: string
  /** 'chapter:1' 或 'doc:xxx' */
  targetKey: string
  entryNum?: number
  quote?: string
  content: string
  likes?: number
  createdAt: number
}

export interface SavedExcerpt {
  id: string
  /** 'chapter:1' 或 'doc:xxx' */
  targetKey: string
  entryNum?: number
  text: string
  sourceLabel: string
  createdAt: number
}

export type TextMarkStyle = 'bold' | 'underline'

export interface TextMark {
  id: string
  /** 'chapter:1' 或 'doc:xxx' */
  targetKey: string
  entryNum?: number
  text: string
  style: TextMarkStyle
  createdAt: number
}
