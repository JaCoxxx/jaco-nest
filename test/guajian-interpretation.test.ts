import type { DivinationRecord, LineValue, QuestionCategory } from '../src/subpackages/guajian/utils/divination'
import { describe, expect, it } from 'vitest'
import { buildAiDeepPrompt } from '../src/subpackages/guajian/utils/ai-prompt'
import { getHexagram } from '../src/subpackages/guajian/utils/divination'
import { hexagramProfiles } from '../src/subpackages/guajian/utils/hexagram-profiles'
import { createInterpretation } from '../src/subpackages/guajian/utils/interpretation'
import { analyzeElementDynamics, getMutualHexagram, resolvePrimaryRule } from '../src/subpackages/guajian/utils/yijing-mechanics'

function makeRecord(lines: LineValue[], question: string, category: QuestionCategory = '其他', risk?: 'cashflow' | 'regret'): DivinationRecord {
  const base: DivinationRecord = {
    id: 'test',
    question,
    category,
    createdAt: '2026-08-22T00:00:00.000Z',
    lines,
    hexagram: getHexagram(lines),
    changedHexagram: getHexagram(lines, true),
    movingLines: lines.reduce<number[]>((result, line, index) => {
      if (line === 6 || line === 9)
        result.push(index + 1)
      return result
    }, []),
  }
  if (risk) {
    base.guidedQuestion = {
      category: '财务',
      scenarioId: 'planned_expense',
      scenarioTitle: '近期这笔支出是否应该安排',
      conditionValues: { risk },
      conditionLabels: { risk: risk === 'cashflow' ? '影响现金流' : '买后后悔' },
      text: '我想了解“近期这笔支出是否应该安排”。',
    }
  }
  return base
}

