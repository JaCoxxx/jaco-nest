import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, posix, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const vendorRoot = resolve(projectRoot, 'vendor', 'HowToCook')
const outputDir = resolve(projectRoot, 'src', 'subpackages', 'howtocook', 'data', 'generated')

const CATEGORY_MAP = {
  'vegetable_dish': 'vegetable_dish',
  'meat_dish': 'meat_dish',
  'aquatic': 'aquatic',
  'breakfast': 'breakfast',
  'staple': 'staple',
  'semi-finished': 'semi_finished',
  'semi_finished': 'semi_finished',
  'soup': 'soup',
  'drink': 'drink',
  'condiment': 'condiment',
  'dessert': 'dessert',
}

function collectMarkdownFiles(dir) {
  if (!existsSync(dir))
    return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.'))
      return []
    const fullPath = resolve(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'template')
        return []
      return collectMarkdownFiles(fullPath)
    }
    if (entry.isFile() && entry.name.endsWith('.md') && entry.name.toLowerCase() !== 'readme.md')
      return [fullPath]
    return []
  })
}

function resolveMarkdownHref(rawHref, sourcePath) {
  const cleaned = rawHref.trim().replace(/^<|>$/g, '').split(/\s+/)[0]
  if (!cleaned || cleaned.startsWith('#') || cleaned.startsWith('mailto:'))
    return ''

  // 处理官方站点链接（如 https://cook.aiursoft.com/dishes/... 或 howtocook.aiursoft.com）
  let repoRelative = ''
  if (/^https?:\/\//i.test(cleaned)) {
    const officialMatch = cleaned.match(/^https?:\/\/(?:cook|howtocook)\.aiursoft\.com\/(.+?)\/?$/i)
    if (!officialMatch)
      return cleaned
    try {
      repoRelative = decodeURIComponent(officialMatch[1])
    }
    catch {
      return cleaned
    }
  }
  else {
    const withoutHash = cleaned.split('#')[0].split('?')[0]
    let decoded = withoutHash
    try {
      decoded = decodeURIComponent(withoutHash)
    }
    catch {
      decoded = withoutHash
    }
    const baseDir = posix.dirname(sourcePath)
    repoRelative = posix.normalize(posix.join(baseDir, decoded.replace(/\\/g, '/')))
  }

  repoRelative = repoRelative.replace(/^\/+/, '').replace(/\.md$/i, '')

  if (repoRelative.startsWith('dishes/')) {
    const rest = repoRelative.slice('dishes/'.length)
    const [rawCategory, ...segments] = rest.split('/')
    const category = CATEGORY_MAP[rawCategory]
    if (category && segments.length)
      return `recipe:${category}/${segments.join('/')}`
    return ''
  }

  if (repoRelative.startsWith('tips/')) {
    const tipId = repoRelative.slice('tips/'.length)
    return tipId ? `tip:${tipId}` : ''
  }

  return ''
}

function stripMarkdownInline(raw, sourcePath = '', keepFormatting = false) {
  const withLinks = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_full, label, href) => {
      const cleanLabel = String(label).replace(/\*\*/g, '').replace(/`/g, '').trim()
      if (!cleanLabel)
        return ''
      const resolved = sourcePath ? resolveMarkdownHref(String(href), sourcePath) : ''
      return resolved ? `[${cleanLabel}](${resolved})` : cleanLabel
    })

  let result = withLinks
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
    .replace(/\$\$/g, '')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/<[^>]+>/g, '')

  if (!keepFormatting) {
    result = result
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
  }

  return result.replace(/\s+/g, ' ').trim()
}

function extractListLines(sectionBody, sourcePath = '', preserveBlocks = false) {
  const lines = sectionBody.split(/\r?\n/)
  const results = []

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('<!--') || trimmed.startsWith('!['))
      continue
    if (trimmed === '$$' || trimmed.startsWith('\\begin{') || trimmed.startsWith('\\end{'))
      continue

    // 表格行保留原始管道结构（用于前端渲染为格式化表格）
    if (preserveBlocks && trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const cleanedTableRow = stripMarkdownInline(trimmed, sourcePath, true)
      if (cleanedTableRow)
        results.push(cleanedTableRow)
      continue
    }

    if (/^#{3,6}\s+/.test(trimmed)) {
      const subTitle = stripMarkdownInline(trimmed.replace(/^#{3,6}\s+/, ''), sourcePath, false)
      if (subTitle)
        results.push(preserveBlocks ? `### ${subTitle}` : `【${subTitle}】`)
      continue
    }

    if (preserveBlocks && trimmed.startsWith('>')) {
      const quoteText = stripMarkdownInline(trimmed.replace(/^>\s*/, ''), sourcePath, true)
      if (quoteText)
        results.push(`> ${quoteText}`)
      continue
    }

    if (preserveBlocks && /^[-*+]\s+/.test(trimmed)) {
      const bulletText = stripMarkdownInline(trimmed.replace(/^[-*+]\s+/, ''), sourcePath, true)
      if (bulletText)
        results.push(`- ${bulletText}`)
      continue
    }

    const cleaned = stripMarkdownInline(
      trimmed
        .replace(/^[-*+]\s+/, '')
        .replace(/^\d+[.)、]\s*/, '')
        .replace(/^>\s*/, ''),
      sourcePath,
      true,
    )
    if (cleaned)
      results.push(cleaned)
  }

  return results
}

