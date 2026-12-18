import type { DivinationRecord } from './divination'
import type { DivinationInterpretation } from './interpretation'
import { zhouyiByNumber } from '../data/zhouyi'
import { formatDate, lineLabel } from './divination'

const linePositionNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']

/**
 * 将本地已算好的完整排盘（本/互/变卦、六爻、五行生克、朱熹主断原文）与用户原始问题
 * 组装为高质量 AI 深度解卦提示词，供用户一键复制后发给任意大模型。
 */
export function buildAiDeepPrompt(record: DivinationRecord, interpretation: DivinationInterpretation): string {
  const questionText = record.guidedQuestion?.text || record.question.trim() || '未填写具体问题（请以观势与近期建议为主）'
  const conditionEntries = Object.values(record.guidedQuestion?.conditionLabels || {})
  const linesBoard = [6, 5, 4, 3, 2, 1].map((pos) => {
    const val = record.lines[pos - 1]
    const symbol = val === 7 || val === 9 ? '━━━' : '━ ━'
    const movingMark = record.movingLines.includes(pos) ? '（动）' : ''
    return `  - ${linePositionNames[pos - 1]}：${symbol} ${lineLabel(val)}${movingMark}`
  }).join('\n')

  const changedClassics = zhouyiByNumber[record.changedHexagram.number]
  const focusTextLines = interpretation.yijing.primaryRule.focusTexts
    .map(item => `  - ${item.label}：${item.text}${item.image ? `（象曰：${item.image}）` : ''}`)
    .join('\n')

  const sections: string[] = [
    '请你扮演一位擅长理性决策剖析且熟悉《周易》传统文化隐喻的思考顾问，结合下面我整理的问题背景与结构化参考视角，针对我的具体情况给出 1 对 1 深度拆解。',
    '',
    '【一、我的问题与背景】',
    `- 问题领域：${record.category}`,
    `- 需要梳理的事：${questionText}`,
  ]

  if (conditionEntries.length)
    sections.push(`- 补充情况：${conditionEntries.join('；')}`)

  sections.push(
    `- 记录时间：${formatDate(record.createdAt)}`,
    '',
    '【二、结构化典籍参考框架（请直接基于以下结构进行理性映射与分析）】',
    `- 当前视角（现状）：第${record.hexagram.number}卦「${record.hexagram.name}」`,
    `  - 原文摘录：${interpretation.evidence.judgment}`,
    ...(interpretation.evidence.image ? [`  - 大象：${interpretation.evidence.image}`] : []),
    '- 六位结构（自上而下）：',
    linesBoard,
    `- 重点变化位：${record.movingLines.length ? `第 ${record.movingLines.join('、')} 位` : '无重点变化位'}`,
    `- 互卦（隐情/中间过程）：第${interpretation.yijing.mutualHexagram.number}卦「${interpretation.yijing.mutualHexagram.name}」（${interpretation.yijing.mutualArchetype}）`,
    record.movingLines.length
      ? `- 变化参考（趋向）：第${record.changedHexagram.number}卦「${record.changedHexagram.name}」${changedClassics?.gua_ci ? `（原文：${changedClassics.gua_ci}）` : ''}`
      : '- 变化参考（趋向）：无重点变化位，以当前格局延续为主',
    `- 内外关系参考：${interpretation.yijing.elementDynamics.relationLabel}（外部环境「${interpretation.yijing.elementDynamics.upper.name}·${interpretation.yijing.elementDynamics.upper.nature}」，自身状态「${interpretation.yijing.elementDynamics.lower.name}·${interpretation.yijing.elementDynamics.lower.nature}」）`,
    `- 主参考依据：${interpretation.yijing.primaryRule.ruleTitle}（${interpretation.yijing.primaryRule.ruleReason}）`,
    '- 重点典籍原文：',
    focusTextLines,
    '',
    '【三、回答要求（请严格遵守）】',
    '1. 紧扣我上面提出的具体问题、对象与细节来回答，拒绝放之四海而皆准的职场鸡汤和官话套话。',
    '2. 禁止在结尾写大段免责声明或“请结合现实判断”之类的废话。',
    '3. 请按以下 5 个部分清晰输出：',
    '   - **一针见血的结论**：直接给出明确倾向（做/不做、成算如何、若为二选一请明确对比双方优劣），不要模棱两可。',
    '   - **卦象与局势拆解**：串联本卦（表象）→ 互卦（暗线隐情）→ 变卦（走向）与内外五行生克，并结合主断原文白话解释为什么会这样。',
    '   - **最容易踩的 1~2 个暗坑**：直接点出我在这件事里最容易忽略的盲区或风险点。',
    '   - **可执行破局方案**：给出 3 条具体到动作、沟通切入点或节奏安排的建议。',
    '   - **变盘观察信号**：告诉我接下来如果看到什么现实信号，说明局势正在好转或需要立刻止损。',
  )

  return sections.join('\n')
}
