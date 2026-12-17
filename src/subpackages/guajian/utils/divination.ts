import type { GuidedQuestion } from './guided-question'
import calendar from '@/uni_modules/uni-calendar/calendar.js'

export type QuestionCategory = '感情' | '工作' | '财务' | '学业' | '人际' | '家庭' | '健康' | '出行' | '其他'
const VALID_CATEGORIES: readonly QuestionCategory[] = ['感情', '工作', '财务', '学业', '人际', '家庭', '健康', '出行', '其他']

export function normalizeCategory(value: unknown): QuestionCategory {
  if (typeof value !== 'string' || !value.trim())
    return '其他'
  let decoded = value.trim()
  try {
    decoded = decodeURIComponent(decoded)
  }
  catch {
    // 保留原始文本
  }
  if (decoded === '财运')
    return '财务'
  return (VALID_CATEGORIES as readonly string[]).includes(decoded) ? decoded as QuestionCategory : '其他'
}
export type LineValue = 6 | 7 | 8 | 9

export interface Hexagram {
  key: number
  number: number
  name: string
  symbol: string
  keywords: string[]
  summary: string
  advice: string[]
}

export interface InterpretationSnapshot {
  version: 3
  verdict: {
    tone: 'strong_positive' | 'positive' | 'mixed' | 'cautious' | 'warning'
    toneLabel: string
    score: number
    archetype: string
    headline: string
  }
  conclusion: {
    stance: string
    answer: string
    detail: string
    basis: string
  }
  blindSpot: string
  plainExplanation: string
  actions: Array<{ title: string, detail: string }>
  watchFor: string[]
}

export interface DivinationRecord {
  id: string
  question: string
  category: QuestionCategory
  guidedQuestion?: GuidedQuestion
  createdAt: string
  lines: LineValue[]
  hexagram: Hexagram
  changedHexagram: Hexagram
  movingLines: number[]
  interpretationSnapshot?: InterpretationSnapshot
  reviewNote?: string
  reviewUpdatedAt?: string
}

const trigramOrder = [7, 3, 5, 1, 6, 2, 4, 0] as const
const trigramNames: Record<number, string> = {
  0: '地',
  1: '雷',
  2: '水',
  3: '泽',
  4: '山',
  5: '火',
  6: '风',
  7: '天',
}
const trigramKeywords: Record<number, string> = {
  0: '承载',
  1: '行动',
  2: '洞察',
  3: '沟通',
  4: '止定',
  5: '明辨',
  6: '渗透',
  7: '进取',
}

// 行 = 下卦，列 = 上卦；与三爻二进制编码一一对应，覆盖全部六十四卦。
const kingWenTable = [
  [[1, '乾为天'], [43, '泽天夬'], [14, '火天大有'], [34, '雷天大壮'], [9, '风天小畜'], [5, '水天需'], [26, '山天大畜'], [11, '地天泰']],
  [[10, '天泽履'], [58, '兑为泽'], [38, '火泽睽'], [54, '雷泽归妹'], [61, '风泽中孚'], [60, '水泽节'], [41, '山泽损'], [19, '地泽临']],
  [[13, '天火同人'], [49, '泽火革'], [30, '离为火'], [55, '雷火丰'], [37, '风火家人'], [63, '水火既济'], [22, '山火贲'], [36, '地火明夷']],
  [[25, '天雷无妄'], [17, '泽雷随'], [21, '火雷噬嗑'], [51, '震为雷'], [42, '风雷益'], [3, '水雷屯'], [27, '山雷颐'], [24, '地雷复']],
  [[44, '天风姤'], [28, '泽风大过'], [50, '火风鼎'], [32, '雷风恒'], [57, '巽为风'], [48, '水风井'], [18, '山风蛊'], [46, '地风升']],
  [[6, '天水讼'], [47, '泽水困'], [64, '火水未济'], [40, '雷水解'], [59, '风水涣'], [29, '坎为水'], [4, '山水蒙'], [7, '地水师']],
  [[33, '天山遁'], [31, '泽山咸'], [56, '火山旅'], [62, '雷山小过'], [53, '风山渐'], [39, '水山蹇'], [52, '艮为山'], [15, '地山谦']],
  [[12, '天地否'], [45, '泽地萃'], [35, '火地晋'], [16, '雷地豫'], [20, '风地观'], [8, '水地比'], [23, '山地剥'], [2, '坤为地']],
] as const

const hexagramIndex = kingWenTable.reduce<Record<number, { number: number, name: string, upper: number, lower: number }>>((index, row, lowerRow) => {
  row.forEach(([number, name], upperColumn) => {
    const lower = trigramOrder[lowerRow]
    const upper = trigramOrder[upperColumn]
    index[upper * 8 + lower] = { number, name, upper, lower }
  })
  return index
}, {})

