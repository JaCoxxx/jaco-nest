import type {
  KitchenTipRecord,
  LocalizedKitchenTip,
  LocalizedRecipe,
  RecipeCategory,
  RecipeRecord,
  TipGroup,
} from '../types'
import type { AppLocale } from '@/i18n'
import rawMeta from '../data/generated/meta.json'
import rawRecipes from '../data/generated/recipes.json'
import rawTips from '../data/generated/tips.json'
import { RECIPE_EN_OVERRIDES, TIP_EN_OVERRIDES } from '../data/i18n-overrides'

export const RECIPE_CATEGORIES: readonly RecipeCategory[] = [
  'meat_dish',
  'vegetable_dish',
  'aquatic',
  'staple',
  'breakfast',
  'soup',
  'semi_finished',
  'condiment',
  'drink',
  'dessert',
]

export const DIFFICULTY_LEVELS = [1, 2, 3, 4, 5] as const

export interface HowToCookDataMeta {
  sourceUpdatedAt: string
  sourceCommit: string
  syncedAt: string
  recipeCount: number
  tipCount: number
  photoRecipeCount: number
}

const ALL_RECIPES = rawRecipes as RecipeRecord[]
const ALL_TIPS = rawTips as KitchenTipRecord[]
const DATA_META = rawMeta as HowToCookDataMeta

export function getDataSourceMeta(): HowToCookDataMeta {
  return DATA_META
}

export function formatSourceUpdatedText(meta: HowToCookDataMeta = DATA_META): string {
  const iso = meta.sourceUpdatedAt || meta.syncedAt
  const datePart = iso ? iso.slice(0, 10) : ''
  if (!datePart)
    return meta.sourceCommit || '-'
  return meta.sourceCommit ? `${datePart} (${meta.sourceCommit})` : datePart
}

const DEFAULT_IMAGE_BASE = 'https://cdn.jsdelivr.net/gh/Anduin2017/HowToCook@master/'

