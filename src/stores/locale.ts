import type { AppLocale } from '@/i18n'
import { getSavedLocale, persistLocale, SUPPORTED_LOCALES } from '@/i18n'

export const useLocaleStore = defineStore('locale', () => {
  const currentLocale = ref<AppLocale>(getSavedLocale())
  const isEnglish = computed(() => currentLocale.value === 'en-US')
  const currentLocaleMeta = computed(() => {
    return SUPPORTED_LOCALES.find(item => item.code === currentLocale.value) || SUPPORTED_LOCALES[0]
  })

  watch(currentLocale, (nextLocale) => {
    persistLocale(nextLocale)
  })

  function setLocale(nextLocale: AppLocale) {
    currentLocale.value = nextLocale
  }

  function toggleLocale(): AppLocale {
    const nextLocale: AppLocale = currentLocale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
    currentLocale.value = nextLocale
    return nextLocale
  }

  function initLocale() {
    persistLocale(currentLocale.value)
  }

  return {
    currentLocale,
    isEnglish,
    currentLocaleMeta,
    supportedLocales: SUPPORTED_LOCALES,
    setLocale,
    toggleLocale,
    initLocale,
  }
})
