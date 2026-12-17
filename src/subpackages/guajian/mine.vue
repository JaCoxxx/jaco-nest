<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import GuajianNav from './components/GuajianNav.vue'
import GuajianTabBar from './components/GuajianTabBar.vue'
import GuajianThemeDrawer from './components/GuajianThemeDrawer.vue'
import { copy } from './copy'
import { getFavoriteHexagrams, getViewedHexagrams } from './utils/hexagram-catalog'
import { getHistory } from './utils/history'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

const { t } = useI18n()
const { themeClass, currentThemeMeta } = useGuajianTheme()
const { currentTheme } = storeToRefs(useThemeStore())
const localeStore = useLocaleStore()
const { currentLocaleMeta } = storeToRefs(localeStore)

const historyCount = ref(0)
const viewedCount = ref(0)
const favoriteCount = ref(0)
const themeDrawerOpen = ref(false)

const currentThemeLabel = computed(() => t(`themePage.names.${currentTheme.value}`))

function syncStats() {
  historyCount.value = getHistory().length
  viewedCount.value = getViewedHexagrams().length
  favoriteCount.value = getFavoriteHexagrams().length
}

onShow(syncStats)

function openHistory() {
  uni.redirectTo({ url: '/subpackages/guajian/history' })
}

function openCatalog() {
  uni.redirectTo({ url: '/subpackages/guajian/hexagrams' })
}

function openDaily() {
  uni.navigateTo({ url: '/subpackages/guajian/daily' })
}

function openDailyColor() {
  uni.navigateTo({ url: '/subpackages/daily-color/index' })
}

function openAbout() {
  uni.navigateTo({ url: '/subpackages/guajian/about' })
}

function toggleLanguage() {
  const next = localeStore.toggleLocale()
  uni.showToast({
    icon: 'none',
    title: next === 'en-US' ? t('common.switchedToEn') : t('common.switchedToZh'),
  })
}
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
  <view class="jn-page mine-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.mine.title" :show-back="false" :bleed="0" :content-padding="40" />

    <view class="mine-content">
      <!-- 统计概览 -->
      <view class="mine-summary">
        <view class="mine-stat" @click="openHistory">
          <text class="mine-stat-num">
            {{ historyCount }}
          </text>
          <text class="mine-stat-label">
            {{ copy.mine.statLogs }}
          </text>
        </view>
        <view class="mine-stat-divider" />
        <view class="mine-stat" @click="openCatalog">
          <text class="mine-stat-num">
            {{ viewedCount }}/64
          </text>
          <text class="mine-stat-label">
            {{ copy.mine.statViewed }}
          </text>
        </view>
        <view class="mine-stat-divider" />
        <view class="mine-stat" @click="openCatalog">
          <text class="mine-stat-num">
            {{ favoriteCount }}
          </text>
          <text class="mine-stat-label">
            {{ copy.mine.statFavorites }}
          </text>
        </view>
      </view>

      <!-- 偏好设置 -->
      <view class="mine-group">
        <text class="mine-group-title">
          {{ copy.mine.groupPrefs }}
        </text>
        <view class="mine-card">
          <view class="mine-row" @click="themeDrawerOpen = true">
            <view class="mine-row-left">
              <view class="i-carbon-paint-brush mine-row-icon" />
              <text class="mine-row-label">
                {{ copy.mine.theme }}
              </text>
            </view>
            <view class="mine-row-right">
              <text class="mine-row-value">
                {{ currentThemeLabel }}
              </text>
              <view class="i-carbon-chevron-right mine-row-arrow" />
            </view>
          </view>
          <view class="mine-row-divider" />
          <view class="mine-row" @click="toggleLanguage">
            <view class="mine-row-left">
              <view class="i-carbon-translate mine-row-icon" />
              <text class="mine-row-label">
                {{ copy.mine.language }}
              </text>
            </view>
            <view class="mine-row-right">
              <text class="mine-row-value">
                {{ currentLocaleMeta.label }}
              </text>
              <view class="i-carbon-chevron-right mine-row-arrow" />
            </view>
          </view>
        </view>
      </view>

      <!-- 日常工具 -->
      <view class="mine-group">
        <text class="mine-group-title">
          {{ copy.mine.groupExplore }}
        </text>
        <view class="mine-card">
          <view class="mine-row" @click="openDaily">
            <view class="mine-row-left">
              <view class="i-carbon-sun mine-row-icon" />
              <text class="mine-row-label">
                {{ copy.mine.dailyEntry }}
              </text>
            </view>
            <view class="mine-row-right">
              <view class="i-carbon-chevron-right mine-row-arrow" />
            </view>
          </view>
          <view class="mine-row-divider" />
          <view class="mine-row" @click="openDailyColor">
            <view class="mine-row-left">
              <view class="i-carbon-color-palette mine-row-icon" />
              <text class="mine-row-label">
                {{ copy.mine.colorEntry }}
              </text>
            </view>
            <view class="mine-row-right">
              <view class="i-carbon-chevron-right mine-row-arrow" />
            </view>
          </view>
          <view class="mine-row-divider" />
          <view class="mine-row" @click="openAbout">
            <view class="mine-row-left">
              <view class="i-carbon-information mine-row-icon" />
              <text class="mine-row-label">
                {{ copy.mine.aboutEntry }}
              </text>
            </view>
            <view class="mine-row-right">
              <view class="i-carbon-chevron-right mine-row-arrow" />
            </view>
          </view>
        </view>
      </view>

      <text class="mine-tip">
        {{ copy.mine.localTip }}
      </text>
    </view>

    <GuajianTabBar active="mine" />
    <GuajianThemeDrawer v-model="themeDrawerOpen" />
  </view>
</template>

<style scoped>
.mine-page {
  position: relative;
  min-height: 100vh;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
}

.mine-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 28rpx;
  padding: 28rpx 32rpx 40rpx;
  box-sizing: border-box;
}

.mine-summary {
  display: flex;
  align-items: center;
  padding: 28rpx 16rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.mine-stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}

.mine-stat-num {
  color: var(--jn-color-primary);
  font-size: 38rpx;
  font-weight: 700;
  line-height: 1.1;
}

.mine-stat-label {
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
}

.mine-stat-divider {
  width: 1rpx;
  height: 48rpx;
  background: var(--jn-color-divider);
}

.mine-group {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.mine-group-title {
  padding-left: 6rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;
  letter-spacing: 2rpx;
}

.mine-card {
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.mine-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  min-height: 92rpx;
  padding: 0 24rpx;
}

.mine-row-left,
.mine-row-right {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.mine-row-icon {
  width: 32rpx;
  height: 32rpx;
  color: var(--jn-color-primary);
}

.mine-row-label {
  color: var(--jn-color-text-primary);
  font-size: 26rpx;
  font-weight: 500;
}

.mine-row-value {
  color: var(--jn-color-text-tertiary);
  font-size: 23rpx;
}

.mine-row-arrow {
  width: 28rpx;
  height: 28rpx;
  color: var(--jn-color-text-tertiary);
}

.mine-row-divider {
  height: 1rpx;
  margin: 0 24rpx;
  background: var(--jn-color-divider);
}

.mine-tip {
  display: block;
  padding: 8rpx 12rpx 0;
  color: var(--jn-color-text-tertiary);
  font-size: 20rpx;
  line-height: 1.65;
  text-align: center;
}
</style>
