import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const vendorRoot = resolve(projectRoot, 'vendor', 'HowToLiveBetter')
const outputDir = resolve(projectRoot, 'src', 'subpackages', 'howtolivebetter', 'data', 'generated')
const coreChaptersDir = resolve(projectRoot, 'src', 'subpackages', 'howtolivebetter-chapters-core', 'chapters')
const extChaptersDir = resolve(projectRoot, 'src', 'subpackages', 'howtolivebetter-chapters', 'chapters')

const CHAPTER_GROUPS = {
  1: 'life',
  2: 'life',
  13: 'life',
  16: 'life',
  24: 'life',
  28: 'life',
  34: 'life',
  35: 'life',
  5: 'money',
  6: 'money',
  7: 'money',
  15: 'money',
  8: 'law',
  9: 'law',
  11: 'law',
  14: 'law',
  21: 'law',
  3: 'work',
  4: 'work',
  12: 'work',
  19: 'work',
  22: 'work',
  23: 'work',
  26: 'work',
  31: 'work',
  32: 'work',
  10: 'family',
  17: 'family',
  18: 'family',
  20: 'family',
  27: 'family',
  30: 'family',
  25: 'crisis',
  29: 'crisis',
  33: 'crisis',
}

const TIMELINE_DOCS = new Set([
  '被裁了之后先做什么',
  '孩子出生前后要办的事',
  '刚确诊慢性病之后',
  '换工作、换城市之前',
])

