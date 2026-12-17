import type { CookedRecord, ShoppingItem } from '../types'

const FAVORITES_KEY = 'jn-howtocook-favorites'
const SHOPPING_KEY = 'jn-howtocook-shopping'
const STEP_PROGRESS_KEY = 'jn-howtocook-step-progress'
const COOKED_KEY = 'jn-howtocook-cooked'

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = uni.getStorageSync(key)
    if (raw === '' || raw === null || raw === undefined)
      return fallback
    return typeof raw === 'string' ? JSON.parse(raw) as T : raw as T
  }
  catch {
    return fallback
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    uni.setStorageSync(key, JSON.stringify(value))
  }
  catch {
    // 忽略受限环境的持久化异常
  }
}

export function getFavoriteIds(): string[] {
  const list = readStorage<unknown>(FAVORITES_KEY, [])
  return Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : []
}

export function isFavoriteRecipe(recipeId: string): boolean {
  return getFavoriteIds().includes(recipeId)
}

export function toggleFavoriteRecipe(recipeId: string): { favorited: boolean, ids: string[] } {
  const current = getFavoriteIds()
  const exists = current.includes(recipeId)
  const next = exists ? current.filter(id => id !== recipeId) : [recipeId, ...current]
  writeStorage(FAVORITES_KEY, next)
  return { favorited: !exists, ids: next }
}

export function getShoppingList(): ShoppingItem[] {
  const list = readStorage<unknown>(SHOPPING_KEY, [])
  if (!Array.isArray(list))
    return []
  return list.filter((item): item is ShoppingItem => {
    return Boolean(item && typeof item === 'object' && typeof (item as ShoppingItem).id === 'string' && typeof (item as ShoppingItem).name === 'string')
  })
}

export function saveShoppingList(items: ShoppingItem[]) {
  writeStorage(SHOPPING_KEY, items)
}

export function addShoppingItems(
  names: string[],
  meta?: { recipeId?: string, recipeName?: string },
): { addedCount: number, items: ShoppingItem[] } {
  const current = getShoppingList()
  const existingKeys = new Set(current.map(item => item.name.trim().toLowerCase()))
  let addedCount = 0
  const now = Date.now()
  const additions: ShoppingItem[] = []

  names.forEach((rawName, index) => {
    const cleanName = rawName.trim()
    if (!cleanName)
      return
    const key = cleanName.toLowerCase()
    if (existingKeys.has(key))
      return
    existingKeys.add(key)
    addedCount += 1
    additions.push({
      id: `${now}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      checked: false,
      recipeId: meta?.recipeId,
      recipeName: meta?.recipeName,
      createdAt: now + index,
    })
  })

  const next = [...additions, ...current]
  if (addedCount > 0)
    saveShoppingList(next)
  return { addedCount, items: next }
}

export function toggleShoppingItem(itemId: string): ShoppingItem[] {
  const next = getShoppingList().map(item => (item.id === itemId ? { ...item, checked: !item.checked } : item))
  saveShoppingList(next)
  return next
}

export function removeShoppingItem(itemId: string): ShoppingItem[] {
  const next = getShoppingList().filter(item => item.id !== itemId)
  saveShoppingList(next)
  return next
}

export function clearCheckedShoppingItems(): ShoppingItem[] {
  const next = getShoppingList().filter(item => !item.checked)
  saveShoppingList(next)
  return next
}

export function clearAllShoppingItems(): ShoppingItem[] {
  saveShoppingList([])
  return []
}

export function getCheckedSteps(recipeId: string): number[] {
  const record = readStorage<Record<string, number[]>>(STEP_PROGRESS_KEY, {})
  const steps = record[recipeId]
  return Array.isArray(steps) ? steps.filter(step => typeof step === 'number') : []
}

export function toggleRecipeStep(recipeId: string, stepIndex: number): number[] {
  const record = readStorage<Record<string, number[]>>(STEP_PROGRESS_KEY, {})
  const current = Array.isArray(record[recipeId]) ? record[recipeId] : []
  const exists = current.includes(stepIndex)
  const next = exists
    ? current.filter(item => item !== stepIndex)
    : [...current, stepIndex].sort((a, b) => a - b)
  record[recipeId] = next
  writeStorage(STEP_PROGRESS_KEY, record)
  return next
}

export function resetRecipeSteps(recipeId: string): number[] {
  const record = readStorage<Record<string, number[]>>(STEP_PROGRESS_KEY, {})
  delete record[recipeId]
  writeStorage(STEP_PROGRESS_KEY, record)
  return []
}

const TOUR_DONE_PREFIX = 'jn-howtocook-tour-done'

export function hasCompletedTour(scope: 'home' | 'detail' = 'home'): boolean {
  return Boolean(readStorage<boolean>(`${TOUR_DONE_PREFIX}-${scope}`, false))
}

export function markTourCompleted(scope: 'home' | 'detail' = 'home') {
  writeStorage(`${TOUR_DONE_PREFIX}-${scope}`, true)
}

export function getCookedRecords(): CookedRecord[] {
  const list = readStorage<unknown>(COOKED_KEY, [])
  if (!Array.isArray(list))
    return []
  return list
    .filter((item): item is CookedRecord => {
      return Boolean(
        item
        && typeof item === 'object'
        && typeof (item as CookedRecord).recipeId === 'string'
        && typeof (item as CookedRecord).count === 'number'
        && (item as CookedRecord).count > 0,
      )
    })
    .sort((a, b) => b.lastCookedAt - a.lastCookedAt)
}

export function getCookedCountMap(): Record<string, number> {
  const map: Record<string, number> = {}
  for (const item of getCookedRecords())
    map[item.recipeId] = item.count
  return map
}

export function getCookedRecord(recipeId: string): CookedRecord | undefined {
  return getCookedRecords().find(item => item.recipeId === recipeId)
}

export function markRecipeCooked(recipeId: string): { record: CookedRecord, records: CookedRecord[] } {
  const current = getCookedRecords()
  const existing = current.find(item => item.recipeId === recipeId)
  const now = Date.now()
  const nextRecord: CookedRecord = existing
    ? { ...existing, count: existing.count + 1, lastCookedAt: now }
    : { recipeId, count: 1, lastCookedAt: now }
  const nextRecords = [nextRecord, ...current.filter(item => item.recipeId !== recipeId)]
  writeStorage(COOKED_KEY, nextRecords)
  return { record: nextRecord, records: nextRecords }
}

export function decrementRecipeCooked(recipeId: string): { count: number, records: CookedRecord[] } {
  const current = getCookedRecords()
  const existing = current.find(item => item.recipeId === recipeId)
  if (!existing)
    return { count: 0, records: current }

  const nextCount = existing.count - 1
  const nextRecords = nextCount > 0
    ? current.map(item => (item.recipeId === recipeId ? { ...item, count: nextCount } : item))
    : current.filter(item => item.recipeId !== recipeId)
  writeStorage(COOKED_KEY, nextRecords)
  return { count: Math.max(0, nextCount), records: nextRecords }
}

export function getCookedStats(): { uniqueDishes: number, totalTimes: number } {
  const records = getCookedRecords()
  const totalTimes = records.reduce((sum, item) => sum + item.count, 0)
  return {
    uniqueDishes: records.length,
    totalTimes,
  }
}
