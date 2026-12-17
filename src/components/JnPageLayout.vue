<script setup lang="ts">
import type { HeaderAction, HeaderBackMode, HeaderTitleAlign } from '@/types/header'
import JnThemeImage from './JnThemeImage.vue'

withDefaults(defineProps<{
  title?: string
  titleAlign?: HeaderTitleAlign
  showHeader?: boolean
  backMode?: HeaderBackMode
  isListPage?: boolean
  homePath?: string
  actions?: HeaderAction[]
}>(), {
  title: '',
  titleAlign: 'center',
  showHeader: true,
  backMode: 'auto',
  isListPage: false,
  homePath: '/pages/index',
  actions: () => [],
})

const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)
// 自定义导航栏下，不显示 header 时仍需为状态栏留出安全区
const statusBarHeight = getStatusBarHeight()

// 页面挂载或重新切回前台时立即同步原生窗口底色与状态栏文字色，防止深色主题闪白。
onMounted(() => {
  themeStore.syncNativeChrome()
})
onShow(() => {
  themeStore.syncNativeChrome()
})
</script>

<template>
  <view
    class="jn-page relative"
    :class="[themeClass]"
    :style="{ backgroundColor: currentThemeMeta.bgColor }"
  >
    <JnThemeImage />
    <JnAppHeader
      v-if="showHeader"
      :title="title"
      :title-align="titleAlign"
      :back-mode="backMode"
      :is-list-page="isListPage"
      :home-path="homePath"
      :actions="actions"
    />
    <view class="relative z-[1] p-[24rpx]" :style="showHeader ? undefined : { paddingTop: `${statusBarHeight}px` }">
      <view class="flex flex-col gap-[20rpx]">
        <slot />
      </view>
    </view>
  </view>
</template>
