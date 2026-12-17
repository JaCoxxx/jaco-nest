import type { DivinationRecord, Hexagram, LineValue } from './divination'
import { zhouyiByNumber } from '../data/zhouyi'
import { getHexagram } from './divination'

export type FiveElement = '金' | '木' | '水' | '火' | '土'
export type ElementRelation = 'same' | 'outer_supports_inner' | 'inner_feeds_outer' | 'inner_controls_outer' | 'outer_controls_inner'
export type VerdictTone = 'strong_positive' | 'positive' | 'mixed' | 'cautious' | 'warning'

export interface TrigramProfile {
  code: number
  name: string
  nature: string
  element: FiveElement
  trait: string
  innerMeaning: string
  outerMeaning: string
}

export interface ElementDynamics {
  upper: TrigramProfile
  lower: TrigramProfile
  relation: ElementRelation
  relationLabel: string
  summary: string
}

export interface PrimaryRuleResolution {
  ruleTitle: string
  ruleReason: string
  sourceHexagram: 'primary' | 'changed'
  focusLines: number[]
  primaryLine?: number
  focusTexts: Array<{ label: string, text: string, image: string }>
}

export interface ClassicalSignal {
  tone: VerdictTone
  toneLabel: string
  score: number
  matchedMarkers: string[]
}

export interface YijingMechanics {
  upperTrigram: TrigramProfile
  lowerTrigram: TrigramProfile
  elementDynamics: ElementDynamics
  mutualHexagram: Hexagram
  primaryRule: PrimaryRuleResolution
  signal: ClassicalSignal
}

const trigramProfiles: Record<number, TrigramProfile> = {
  7: { code: 7, name: '乾', nature: '天', element: '金', trait: '刚健主导', innerMeaning: '你内心有主见、想掌舵', outerMeaning: '外部规则强势、标准偏高' },
  3: { code: 3, name: '兑', nature: '泽', element: '金', trait: '沟通喜悦', innerMeaning: '你想谈拢、在意氛围与回应', outerMeaning: '外界重口头承诺、互动活跃但也易变' },
  5: { code: 5, name: '离', nature: '火', element: '火', trait: '明察显露', innerMeaning: '你看得清痛点、情绪也容易上头', outerMeaning: '外部关注度高、透明但也容易暴露短板' },
  1: { code: 1, name: '震', nature: '雷', element: '木', trait: '突发启动', innerMeaning: '你想立刻动起来、打破僵局', outerMeaning: '外界变动快、容易有突发消息' },
  6: { code: 6, name: '巽', nature: '风', element: '木', trait: '渗透权衡', innerMeaning: '你在反复权衡、倾向柔和推进', outerMeaning: '外部风向不定、信息传得快但难定死' },
  2: { code: 2, name: '坎', nature: '水', element: '水', trait: '险阻深沉', innerMeaning: '你心里有顾虑、正承受隐性压力', outerMeaning: '外部阻力真实存在、暗礁比表面多' },
  4: { code: 4, name: '艮', nature: '山', element: '土', trait: '止定边界', innerMeaning: '你倾向守住底线、不想轻举妄动', outerMeaning: '外部卡点明确、短时间内难被强行推开' },
  0: { code: 0, name: '坤', nature: '地', element: '土', trait: '承载配合', innerMeaning: '你在配合大局、以稳妥和容忍为主', outerMeaning: '外部包容度高、重基础与长期兑现' },
}

const generatesMap: Record<FiveElement, FiveElement> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
}

const controlsMap: Record<FiveElement, FiveElement> = {
  木: '土',
  土: '水',
  水: '火',
  火: '金',
  金: '木',
}

export function getTrigramProfile(code: number): TrigramProfile {
  return trigramProfiles[code] || trigramProfiles[0]
}

export function getUpperLowerCodes(hexagram: Hexagram): { upper: number, lower: number } {
  const lower = hexagram.key & 0b111
  const upper = (hexagram.key >> 3) & 0b111
  return { upper, lower }
}

