import type { DietaryProfile } from '@/subpackages/howtocook/utils/dietary'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { countDietaryRules, DEFAULT_DIETARY_PROFILE } from '@/subpackages/howtocook/utils/dietary'

const STORAGE_KEY = 'jn-howtocook-dietary'

function loadSavedProfile(): DietaryProfile {
  try {
    const raw = uni.getStorageSync(STORAGE_KEY)
    if (!raw)
      return { ...DEFAULT_DIETARY_PROFILE, allergens: [], dislikes: [], customExcludes: [] }
    const parsed = (typeof raw === 'string' ? JSON.parse(raw) : raw) as Partial<DietaryProfile>
    return {
      allergens: Array.isArray(parsed.allergens) ? parsed.allergens.filter((v): v is string => typeof v === 'string') : [],
      dislikes: Array.isArray(parsed.dislikes) ? parsed.dislikes.filter((v): v is string => typeof v === 'string') : [],
      customExcludes: Array.isArray(parsed.customExcludes) ? parsed.customExcludes.filter((v): v is string => typeof v === 'string') : [],
      filterEnabled: typeof parsed.filterEnabled === 'boolean' ? parsed.filterEnabled : true,
    }
  }
  catch {
    return { ...DEFAULT_DIETARY_PROFILE, allergens: [], dislikes: [], customExcludes: [] }
  }
}

function saveProfile(profile: DietaryProfile) {
  try {
    uni.setStorageSync(STORAGE_KEY, JSON.stringify(profile))
  }
  catch {
    // 忽略测试环境或受限存储异常
  }
}

export const useDietaryStore = defineStore('howtocook-dietary', () => {
  const profile = ref<DietaryProfile>(loadSavedProfile())

  const totalRulesCount = computed(() => countDietaryRules(profile.value))
  const isFilteringActive = computed(() => profile.value.filterEnabled && totalRulesCount.value > 0)

  function updateProfile(next: DietaryProfile) {
    profile.value = next
    saveProfile(next)
  }

  function toggleAllergen(id: string) {
    const exists = profile.value.allergens.includes(id)
    const allergens = exists
      ? profile.value.allergens.filter(item => item !== id)
      : [...profile.value.allergens, id]
    updateProfile({ ...profile.value, allergens })
  }

  function toggleDislike(id: string) {
    const exists = profile.value.dislikes.includes(id)
    const dislikes = exists
      ? profile.value.dislikes.filter(item => item !== id)
      : [...profile.value.dislikes, id]
    updateProfile({ ...profile.value, dislikes })
  }

  function addCustomExclude(rawInput: string): number {
    const candidates = rawInput
      .split(/[,，、;；/\n]+/)
      .map(item => item.trim())
      .filter(Boolean)

    if (!candidates.length)
      return 0

    const existing = new Set(profile.value.customExcludes.map(item => item.toLowerCase()))
    const additions: string[] = []

    for (const word of candidates) {
      const key = word.toLowerCase()
      if (existing.has(key))
        continue
      existing.add(key)
      additions.push(word)
    }

    if (!additions.length)
      return 0

    updateProfile({
      ...profile.value,
      customExcludes: [...additions, ...profile.value.customExcludes],
    })
    return additions.length
  }

  function removeCustomExclude(word: string) {
    updateProfile({
      ...profile.value,
      customExcludes: profile.value.customExcludes.filter(item => item !== word),
    })
  }

  function setFilterEnabled(enabled: boolean) {
    updateProfile({
      ...profile.value,
      filterEnabled: enabled,
    })
  }

  function resetAll() {
    updateProfile({
      allergens: [],
      dislikes: [],
      customExcludes: [],
      filterEnabled: true,
    })
  }

  return {
    profile,
    totalRulesCount,
    isFilteringActive,
    toggleAllergen,
    toggleDislike,
    addCustomExclude,
    removeCustomExclude,
    setFilterEnabled,
    resetAll,
  }
})
