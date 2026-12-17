<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import CookingTimerWidget from './components/CookingTimerWidget.vue'
import DietarySheet from './components/DietarySheet.vue'
import HowToCookTabBar from './components/HowToCookTabBar.vue'
import ShareSheet from './components/ShareSheet.vue'
import { buildAppSharePayload } from './utils/share'
import { getCookedStats, getFavoriteIds, getShoppingList } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const { currentTheme, themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const localeStore = useLocaleStore()
const { isEnglish } = storeToRefs(localeStore)
const { totalRulesCount: dietaryRulesCount } = storeToRefs(useDietaryStore())

const favoriteCount = ref(0)
const cookedStats = ref({ uniqueDishes: 0, totalTimes: 0 })
const shoppingPendingCount = ref(0)
const dietaryOpen = ref(false)
const shareOpen = ref(false)

const currentThemeLabel = computed(() => t(`themePage.names.${currentTheme.value}`))
const sharePayload = computed(() => buildAppSharePayload(
  t('howtocook.share.appShareTitle'),
  t('howtocook.aboutPage.tagline'),
))

function syncStats() {
  favoriteCount.value = getFavoriteIds().length
  cookedStats.value = getCookedStats()
  shoppingPendingCount.value = getShoppingList().filter(item => !item.checked).length
}

function openFavorites(tab: 'favorites' | 'cooked') {
  uni.navigateTo({
    url: `/subpackages/howtocook/favorites?tab=${tab}` as '/subpackages/howtocook/favorites',
  })
}

function openShopping() {
  uni.redirectTo({ url: '/subpackages/howtocook/shopping' })
}

function openThemes() {
  uni.navigateTo({ url: '/pages/theme' })
}

function toggleLanguage() {
  const next = localeStore.toggleLocale()
  uni.showToast({
    icon: 'none',
    title: next === 'en-US' ? t('common.switchedToEn') : t('common.switchedToZh'),
  })
}

function openGuide() {
  uni.redirectTo({ url: '/subpackages/howtocook/index?tour=1' as '/subpackages/howtocook/index' })
}

function openAbout() {
  uni.navigateTo({ url: '/subpackages/howtocook/about' })
}

onShow(() => {
  syncStats()
})

onShareAppMessage(() => ({
  title: sharePayload.value.title,
  path: sharePayload.value.path,
}))

onShareTimeline(() => ({
  title: sharePayload.value.title,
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
      :title="t('howtocook.minePage.title')"
      back-mode="none"
      :is-list-page="true"
    >
      <!-- 我的厨房概览数字卡 -->
      <view class="jn-card summary-card">
        <view class="summary-item" @click="openFavorites('favorites')">
          <text class="jn-primary text-[40rpx] font-bold">
            {{ favoriteCount }}
          </text>
          <text class="jn-text-tertiary mt-[6rpx] text-[22rpx]">
            {{ t('howtocook.minePage.statFavorites') }}
          </text>
        </view>
        <view class="summary-divider" />
        <view class="summary-item" @click="openFavorites('cooked')">
          <text class="jn-primary text-[40rpx] font-bold">
            {{ cookedStats.uniqueDishes }}
          </text>
          <text class="jn-text-tertiary mt-[6rpx] text-[22rpx]">
            {{ t('howtocook.minePage.statCooked') }}
          </text>
        </view>
        <view class="summary-divider" />
        <view class="summary-item" @click="openShopping">
          <text class="jn-primary text-[40rpx] font-bold">
            {{ shoppingPendingCount }}
          </text>
          <text class="jn-text-tertiary mt-[6rpx] text-[22rpx]">
            {{ t('howtocook.minePage.statShopping') }}
          </text>
        </view>
      </view>

      <!-- 偏好设置 -->
      <view class="flex flex-col gap-[10rpx]">
        <text class="jn-text-tertiary px-[8rpx] text-[22rpx] font-semibold">
          {{ t('howtocook.minePage.groupPrefs') }}
        </text>
        <view class="jn-card menu-group">
          <view class="menu-row" @click="dietaryOpen = true">
            <view class="menu-icon">
              <view class="i-carbon-filter h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[28rpx] font-medium">
              {{ t('howtocook.dietary.title') }}
            </text>
            <text class="jn-text-tertiary text-[23rpx]">
              {{ dietaryRulesCount > 0 ? t('howtocook.minePage.dietaryRules', { count: dietaryRulesCount }) : t('howtocook.minePage.dietaryEmpty') }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx]" />
          </view>

          <view class="menu-row" @click="openThemes">
            <view class="menu-icon">
              <view class="i-carbon-color-palette h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[28rpx] font-medium">
              {{ t('common.theme') }}
            </text>
            <text class="jn-text-tertiary text-[23rpx]">
              {{ currentThemeLabel }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx]" />
          </view>

          <view class="menu-row" @click="toggleLanguage">
            <view class="menu-icon">
              <view class="i-carbon-translate h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[28rpx] font-medium">
              {{ t('common.language') }}
            </text>
            <text class="jn-text-tertiary text-[23rpx]">
              {{ isEnglish ? 'English' : '简体中文' }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx]" />
          </view>
        </view>
      </view>

      <!-- 帮助与关于 -->
      <view class="flex flex-col gap-[10rpx]">
        <text class="jn-text-tertiary px-[8rpx] text-[22rpx] font-semibold">
          {{ t('howtocook.minePage.groupSupport') }}
        </text>
        <view class="jn-card menu-group">
          <view class="menu-row" @click="openGuide">
            <view class="menu-icon">
              <view class="i-carbon-help h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[28rpx] font-medium">
              {{ t('common.guide') }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx]" />
          </view>

          <view class="menu-row" @click="shareOpen = true">
            <view class="menu-icon">
              <view class="i-carbon-share h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[28rpx] font-medium">
              {{ t('howtocook.share.shareApp') }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx]" />
          </view>

          <view class="menu-row" @click="openAbout">
            <view class="menu-icon">
              <view class="i-carbon-information h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[28rpx] font-medium">
              {{ t('howtocook.minePage.aboutItem') }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx]" />
          </view>
        </view>
      </view>

      <DietarySheet v-model="dietaryOpen" />
      <ShareSheet v-model="shareOpen" :payload="sharePayload" />
      <CookingTimerWidget :bottom-offset="132" />
      <HowToCookTabBar active="mine" :badge-count="shoppingPendingCount" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.summary-card {
  display: flex;
  align-items: center;
  padding: 28rpx 12rpx;
}

.summary-item {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  &:active {
    opacity: 0.8;
  }
}

.summary-divider {
  width: 1rpx;
  height: 52rpx;
  background: var(--jn-color-divider);
}

.menu-group {
  overflow: hidden;
  padding: 0 24rpx;
}

.menu-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  min-height: 100rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }

  &:active {
    opacity: 0.78;
  }
}

.menu-icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 16rpx;
}
</style>
