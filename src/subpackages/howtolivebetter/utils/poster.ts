export type PosterStyleKey = 'book' | 'minimal' | 'dark'

export interface PosterStylePreset {
  key: PosterStyleKey
  bg: string
  cardBg: string
  ink: string
  secondary: string
  muted: string
  accent: string
  border: string
  stampBg: string
  stampInk: string
  hasRuledLines?: boolean
  hasSpine?: boolean
}

export const POSTER_STYLES: Record<PosterStyleKey, PosterStylePreset> = {
  book: {
    key: 'book',
    bg: '#efe6d5',
    cardBg: '#fbf6eb',
    ink: '#2b2118',
    secondary: '#5e4f3f',
    muted: '#8d7c67',
    accent: '#9b3528',
    border: 'rgba(124, 96, 62, 0.34)',
    stampBg: '#9b3528',
    stampInk: '#fdf8ee',
    hasRuledLines: true,
    hasSpine: true,
  },
  minimal: {
    key: 'minimal',
    bg: '#f5f5f3',
    cardBg: '#ffffff',
    ink: '#151515',
    secondary: '#4a4a4a',
    muted: '#8a8a8a',
    accent: '#151515',
    border: 'rgba(20, 20, 20, 0.12)',
    stampBg: '#151515',
    stampInk: '#ffffff',
  },
  dark: {
    key: 'dark',
    bg: '#101012',
    cardBg: '#1a1a1e',
    ink: '#f2ece1',
    secondary: '#c4bcb0',
    muted: '#8a8277',
    accent: '#d4af63',
    border: 'rgba(212, 175, 99, 0.35)',
    stampBg: '#d4af63',
    stampInk: '#161618',
  },
}

export interface PosterDrawData {
  eyebrow: string
  title: string
  body: string
  footer: string
  stampText?: string
  styleKey: PosterStyleKey
}

export interface MinimalCanvasContext {
  fillStyle: string
  strokeStyle: string
  lineWidth: number
  font: string
  textAlign: string
  textBaseline: string
  fillRect: (x: number, y: number, w: number, h: number) => void
  strokeRect: (x: number, y: number, w: number, h: number) => void
  beginPath: () => void
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  stroke: () => void
  fillText: (text: string, x: number, y: number) => void
  measureText: (text: string) => { width: number }
}

const SERIF_FONT = '"Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif'

// 按最大像素宽度将中英文混排文本拆行，保留手动换行并支持最大行数省略。
export function wrapPosterText(
  ctx: Pick<MinimalCanvasContext, 'measureText'>,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const cleaned = (text || '').replace(/\r/g, '').trim()
  if (!cleaned)
    return []

  const paragraphs = cleaned.split('\n').map(p => p.trim()).filter(Boolean)
  const lines: string[] = []

  for (const para of paragraphs) {
    let current = ''
    for (const ch of Array.from(para)) {
      const candidate = current + ch
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current)
        current = ch
        if (lines.length >= maxLines)
          break
      }
      else {
        current = candidate
      }
    }
    if (lines.length >= maxLines)
      break
    if (current)
      lines.push(current)
    if (lines.length >= maxLines)
      break
  }

  if (lines.length > maxLines)
    lines.length = maxLines

  // 若仍有未展示完的内容，在末行尾加省略号
  const joinedLen = lines.join('').length
  const totalLen = paragraphs.join('').length
  if (lines.length === maxLines && joinedLen < totalLen) {
    const last = lines[maxLines - 1]
    lines[maxLines - 1] = last.length > 2 ? `${last.slice(0, -1)}…` : `${last}…`
  }

  return lines
}

export function drawSharePoster(
  ctx: MinimalCanvasContext,
  width: number,
  height: number,
  data: PosterDrawData,
): void {
  const style = POSTER_STYLES[data.styleKey] || POSTER_STYLES.book

  // 外底背景
  ctx.fillStyle = style.bg
  ctx.fillRect(0, 0, width, height)

  // 内页纸面
  const margin = 44
  const cardX = margin
  const cardY = margin
  const cardW = width - margin * 2
  const cardH = height - margin * 2

  ctx.fillStyle = style.cardBg
  ctx.fillRect(cardX, cardY, cardW, cardH)

  // 细横纹（纸质书页风格）
  if (style.hasRuledLines) {
    ctx.strokeStyle = 'rgba(132, 102, 66, 0.08)'
    ctx.lineWidth = 1
    for (let y = cardY + 56; y < cardY + cardH - 40; y += 44) {
      ctx.beginPath()
      ctx.moveTo(cardX + 24, y)
      ctx.lineTo(cardX + cardW - 24, y)
      ctx.stroke()
    }
  }

  // 外框细线
  ctx.strokeStyle = style.border
  ctx.lineWidth = 2
  ctx.strokeRect(cardX, cardY, cardW, cardH)

  // 左侧书脊红线
  if (style.hasSpine) {
    ctx.fillStyle = style.accent
    ctx.fillRect(cardX, cardY, 10, cardH)
  }

  const contentX = cardX + (style.hasSpine ? 58 : 52)
  const contentW = cardW - (style.hasSpine ? 106 : 104)
  let cursorY = cardY + 72

  // 顶部眉标
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = style.muted
  ctx.font = `600 22px ${SERIF_FONT}`
  ctx.fillText(data.eyebrow, contentX, cursorY)

  cursorY += 42
  ctx.strokeStyle = style.border
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(contentX, cursorY)
  ctx.lineTo(contentX + contentW, cursorY)
  ctx.stroke()

  // 装饰大引号
  cursorY += 34
  ctx.fillStyle = style.accent
  ctx.font = `700 84px Georgia, serif`
  ctx.fillText('“', contentX - 8, cursorY - 12)
  cursorY += 64

  // 主标题 / 金句
  ctx.fillStyle = style.ink
  ctx.font = `700 38px ${SERIF_FONT}`
  const titleLines = wrapPosterText(ctx, data.title, contentW, 5)
  for (const line of titleLines) {
    ctx.fillText(line, contentX, cursorY)
    cursorY += 56
  }

  // 正文摘录
  if (data.body && data.body.trim() && data.body.trim() !== data.title.trim()) {
    cursorY += 22
    ctx.fillStyle = style.secondary
    ctx.font = `400 28px ${SERIF_FONT}`
    const maxBodyLines = Math.max(4, Math.min(11, Math.floor((cardY + cardH - 180 - cursorY) / 48)))
    const bodyLines = wrapPosterText(ctx, data.body, contentW, maxBodyLines)
    for (const line of bodyLines) {
      ctx.fillText(line, contentX, cursorY)
      cursorY += 48
    }
  }

  // 底部署名区
  const footerLineY = cardY + cardH - 134
  ctx.strokeStyle = style.border
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(contentX, footerLineY)
  ctx.lineTo(contentX + contentW, footerLineY)
  ctx.stroke()

  // 左侧出处文字
  ctx.fillStyle = style.muted
  ctx.font = `400 23px ${SERIF_FONT}`
  const footerLines = wrapPosterText(ctx, data.footer, contentW - 84, 2)
  let fy = footerLineY + 28
  for (const line of footerLines) {
    ctx.fillText(line, contentX, fy)
    fy += 34
  }

  // 右下角印章
  const stampSize = 56
  const stampX = contentX + contentW - stampSize
  const stampY = footerLineY + 26
  ctx.fillStyle = style.stampBg
  ctx.fillRect(stampX, stampY, stampSize, stampSize)
  ctx.fillStyle = style.stampInk
  ctx.font = `700 28px ${SERIF_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(data.stampText || '摘', stampX + stampSize / 2, stampY + stampSize / 2 + 1)
}
