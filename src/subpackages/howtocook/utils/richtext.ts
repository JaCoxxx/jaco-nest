export type InlineLinkKind = 'recipe' | 'tip' | 'external'

export interface InlineTextSegment {
  text: string
  href?: string
  kind?: InlineLinkKind
  bold?: boolean
  code?: boolean
}

export type MarkdownBlock
  = | { type: 'heading', text: string }
    | { type: 'quote', text: string }
    | { type: 'list', items: string[] }
    | { type: 'table', headers: string[], rows: string[][] }
    | { type: 'paragraph', text: string }

function classifyHref(href: string): { kind: InlineLinkKind, target: string } | null {
  if (href.startsWith('recipe:'))
    return { kind: 'recipe', target: href.slice('recipe:'.length) }
  if (href.startsWith('tip:'))
    return { kind: 'tip', target: href.slice('tip:'.length) }
  if (/^https?:\/\//i.test(href))
    return { kind: 'external', target: href }
  return null
}

// 解析行内 Markdown：[文字](链接)、裸 URL、**加粗**、`代码高亮`。
export function parseInlineLinks(input: string): InlineTextSegment[] {
  if (!input)
    return []

  const pattern = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|(https?:\/\/[^\s<>()[\]]+)/g
  const segments: InlineTextSegment[] = []
  let lastIndex = 0

  for (const match of input.matchAll(pattern)) {
    const start = match.index ?? 0
    if (start > lastIndex)
      segments.push({ text: input.slice(lastIndex, start) })

    if (match[1] && match[2]) {
      const classified = classifyHref(match[2].trim())
      if (classified) {
        segments.push({
          text: match[1],
          href: classified.target,
          kind: classified.kind,
        })
      }
      else {
        segments.push({ text: match[1] })
      }
    }
    else if (match[3]) {
      segments.push({ text: match[3], bold: true })
    }
    else if (match[4]) {
      segments.push({ text: match[4], code: true })
    }
    else if (match[5]) {
      segments.push({
        text: match[5],
        href: match[5],
        kind: 'external',
      })
    }

    lastIndex = start + match[0].length
  }

  if (lastIndex < input.length)
    segments.push({ text: input.slice(lastIndex) })

  return segments.length ? segments : [{ text: input }]
}

export function stripInlineLinks(input: string): string {
  if (!input)
    return ''
  return input
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
}

function isTableRow(line: string): boolean {
  const trimmed = line.trim()
  return trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2
}

function isTableSeparator(cells: string[]): boolean {
  return cells.length > 0 && cells.every(cell => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, '')))
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .slice(1, -1)
    .split('|')
    .map(cell => cell.trim())
}

// 将格式化后的文档行流解析为结构化 Markdown 块（标题、引用、表格、列表、段落）。
export function parseMarkdownBlocks(lines: string[]): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = []
  let i = 0

  while (i < lines.length) {
    const raw = lines[i]?.trim() || ''
    if (!raw) {
      i += 1
      continue
    }

    // 表格块
    if (isTableRow(raw)) {
      const tableLines: string[][] = []
      while (i < lines.length && isTableRow(lines[i])) {
        const cells = splitTableCells(lines[i])
        if (!isTableSeparator(cells))
          tableLines.push(cells)
        i += 1
      }
      if (tableLines.length) {
        const [headers, ...rows] = tableLines
        blocks.push({ type: 'table', headers, rows })
      }
      continue
    }

    // 小标题
    if (raw.startsWith('### ')) {
      blocks.push({ type: 'heading', text: raw.slice(4).trim() })
      i += 1
      continue
    }
    if (raw.startsWith('【') && raw.endsWith('】') && raw.length > 2) {
      blocks.push({ type: 'heading', text: raw.slice(1, -1).trim() })
      i += 1
      continue
    }

    // 引用块
    if (raw.startsWith('> ')) {
      const quotes: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quotes.push(lines[i].trim().slice(2).trim())
        i += 1
      }
      blocks.push({ type: 'quote', text: quotes.join(' ') })
      continue
    }

    // 无序列表块
    if (raw.startsWith('- ')) {
      const items: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(lines[i].trim().slice(2).trim())
        i += 1
      }
      blocks.push({ type: 'list', items })
      continue
    }

    blocks.push({ type: 'paragraph', text: raw })
    i += 1
  }

  return blocks
}