/** 计算互卦：取本卦第 2、3、4 爻为下卦，第 3、4、5 爻为上卦，反映事情隐藏的中间过程与内因。 */
export function getMutualHexagram(lines: LineValue[]): Hexagram {
  const toStatic = (line: LineValue): LineValue => (line === 7 || line === 9 ? 7 : 8)
  const mutualLines: LineValue[] = [
    toStatic(lines[1]),
    toStatic(lines[2]),
    toStatic(lines[3]),
    toStatic(lines[2]),
    toStatic(lines[3]),
    toStatic(lines[4]),
  ]
  return getHexagram(mutualLines)
}

export function analyzeElementDynamics(hexagram: Hexagram): ElementDynamics {
  const { upper: upperCode, lower: lowerCode } = getUpperLowerCodes(hexagram)
  const upper = getTrigramProfile(upperCode)
  const lower = getTrigramProfile(lowerCode)

  if (upper.element === lower.element) {
    return {
      upper,
      lower,
      relation: 'same',
      relationLabel: `内外比和（外${upper.element} · 内${lower.element}）`,
      summary: `外势「${upper.name}·${upper.nature}」与内态「${lower.name}·${lower.nature}」同属${lower.element}，内外步调一致，容易形成共振；但若方向不对也容易一起僵住。`,
    }
  }
  if (generatesMap[upper.element] === lower.element) {
    return {
      upper,
      lower,
      relation: 'outer_supports_inner',
      relationLabel: `外势生内（外${upper.element}生内${lower.element}）`,
      summary: `外势「${upper.name}·${upper.nature}」滋养你所在的「${lower.name}·${lower.nature}」，环境、对方或时机站在你这边，顺势借力事半功倍。`,
    }
  }
  if (generatesMap[lower.element] === upper.element) {
    return {
      upper,
      lower,
      relation: 'inner_feeds_outer',
      relationLabel: `内力耗外（内${lower.element}生外${upper.element}）`,
      summary: `你的「${lower.name}·${lower.nature}」在持续输出给外部「${upper.name}·${upper.nature}」，说明这件事需要你先投入精力或成本，回报不会立刻兑现，要算清值不值得。`,
    }
  }
  if (controlsMap[lower.element] === upper.element) {
    return {
      upper,
      lower,
      relation: 'inner_controls_outer',
      relationLabel: `内克外局（内${lower.element}克外${upper.element}）`,
      summary: `你的「${lower.name}·${lower.nature}」克制外部「${upper.name}·${upper.nature}」，主动权在你手里，只要策略到位就能破局，但过程必然有博弈与摩擦。`,
    }
  }
  return {
    upper,
    lower,
    relation: 'outer_controls_inner',
    relationLabel: `外势克内（外${upper.element}克内${lower.element}）`,
    summary: `外部「${upper.name}·${upper.nature}」压制你的「${lower.name}·${lower.nature}」，眼前阻力不是靠单方面硬撑能消掉的，硬撞容易吃亏，必须借巧力或避其锋芒。`,
  }
}

const linePositionNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']

function readYaoItem(hexagramNumber: number, line: number) {
  const classics = zhouyiByNumber[hexagramNumber]
  return {
    label: `${classics?.name || ''}卦 · ${linePositionNames[line - 1] || `第${line}爻`}`,
    text: classics?.yao_ci?.[line - 1] || '',
    image: classics?.xiao_xiang?.[line - 1] || '',
  }
}

/**
 * 依朱熹《易学启蒙》占法确定主断依据：
 * 0动看本卦卦辞；1动看该动爻；2动看两动爻（以上爻为主）；
 * 3动看本卦+变卦卦辞；4动看变卦两静爻（以下爻为主）；
 * 5动看变卦唯一静爻；6动乾坤看用九/用六，余卦看变卦卦辞。
 */
