import { computed, onMounted, ref } from 'vue'

/** 自定义导航避开微信状态栏与右上角胶囊，并使导航内容与胶囊垂直居中。 */
export function useMiniProgramHeader() {
  const statusBarHeight = ref(0)
  const capsuleReservedWidth = ref(0)
  const headerHeight = ref(44)

  onMounted(() => {
    const windowInfo = uni.getWindowInfo()
    statusBarHeight.value = windowInfo.statusBarHeight || 0
    const capsule = uni.getMenuButtonBoundingClientRect?.()
    capsuleReservedWidth.value = capsule
      ? Math.max(windowInfo.windowWidth - capsule.left, 0)
      : 0

    if (capsule) {
      // 外层仅设置顶部安全区（没有 bottom padding），其内容中心为
      // (statusBarHeight + headerHeight) / 2。以胶囊中心反推 headerHeight，
      // 让返回、标题和操作按钮与微信胶囊保持同一水平线。
      headerHeight.value = Math.max(capsule.top * 2 + capsule.height - statusBarHeight.value, 44)
    }
    else {
      headerHeight.value = statusBarHeight.value + 44
    }
  })

  return {
    headerStyle: computed(() => ({
      height: `${headerHeight.value}px`,
      paddingTop: `${statusBarHeight.value}px`,
      paddingRight: `${capsuleReservedWidth.value}px`,
    })),
  }
}