function createHexagram(key: number): Hexagram {
  const item = hexagramIndex[key]
  if (!item)
    return { key, number: 0, name: '未识别卦象', symbol: '☷', keywords: [], summary: '卦象数据不完整，请重新起卦。', advice: ['重新起卦'] }

  const { upper, lower } = item
  return {
    key,
    number: item.number,
    name: item.name,
    symbol: String.fromCodePoint(0x4DC0 + item.number - 1),
    keywords: [trigramKeywords[lower], trigramKeywords[upper], '审时'],
    summary: `本卦为${item.name}，呈现“${trigramNames[upper]}上${trigramNames[lower]}下”的结构。`,
    advice: ['结合现实信息核对当前条件', '优先处理最关键的阻力', '在行动后根据新信息及时校准'],
  }
}

export function getHexagram(lines: LineValue[], transformed = false): Hexagram {
  const key = lines.reduce((value, line, index) => {
    // 变卦仅翻转动爻：老阴(6)变阳、老阳(9)变阴；少阴/少阳保持不变。
    const isYang = transformed ? line === 6 || line === 7 : line === 7 || line === 9
    return value + (isYang ? 2 ** index : 0)
  }, 0)
  return createHexagram(key)
}

export function createRecord(question: string, category: QuestionCategory, lines: LineValue[], guidedQuestion?: GuidedQuestion): DivinationRecord {
  const movingLines = lines.reduce<number[]>((result, line, index) => {
    if (line === 6 || line === 9)
      result.push(index + 1)
    return result
  }, [])
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    question,
    category,
    guidedQuestion,
    createdAt: new Date().toISOString(),
    lines,
    hexagram: getHexagram(lines),
    changedHexagram: getHexagram(lines, true),
    movingLines,
  }
}

/** 历史记录也以当前六爻重算，修复旧版本保存的本卦/变卦。 */
export function rehydrateRecord(record: DivinationRecord): DivinationRecord {
  const movingLines = record.lines.reduce<number[]>((result, line, index) => {
    if (line === 6 || line === 9)
      result.push(index + 1)
    return result
  }, [])
  return {
    ...record,
    category: normalizeCategory(record.category),
    hexagram: getHexagram(record.lines),
    changedHexagram: getHexagram(record.lines, true),
    movingLines,
  }
}

export function lineLabel(line: LineValue) {
  return ({ 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' } as Record<LineValue, string>)[line]
}

export function formatDate(dateString: string) {
  const date = new Date(dateString)
  const lunar = calendar.solar2lunar(date.getFullYear(), date.getMonth() + 1, date.getDate())
  const earthlyBranches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
  const timePeriod = `${earthlyBranches[Math.floor((date.getHours() + 1) / 2) % 12]}时`
  if (lunar === -1)
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · ${timePeriod}`
  return `${lunar.gzYear}年${lunar.IMonthCn}${lunar.IDayCn} · ${timePeriod}`
}

export function formatHomeDate(date = new Date(), isEnglish = false) {
  if (isEnglish) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const hour = date.getHours()
    const period = hour < 6 ? 'Late Night' : hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening'
    return `${months[date.getMonth()]} ${date.getDate()} · ${period}`
  }
  const lunar = calendar.solar2lunar(date.getFullYear(), date.getMonth() + 1, date.getDate())
  const earthlyBranches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
  const timePeriod = `${earthlyBranches[Math.floor((date.getHours() + 1) / 2) % 12]}时`
  if (lunar === -1)
    return `${date.getMonth() + 1}月${date.getDate()}日 · ${timePeriod}`
  return `${lunar.IMonthCn}${lunar.IDayCn} · ${timePeriod}`
}

/** 根据用户设备当天的节气、农历、星期与时段给出首页提示，不使用固定文案。 */
export function getDailyGuidance(date = new Date()) {
  const lunar = calendar.solar2lunar(date.getFullYear(), date.getMonth() + 1, date.getDate())
  const hour = date.getHours()

  if (lunar !== -1) {
    if (lunar.isTerm && lunar.Term)
      return `${lunar.Term} · 宜顺时调息`
    if (lunar.IDayCn === '初一')
      return '月朔 · 宜立一月之念'
    if (lunar.IDayCn === '十五')
      return '月望 · 宜静观省心'
    if (lunar.nWeek === 0 || lunar.nWeek === 6)
      return '周末 · 宜休整相聚'
  }

  if (hour < 6)
    return '夜深 · 宜安神休息'
  if (hour < 9)
    return '清晨 · 宜定下今日所问'
  if (hour < 12)
    return '上午 · 宜梳理轻重缓急'
  if (hour < 14)
    return '午间 · 宜缓一缓再判断'
  if (hour < 18)
    return '午后 · 宜推进一件要事'
  if (hour < 21)
    return '傍晚 · 宜收束今日杂念'
  return '夜晚 · 宜静心观照'
}