function splitByH2(markdown) {
  const cleaned = markdown.replace(/<!--[\s\S]*?-->/g, '')
  const lines = cleaned.split(/\r?\n/)
  let title = ''
  const preambleLines = []
  const sections = []
  let currentSection = null

  for (const line of lines) {
    const h1Match = line.match(/^#\s+(.+)/)
    if (h1Match && !title) {
      title = stripMarkdownInline(h1Match[1])
      continue
    }

    const h2Match = line.match(/^##\s+(.+)/)
    if (h2Match) {
      currentSection = {
        heading: stripMarkdownInline(h2Match[1]),
        lines: [],
      }
      sections.push(currentSection)
      continue
    }

    if (currentSection)
      currentSection.lines.push(line)
    else
      preambleLines.push(line)
  }

  return { title, preambleLines, sections }
}

function parseDifficulty(markdown) {
  const match = markdown.match(/预估烹饪难度[：:]\s*([★☆]+)/)
  if (!match)
    return 2
  const stars = (match[1].match(/★/g) || []).length
  return Math.max(1, Math.min(5, stars || 2))
}

function parseSummary(preambleLines, sourcePath = '') {
  const textLines = []
  for (const rawLine of preambleLines) {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('![') || trimmed.includes('预估烹饪难度') || trimmed.includes('预估卡路里'))
      continue
    const cleaned = stripMarkdownInline(trimmed.replace(/^[-*+]\s+/, '').replace(/^>\s*/, ''), sourcePath)
    if (cleaned)
      textLines.push(cleaned)
  }
  const merged = textLines.join(' ')
  return merged.length > 200 ? `${merged.slice(0, 197)}...` : merged
}

function extractImages(markdown, sourcePath) {
  const cleaned = markdown.replace(/<!--[\s\S]*?-->/g, '')
  const baseDir = posix.dirname(sourcePath)
  const urls = []
  const seen = new Set()

  const addCandidate = (rawSrc) => {
    const src = rawSrc.trim().replace(/^<|>$/g, '').split(/\s+/)[0]
    if (!src || src.startsWith('data:'))
      return
    let resolved = src
    if (!/^https?:\/\//i.test(src)) {
      const normalized = posix.normalize(posix.join(baseDir, src.replace(/\\/g, '/')))
      if (normalized.startsWith('..'))
        return
      resolved = normalized
    }
    if (!seen.has(resolved)) {
      seen.add(resolved)
      urls.push(resolved)
    }
  }

  for (const match of cleaned.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g))
    addCandidate(match[1])

  for (const match of cleaned.matchAll(/<img[^>]+src=["']([^"']+)["']/gi))
    addCandidate(match[1])

  return urls.slice(0, 6)
}