describe('v3 divination interpretation engine', () => {
  it('has complete non-empty profiles for all 64 hexagrams', () => {
    for (let i = 1; i <= 64; i++) {
      const profile = hexagramProfiles[i]
      expect(profile, `missing profile for #${i}`).toBeDefined()
      expect(profile.archetype.length).toBeGreaterThan(0)
      expect(profile.diagnosis.length).toBeGreaterThan(10)
      expect(profile.blindSpot.length).toBeGreaterThan(10)
      expect(profile.leverage.length).toBeGreaterThan(10)
    }
  })

  it('produces distinctly different verdicts for the same hexagram under different moving lines', () => {
    // 乾卦初九动（潜龙勿用） vs 乾卦九五动（飞龙在天，利见大人） vs 乾卦上九动（亢龙有悔）
    const chuJiu = createInterpretation(makeRecord([9, 7, 7, 7, 7, 7], '下周要不要找老板提涨薪', '工作'))
    const jiuWu = createInterpretation(makeRecord([7, 7, 7, 7, 9, 7], '下周要不要找老板提涨薪', '工作'))
    const shangJiu = createInterpretation(makeRecord([7, 7, 7, 7, 7, 9], '下周要不要找老板提涨薪', '工作'))

    expect(jiuWu.verdict.score).toBeGreaterThan(chuJiu.verdict.score)
    expect(jiuWu.verdict.score).toBeGreaterThan(shangJiu.verdict.score)
    expect(chuJiu.yijing.primaryRule.ruleTitle).toContain('聚焦第1位')
    expect(jiuWu.yijing.primaryRule.ruleTitle).toContain('聚焦第5位')
    expect(chuJiu.conclusion.answer).not.toBe(jiuWu.conclusion.answer)
  })

  it('produces sharply differentiated answers for different questions on the exact same hexagram', () => {
    const taiLines: LineValue[] = [7, 7, 7, 8, 8, 8] // 地天泰
    const salary = createInterpretation(makeRecord(taiLines, '本月要不要找老板提涨薪', '工作'))
    const reconcile = createInterpretation(makeRecord(taiLines, '我该不该找前任复合', '感情'))
    const invest = createInterpretation(makeRecord(taiLines, '这只股票现在要不要加仓', '财务'))

    expect(salary.conclusion.answer).not.toBe(reconcile.conclusion.answer)
    expect(salary.conclusion.answer).not.toBe(invest.conclusion.answer)
    expect(salary.actions[0].title).toBe('准备硬筹码再开口')
    expect(reconcile.actions[0].title).toBe('看清旧伤是否真能改')
    expect(invest.actions[0].title).toBe('先锁死最大回撤线')
  })

  it('computes mutual hexagram, five-element dynamics, and Zhu Xi rules for 0-6 moving lines', () => {
    // 地天泰 [7,7,7,8,8,8] -> 互卦为 2,3,4=7,7,8(兑下) + 3,4,5=7,8,8(震上) = 雷泽归妹(54)
    const tai = makeRecord([7, 7, 7, 8, 8, 8], '测试互卦', '工作')
    expect(getMutualHexagram(tai.lines).number).toBe(54)

    // 地天泰：上坤(土)下乾(金) -> 外土生内金（外势生内）
    const dynamics = analyzeElementDynamics(tai.hexagram)
    expect(dynamics.relation).toBe('outer_supports_inner')

    // 0动 -> 本卦卦辞
    expect(resolvePrimaryRule(tai).sourceHexagram).toBe('primary')
    // 2动 -> 以上爻为主
    const twoMoving = resolvePrimaryRule(makeRecord([9, 7, 9, 8, 8, 8], '两动'))
    expect(twoMoving.primaryLine).toBe(3)
    // 4动 -> 变卦两静爻以下爻为主（第2、5爻静 -> 主第2爻）
    const fourMoving = resolvePrimaryRule(makeRecord([9, 7, 9, 6, 8, 6], '四动'))
    expect(fourMoving.sourceHexagram).toBe('changed')
    expect(fourMoving.primaryLine).toBe(2)
    // 5动 -> 变卦唯一静爻（第4爻静）
    const fiveMoving = resolvePrimaryRule(makeRecord([9, 9, 9, 8, 6, 6], '五动'))
    expect(fiveMoving.sourceHexagram).toBe('changed')
    expect(fiveMoving.primaryLine).toBe(4)
    // 乾卦6动 -> 用九
    const sixMovingQian = resolvePrimaryRule(makeRecord([9, 9, 9, 9, 9, 9], '乾六动'))
    expect(sixMovingQian.ruleTitle).toContain('用九')
  })

  it('incorporates guided question risk into direct answer and watchFor', () => {
    const cashflow = createInterpretation(makeRecord([7, 7, 7, 7, 7, 7], '这笔支出是否应该安排', '财务', 'cashflow'))
    const regret = createInterpretation(makeRecord([7, 7, 7, 7, 7, 7], '这笔支出是否应该安排', '财务', 'regret'))

    expect(cashflow.conclusion.answer).toContain('核对本月固定支出和紧急储备')
    expect(regret.conclusion.answer).toContain('等待一个冷静期')
    expect(cashflow.watchFor[0]).toContain('影响现金流')
    expect(regret.watchFor[0]).toContain('买后后悔')
  })

  it('builds a structured AI deep-reading prompt containing full hexagram mechanics and user question', () => {
    const rec = makeRecord([9, 7, 7, 8, 8, 8], '我想在小区门口开一家宠物洗护店，启动资金 15 万值不值得干？', '工作')
    const interpretation = createInterpretation(rec)
    const prompt = buildAiDeepPrompt(rec, interpretation)

    expect(prompt).toContain('宠物洗护店')
    expect(prompt).toContain('当前视角（现状）：第11卦「地天泰」')
    expect(prompt).toContain('互卦（隐情/中间过程）：第54卦「雷泽归妹」')
    expect(prompt).toContain('变化参考（趋向）：第46卦「地风升」')
    expect(prompt).toContain('单点变化 · 聚焦第1位')
    expect(prompt).toContain('外势生内')
    expect(prompt).toContain('一针见血的结论')
  })
})
