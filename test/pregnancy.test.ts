import { createRequire } from 'node:module'
import { describe, expect, it, vi } from 'vitest'
import { formatDate, getGestationInfo, getWeekStartDate, parseDate, resolveLmp } from '../src/subpackages/pregnancy/utils/calc'
import {
  addDailyTodo,
  buildMonthGrid,
  cycleDailyTodoStatus,
  getDailyTodoStatus,
  getDaySummary,
  getRemindableTodosForCloud,
} from '../src/subpackages/pregnancy/utils/calendar'
import { CHECKUP_SCHEDULE, getEffectiveCheckups, getRemindableCheckupsForCloud } from '../src/subpackages/pregnancy/utils/checkups'
import { isCloudConfigured } from '../src/subpackages/pregnancy/utils/cloud'
import { DAD_DO_ITEMS, DAD_DONT_ITEMS, DAD_PHASES, localizeDadDo, localizeDadDont } from '../src/subpackages/pregnancy/utils/dad-guide'
import { BAG_CATEGORIES, PRESET_BAG_ITEMS } from '../src/subpackages/pregnancy/utils/hospital-bag'
import { buildCalendarEventTimestamps, buildIcsContent } from '../src/subpackages/pregnancy/utils/phone-calendar'
import { wrapPosterText } from '../src/subpackages/pregnancy/utils/poster'
import { buildStageReminder, shouldShowReminder } from '../src/subpackages/pregnancy/utils/reminder'
import { filterSafetyItems, SAFETY_CATEGORIES, SAFETY_GUIDE_ITEMS, SAFETY_LEVELS } from '../src/subpackages/pregnancy/utils/safety-guide'
import { findStageByWeek, getAllTodoIds, getEffectiveStageTodos, localizeStage, PREGNANCY_STAGES } from '../src/subpackages/pregnancy/utils/stages'
import { cycleStageTodoStatus, getNextTodoStatus, getStageTodoStatus } from '../src/subpackages/pregnancy/utils/storage'
import { isTemplateConfigured } from '../src/subpackages/pregnancy/utils/subscribe'
import { computeIntervalSec, KICK_DEBOUNCE_MS, recordKickTimestamp, shouldAlertLabor } from '../src/subpackages/pregnancy/utils/tools-storage'
import { getWeeklyGuide, WEEKLY_GUIDES } from '../src/subpackages/pregnancy/utils/weekly'
import { calcBmi, evaluateWeightGain, getBmiCategory, getRecommendedGainRange } from '../src/subpackages/pregnancy/utils/weight'

describe('pregnancy calc', () => {
  it('parses and rejects invalid dates', () => {
    expect(parseDate('2026-02-30')).toBeNull()
    expect(parseDate('abc')).toBeNull()
    expect(formatDate(parseDate('2026-03-05')!)).toBe('2026-03-05')
  })

  it('computes weeks and due date from LMP', () => {
    const info = getGestationInfo({ basis: 'lmp', date: '2026-01-01' }, parseDate('2026-03-12')!)!
    expect(info.totalDays).toBe(70)
    expect(info.weeks).toBe(10)
    expect(info.days).toBe(0)
    expect(info.dueDate).toBe('2026-10-08')
    expect(info.trimester).toBe(1)
  })

  it('derives LMP from due date', () => {
    expect(formatDate(resolveLmp({ basis: 'due', date: '2026-10-08' })!)).toBe('2026-01-01')
    const info = getGestationInfo({ basis: 'due', date: '2026-10-08' }, parseDate('2026-10-08')!)!
    expect(info.weeks).toBe(40)
    expect(info.daysToDue).toBe(0)
    expect(info.progress).toBe(1)
    expect(info.trimester).toBe(3)
  })

  it('returns null before LMP and gives week start', () => {
    expect(getGestationInfo({ basis: 'lmp', date: '2026-05-01' }, parseDate('2026-04-01')!)).toBeNull()
    expect(getWeekStartDate({ basis: 'lmp', date: '2026-01-01' }, 2)).toBe('2026-01-15')
  })
})

