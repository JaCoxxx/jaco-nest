import type { DivinationRecord, LineValue } from '../src/subpackages/guajian/utils/divination'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDailyInterpretation, getDailyRecords, getOrCreateTodayDailyRecord, getTodayDailyRecord, saveDailyReflection } from '../src/subpackages/guajian/utils/daily-hexagram'
import { createRecord, getHexagram } from '../src/subpackages/guajian/utils/divination'
import { buildGuidedQuestion, getQuickQuestions, getScenario, getScenarioActions, guidedCategories } from '../src/subpackages/guajian/utils/guided-question'
import { getCatalogItem, getFavoriteHexagrams, getRelatedRecords, getViewedHexagrams, hexagramCatalog, markHexagramViewed, searchCatalog, toggleFavoriteHexagram } from '../src/subpackages/guajian/utils/hexagram-catalog'
import { clearHistory, deleteHistory, getHistory, getHistoryById, saveHistory, updateHistoryReview } from '../src/subpackages/guajian/utils/history'

const memoryStorage = new Map<string, unknown>()

;(globalThis as unknown as { uni: Record<string, unknown> }).uni = {
  getStorageSync(key: string) {
    return memoryStorage.has(key) ? structuredClone(memoryStorage.get(key)) : ''
  },
  setStorageSync(key: string, value: unknown) {
    memoryStorage.set(key, structuredClone(value))
  },
  removeStorageSync(key: string) {
    memoryStorage.delete(key)
  },
}

beforeEach(() => {
  memoryStorage.clear()
})

describe('guajian history storage', () => {
  it('saves, queries by id, rehydrates legacy category, updates review, and enforces 50-item limit', () => {
    const first = createRecord('测试问题一', '工作', [7, 7, 7, 7, 7, 7])
    saveHistory(first)

    expect(getHistory()).toHaveLength(1)
    expect(getHistoryById(first.id)?.question).toBe('测试问题一')
    expect(getHistoryById('non-existent')).toBeNull()

    updateHistoryReview(first.id, '  实际推进顺利  ')
    const reviewed = getHistoryById(first.id)
    expect(reviewed?.reviewNote).toBe('实际推进顺利')
    expect(reviewed?.reviewUpdatedAt).toBeTruthy()

    // 旧版本分类「财运」在读取时自动迁移为「财务」
    const legacy = { ...first, id: 'legacy-1', category: '财运' as unknown as DivinationRecord['category'] }
    memoryStorage.set('guajian-history', [legacy])
    expect(getHistory()[0].category).toBe('财务')

    // 超过 50 条自动截断
    clearHistory()
    for (let i = 0; i < 55; i++) {
      saveHistory({ ...createRecord(`问题${i}`, '其他', [8, 8, 8, 8, 8, 8]), id: `rec-${i}` })
    }
    const all = getHistory()
    expect(all).toHaveLength(50)
    expect(all[0].id).toBe('rec-54')

    const remaining = deleteHistory('rec-54')
    expect(remaining).toHaveLength(49)
    expect(getHistoryById('rec-54')).toBeNull()
  })
})

describe('guajian daily hexagram', () => {
  it('is idempotent within the same day and persists reflection updates', () => {
    const day = new Date('2026-10-01T09:30:00')
    expect(getTodayDailyRecord(day)).toBeNull()

    const created = getOrCreateTodayDailyRecord(day)
    const again = getOrCreateTodayDailyRecord(day)
    expect(again.date).toBe('2026-10-01')
    expect(again.lines).toEqual(created.lines)
    expect(getDailyRecords()).toHaveLength(1)

    saveDailyReflection('2026-10-01', 'done', '完成了第一步')
    const updated = getTodayDailyRecord(day)
    expect(updated?.reflection?.status).toBe('done')
    expect(updated?.reflection?.note).toBe('完成了第一步')

    const fuLines: LineValue[] = [9, 8, 8, 8, 8, 8]
    const fuInterpretation = createDailyInterpretation({
      date: '2026-10-02',
      createdAt: '2026-10-02T00:00:00.000Z',
      lines: fuLines,
      hexagram: getHexagram(fuLines),
      changedHexagram: getHexagram(fuLines, true),
      movingLines: [1],
    })
    expect(fuInterpretation.theme).toBe('从小处重新开始')
  })
})

describe('guajian hexagram catalog', () => {
  it('indexes all 64 hexagrams, supports search, favorites, viewed tracking, and related records', () => {
    expect(hexagramCatalog).toHaveLength(64)
    expect(getCatalogItem(1)?.fullName).toBe('乾为天')
    expect(getCatalogItem(64)?.fullName).toBe('火水未济')
    expect(getCatalogItem(99)).toBeNull()

    expect(searchCatalog('乾为天').map(item => item.number)).toContain(1)
    expect(searchCatalog('小狐汔济').map(item => item.number)).toContain(64)

    expect(toggleFavoriteHexagram(11)).toEqual([11])
    expect(toggleFavoriteHexagram(1)).toEqual([1, 11])
    expect(toggleFavoriteHexagram(11)).toEqual([1])
    expect(getFavoriteHexagrams()).toEqual([1])

    markHexagramViewed(5)
    markHexagramViewed(12)
    markHexagramViewed(5)
    expect(getViewedHexagrams()).toEqual([5, 12])

    // 乾卦初九动 -> 变卦为天风姤(44)
    const movingRecord = createRecord('测试关联', '工作', [9, 7, 7, 7, 7, 7])
    saveHistory(movingRecord)
    expect(getRelatedRecords(1)).toHaveLength(1)
    expect(getRelatedRecords(44)).toHaveLength(1)
    expect(getRelatedRecords(2)).toHaveLength(0)
  })
})

describe('guajian guided questions', () => {
  it('maps every quick question to a valid scenario and prioritizes risk actions', () => {
    for (const category of guidedCategories) {
      const items = getQuickQuestions(category)
      expect(items.length, `category ${category} should have quick questions`).toBeGreaterThan(0)
      for (const item of items) {
        expect(getScenario(item.scenarioId), `scenario ${item.scenarioId} should exist`).toBeDefined()
      }
    }

    const scenario = getScenario('accept_opportunity')!
    const guided = buildGuidedQuestion(scenario, { stage: 'negotiating', risk: 'terms' })
    expect(guided.text).toContain('已经进入沟通或谈判')
    expect(guided.text).toContain('承诺能否落实')

    const actions = getScenarioActions(guided)
    expect(actions).toHaveLength(4)
    expect(actions[0]).toContain('写入正式约定')
  })
})