function parseRecipeFile(filePath, dishesRoot) {
  const relPath = relative(dishesRoot, filePath).split(sep).join('/')
  const rawCategory = relPath.split('/')[0]
  const category = CATEGORY_MAP[rawCategory]
  if (!category)
    return null

  const markdown = readFileSync(filePath, 'utf8')
  const sourcePath = `dishes/${relPath}`
  const images = extractImages(markdown, sourcePath)
  const { title, preambleLines, sections } = splitByH2(markdown)
  const fallbackName = basename(filePath, '.md')
  const name = (title || fallbackName).replace(/的做法$/, '').trim()

  const ingredients = []
  const calculations = []
  const steps = []
  const tips = []

  for (const sec of sections) {
    const body = sec.lines.join('\n')
    const items = extractListLines(body, sourcePath)
    if (!items.length)
      continue

    if (/原料|工具|材料|食材/.test(sec.heading))
      ingredients.push(...items)
    else if (/计算|比例|配比/.test(sec.heading))
      calculations.push(...items)
    else if (/操作|步骤|做法/.test(sec.heading))
      steps.push(...items)
    else
      tips.push(...items)
  }

  if (!ingredients.length && !steps.length)
    return null

  const id = `${category}/${relPath.slice(rawCategory.length + 1).replace(/\.md$/, '')}`

  return {
    id,
    name,
    category,
    difficulty: parseDifficulty(markdown),
    summary: parseSummary(preambleLines, sourcePath),
    ...(images[0] ? { image: images[0] } : {}),
    ...(images.length > 1 ? { images } : {}),
    ingredients: ingredients.slice(0, 30),
    calculations: calculations.slice(0, 12),
    steps: steps.slice(0, 40),
    tips: tips.slice(0, 12),
    sourcePath,
  }
}

function parseTipFile(filePath, tipsRoot) {
  const relPath = relative(tipsRoot, filePath).split(sep).join('/')
  const markdown = readFileSync(filePath, 'utf8')
  const { title, preambleLines, sections } = splitByH2(markdown)
  const cleanTitle = (title || basename(filePath, '.md')).trim()
  const group = relPath.startsWith('learn/') ? 'learn' : 'advanced'

  const sourcePath = `tips/${relPath}`
  const parsedSections = sections
    .map(sec => ({
      heading: sec.heading,
      items: extractListLines(sec.lines.join('\n'), sourcePath, true).slice(0, 60),
    }))
    .filter(sec => sec.items.length > 0)

  if (!parsedSections.length) {
    const fallbackItems = extractListLines(preambleLines.join('\n'), sourcePath, true).slice(0, 60)
    if (fallbackItems.length)
      parsedSections.push({ heading: '', items: fallbackItems })
  }

  if (!parsedSections.length)
    return null

  return {
    id: relPath.replace(/\.md$/, ''),
    title: cleanTitle,
    group,
    summary: parseSummary(preambleLines, sourcePath),
    sections: parsedSections.slice(0, 16),
    sourcePath,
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
      `找不到 HowToCook 子模块目录：${vendorRoot}\n请先运行 git submodule update --init --recursive`,
    )
  }

  const dishesRoot = resolve(vendorRoot, 'dishes')
  const tipsRoot = resolve(vendorRoot, 'tips')

  const recipeFiles = collectMarkdownFiles(dishesRoot)
  const tipFiles = collectMarkdownFiles(tipsRoot)

  const recipes = recipeFiles
    .map(file => parseRecipeFile(file, dishesRoot))
    .filter(Boolean)
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name, 'zh-Hans-CN'))

  const tips = tipFiles
    .map(file => parseTipFile(file, tipsRoot))
    .filter(Boolean)
    .sort((a, b) => a.group.localeCompare(b.group) || a.title.localeCompare(b.title, 'zh-Hans-CN'))

  const { sourceUpdatedAt, sourceCommit } = readSubmoduleGitMeta()
  const meta = {
    sourceUpdatedAt,
    sourceCommit,
    syncedAt: new Date().toISOString(),
    recipeCount: recipes.length,
    tipCount: tips.length,
    photoRecipeCount: recipes.filter(item => Boolean(item.image)).length,
  }

  mkdirSync(outputDir, { recursive: true })
  const recipesJson = JSON.stringify(recipes)
  const tipsJson = JSON.stringify(tips)
  const metaJson = `${JSON.stringify(meta, null, 2)}\n`

  const recipesPath = resolve(outputDir, 'recipes.json')
  const tipsPath = resolve(outputDir, 'tips.json')
  const metaPath = resolve(outputDir, 'meta.json')
  writeFileSync(recipesPath, recipesJson)
  writeFileSync(tipsPath, tipsJson)
  writeFileSync(metaPath, metaJson)

  const totalKb = ((Buffer.byteLength(recipesJson) + Buffer.byteLength(tipsJson) + Buffer.byteLength(metaJson)) / 1024).toFixed(1)
  console.log(`HowToCook 数据同步完成：${recipes.length} 道菜谱，${tips.length} 篇厨房技巧，总计 ${totalKb} KB（数据源更新：${sourceUpdatedAt || '未知'} ${sourceCommit}）`)
}

main()