export function resolvePrimaryRule(record: DivinationRecord): PrimaryRuleResolution {
  const moving = [...record.movingLines].sort((a, b) => a - b)
  const staticLines = [1, 2, 3, 4, 5, 6].filter(line => !moving.includes(line))
  const primaryClassics = zhouyiByNumber[record.hexagram.number]
  const changedClassics = zhouyiByNumber[record.changedHexagram.number]

  if (moving.length === 0) {
    return {
      ruleTitle: '六爻安静 · 断本卦卦辞',
      ruleReason: '本次无动爻，局势短期内不会剧烈翻转，直接以本卦整体大势定调。',
      sourceHexagram: 'primary',
      focusLines: [],
      focusTexts: [{
        label: `本卦「${record.hexagram.name}」卦辞`,
        text: primaryClassics?.gua_ci || '',
        image: primaryClassics?.da_xiang || '',
      }],
    }
  }

  if (moving.length === 1) {
    const line = moving[0]
    return {
      ruleTitle: `一爻独动 · 专断第${line}爻`,
      ruleReason: `全卦唯有${linePositionNames[line - 1]}发动，成败与转折高度聚焦在这一节点，以该爻爻辞为最高断语。`,
      sourceHexagram: 'primary',
      focusLines: [line],
      primaryLine: line,
      focusTexts: [readYaoItem(record.hexagram.number, line)],
    }
  }

  if (moving.length === 2) {
    const upperMoving = moving[1]
    const lowerMoving = moving[0]
    return {
      ruleTitle: `两爻发动 · 以${linePositionNames[upperMoving - 1]}为主`,
      ruleReason: `第${lowerMoving}、${upperMoving}爻同动，依古法“二爻变则以上爻为主”，低爻是起因，高爻定最终走向。`,
      sourceHexagram: 'primary',
      focusLines: [upperMoving, lowerMoving],
      primaryLine: upperMoving,
      focusTexts: [
        readYaoItem(record.hexagram.number, upperMoving),
        readYaoItem(record.hexagram.number, lowerMoving),
      ],
    }
  }

  if (moving.length === 3) {
    return {
      ruleTitle: '三爻变动 · 本卦为现、变卦为趋',
      ruleReason: '变数已占一半，单看本卦会低估变化；须把本卦（当下处境）与变卦（演变去向）合参。',
      sourceHexagram: 'primary',
      focusLines: moving,
      focusTexts: [
        { label: `本卦「${record.hexagram.name}」卦辞（现状）`, text: primaryClassics?.gua_ci || '', image: primaryClassics?.da_xiang || '' },
        { label: `变卦「${record.changedHexagram.name}」卦辞（趋向）`, text: changedClassics?.gua_ci || '', image: changedClassics?.da_xiang || '' },
      ],
    }
  }

  if (moving.length === 4) {
    const lowerStatic = staticLines[0]
    const upperStatic = staticLines[1]
    return {
      ruleTitle: `四爻大动 · 反观变卦${linePositionNames[lowerStatic - 1]}`,
      ruleReason: `旧局已大部分翻转，依古法“四爻变看之卦两静爻，以下爻为主”，未动的根基反而决定结局。`,
      sourceHexagram: 'changed',
      focusLines: [lowerStatic, upperStatic],
      primaryLine: lowerStatic,
      focusTexts: [
        readYaoItem(record.changedHexagram.number, lowerStatic),
        readYaoItem(record.changedHexagram.number, upperStatic),
      ],
    }
  }

  if (moving.length === 5) {
    const onlyStatic = staticLines[0]
    return {
      ruleTitle: `五爻齐变 · 独断变卦${linePositionNames[onlyStatic - 1]}`,
      ruleReason: `大势几乎彻底转向「${record.changedHexagram.name}」，唯独${linePositionNames[onlyStatic - 1]}未动，它是整个局面的唯一锚点。`,
      sourceHexagram: 'changed',
      focusLines: [onlyStatic],
      primaryLine: onlyStatic,
      focusTexts: [readYaoItem(record.changedHexagram.number, onlyStatic)],
    }
  }

  // 6 爻全动
  if (record.hexagram.number === 1) {
    return {
      ruleTitle: '乾卦六爻皆动 · 断用九',
      ruleReason: '刚健到极致而全面转化，“见群龙无首，吉”，不争表面主导权反而最有利。',
      sourceHexagram: 'changed',
      focusLines: [],
      focusTexts: [{ label: '乾卦 · 用九', text: '用九：见群龙无首，吉。', image: '用九，天德不可为首也。' }],
    }
  }
  if (record.hexagram.number === 2) {
    return {
      ruleTitle: '坤卦六爻皆动 · 断用六',
      ruleReason: '柔顺承载到极致，“利永贞”，靠长期定力可把局面彻底盘活。',
      sourceHexagram: 'changed',
      focusLines: [],
      focusTexts: [{ label: '坤卦 · 用六', text: '用六：利永贞。', image: '用六永贞，以大终也。' }],
    }
  }
  return {
    ruleTitle: `六爻全变 · 径断变卦「${record.changedHexagram.name}」`,
    ruleReason: `原局「${record.hexagram.name}」已经彻底翻篇，不要再用旧眼光看这件事，直接以变卦「${record.changedHexagram.name}」作为新局势。`,
    sourceHexagram: 'changed',
    focusLines: [],
    focusTexts: [{
      label: `变卦「${record.changedHexagram.name}」卦辞`,
      text: changedClassics?.gua_ci || '',
      image: changedClassics?.da_xiang || '',
    }],
  }
}

