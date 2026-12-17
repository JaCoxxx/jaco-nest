export function useGuajianTheme() {
  const themeStore = useThemeStore()
  const { themeClass, currentThemeMeta } = storeToRefs(themeStore)

  onMounted(() => {
    themeStore.syncNativeChrome()
  })

  onShow(() => {
    themeStore.syncNativeChrome()
  })

  return {
    themeClass,
    currentThemeMeta,
  }
}