describe('pregnancy stages', () => {
  it('covers weeks 0-42 contiguously', () => {
    for (let i = 1; i < PREGNANCY_STAGES.length; i++)
      expect(PREGNANCY_STAGES[i].startWeek).toBe(PREGNANCY_STAGES[i - 1].endWeek + 1)
    expect(PREGNANCY_STAGES[0].startWeek).toBe(0)
    expect(findStageByWeek(12).id).toBe('s03')
    expect(findStageByWeek(99).id).toBe('s09')
  })

  it('has unique todo ids', () => {
    const ids = getAllTodoIds()
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('pregnancy reminder', () => {
  it('counts pending todos and next stage proximity', () => {
    const stage = localizeStage(PREGNANCY_STAGES[2], 'zh-CN') // 10-13 周
    const r = buildStageReminder(stage, 13 * 7 + 3, [stage.todos[0].id])
    expect(r.pending).toBe(stage.todos.length - 1)
    expect(r.daysToNextStage).toBe(14 * 7 - (13 * 7 + 3))
    expect(shouldShowReminder(r, '')).toBe(true)
    expect(shouldShowReminder(r, r.weekKey)).toBe(false)
    const none = buildStageReminder(stage, 11 * 7, stage.todos.map(i => i.id))
    expect(shouldShowReminder(none, '')).toBe(false)
  })

  it('detects unconfigured subscribe templates', () => {
    expect(isTemplateConfigured(['REPLACE_WITH_TEMPLATE_ID'])).toBe(false)
    expect(isTemplateConfigured(['abc123'])).toBe(true)
  })
})

describe('cloud notify logic', () => {
  const require = createRequire(import.meta.url)
  const common = require('../src/uniCloud-alipay/cloudfunctions/common/pregnancy-common/index.js')

  it('finds stage starting today', () => {
    expect(common.stageStartingToday('2026-01-01', '2026-02-12')?.startWeek).toBe(6)
    expect(common.stageStartingToday('2026-01-01', '2026-02-13')).toBeNull()
    expect(common.stageStartingToday('2026-01-01', '2026-01-08')).toBeNull()
  })

  it('uses Beijing date and truncates fields', () => {
    expect(common.todayCN(Date.UTC(2026, 0, 1, 20, 0, 0))).toBe('2026-01-02')
    const data = common.buildMessageData({ title: '一'.repeat(30), tip: 'x' }, '2026-01-02')
    expect(data.thing1.value.length).toBe(20)
  })

  it('validates client and cloud configuration cleanly', () => {
    expect(isCloudConfigured({})).toBe(false)
    expect(isCloudConfigured({
      spaceId: 'env-123',
      spaceAppId: 'app-123',
      accessKey: 'REPLACE_KEY',
      secretKey: 'sec-123',
    })).toBe(false)
    expect(isCloudConfigured({
      spaceId: 'env-123',
      spaceAppId: 'app-123',
      accessKey: 'ak-123',
      secretKey: 'sk-123',
    })).toBe(true)
    expect(common.isConfigured()).toBe(false)
  })

  it('sanitizes calendar todos and builds due-today message data', () => {
    const cleaned = common.sanitizeCalendarTodos([
      { id: '1', date: '2026-12-20', text: 'expired' },
      { id: '2', date: '2026-12-21', text: ' 产检抽血 ' },
      { id: '3', date: '2026-12-21', text: '预约四维' },
      { id: '4', date: 'bad-date', text: 'invalid' },
      { id: '5', date: '2026-12-22', text: '' },
    ], '2026-12-21')
    expect(cleaned.length).toBe(2)
    expect(cleaned[0].text).toBe('产检抽血')

    const due = common.todosDueToday(cleaned, '2026-12-21')
    expect(due.length).toBe(2)
    const msgSingle = common.buildTodoMessageData([due[0]], '2026-12-21')
    expect(msgSingle.thing1.value).toBe('今日孕期待办')
    expect(msgSingle.time3.value).toBe('2026-12-21 09:00')
    expect(msgSingle.thing5.value).toBe('产检抽血')
    const msgMulti = common.buildTodoMessageData(due, '2026-12-21')
    expect(msgMulti.thing5.value).toContain('等2项')
  })
})

describe('pregnancy weekly guides, checkups & tools', () => {
  it('covers weeks 1-40 contiguously with safe clamping', () => {
    expect(WEEKLY_GUIDES.length).toBe(40)
    for (let i = 0; i < 40; i++)
      expect(WEEKLY_GUIDES[i].week).toBe(i + 1)
    expect(getWeeklyGuide(0).week).toBe(1)
    expect(getWeeklyGuide(42).week).toBe(40)
  })

  it('has 17 unique checkup visits with expected fasting markers', () => {
    expect(CHECKUP_SCHEDULE.length).toBe(17)
    const ids = CHECKUP_SCHEDULE.map(item => item.id)
    expect(new Set(ids).size).toBe(17)
    const fastingOrders = CHECKUP_SCHEDULE.filter(item => item.fasting).map(item => item.order)
    expect(fastingOrders).toEqual([5, 6, 8])
  })

  it('has unique preset bag items across all 4 categories', () => {
    const ids = PRESET_BAG_ITEMS.map(item => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const cat of BAG_CATEGORIES)
      expect(PRESET_BAG_ITEMS.some(item => item.category === cat)).toBe(true)
  })

  it('debounces kick counts within 5 minutes', () => {
    const first = recordKickTimestamp([], 1000)
    expect(first.effective).toBe(true)
    const merged = recordKickTimestamp(first.next, 1000 + KICK_DEBOUNCE_MS - 1)
    expect(merged.effective).toBe(false)
    expect(merged.next.length).toBe(1)
    const nextValid = recordKickTimestamp(first.next, 1000 + KICK_DEBOUNCE_MS)
    expect(nextValid.effective).toBe(true)
    expect(nextValid.next.length).toBe(2)
  })

  it('computes contraction intervals and detects labor pattern', () => {
    const now = Date.now()
    expect(computeIntervalSec(null, now)).toBeNull()
    expect(computeIntervalSec(now - 300_000, now)).toBe(300)

    const regular = [
      { id: '1', startAt: now - 60_000, endAt: now - 20_000, durationSec: 40, intervalSec: 300 },
      { id: '2', startAt: now - 360_000, endAt: now - 315_000, durationSec: 45, intervalSec: 300 },
      { id: '3', startAt: now - 660_000, endAt: now - 625_000, durationSec: 35, intervalSec: null },
    ]
    expect(shouldAlertLabor(regular, now)).toBe(true)

    const spaced = [
      { id: '1', startAt: now - 60_000, endAt: now - 20_000, durationSec: 40, intervalSec: 900 },
      { id: '2', startAt: now - 960_000, endAt: now - 920_000, durationSec: 40, intervalSec: 900 },
      { id: '3', startAt: now - 1860_000, endAt: now - 1820_000, durationSec: 40, intervalSec: null },
    ]
    expect(shouldAlertLabor(spaced, now)).toBe(false)
  })

  it('computes BMI, recommended gain range, and status', () => {
    expect(calcBmi(160, 52)).toBe(20.3)
    expect(calcBmi(0, 52)).toBeNull()
    expect(getBmiCategory(17.5)).toBe('underweight')
    expect(getBmiCategory(20.3)).toBe('normal')
    expect(getBmiCategory(25.0)).toBe('overweight')
    expect(getBmiCategory(29.0)).toBe('obese')

    const range = getRecommendedGainRange(20.3, 40)
    expect(range).toEqual({ min: 11.5, max: 16 })
    expect(evaluateWeightGain(8, range)).toBe('low')
    expect(evaluateWeightGain(13, range)).toBe('normal')
    expect(evaluateWeightGain(18, range)).toBe('high')
  })

  it('has complete safety guide coverage and search filtering', () => {
    const ids = SAFETY_GUIDE_ITEMS.map(i => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const cat of SAFETY_CATEGORIES)
      expect(SAFETY_GUIDE_ITEMS.some(i => i.category === cat)).toBe(true)
    for (const lvl of SAFETY_LEVELS)
      expect(SAFETY_GUIDE_ITEMS.some(i => i.level === lvl)).toBe(true)

    const coffee = filterSafetyItems(SAFETY_GUIDE_ITEMS, { query: '咖啡', locale: 'zh-CN' })
    expect(coffee.length).toBeGreaterThan(0)
    expect(coffee.some(i => i.level === 'moderate')).toBe(true)

    const avoidFood = filterSafetyItems(SAFETY_GUIDE_ITEMS, { category: 'food', level: 'avoid', locale: 'en-US' })
    expect(avoidFood.length).toBeGreaterThan(0)
    expect(avoidFood.every(i => i.category === 'food' && i.level === 'avoid')).toBe(true)
  })

  it('builds Monday-first month grid and aggregates day summary', () => {
    const grid = buildMonthGrid(2026, 12)
    expect(grid.length % 7).toBe(0)
    expect(grid.filter(c => c.inMonth).length).toBe(31)
    expect(grid.find(c => c.dateStr === '2026-12-01')?.inMonth).toBe(true)

    const summaryDue = getDaySummary('2026-10-08', {
      profile: { basis: 'lmp', date: '2026-01-01' },
      checkupRecords: { c08: { visitDate: '2026-10-08', bloodSugar: '4.7' } },
      journalEntries: [{ id: 'j1', date: '2026-10-08', note: 'ready' }],
      dailyTodos: [{ id: 't1', date: '2026-10-08', text: '带待产包', done: false }],
    })
    expect(summaryDue.isDueDate).toBe(true)
    expect(summaryDue.gestation?.weeks).toBe(40)
    expect(summaryDue.markers.hasTodo).toBe(true)
    expect(summaryDue.markers.hasCheckup).toBe(true)
    expect(summaryDue.markers.hasJournal).toBe(true)
    expect(summaryDue.markers.hasMilestone).toBe(true)
    expect(summaryDue.matchedCheckups.some(m => m.checkup.id === 'c08' && m.booked)).toBe(true)

    const summaryStageStart = getDaySummary('2026-02-12', {
      profile: { basis: 'lmp', date: '2026-01-01' },
      checkupRecords: {},
      journalEntries: [],
      dailyTodos: [],
    })
    expect(summaryStageStart.gestation?.weeks).toBe(6)
    expect(summaryStageStart.isStageStart).toBe(true)
  })

  it('has unique dad guide items covering all phases in both locales', () => {
    const doIds = DAD_DO_ITEMS.map(item => item.id)
    const dontIds = DAD_DONT_ITEMS.map(item => item.id)
    expect(new Set(doIds).size).toBe(doIds.length)
    expect(new Set(dontIds).size).toBe(dontIds.length)
    for (const phase of DAD_PHASES)
      expect(DAD_DO_ITEMS.some(item => item.phase === phase)).toBe(true)

    const zhDo = localizeDadDo(DAD_DO_ITEMS[0], 'zh-CN')
    const enDont = localizeDadDont(DAD_DONT_ITEMS[0], 'en-US')
    expect(zhDo.text.length).toBeGreaterThan(0)
    expect(enDont.title.length).toBeGreaterThan(0)
    expect(enDont.better.length).toBeGreaterThan(0)
  })

  it('uses common baby size labels and wraps poster text cleanly', () => {
    for (const guide of WEEKLY_GUIDES) {
      expect(guide.fruit.zh).not.toContain('罂粟')
      expect(guide.fruit.en.toLowerCase()).not.toContain('poppy')
    }

    const lines = wrapPosterText(
      { measureText: (s: string) => ({ width: s.length * 10 }) },
      '宝宝发育非常顺利并且开始能够听到妈妈温柔的声音',
      80,
      2,
    )
    expect(lines.length).toBe(2)
    expect(lines[1].endsWith('…')).toBe(true)
  })

  it('merges custom stage todos and hides removed preset todos', () => {
    const stage = localizeStage(PREGNANCY_STAGES[0], 'zh-CN')
    const merged = getEffectiveStageTodos(stage, {
      customTodos: [{ id: 'st-1', stageId: stage.id, text: '预约早期抽血' }],
      hiddenTodoIds: [stage.todos[0].id],
    })
    expect(merged.some(i => i.id === stage.todos[0].id)).toBe(false)
    expect(merged.some(i => i.id === 'st-1' && i.custom && i.text === '预约早期抽血')).toBe(true)
  })

  it('merges custom checkups, hides removed visits, and collects cloud reminders', () => {
    const overrides = {
      customItems: [{
        id: 'cu-1',
        startWeek: 15,
        endWeek: 15,
        title: '复查甲功',
        detail: '空腹抽血',
        fasting: true,
        keyCheckup: false,
      }],
      hiddenIds: ['c01'],
    }
    const list = getEffectiveCheckups('zh-CN', overrides)
    expect(list.some(i => i.id === 'c01')).toBe(false)
    expect(list.some(i => i.id === 'cu-1' && i.custom)).toBe(true)
    expect(list.length).toBe(CHECKUP_SCHEDULE.length)

    const reminders = getRemindableCheckupsForCloud(
      '2026-04-01',
      { basis: 'lmp', date: '2026-01-01' },
      'zh-CN',
      overrides,
      { 'cu-1': { remind: true, visitDate: '2026-04-15' } },
      [],
    )
    expect(reminders.length).toBe(1)
    expect(reminders[0].date).toBe('2026-04-15')
    expect(reminders[0].text).toContain('需空腹')
  })

  it('builds phone calendar timestamps and ICS content for once and daily events', () => {
    const ts = buildCalendarEventTimestamps('2026-12-22', '08:30')
    expect(ts).not.toBeNull()
    expect(ts!.endTime - ts!.startTime).toBe(1800)

    const icsOnce = buildIcsContent({ title: '糖耐检查', date: '2026-12-22', time: '08:30', description: '空腹' })
    expect(icsOnce).toContain('SUMMARY:糖耐检查')
    expect(icsOnce).toContain('BEGIN:VALARM')
    expect(icsOnce).not.toContain('RRULE:FREQ=DAILY')

    const icsDaily = buildIcsContent({ title: '补充叶酸', date: '2026-12-22', time: '20:00', daily: true })
    expect(icsDaily).toContain('RRULE:FREQ=DAILY')
  })

  it('filters cloud todos due at current Beijing time including daily repeats', () => {
    const req = createRequire(import.meta.url)
    const common = req('../src/uniCloud-alipay/cloudfunctions/common/pregnancy-common/index.js')
    expect(common.nowTimeCN(Date.UTC(2026, 11, 22, 1, 15, 0))).toBe('09:15')

    const cleaned = common.sanitizeCalendarTodos([
      { id: 'd1', date: '2026-12-20', text: '吃叶酸', remindTime: '08:00', repeatDaily: true },
      { id: 'o1', date: '2026-12-22', text: '产检', remindTime: '09:00', repeatDaily: false },
      { id: 'o2', date: '2026-12-22', text: '散步', remindTime: '20:00', repeatDaily: false },
    ], '2026-12-22')
    expect(cleaned.length).toBe(3)

    const due = common.todosDueNow(cleaned, '2026-12-22', '09:15', { d1: '2026-12-22' })
    expect(due.map((i: any) => i.id)).toEqual(['o1'])
  })

  it('cycles stage and daily todos through todo -> in_progress -> done -> todo', () => {
    expect(getNextTodoStatus('todo')).toBe('in_progress')
    expect(getNextTodoStatus('in_progress')).toBe('done')
    expect(getNextTodoStatus('done')).toBe('todo')

    // 旧数据兼容：无 status 字段按 done 推断
    expect(getDailyTodoStatus({ done: false })).toBe('todo')
    expect(getDailyTodoStatus({ done: true })).toBe('done')
    expect(getStageTodoStatus('s01-1', ['s01-1'], ['s01-1'])).toBe('done')
    expect(getStageTodoStatus('s01-2', [], ['s01-2'])).toBe('in_progress')

    const store = new Map<string, string>()
    vi.stubGlobal('uni', {
      getStorageSync: (key: string) => store.get(key) ?? '',
      setStorageSync: (key: string, val: string) => {
        store.set(key, val)
      },
    })
    try {
      const s1 = cycleStageTodoStatus('s01-2')
      expect(s1.status).toBe('in_progress')
      expect(s1.inProgressIds).toContain('s01-2')
      expect(s1.doneIds).not.toContain('s01-2')

      const s2 = cycleStageTodoStatus('s01-2')
      expect(s2.status).toBe('done')
      expect(s2.doneIds).toContain('s01-2')
      expect(s2.inProgressIds).not.toContain('s01-2')

      const s3 = cycleStageTodoStatus('s01-2')
      expect(s3.status).toBe('todo')
      expect(s3.doneIds).not.toContain('s01-2')
      expect(s3.inProgressIds).not.toContain('s01-2')

      const added = addDailyTodo('2026-12-22', '每天补充叶酸', { remind: true, remindTime: '08:00', repeatDaily: true })
      const todoId = added[0].id
      expect(getDailyTodoStatus(added[0])).toBe('todo')

      const d1 = cycleDailyTodoStatus(todoId)
      expect(d1[0].status).toBe('in_progress')
      expect(d1[0].done).toBe(false)
      expect(getRemindableTodosForCloud('2026-12-22').map(i => i.id)).toEqual([todoId])

      const d2 = cycleDailyTodoStatus(todoId)
      expect(d2[0].status).toBe('done')
      expect(d2[0].done).toBe(true)
      expect(getRemindableTodosForCloud('2026-12-22')).toEqual([])

      const d3 = cycleDailyTodoStatus(todoId)
      expect(d3[0].status).toBe('todo')
      expect(d3[0].done).toBe(false)
      expect(getRemindableTodosForCloud('2026-12-22').map(i => i.id)).toEqual([todoId])
    }
    finally {
      vi.unstubAllGlobals()
    }
  })
})
