import type { LocalizedKitchenTip, LocalizedRecipe } from '../types'
import { stripInlineLinks } from './richtext'

export interface HowToCookSharePayload {
  title: string
  subtitle: string
  path: string
  query: string
  imageUrl?: string
  copyText: string
  ingredientsText?: string
  kind: 'recipe' | 'tip' | 'app'
}

export function formatDifficultyStars(difficulty: number): string {
  const level = Math.max(1, Math.min(5, difficulty || 1))
  return `${'★'.repeat(level)}${'☆'.repeat(5 - level)}`
}

export function formatRecipeShareText(recipe: LocalizedRecipe, isEnglish: boolean): string {
  const stars = formatDifficultyStars(recipe.difficulty)
  const ingHeading = isEnglish ? 'Ingredients:' : '【必备原料】'
  const stepHeading = isEnglish ? 'Steps:' : '【操作步骤】'
  const ingredients = recipe.displayIngredients.slice(0, 12).map(item => `- ${stripInlineLinks(item)}`).join('\n')
  const steps = recipe.displaySteps.slice(0, 8).map((step, idx) => `${idx + 1}. ${stripInlineLinks(step)}`).join('\n')

  return [
    `${recipe.displayName} (${stars})`,
    stripInlineLinks(recipe.displaySummary || ''),
    '',
    ingHeading,
    ingredients,
    '',
    stepHeading,
    steps,
  ].filter(Boolean).join('\n')
}

export function formatTipShareText(tip: LocalizedKitchenTip): string {
  const sections = tip.displaySections
    .slice(0, 5)
    .map((sec) => {
      const head = sec.heading ? `【${sec.heading}】\n` : ''
      const body = sec.items.slice(0, 6).map(item => `- ${item}`).join('\n')
      return `${head}${body}`
    })
    .join('\n\n')

  return [tip.displayTitle, tip.displaySummary || '', '', sections].filter(Boolean).join('\n')
}

export function buildRecipeSharePayload(
  recipe: LocalizedRecipe,
  isEnglish: boolean,
  titleFormatter: (name: string, stars: string) => string,
): HowToCookSharePayload {
  const stars = formatDifficultyStars(recipe.difficulty)
  const encodedId = encodeURIComponent(recipe.id)
  return {
    kind: 'recipe',
    title: titleFormatter(recipe.displayName, stars),
    subtitle: stripInlineLinks(recipe.displaySummary || recipe.displayIngredients.slice(0, 3).join(' · ')),
    path: `/subpackages/howtocook/detail?id=${encodedId}`,
    query: `id=${encodedId}`,
    imageUrl: recipe.imageUrl,
    copyText: formatRecipeShareText(recipe, isEnglish),
    ingredientsText: `${recipe.displayName}\n${recipe.displayIngredients.map(item => `- ${stripInlineLinks(item)}`).join('\n')}`,
  }
}

export function buildTipSharePayload(
  tip: LocalizedKitchenTip,
  titleFormatter: (title: string) => string,
): HowToCookSharePayload {
  const encodedId = encodeURIComponent(tip.id)
  return {
    kind: 'tip',
    title: titleFormatter(tip.displayTitle),
    subtitle: tip.displaySummary || tip.displaySections[0]?.heading || '',
    path: `/subpackages/howtocook/tip-detail?id=${encodedId}`,
    query: `id=${encodedId}`,
    copyText: formatTipShareText(tip),
  }
}

export function buildAppSharePayload(title: string, subtitle: string): HowToCookSharePayload {
  return {
    kind: 'app',
    title,
    subtitle,
    path: '/subpackages/howtocook/index',
    query: '',
    copyText: `${title}\n${subtitle}`,
  }
}
