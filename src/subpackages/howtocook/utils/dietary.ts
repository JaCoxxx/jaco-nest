import type { LocalizedRecipe } from '../types'

export interface DietaryOption {
  id: string
  keywords: string[]
}

export interface DietaryProfile {
  allergens: string[]
  dislikes: string[]
  customExcludes: string[]
  filterEnabled: boolean
}

export interface DietaryConflictResult {
  allergenIds: string[]
  dislikeIds: string[]
  customMatches: string[]
  hasAllergen: boolean
  hasConflict: boolean
}

export const ALLERGEN_OPTIONS: readonly DietaryOption[] = [
  { id: 'seafood', keywords: ['虾', '蟹', '贝', '蛤', '蚝', '鱿鱼', '海鲜', '鱼', '花甲', '扇贝', '鲍鱼', '海带', '紫菜', 'shrimp', 'crab', 'fish', 'seafood', 'oyster'] },
  { id: 'peanut_nut', keywords: ['花生', '核桃', '腰果', '杏仁', '芝麻', '松子', '坚果', 'peanut', 'walnut', 'almond', 'cashew', 'sesame', 'nut'] },
  { id: 'egg', keywords: ['鸡蛋', '鸭蛋', '皮蛋', '鹌鹑蛋', '咸蛋', '蛋黄', '蛋白', '蛋液', 'egg'] },
  { id: 'dairy', keywords: ['牛奶', '纯牛奶', '奶油', '淡奶油', '黄油', '芝士', '奶酪', '炼乳', '酸奶', 'milk', 'cream', 'butter', 'cheese', 'yogurt'] },
  { id: 'soy', keywords: ['豆腐', '豆干', '豆皮', '腐竹', '黄豆', '豆浆', '豆芽', '千张', 'tofu', 'soy'] },
  { id: 'gluten', keywords: ['面粉', '小麦', '面条', '挂面', '拉面', '饺子', '馄饨', '馒头', '面包', '意面', 'wheat', 'flour', 'noodle', 'pasta', 'bread'] },
]

export const DISLIKE_OPTIONS: readonly DietaryOption[] = [
  { id: 'cilantro', keywords: ['香菜', '芫荽', 'cilantro', 'coriander'] },
  { id: 'scallion', keywords: ['小葱', '大葱', '葱花', '葱段', '香葱', '洋葱', '红葱', 'scallion', 'green onion', 'onion'] },
  { id: 'garlic', keywords: ['大蒜', '蒜末', '蒜蓉', '蒜瓣', '蒜片', '蒜苔', '蒜苗', 'garlic'] },
  { id: 'ginger', keywords: ['生姜', '姜片', '姜丝', '姜末', '老姜', '嫩姜', 'ginger'] },
  { id: 'spicy', keywords: ['辣椒', '干辣椒', '小米辣', '小米椒', '朝天椒', '花椒', '藤椒', '豆瓣酱', '辣油', '麻辣', '香辣', '酸辣', '泡椒', 'chili', 'spicy', 'peppercorn'] },
  { id: 'pork', keywords: ['猪肉', '五花肉', '排骨', '猪蹄', '猪肘', '里脊', '猪肝', '肥肠', '培根', '火腿', '腊肉', 'pork', 'bacon'] },
  { id: 'beef_lamb', keywords: ['牛肉', '牛腩', '肥牛', '牛排', '牛腱', '羊肉', '羊排', '羊蝎子', 'beef', 'lamb'] },
  { id: 'offal', keywords: ['猪肝', '鸡肝', '鸡胗', '鸭胗', '鸭血', '猪血', '肥肠', '大肠', '毛肚', '腰花', '内脏', 'liver', 'tripe'] },
]

export const DEFAULT_DIETARY_PROFILE: DietaryProfile = {
  allergens: [],
  dislikes: [],
  customExcludes: [],
  filterEnabled: true,
}

function buildRecipeSearchText(recipe: LocalizedRecipe): string {
  return [
    recipe.name,
    recipe.displayName,
    recipe.summary,
    recipe.displaySummary,
    ...recipe.ingredients,
    ...recipe.displayIngredients,
  ].join(' ').toLowerCase()
}

function matchesAnyKeyword(haystack: string, keywords: readonly string[]): boolean {
  return keywords.some(kw => kw && haystack.includes(kw.toLowerCase()))
}

export function matchRecipeDietary(
  recipe: LocalizedRecipe,
  profile: DietaryProfile,
): DietaryConflictResult {
  const haystack = buildRecipeSearchText(recipe)

  const allergenIds = profile.allergens.filter((id) => {
    const option = ALLERGEN_OPTIONS.find(item => item.id === id)
    return option ? matchesAnyKeyword(haystack, option.keywords) : false
  })

  const dislikeIds = profile.dislikes.filter((id) => {
    const option = DISLIKE_OPTIONS.find(item => item.id === id)
    return option ? matchesAnyKeyword(haystack, option.keywords) : false
  })

  const customMatches = profile.customExcludes.filter((word) => {
    const clean = word.trim().toLowerCase()
    return Boolean(clean && haystack.includes(clean))
  })

  const hasAllergen = allergenIds.length > 0
  const hasConflict = hasAllergen || dislikeIds.length > 0 || customMatches.length > 0

  return {
    allergenIds,
    dislikeIds,
    customMatches,
    hasAllergen,
    hasConflict,
  }
}

export function countDietaryRules(profile: DietaryProfile): number {
  return profile.allergens.length + profile.dislikes.length + profile.customExcludes.length
}
