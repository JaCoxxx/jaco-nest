export type PregnancyPosterStyle = 'blush' | 'mist' | 'night'

export interface PregnancyPosterData {
  appName: string
  trimester: string
  weekLabel: string
  dueLine: string
  progressLabel: string
  daysPassedLabel: string
  progressRatio: number
  babyTitle: string
  milestone: string
  footer: string
  styleKey: PregnancyPosterStyle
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
  arc: (x: number, y: number, r: number, s: number, e: number) => void
  fill: () => void
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => void
  closePath: () => void
  stroke: () => void
  fillText: (text: string, x: number, y: number) => void
  measureText: (text: string) => { width: number }
}

interface PosterPalette {
  bg: string
  card: string
  border: string
  ink: string
  secondary: string
  muted: string
  accent: string
  accentSoft: string
  track: string
}

const PALETTES: Record<PregnancyPosterStyle, PosterPalette> = {
  blush: {
    bg: '#fdeef3',
    card: '#fff9fb',
    border: 'rgba(190, 110, 136, 0.25)',
    ink: '#3a232b',
    secondary: '#6b4d57',
    muted: '#9b7b86',
    accent: '#cc5d80',
    accentSoft: '#fbe6ed',
    track: '#f2dae2',
  },
  mist: {
    bg: '#e6f2ea',
    card: '#f8fcf9',
    border: 'rgba(61, 131, 97, 0.22)',
    ink: '#1f332c',
    secondary: '#456157',
    muted: '#738f84',
    accent: '#3d8361',
    accentSoft: '#e4f2e9',
    track: '#d1e5d8',
  },
  night: {
    bg: '#0f1116',
    card: '#1b1e26',
    border: 'rgba(212, 175, 99, 0.35)',
    ink: '#f3ede2',
    secondary: '#cfc6b6',
    muted: '#968e80',
    accent: '#d4af63',
    accentSoft: 'rgba(212, 175, 99, 0.14)',
    track: 'rgba(255, 255, 255, 0.14)',
  },
}

const SANS_FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'

function drawRoundedRect(
  ctx: MinimalCanvasContext,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export function wrapPosterText(
  ctx: Pick<MinimalCanvasContext, 'measureText'>,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = []
  const paragraphs = text.split('\n')
  for (const para of paragraphs) {
    let line = ''
    for (const ch of para) {
      const next = line + ch
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line)
        line = ch
        if (lines.length >= maxLines) {
          lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`
          return lines
        }
      }
      else {
        line = next
      }
    }
    if (line) {
      lines.push(line)
      if (lines.length >= maxLines)
        return lines
    }
  }
  return lines
}

export function drawPregnancyPoster(
  ctx: MinimalCanvasContext,
  width: number,
  height: number,
  data: PregnancyPosterData,
) {
  const p = PALETTES[data.styleKey]

  // 背景
  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, width, height)

  // 装饰圆晕
  ctx.fillStyle = p.accentSoft
  ctx.beginPath()
  ctx.arc(width - 90, 120, 140, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(80, height - 110, 120, 0, Math.PI * 2)
  ctx.fill()

  // 主卡片
  const cardX = 56
  const cardY = 76
  const cardW = width - cardX * 2
  const cardH = height - cardY * 2
  ctx.fillStyle = p.card
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36)
  ctx.fill()
  ctx.strokeStyle = p.border
  ctx.lineWidth = 2
  ctx.stroke()

  const innerX = cardX + 54
  const innerW = cardW - 108

  // 顶部品牌与阶段胶囊
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = p.accent
  ctx.font = `700 28px ${SANS_FONT}`
  ctx.fillText(data.appName, innerX, cardY + 76)

  ctx.font = `600 22px ${SANS_FONT}`
  const pillW = Math.max(120, ctx.measureText(data.trimester).width + 44)
  const pillH = 48
  const pillX = cardX + cardW - 54 - pillW
  const pillY = cardY + 52
  ctx.fillStyle = p.accentSoft
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 24)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.fillStyle = p.accent
  ctx.fillText(data.trimester, pillX + pillW / 2, pillY + pillH / 2)

  // 细分割线
  ctx.strokeStyle = p.border
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(innerX, cardY + 132)
  ctx.lineTo(innerX + innerW, cardY + 132)
  ctx.stroke()

  // 孕周大标题
  ctx.textAlign = 'left'
  ctx.fillStyle = p.ink
  ctx.font = `800 72px ${SANS_FONT}`
  ctx.fillText(data.weekLabel, innerX, cardY + 238)

  ctx.fillStyle = p.secondary
  ctx.font = `400 28px ${SANS_FONT}`
  ctx.fillText(data.dueLine, innerX, cardY + 310)

  // 进度条
  const barY = cardY + 382
  const barH = 20
  const ratio = Math.max(0, Math.min(1, data.progressRatio))
  ctx.fillStyle = p.track
  drawRoundedRect(ctx, innerX, barY, innerW, barH, 10)
  ctx.fill()
  if (ratio > 0) {
    ctx.fillStyle = p.accent
    drawRoundedRect(ctx, innerX, barY, Math.max(barH, innerW * ratio), barH, 10)
    ctx.fill()
  }

  ctx.font = `500 24px ${SANS_FONT}`
  ctx.fillStyle = p.muted
  ctx.textAlign = 'left'
  ctx.fillText(data.progressLabel, innerX, barY + 52)
  ctx.textAlign = 'right'
  ctx.fillText(data.daysPassedLabel, innerX + innerW, barY + 52)

  // 宝宝大小与里程碑框
  const boxY = cardY + 494
  const boxH = 210
  ctx.fillStyle = p.accentSoft
  drawRoundedRect(ctx, innerX, boxY, innerW, boxH, 24)
  ctx.fill()

  ctx.textAlign = 'left'
  ctx.fillStyle = p.accent
  ctx.font = `700 28px ${SANS_FONT}`
  ctx.fillText(data.babyTitle, innerX + 34, boxY + 56)

  ctx.fillStyle = p.ink
  ctx.font = `400 28px ${SANS_FONT}`
  const milestoneLines = wrapPosterText(ctx, data.milestone, innerW - 68, 3)
  milestoneLines.forEach((line, idx) => {
    ctx.fillText(line, innerX + 34, boxY + 112 + idx * 42)
  })

  // 底部落款
  ctx.strokeStyle = p.border
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(innerX, cardY + cardH - 110)
  ctx.lineTo(innerX + innerW, cardY + cardH - 110)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = p.muted
  ctx.font = `400 22px ${SANS_FONT}`
  ctx.fillText(data.footer, width / 2, cardY + cardH - 64)
}
