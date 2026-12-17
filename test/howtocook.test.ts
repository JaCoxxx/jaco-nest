import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { i18n, persistLocale } from '../src/i18n'
import { useCookingTimerStore } from '../src/stores/cooking-timer'
import { useDietaryStore } from '../src/stores/dietary'
import {
  filterRecipes,
  filterTips,
  findRecipesByIngredients,
  formatSourceUpdatedText,
  getAllRecipes,
  getAllTips,
  getDataSourceMeta,
  getMealTimeContext,
  getRecipeById,
  pickRandomRecipe,
  pickSmartRandomRecipe,
  resolveRecipeImageUrl,
} from '../src/subpackages/howtocook/utils/catalog'
import { matchRecipeDietary } from '../src/subpackages/howtocook/utils/dietary'
import { parseInlineLinks, parseMarkdownBlocks, stripInlineLinks } from '../src/subpackages/howtocook/utils/richtext'
import { buildRecipeSharePayload, buildTipSharePayload } from '../src/subpackages/howtocook/utils/share'
import {
  addShoppingItems,
  clearAllShoppingItems,
  clearCheckedShoppingItems,
  decrementRecipeCooked,
  getCheckedSteps,
  getCookedRecord,
  getCookedStats,
  getFavoriteIds,
  getShoppingList,
  markRecipeCooked,
  resetRecipeSteps,
  toggleFavoriteRecipe,
  toggleRecipeStep,
  toggleShoppingItem,
} from '../src/subpackages/howtocook/utils/storage'
import { extractStepDurations, formatTimerClock } from '../src/subpackages/howtocook/utils/timer'
import { exportBackupJson, importBackupJson } from '../src/utils/backup'

describe('howtocook catalog and i18n', () => {
  it('loads recipes and tips from generated dataset', () => {
    const recipes = getAllRecipes('zh-CN')
    const tips = getAllTips('zh-CN')
    const meta = getDataSourceMeta()
    expect(recipes.length).toBeGreaterThan(50)
    expect(tips.length).toBeGreaterThan(5)
    expect(meta.sourceUpdatedAt).toMatch(/^\d{4}-\d{2}-\d{2}/)
    expect(formatSourceUpdatedText(meta)).toContain(meta.sourceUpdatedAt.slice(0, 10))
  })

  it('applies English overrides for curated recipes and falls back cleanly', () => {
    const zhRecipes = getAllRecipes('zh-CN')
    const tomatoEggsZh = zhRecipes.find(item => item.name === '西红柿炒鸡蛋')
    expect(tomatoEggsZh).toBeDefined()

    const tomatoEggsEn = getRecipeById(tomatoEggsZh!.id, 'en-US')
    expect(tomatoEggsEn?.hasEnglishTranslation).toBe(true)
    expect(tomatoEggsEn?.displayName).toBe('Scrambled Eggs with Tomatoes')
  })

  it('filters recipes by category, difficulty, and keyword', () => {
    const enRecipes = getAllRecipes('en-US')
    const matched = filterRecipes(enRecipes, { keyword: 'tomato' })
    expect(matched.length).toBeGreaterThan(0)

    const easyMeat = filterRecipes(enRecipes, { category: 'meat_dish', difficulty: 2 })
    expect(easyMeat.every(item => item.category === 'meat_dish' && item.difficulty === 2)).toBe(true)
  })

  it('picks a random recipe excluding current id when pool > 1', () => {
    const recipes = getAllRecipes('zh-CN').slice(0, 5)
    const firstId = recipes[0].id
    const picked = pickRandomRecipe(recipes, firstId, () => 0)
    expect(picked).toBeDefined()
    expect(picked!.id).not.toBe(firstId)
  })

  it('picks easier recipes on weekdays and allows all difficulties on weekends', () => {
    const all = getAllRecipes('zh-CN')
    // 周二中午 12:00（工作日午餐）
    const tuesdayNoon = new Date(2026, 11, 15, 12, 0, 0)
    const weekdayCtx = getMealTimeContext(tuesdayNoon)
    expect(weekdayCtx.isWeekend).toBe(false)
    expect(weekdayCtx.mealSlot).toBe('lunch')
    expect(weekdayCtx.maxDifficulty).toBe(2)

    const weekdayPick = pickSmartRandomRecipe(all, undefined, tuesdayNoon, () => 0.3)
    expect(weekdayPick).toBeDefined()
    expect(weekdayPick!.difficulty).toBeLessThanOrEqual(2)

    // 周六晚上 18:30（周末晚餐）
    const saturdayEvening = new Date(2026, 11, 19, 18, 30, 0)
    const weekendCtx = getMealTimeContext(saturdayEvening)
    expect(weekendCtx.isWeekend).toBe(true)
    expect(weekendCtx.mealSlot).toBe('dinner')
    expect(weekendCtx.maxDifficulty).toBe(5)
  })

  it('filters tips by group and keyword', () => {
    const tips = getAllTips('zh-CN')
    const learnTips = filterTips(tips, { group: 'learn' })
    expect(learnTips.every(item => item.group === 'learn')).toBe(true)
  })
})

