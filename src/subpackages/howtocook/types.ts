export type RecipeCategory
  = | 'vegetable_dish'
    | 'meat_dish'
    | 'aquatic'
    | 'breakfast'
    | 'staple'
    | 'semi_finished'
    | 'soup'
    | 'drink'
    | 'condiment'
    | 'dessert'

export interface RecipeRecord {
  id: string
  name: string
  category: RecipeCategory
  difficulty: number
  summary: string
  image?: string
  images?: string[]
  ingredients: string[]
  calculations: string[]
  steps: string[]
  tips: string[]
  sourcePath: string
}

export interface LocalizedRecipe extends RecipeRecord {
  displayName: string
  displaySummary: string
  displayIngredients: string[]
  displayCalculations: string[]
  displaySteps: string[]
  displayTips: string[]
  imageUrl?: string
  imageUrls: string[]
  hasEnglishTranslation: boolean
}

export interface StepDurationMatch {
  label: string
  seconds: number
}

export type CookingTimerStatus = 'running' | 'paused' | 'done'

export interface CookingTimerItem {
  id: string
  label: string
  initialSeconds: number
  totalSeconds: number
  remainingSeconds: number
  status: CookingTimerStatus
  recipeId?: string
  createdAt: number
}

export type TipGroup = 'learn' | 'advanced'

export interface KitchenTipSection {
  heading: string
  items: string[]
}

export interface KitchenTipRecord {
  id: string
  title: string
  group: TipGroup
  summary: string
  sections: KitchenTipSection[]
  sourcePath: string
}

export interface LocalizedKitchenTip extends KitchenTipRecord {
  displayTitle: string
  displaySummary: string
  displaySections: KitchenTipSection[]
  hasEnglishTranslation: boolean
}

export interface ShoppingItem {
  id: string
  name: string
  checked: boolean
  recipeId?: string
  recipeName?: string
  createdAt: number
}

export interface CookedRecord {
  recipeId: string
  count: number
  lastCookedAt: number
}

export interface RecipeTranslationOverride {
  name: string
  summary?: string
  ingredients?: string[]
  calculations?: string[]
  steps?: string[]
  tips?: string[]
}

export interface TipTranslationOverride {
  title: string
  summary?: string
  sections?: KitchenTipSection[]
}
