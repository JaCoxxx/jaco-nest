<script setup lang="ts">
import { preloadGuajianCoinModel } from '@/utils/guajian-coin'

onLaunch(() => {
  // 启动时按缓存恢复。H5 更新 <html>；MP/App 由页面布局根节点继承主题变量。
  useThemeStore().initTheme()
  useLocaleStore().initLocale()

  // 独立问序小程序冷启动时立刻在后台预加载 Three.js 与高清铜钱分包，进入起卦时零等待。
  const currentMiniApp = typeof __MINI_APP_ID__ !== 'undefined' ? __MINI_APP_ID__ : ''
  if (currentMiniApp === 'guajian') {
    setTimeout(() => {
      preloadGuajianCoinModel()
    }, 0)
  }
})
</script>

<style>
/* #ifdef H5 */
.uni-system-preview-image,
uni-preview-image {
  z-index: 3000 !important;
}
/* #endif */

.uni-date-mask--pc,
.uni-date-picker__container,
.uni-calendar__mask,
.uni-calendar__content {
  z-index: 2100 !important;
}
</style>