describe('howtocook local storage helpers', () => {
  beforeEach(() => {
    const memory = new Map<string, string>()
    ;(globalThis as { uni?: unknown }).uni = {
      getStorageSync: (key: string) => memory.get(key) ?? '',
      setStorageSync: (key: string, value: string) => {
        memory.set(key, String(value))
      },
    }
  })

  it('toggles favorites persistently', () => {
    expect(getFavoriteIds()).toEqual([])
    const first = toggleFavoriteRecipe('meat_dish/可乐鸡翅')
    expect(first.favorited).toBe(true)
    expect(getFavoriteIds()).toEqual(['meat_dish/可乐鸡翅'])

    const second = toggleFavoriteRecipe('meat_dish/可乐鸡翅')
    expect(second.favorited).toBe(false)
    expect(getFavoriteIds()).toEqual([])
  })

  it('deduplicates shopping list items and manages checked status', () => {
    const added = addShoppingItems(['土豆', '鸡蛋', '土豆'], { recipeId: 'r1', recipeName: '测试菜' })
    expect(added.addedCount).toBe(2)
    expect(getShoppingList().length).toBe(2)

    const targetId = getShoppingList()[0].id
    toggleShoppingItem(targetId)
    expect(getShoppingList().filter(item => item.checked).length).toBe(1)

    clearCheckedShoppingItems()
    expect(getShoppingList().length).toBe(1)

    clearAllShoppingItems()
    expect(getShoppingList().length).toBe(0)
  })

  it('tracks and resets step completion progress', () => {
    expect(getCheckedSteps('r1')).toEqual([])
    toggleRecipeStep('r1', 2)
    toggleRecipeStep('r1', 0)
    expect(getCheckedSteps('r1')).toEqual([0, 2])

    toggleRecipeStep('r1', 0)
    expect(getCheckedSteps('r1')).toEqual([2])

    resetRecipeSteps('r1')
    expect(getCheckedSteps('r1')).toEqual([])
  })

  it('tracks cooked counts and stats with undo support', () => {
    expect(getCookedStats()).toEqual({ uniqueDishes: 0, totalTimes: 0 })
    markRecipeCooked('r1')
    markRecipeCooked('r1')
    markRecipeCooked('r2')

    expect(getCookedRecord('r1')?.count).toBe(2)
    expect(getCookedStats()).toEqual({ uniqueDishes: 2, totalTimes: 3 })

    decrementRecipeCooked('r1')
    expect(getCookedRecord('r1')?.count).toBe(1)
    decrementRecipeCooked('r1')
    expect(getCookedRecord('r1')).toBeUndefined()
    expect(getCookedStats()).toEqual({ uniqueDishes: 1, totalTimes: 1 })
  })
})

