import type { ChapterDetail, ChapterEntry, LongDoc } from '../types'

export interface BookSharePayload {
  title: string
  subtitle: string
  path: string
  query?: string
  copyText: string
  /** 仅分享链接（如我的页面分享整本应用时，不提供“复制书名”按钮） */
  linkOnly?: boolean
}

export function buildBookSharePayload(appTitle: string, appSubtitle: string, readCount = 0, totalChapters = 35): BookSharePayload {
  const progressLine = readCount > 0 ? `我已读完 ${readCount}/${totalChapters} 节。` : ''
  return {
    title: appTitle,
    subtitle: `${progressLine}${appSubtitle}`,
    path: '/subpackages/howtolivebetter/index',
    copyText: `${appSubtitle}${progressLine ? `（${progressLine}）` : ''}`,
    linkOnly: true,
  }
}

export function buildQuoteSharePayload(quote: string, sourceTitle: string, path: string, query?: string): BookSharePayload {
  const cleanQuote = quote.trim()
  return {
    title: `「${cleanQuote.slice(0, 36)}${cleanQuote.length > 36 ? '…' : ''}」`,
    subtitle: sourceTitle,
    path,
    query,
    copyText: `「${cleanQuote}」\n—— ${sourceTitle}`,
  }
}

export function buildChapterSharePayload(chapter: ChapterDetail, appTitle: string): BookSharePayload {
  const title = `第${chapter.num}节 · ${chapter.shortTitle}`
  const subtitle = chapter.intro || `共 ${chapter.entryCount} 条循证生活建议`
  return {
    title: `${title} | ${appTitle}`,
    subtitle,
    path: `/subpackages/howtolivebetter/chapter?num=${chapter.num}`,
    query: `num=${chapter.num}`,
    copyText: [
      `《${appTitle}》${title}`,
      chapter.intro || '',
      `共 ${chapter.entryCount} 条建议`,
    ].filter(Boolean).join('\n'),
  }
}

export function buildEntrySharePayload(entry: ChapterEntry, chapterShortTitle: string, appTitle: string): BookSharePayload {
  const subtitle = entry.plain || entry.benefit || ''
  return {
    title: `${entry.title} | ${appTitle}`,
    subtitle,
    path: `/subpackages/howtolivebetter/chapter?num=${entry.chapterNum}&entry=${entry.entryNum}`,
    query: `num=${entry.chapterNum}&entry=${entry.entryNum}`,
    copyText: [
      `【${appTitle} · 第${entry.chapterNum}节 ${chapterShortTitle} · 第${entry.entryNum}条】`,
      entry.title,
      entry.plain ? `\n说人话：${entry.plain}` : '',
      entry.cost ? `\n成本：${entry.cost}` : '',
      entry.benefit ? `\n收益：${entry.benefit}` : '',
      `\n证据等级：${entry.evidence} 级`,
    ].filter(Boolean).join('\n'),
  }
}

export function buildDocSharePayload(doc: LongDoc, appTitle: string): BookSharePayload {
  return {
    title: `${doc.shortTitle} | ${appTitle}`,
    subtitle: doc.summary || doc.title,
    path: `/subpackages/howtolivebetter/doc-detail?id=${encodeURIComponent(doc.id)}`,
    query: `id=${encodeURIComponent(doc.id)}`,
    copyText: [
      `《${appTitle}》专题：${doc.title}`,
      doc.summary || '',
    ].filter(Boolean).join('\n'),
  }
}