const signalPatterns: Array<{ regex: RegExp, weight: number, label: string }> = [
  { regex: /元吉|大吉|无不利/u, weight: 28, label: '元吉/大吉' },
  { regex: /终吉|贞吉|往吉|征吉|大亨|元亨/u, weight: 18, label: '贞吉/元亨' },
  { regex: /利涉大川|利见大人|利有攸往/u, weight: 12, label: '利涉/利往' },
  { regex: /(?<![不无])吉/u, weight: 14, label: '吉' },
  { regex: /(?<![不无])亨/u, weight: 8, label: '亨' },
  { regex: /无咎|悔亡|无悔/u, weight: 6, label: '无咎/悔亡' },
  { regex: /小吝|有悔|小有言/u, weight: -10, label: '有悔/小吝' },
  { regex: /(?<!小)吝/u, weight: -14, label: '吝' },
  { regex: /[厉艰窒困]|濡其尾/u, weight: -12, label: '厉/险' },
  { regex: /勿用|不利有攸往|无攸利|不可大事|不克/u, weight: -20, label: '勿用/不利' },
  { regex: /终凶|征凶|大凶|凶/u, weight: -28, label: '凶' },
]

/** 从朱熹断法定位到的主断原文 + 五行生克中综合计算吉凶温度计（15~95）。 */
export function evaluateClassicalSignal(
  primaryRule: PrimaryRuleResolution,
  dynamics: ElementDynamics,
  baseBias: number,
): ClassicalSignal {
  const primaryText = primaryRule.focusTexts[0]?.text || ''
  const secondaryText = primaryRule.focusTexts[1]?.text || ''
  let score = 55 + baseBias
  const matchedMarkers: string[] = []

  for (const pattern of signalPatterns) {
    if (pattern.regex.test(primaryText)) {
      score += pattern.weight
      matchedMarkers.push(pattern.label)
    }
    else if (secondaryText && pattern.regex.test(secondaryText)) {
      score += Math.round(pattern.weight * 0.45)
    }
  }

  // 五行生克微调（不喧宾夺主，但体现内外势差）
  if (dynamics.relation === 'outer_supports_inner')
    score += 7
  else if (dynamics.relation === 'same')
    score += 3
  else if (dynamics.relation === 'outer_controls_inner')
    score -= 8
  else if (dynamics.relation === 'inner_feeds_outer')
    score -= 3

  score = Math.max(15, Math.min(95, Math.round(score)))

  if (score >= 76)
    return { tone: 'strong_positive', toneLabel: '上吉 · 顺势可成', score, matchedMarkers }
  if (score >= 62)
    return { tone: 'positive', toneLabel: '偏吉 · 抓住抓手', score, matchedMarkers }
  if (score >= 47)
    return { tone: 'mixed', toneLabel: '平中带变 · 需控节奏', score, matchedMarkers }
  if (score >= 33)
    return { tone: 'cautious', toneLabel: '偏阻 · 暂缓硬推', score, matchedMarkers }
  return { tone: 'warning', toneLabel: '警讯 · 先止损避锋', score, matchedMarkers }
}

export function analyzeYijingMechanics(record: DivinationRecord, baseBias = 0): YijingMechanics {
  const elementDynamics = analyzeElementDynamics(record.hexagram)
  const mutualHexagram = getMutualHexagram(record.lines)
  const primaryRule = resolvePrimaryRule(record)
  const signal = evaluateClassicalSignal(primaryRule, elementDynamics, baseBias)

  return {
    upperTrigram: elementDynamics.upper,
    lowerTrigram: elementDynamics.lower,
    elementDynamics,
    mutualHexagram,
    primaryRule,
    signal,
  }
}