describe('howtocook images and cooking timer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('resolves encoded CDN image urls and populates recipe imageUrl', () => {
    const url = resolveRecipeImageUrl('dishes/aquatic/白灼虾/白灼虾.webp', 'https://cdn.example.com/repo/')
    expect(url).toBe('https://cdn.example.com/repo/dishes/aquatic/%E7%99%BD%E7%81%BC%E8%99%BE/%E7%99%BD%E7%81%BC%E8%99%BE.webp')

    const withImages = getAllRecipes('zh-CN').filter(item => Boolean(item.imageUrl))
    expect(withImages.length).toBeGreaterThan(100)
  })

  it('extracts durations from Chinese and English recipe steps', () => {
    const zh = extractStepDurations('大火煮沸后转小火焖煮 10-15 分钟，最后翻炒 30 秒出锅', false)
    expect(zh.map(item => item.seconds)).toEqual([600, 30])

    const en = extractStepDurations('Simmer covered for 15 minutes, then sear for 45 seconds.', true)
    expect(en.map(item => item.seconds)).toEqual([900, 45])

    expect(formatTimerClock(65)).toBe('01:05')
    expect(formatTimerClock(3661)).toBe('01:01:01')
  })

  it('manages timer lifecycle in useCookingTimerStore', () => {
    const store = useCookingTimerStore()
    const created = store.startTimer({ label: '焖煮', seconds: 5 })
    expect(store.runningCount).toBe(1)

    store.pauseTimer(created.id)
    expect(store.timers[0].status).toBe('paused')

    store.resumeTimer(created.id)
    store.tickOnce()
    expect(store.timers[0].remainingSeconds).toBe(4)

    for (let i = 0; i < 4; i += 1)
      store.tickOnce()

    expect(store.timers[0].status).toBe('done')
    expect(store.doneCount).toBe(1)

    store.addSeconds(created.id, 60)
    expect(store.timers[0].status).toBe('running')
    expect(store.timers[0].remainingSeconds).toBe(60)

    store.resetTimer(created.id)
    expect(store.timers[0].remainingSeconds).toBe(5)
    expect(store.timers[0].totalSeconds).toBe(5)
    expect(store.timers[0].status).toBe('paused')

    store.removeTimer(created.id)
    expect(store.activeCount).toBe(0)
  })

  it('interpolates named parameters in both zh-CN and en-US', () => {
    persistLocale('zh-CN')
    expect(i18n.global.t('howtocook.starLevel', { star: 3 })).toBe('3 星')
    expect(i18n.global.t('howtocook.detail.stepProgress', { done: 2, total: 5 })).toBe('已完成 2/5 步')
    expect(i18n.global.t('howtocook.filterResult', { count: 12 })).toBe('共 12 道菜谱')

    persistLocale('en-US')
    expect(i18n.global.t('howtocook.starLevel', { star: 4 })).toBe('4★')
    expect(i18n.global.t('howtocook.detail.stepProgress', { done: 1, total: 4 })).toBe('1/4 done')
    persistLocale('zh-CN')
  })

  it('builds structured share payloads for recipes and tips', () => {
    const recipe = getAllRecipes('en-US').find(item => item.name === '西红柿炒鸡蛋')!
    const recipeShare = buildRecipeSharePayload(recipe, true, (name, stars) => `${name} (${stars})`)
    expect(recipeShare.path).toContain('/subpackages/howtocook/detail?id=')
    expect(recipeShare.copyText).toContain('Scrambled Eggs with Tomatoes')
    expect(recipeShare.ingredientsText).toContain('Scrambled Eggs with Tomatoes')

    const tip = getAllTips('zh-CN')[0]
    const tipShare = buildTipSharePayload(tip, title => `${title} · Tips`)
    expect(tipShare.path).toContain('/subpackages/howtocook/tip-detail?id=')
    expect(tipShare.title).toContain(tip.displayTitle)
  })

  it('detects allergens, dislikes, and custom exclusions via useDietaryStore', () => {
    const store = useDietaryStore()
    store.resetAll()
    store.toggleAllergen('egg')
    store.toggleDislike('spicy')
    const added = store.addCustomExclude('土豆、茄子，青椒, 土豆')

    expect(added).toBe(3)
    expect(store.totalRulesCount).toBe(5)
    expect(store.isFilteringActive).toBe(true)

    const tomatoEggs = getAllRecipes('zh-CN').find(item => item.name === '西红柿炒鸡蛋')!
    const eggMatch = matchRecipeDietary(tomatoEggs, store.profile)
    expect(eggMatch.hasAllergen).toBe(true)
    expect(eggMatch.allergenIds).toContain('egg')

    const potatoShreds = getAllRecipes('zh-CN').find(item => item.name === '酸辣土豆丝')!
    const potatoMatch = matchRecipeDietary(potatoShreds, store.profile)
    expect(potatoMatch.hasConflict).toBe(true)
    expect(potatoMatch.customMatches).toContain('土豆')

    store.setFilterEnabled(false)
    expect(store.isFilteringActive).toBe(false)
    store.resetAll()
  })

  it('parses internal recipe/tip links, inline formatting, and markdown blocks cleanly', () => {
    const text = '参考**重点**与`180℃`，[热锅凉油法](tip:learn/学习炒与煎)，搭配[太阳蛋](recipe:breakfast/太阳蛋)，详见[教程](https://example.com/a)'
    const segments = parseInlineLinks(text)
    expect(segments.some(item => item.bold && item.text === '重点')).toBe(true)
    expect(segments.some(item => item.code && item.text === '180℃')).toBe(true)
    const links = segments.filter(item => Boolean(item.href))
    expect(links).toEqual([
      { text: '热锅凉油法', href: 'learn/学习炒与煎', kind: 'tip' },
      { text: '太阳蛋', href: 'breakfast/太阳蛋', kind: 'recipe' },
      { text: '教程', href: 'https://example.com/a', kind: 'external' },
    ])
    expect(stripInlineLinks(text)).toBe('参考重点与180℃，热锅凉油法，搭配太阳蛋，详见教程')

    const blocks = parseMarkdownBlocks([
      '### 常见油温',
      '> 注意安全',
      '| 油温 | 状态 |',
      '| --- | --- |',
      '| 3成热 | 微波纹 |',
      '- 建议中小火',
    ])
    expect(blocks.map(b => b.type)).toEqual(['heading', 'quote', 'table', 'list'])
    const tableBlock = blocks[2]
    expect(tableBlock.type === 'table' && tableBlock.headers).toEqual(['油温', '状态'])
    expect(tableBlock.type === 'table' && tableBlock.rows).toEqual([['3成热', '微波纹']])
  })

  it('finds recipes by fridge ingredients and supports local backup round-trip', () => {
    const recipes = getAllRecipes('zh-CN')
    const matched = findRecipesByIngredients(recipes, ['西红柿', '鸡蛋'])
    expect(matched.length).toBeGreaterThan(0)
    expect(matched[0].matchedIngredients.length).toBe(2)

    toggleFavoriteRecipe(recipes[0].id)
    const exported = exportBackupJson()
    expect(exported).toContain('"app":"daybox"')
    const restored = importBackupJson(exported)
    expect(restored.ok).toBe(true)
    expect(importBackupJson('invalid-json').ok).toBe(false)
  })
})
