<script setup lang="ts">
import type { LocalizedKitchenTip } from './types'
import { useI18n } from 'vue-i18n'
import CookingTimerWidget from './components/CookingTimerWidget.vue'
import HowToCookTabBar from './components/HowToCookTabBar.vue'
import { filterTips, getAllTips } from './utils/catalog'
import { getShoppingList } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const keyword = ref('')
const shoppingPendingCount = ref(0)

const allTips = computed(() => getAllTips(currentLocale.value))
const filteredTips = computed(() => filterTips(allTips.value, { keyword: keyword.value }))
const learnTips = computed(() => filteredTips.value.filter(item => item.group === 'learn'))
const advancedTips = computed(() => filteredTips.value.filter(item => item.group === 'advanced'))

function openTip(tip: LocalizedKitchenTip) {
  uni.navigateTo({
    url: `/subpackages/howtocook/tip-detail?id=${encodeURIComponent(tip.id)}` as '/subpackages/howtocook/tip-detail',
  })
}

onShow(() => {
  shoppingPendingCount.value = getShoppingList().filter(item => !item.checked).length
})

onShareAppMessage(() => ({
  title: `${t('howtocook.tipsPage.title')} · ${t('howtocook.appName')}`,
  path: '/subpackages/howtocook/tips',
}))

onShareTimeline(() => ({
  title: `${t('howtocook.tipsPage.title')} · ${t('howtocook.appName')}`,
}))
</script>

<template>
  <!-- #ifdef MP-WEIXIN -->
  <page-meta
    :background-color="currentThemeMeta.bgColor"
    :background-color-top="currentThemeMeta.bgColor"
    :background-color-bottom="currentThemeMeta.bgColor"
    :page-style="`background-color: ${currentThemeMeta.bgColor}`"
  />
  <!-- #endif -->
  <view :class="themeClass">
    <JnPageLayout
      :title="t('howtocook.tipsPage.title')"
      back-mode="none"
      :is-list-page="true"
    >
      <view class="jn-card search-bar">
        <view class="i-carbon-search jn-text-tertiary h-[32rpx] w-[32rpx] shrink-0" />
        <input
          v-model="keyword"
          class="search-bar__input jn-text-primary"
          :placeholder="t('howtocook.tipsPage.searchPlaceholder')"
          placeholder-class="jn-text-tertiary"
          confirm-type="search"
        >
        <view v-if="keyword" class="search-bar__clear" @click="keyword = ''">
          <view class="i-carbon-close jn-text-tertiary h-[28rpx] w-[28rpx]" />
        </view>
      </view>

      <!-- 基础学习与准备 -->
      <view v-if="learnTips.length" class="flex flex-col gap-[14rpx]">
        <text class="jn-text-primary px-[4rpx] text-[28rpx] font-bold">
          {{ t('howtocook.tipsPage.learnGroup') }}
        </text>
        <view
          v-for="tip in learnTips"
          :key="tip.id"
          class="jn-card tip-card"
          @click="openTip(tip)"
        >
          <view class="min-w-0 flex-1">
            <text class="jn-text-primary block truncate text-[28rpx] font-bold">
              {{ tip.displayTitle }}
            </text>
            <text v-if="tip.displaySummary" class="jn-text-secondary tip-summary mt-[8rpx] block text-[23rpx] leading-[1.5]">
              {{ tip.displaySummary }}
            </text>
          </view>
          <view class="i-carbon-chevron-right jn-text-tertiary h-[32rpx] w-[32rpx] shrink-0" />
        </view>
      </view>

      <!-- 进阶技法与常识 -->
      <view v-if="advancedTips.length" class="flex flex-col gap-[14rpx]">
        <text class="jn-text-primary px-[4rpx] text-[28rpx] font-bold">
          {{ t('howtocook.tipsPage.advancedGroup') }}
        </text>
        <view
          v-for="tip in advancedTips"
          :key="tip.id"
          class="jn-card tip-card"
          @click="openTip(tip)"
        >
          <view class="min-w-0 flex-1">
            <text class="jn-text-primary block truncate text-[28rpx] font-bold">
              {{ tip.displayTitle }}
            </text>
            <text v-if="tip.displaySummary" class="jn-text-secondary tip-summary mt-[8rpx] block text-[23rpx] leading-[1.5]">
              {{ tip.displaySummary }}
            </text>
          </view>
          <view class="i-carbon-chevron-right jn-text-tertiary h-[32rpx] w-[32rpx] shrink-0" />
        </view>
      </view>

      <view v-if="!filteredTips.length" class="jn-card empty-card">
        <text class="jn-text-secondary text-[24rpx]">
          {{ t('common.empty') }}
        </text>
      </view>

      <CookingTimerWidget :bottom-offset="132" />
      <HowToCookTabBar active="tips" :badge-count="shoppingPendingCount" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.search-bar {
  display: flex;
  gap: 14rpx;
  align-items: center;
  height: 84rpx;
  padding: 0 24rpx;
}

.search-bar__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  font-size: 26rpx;
}

.search-bar__clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.tip-card {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx;

  &:active {
    opacity: 0.9;
  }
}

.tip-summary {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.empty-card {
  display: flex;
  justify-content: center;
  padding: 64rpx 32rpx;
}
</style>