export function resolveRecipeImageUrl(rawPath?: string, baseOverride?: string): string | undefined {
  if (!rawPath)
    return undefined
  if (/^https?:\/\//i.test(rawPath))
    return rawPath

  const envBase = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_HOWTOCOOK_IMAGE_BASE
  const base = (baseOverride || envBase || DEFAULT_IMAGE_BASE).replace(/\/+$/, '')
  const encodedPath = rawPath
    .replace(/^\/+/, '')
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/')
  return `${base}/${encodedPath}`
}

export function localizeRecipe(recipe: RecipeRecord, locale: AppLocale): LocalizedRecipe {
  const rawImageList = recipe.images?.length ? recipe.images : (recipe.image ? [recipe.image] : [])
  const imageUrls = rawImageList
    .map(path => resolveRecipeImageUrl(path))
    .filter((url): url is string => Boolean(url))
  const imageUrl = imageUrls[0]

  const override = locale === 'en-US' ? RECIPE_EN_OVERRIDES[recipe.name] : undefined
  if (!override) {
    return {
      ...recipe,
      displayName: recipe.name,
      displaySummary: recipe.summary,
      displayIngredients: recipe.ingredients,
      displayCalculations: recipe.calculations,
      displaySteps: recipe.steps,
      displayTips: recipe.tips,
      imageUrl,
      imageUrls,
      hasEnglishTranslation: false,
    }
  }

  return {
    ...recipe,
    displayName: override.name,
    displaySummary: override.summary ?? recipe.summary,
    displayIngredients: override.ingredients ?? recipe.ingredients,
    displayCalculations: override.calculations ?? recipe.calculations,
    displaySteps: override.steps ?? recipe.steps,
    displayTips: override.tips ?? recipe.tips,
    imageUrl,
    imageUrls,
    hasEnglishTranslation: true,
  }
}

export function localizeTip(tip: KitchenTipRecord, locale: AppLocale): LocalizedKitchenTip {
  const override = locale === 'en-US' ? TIP_EN_OVERRIDES[tip.title] : undefined
  if (!override) {
    return {
      ...tip,
      displayTitle: tip.title,
      displaySummary: tip.summary,
      displaySections: tip.sections,
      hasEnglishTranslation: false,
    }
  }

  return {
    ...tip,
    displayTitle: override.title,
    displaySummary: override.summary ?? tip.summary,
    displaySections: override.sections ?? tip.sections,
    hasEnglishTranslation: true,
  }
}

export function getAllRecipes(locale: AppLocale): LocalizedRecipe[] {
  return ALL_RECIPES.map(recipe => localizeRecipe(recipe, locale))
}

export function getRecipeById(id: string, locale: AppLocale): LocalizedRecipe | undefined {
  const found = ALL_RECIPES.find(recipe => recipe.id === id)
  return found ? localizeRecipe(found, locale) : undefined
}

export interface RecipeFilterOptions {
  keyword?: string
  category?: RecipeCategory | 'all'
  difficulty?: number | 0
  onlyIds?: string[]
}

export function filterRecipes(
  recipes: LocalizedRecipe[],
  options: RecipeFilterOptions,
): LocalizedRecipe[] {
  const keyword = options.keyword?.trim().toLowerCase() || ''
  const onlySet = options.onlyIds ? new Set(options.onlyIds) : null

  return recipes.filter((recipe) => {
    if (onlySet && !onlySet.has(recipe.id))
      return false
    if (options.category && options.category !== 'all' && recipe.category !== options.category)
      return false
    if (options.difficulty && options.difficulty > 0 && recipe.difficulty !== options.difficulty)
      return false
    if (!keyword)
      return true

    const haystack = [
      recipe.name,
      recipe.displayName,
      recipe.summary,
      recipe.displaySummary,
      ...recipe.ingredients,
      ...recipe.displayIngredients,
    ].join(' ').toLowerCase()

    return haystack.includes(keyword)
  })
}

export function pickRandomRecipe(
  recipes: LocalizedRecipe[],
  excludeId?: string,
  randomFn: () => number = Math.random,
): LocalizedRecipe | undefined {
  if (!recipes.length)
    return undefined
  const pool = excludeId && recipes.length > 1
    ? recipes.filter(item => item.id !== excludeId)
    : recipes
  const index = Math.floor(randomFn() * pool.length)
  return pool[index] || pool[0]
}

export type MealSlot = 'breakfast' | 'lunch' | 'tea' | 'dinner' | 'lateNight'

export interface MealTimeContext {
  isWeekend: boolean
  mealSlot: MealSlot
  maxDifficulty: number
}

const MEAL_SLOT_CATEGORIES: Record<MealSlot, readonly RecipeCategory[]> = {
  breakfast: ['breakfast', 'staple', 'drink'],
  lunch: ['meat_dish', 'vegetable_dish', 'aquatic', 'staple', 'semi_finished'],
  tea: ['drink', 'dessert', 'semi_finished'],
  dinner: ['meat_dish', 'vegetable_dish', 'aquatic', 'soup', 'staple'],
  lateNight: ['semi_finished', 'staple', 'drink', 'soup'],
}

export function getMealTimeContext(now: Date = new Date()): MealTimeContext {
  const day = now.getDay()
  const isWeekend = day === 0 || day === 6
  const minutes = now.getHours() * 60 + now.getMinutes()

  let mealSlot: MealSlot = 'dinner'
  if (minutes >= 5 * 60 && minutes < 10 * 60 + 30)
    mealSlot = 'breakfast'
  else if (minutes >= 10 * 60 + 30 && minutes < 15 * 60)
    mealSlot = 'lunch'
  else if (minutes >= 15 * 60 && minutes < 17 * 60)
    mealSlot = 'tea'
  else if (minutes >= 17 * 60 && minutes < 21 * 60 + 30)
    mealSlot = 'dinner'
  else
    mealSlot = 'lateNight'

  // 周内（周一至周五）和夜宵时段推荐 1~2 星快手菜；周末白天/晚餐开放全部难度。
  const maxDifficulty = (!isWeekend || mealSlot === 'lateNight') ? 2 : 5

  return {
    isWeekend,
    mealSlot,
    maxDifficulty,
  }
}

export function pickSmartRandomRecipe(
  recipes: LocalizedRecipe[],
  excludeId?: string,
  now: Date = new Date(),
  randomFn: () => number = Math.random,
): LocalizedRecipe | undefined {
  if (!recipes.length)
    return undefined

  const { mealSlot, maxDifficulty } = getMealTimeContext(now)
  const preferredCategories = new Set(MEAL_SLOT_CATEGORIES[mealSlot])

  const byDifficulty = recipes.filter(item => (item.difficulty || 2) <= maxDifficulty)
  const bySlotAndDifficulty = byDifficulty.filter(item => preferredCategories.has(item.category))

  const pool = bySlotAndDifficulty.length
    ? bySlotAndDifficulty
    : (byDifficulty.length ? byDifficulty : recipes)

  return pickRandomRecipe(pool, excludeId, randomFn)
}

export function getAvailableCategories(): RecipeCategory[] {
  const present = new Set(ALL_RECIPES.map(item => item.category))
  return RECIPE_CATEGORIES.filter(cat => present.has(cat))
}

export function getAllTips(locale: AppLocale): LocalizedKitchenTip[] {
  return ALL_TIPS.map(tip => localizeTip(tip, locale))
}

export function getTipById(id: string, locale: AppLocale): LocalizedKitchenTip | undefined {
  const found = ALL_TIPS.find(tip => tip.id === id)
  return found ? localizeTip(found, locale) : undefined
}

export function filterTips(
  tips: LocalizedKitchenTip[],
  options: { keyword?: string, group?: TipGroup | 'all' },
): LocalizedKitchenTip[] {
  const keyword = options.keyword?.trim().toLowerCase() || ''
  return tips.filter((tip) => {
    if (options.group && options.group !== 'all' && tip.group !== options.group)
      return false
    if (!keyword)
      return true

    const haystack = [
      tip.title,
      tip.displayTitle,
      tip.summary,
      tip.displaySummary,
      ...tip.displaySections.flatMap(sec => [sec.heading, ...sec.items]),
    ].join(' ').toLowerCase()

    return haystack.includes(keyword)
  })
}

export interface FridgeMatchResult {
  recipe: LocalizedRecipe
  matchedIngredients: string[]
  totalInput: number
}

/** 根据用户手头食材反查匹配度最高的菜谱，按命中数量降序、难度升序排列。 */
export function findRecipesByIngredients(
  recipes: LocalizedRecipe[],
  rawIngredients: string[],
  limit = 24,
): FridgeMatchResult[] {
  const normalized = [...new Set(rawIngredients.map(item => item.trim()).filter(Boolean))]
  if (!normalized.length)
    return []

  const results: FridgeMatchResult[] = []
  for (const recipe of recipes) {
    const corpus = [
      recipe.name,
      recipe.displayName,
      ...recipe.ingredients,
      ...recipe.displayIngredients,
      ...recipe.calculations,
    ].join(' ').toLowerCase()

    const matchedIngredients = normalized.filter(token => corpus.includes(token.toLowerCase()))
    if (matchedIngredients.length > 0) {
      results.push({
        recipe,
        matchedIngredients,
        totalInput: normalized.length,
      })
    }
  }

  return results
    .sort((a, b) => b.matchedIngredients.length - a.matchedIngredients.length || a.recipe.difficulty - b.recipe.difficulty)
    .slice(0, limit)
}