function cleanInline(raw) {
  return String(raw || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/<(https?:\/\/[^>]+)>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseCostTags(commentLine) {
  const match = commentLine.match(/<!--\s*成本标签[：:]([^-]+)-->/)
  if (!match)
    return {}
  const tags = {}
  for (const token of match[1].trim().split(/\s+/)) {
    const idx = token.indexOf('=')
    if (idx <= 0)
      continue
    const key = token.slice(0, idx).trim()
    const val = token.slice(idx + 1).trim()
    if (key === '钱')
      tags.money = val
    else if (key === '时间')
      tags.time = val
    else if (key === '毅力')
      tags.willpower = val
    else if (key === '收益')
      tags.gain = val
    else if (key === '口径')
      tags.metric = val
    else if (key === '人群')
      tags.audience = val.split(/[,，]/).map(s => s.trim()).filter(Boolean)
  }
  return tags
}

function parseChapterFile(filePath) {
  const filename = basename(filePath, '.md')
  const numMatch = filename.match(/^(\d+)-(.+)$/)
  if (!numMatch)
    return null

  const num = Number.parseInt(numMatch[1], 10)
  const fallbackTitle = numMatch[2].trim()
  const markdown = readFileSync(filePath, 'utf8')
  const lines = markdown.split(/\r?\n/)

  let fullTitle = fallbackTitle
  const introLines = []
  const guideGroups = []
  const entries = []

  let currentEntry = null
  let currentField = ''

  const flushEntry = () => {
    if (!currentEntry)
      return
    currentEntry.cost = currentEntry.cost.trim()
    currentEntry.plain = currentEntry.plain.trim()
    currentEntry.benefit = currentEntry.benefit.trim()
    currentEntry.source = currentEntry.source.trim()
    currentEntry.note = currentEntry.note.trim()
    currentEntry.evidence = (currentEntry.evidence || 'B').trim().slice(0, 1).toUpperCase()
    if (!['A', 'B', 'C'].includes(currentEntry.evidence))
      currentEntry.evidence = 'B'
    entries.push(currentEntry)
    currentEntry = null
    currentField = ''
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed)
      continue
    if (trimmed.startsWith('[← 回总目录]'))
      continue

    const h1Match = trimmed.match(/^#\s+(?:\d+\.\s*)?(\S.*)$/)
    if (h1Match && !currentEntry && entries.length === 0) {
      fullTitle = cleanInline(h1Match[1])
      continue
    }

    const h3Match = trimmed.match(/^###\s+(\d+)\.\s*(\S.*)$/)
    if (h3Match) {
      flushEntry()
      const entryNum = Number.parseInt(h3Match[1], 10)
      currentEntry = {
        id: `${num}-${entryNum}`,
        chapterNum: num,
        entryNum,
        title: cleanInline(h3Match[2]),
        tags: {},
        cost: '',
        plain: '',
        benefit: '',
        evidence: 'B',
        source: '',
        note: '',
      }
      currentField = ''
      continue
    }

    if (!currentEntry) {
      if (trimmed.startsWith('<!--'))
        continue
      const guideMatch = trimmed.match(/^\*\*([^*]+)\*\*[：:]\s*(\S.*)$/)
      if (guideMatch) {
        guideGroups.push({
          label: cleanInline(guideMatch[1]),
          summary: cleanInline(guideMatch[2]),
        })
      }
      else if (!trimmed.startsWith('本节条目按主题分成')) {
        introLines.push(cleanInline(trimmed))
      }
      continue
    }

    if (trimmed.startsWith('<!--')) {
      const parsed = parseCostTags(trimmed)
      if (Object.keys(parsed).length)
        currentEntry.tags = { ...currentEntry.tags, ...parsed }
      continue
    }

    const fieldMatch = trimmed.match(/^-\s*(成本|说人话|收益|证据等级|来源|备注)[：:](.*)$/)
    if (fieldMatch) {
      const key = fieldMatch[1]
      const value = cleanInline(fieldMatch[2])
      if (key === '成本') {
        currentField = 'cost'
        currentEntry.cost = value
      }
      else if (key === '说人话') {
        currentField = 'plain'
        currentEntry.plain = value
      }
      else if (key === '收益') {
        currentField = 'benefit'
        currentEntry.benefit = value
      }
      else if (key === '证据等级') {
        currentField = 'evidence'
        currentEntry.evidence = value
      }
      else if (key === '来源') {
        currentField = 'source'
        currentEntry.source = value
      }
      else if (key === '备注') {
        currentField = 'note'
        currentEntry.note = value
      }
      continue
    }

    // 续行追加到当前字段
    if (currentField && currentField !== 'evidence') {
      const cleaned = cleanInline(trimmed.replace(/^-\s*/, ''))
      if (cleaned)
        currentEntry[currentField] = currentEntry[currentField] ? `${currentEntry[currentField]}\n${cleaned}` : cleaned
    }
  }

  flushEntry()

  const shortTitle = fullTitle.split(/[：:]/)[0].trim()
  const chapterId = String(num).padStart(2, '0')

  return {
    chapterMeta: {
      num,
      id: chapterId,
      title: fullTitle,
      shortTitle,
      group: CHAPTER_GROUPS[num] || 'life',
      entryCount: entries.length,
      intro: introLines.join('\n').slice(0, 420),
      guideGroups,
      sourcePath: `book/${filename}.md`,
    },
    entries,
  }
}

function parseDocFile(filePath) {
  const name = basename(filePath, '.md')
  const markdown = readFileSync(filePath, 'utf8').replace(/<!--[\s\S]*?-->/g, '')
  const lines = markdown.split(/\r?\n/)

  let title = name
  const preamble = []
  const sections = []
  let currentSection = null

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('[← 回总目录]'))
      continue

    const h1 = trimmed.match(/^#\s+(\S.*)$/)
    if (h1 && !currentSection && sections.length === 0) {
      title = cleanInline(h1[1])
      continue
    }

    const h2 = trimmed.match(/^##\s+(\S.*)$/)
    if (h2) {
      currentSection = {
        heading: cleanInline(h2[1]),
        items: [],
      }
      sections.push(currentSection)
      continue
    }

    let formatted = ''
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      formatted = cleanInline(trimmed)
    }
    else if (/^#{3,6}\s+/.test(trimmed)) {
      formatted = `### ${cleanInline(trimmed.replace(/^#{3,6}\s+/, ''))}`
    }
    else if (trimmed.startsWith('>')) {
      formatted = `> ${cleanInline(trimmed.replace(/^>\s*/, ''))}`
    }
    else if (/^[-*+]\s+/.test(trimmed)) {
      formatted = `- ${cleanInline(trimmed.replace(/^[-*+]\s+/, ''))}`
    }
    else {
      formatted = cleanInline(trimmed)
    }

    if (!formatted)
      continue

    if (currentSection)
      currentSection.items.push(formatted)
    else
      preamble.push(formatted)
  }

  const validSections = sections.filter(sec => sec.items.length > 0)
  if (!validSections.length && preamble.length)
    validSections.push({ heading: '', items: preamble })

  const summary = preamble
    .filter(line => !line.startsWith('|') && !line.startsWith('### '))
    .map(line => line.replace(/^[->]\s*/, '').replace(/\*\*([^*]+)\*\*/g, '$1'))
    .join(' ')
    .slice(0, 180)

  return {
    id: name,
    title,
    shortTitle: name,
    group: TIMELINE_DOCS.has(name) ? 'timeline' : 'guide',
    summary,
    sections: validSections,
    sourcePath: `docs/${name}.md`,
  }
}

function readSubmoduleGitMeta() {
  try {
    const output = execFileSync(
      'git',
      ['-C', vendorRoot, 'log', '-1', '--format=%cI|%h'],
      { encoding: 'utf8' },
    ).trim()
    const [sourceUpdatedAt = '', sourceCommit = ''] = output.split('|')
    return { sourceUpdatedAt, sourceCommit }
  }
  catch {
    return { sourceUpdatedAt: '', sourceCommit: '' }
  }
}

function main() {
  if (!existsSync(vendorRoot)) {
    throw new Error(
      `找不到 HowToLiveBetter 子模块目录：${vendorRoot}\n请先运行 git submodule update --init --recursive`,
    )
  }

  const bookRoot = resolve(vendorRoot, 'book')
  const docsRoot = resolve(vendorRoot, 'docs')

  const bookFiles = readdirSync(bookRoot)
    .filter(f => /^\d+-.*\.md$/.test(f))
    .sort()
    .map(f => resolve(bookRoot, f))

  const chapters = []
  const searchIndex = []
  const evidenceCounts = { A: 0, B: 0, C: 0 }

  mkdirSync(coreChaptersDir, { recursive: true })
  mkdirSync(extChaptersDir, { recursive: true })

  let chaptersTotalBytes = 0

  for (const file of bookFiles) {
    const parsed = parseChapterFile(file)
    if (!parsed)
      continue
    chapters.push(parsed.chapterMeta)

    for (const entry of parsed.entries) {
      evidenceCounts[entry.evidence] = (evidenceCounts[entry.evidence] || 0) + 1
      searchIndex.push({
        id: entry.id,
        chapterNum: entry.chapterNum,
        entryNum: entry.entryNum,
        title: entry.title,
        plain: entry.plain,
        evidence: entry.evidence,
        tags: entry.tags,
      })
    }

    const chapterPayload = JSON.stringify({
      ...parsed.chapterMeta,
      entries: parsed.entries,
    })
    chaptersTotalBytes += Buffer.byteLength(chapterPayload)
    const targetChaptersDir = parsed.chapterMeta.num <= 10 ? coreChaptersDir : extChaptersDir
    writeFileSync(resolve(targetChaptersDir, `ch-${parsed.chapterMeta.id}.json`), chapterPayload)
  }

  const docFiles = readdirSync(docsRoot)
    .filter(f => f.endsWith('.md') && f !== '引用对照.md')
    .sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
    .map(f => resolve(docsRoot, f))

  const docs = docFiles.map(parseDocFile).filter(Boolean)

  const { sourceUpdatedAt, sourceCommit } = readSubmoduleGitMeta()
  const meta = {
    sourceRepo: 'eternity4719/HowToLiveBetter',
    license: 'CC BY 4.0',
    sourceUpdatedAt,
    sourceCommit,
    syncedAt: new Date().toISOString(),
    chapterCount: chapters.length,
    entryCount: searchIndex.length,
    docCount: docs.length,
    evidenceCounts,
  }

  const catalogJson = JSON.stringify({ chapters, entries: searchIndex })
  const docsJson = JSON.stringify(docs)
  const metaJson = `${JSON.stringify(meta, null, 2)}\n`

  writeFileSync(resolve(outputDir, 'catalog.json'), catalogJson)
  writeFileSync(resolve(outputDir, 'docs.json'), docsJson)
  writeFileSync(resolve(outputDir, 'meta.json'), metaJson)

  const catalogKb = (Buffer.byteLength(catalogJson) / 1024).toFixed(1)
  const docsKb = (Buffer.byteLength(docsJson) / 1024).toFixed(1)
  const chaptersKb = (chaptersTotalBytes / 1024).toFixed(1)
  console.log(
    `HowToLiveBetter 数据同步完成：${chapters.length} 章、${searchIndex.length} 条建议（A:${evidenceCounts.A} / B:${evidenceCounts.B} / C:${evidenceCounts.C}）、${docs.length} 篇专题长文。`
    + `体积：catalog ${catalogKb} KB，docs ${docsKb} KB，分章正文合计 ${chaptersKb} KB（${sourceUpdatedAt || '未知'} ${sourceCommit}）`,
  )
}

main()
