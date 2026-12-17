<script setup lang="ts">
import type { DailyHexagramRecord } from './utils/daily-hexagram'
import type { DivinationRecord, QuestionCategory } from './utils/divination'
import { useMiniProgramHeader } from '@/composables/useMiniProgramHeader'
import { preloadGuajianCoinModel } from '@/utils/guajian-coin'
import DailyHexagramCard from './components/DailyHexagramCard.vue'
import GuajianTabBar from './components/GuajianTabBar.vue'
import { copy, formatCopy } from './copy'
import wenxuLogo from './static/wenxu-logo.jpg'
import { getOrCreateTodayDailyRecord, getTodayDailyRecord } from './utils/daily-hexagram'
import { formatHomeDate } from './utils/divination'
import { guidedCategories } from './utils/guided-question'
import { getHistory } from './utils/history'
import { hexagramIcon, taijiIcon } from './utils/iconfont'
import { setStorage } from './utils/storage'
import { useGuajianBrowserBrand } from './utils/useGuajianBrowserBrand'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
const { isEnglish } = storeToRefs(useLocaleStore())
const history = ref<DivinationRecord[]>([])
const dailyRecord = ref<DailyHexagramRecord | null>(null)
const isRevealingDaily = ref(false)
const isStartingAsk = ref(false)
let dailyRevealTimer: ReturnType<typeof setTimeout> | null = null
let startAskTimer: ReturnType<typeof setTimeout> | null = null
const particleSpecs: Array<Record<string, string>> = [
  { '--particle-top': '16vh', '--particle-left': '10vw', '--particle-delay': '.1s' },
  { '--particle-top': '21vh', '--particle-left': '80vw', '--particle-delay': '.4s' },
  { '--particle-top': '31vh', '--particle-left': '5vw', '--particle-delay': '.8s' },
  { '--particle-top': '36vh', '--particle-left': '91vw', '--particle-delay': '1.2s' },
  { '--particle-top': '44vh', '--particle-left': '14vw', '--particle-delay': '1.7s' },
  { '--particle-top': '50vh', '--particle-left': '85vw', '--particle-delay': '.6s' },
  { '--particle-top': '24vh', '--particle-left': '35vw', '--particle-delay': '2.6s' },
  { '--particle-top': '39vh', '--particle-left': '26vw', '--particle-delay': '.3s' },
  { '--particle-top': '54vh', '--particle-left': '67vw', '--particle-delay': '2.2s' },
]
const { headerStyle } = useMiniProgramHeader()
useGuajianBrowserBrand()
const today = new Date()

onLoad(() => {
  // 从聚合小程序进入问序首页时立刻在后台预加载铜钱 3D 运行时与高清贴图分包。
  preloadGuajianCoinModel()
})

onShow(() => {
  history.value = getHistory().slice(0, 3)
  dailyRecord.value = getTodayDailyRecord()
  isRevealingDaily.value = false
})

function leave() {
  if (getCurrentPages().length > 1) {
    uni.navigateBack()
    return
  }
  uni.reLaunch({ url: '/pages/index' })
}
function startAsking() {
  if (isStartingAsk.value)
    return
  isStartingAsk.value = true
  startAskTimer = setTimeout(() => uni.navigateTo({ url: '/subpackages/guajian/question' }), 420)
}
function openDaily() {
  uni.navigateTo({ url: '/subpackages/guajian/daily' })
}
function activateDaily() {
  if (isRevealingDaily.value)
    return
  dailyRecord.value = getOrCreateTodayDailyRecord()
  isRevealingDaily.value = true
  dailyRevealTimer = setTimeout(openDaily, 1050)
}
function viewRecord(record: DivinationRecord) {
  setStorage('guajian-current', record)
  uni.navigateTo({ url: `/subpackages/guajian/result?id=${encodeURIComponent(record.id)}` })
}

function categoryLabel(value: QuestionCategory) {
  const idx = guidedCategories.indexOf(value)
  return idx >= 0 && copy.common.categories[idx] ? copy.common.categories[idx] : value
}

function formatHistoryTime(createdAt: string) {
  const date = new Date(createdAt)
  const now = new Date()
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const dayDifference = Math.round((startToday - startDate) / 86400000)
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  if (dayDifference === 0)
    return formatCopy(copy.home.today, { time })
  if (dayDifference === 1)
    return formatCopy(copy.home.yesterday, { time })
  return `${date.getMonth() + 1}/${date.getDate()}`
}

onShareAppMessage(() => ({
  title: `${copy.brand} · ${copy.home.title.join('，')}`,
  path: '/subpackages/guajian/index',
}))

onShareTimeline(() => ({
  title: `${copy.brand} · ${copy.home.title.join('，')}`,
}))

onHide(() => {
  if (dailyRevealTimer)
    clearTimeout(dailyRevealTimer)
  dailyRevealTimer = null
  if (startAskTimer)
    clearTimeout(startAskTimer)
  startAskTimer = null
  isRevealingDaily.value = false
  isStartingAsk.value = false
})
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
  <view class="jn-page guajian-page" :class="[themeClass, { 'is-en': isEnglish }]" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <view class="stars stars-one" />
    <view class="stars stars-two" />
    <view class="gj-particles" :class="{ active: isStartingAsk }" aria-hidden="true">
      <view v-for="(particle, index) in particleSpecs" :key="index" class="gj-particle" :style="particle" />
    </view>
    <view class="gj-nav" :style="headerStyle">
      <view class="gj-brand" @click="leave">
        <image class="gj-brand-logo" :src="wenxuLogo" mode="aspectFit" /><text>{{ copy.brand }}</text>
      </view>
    </view>

    <view class="gj-hero">
      <view class="gj-date">
        <text>{{ formatHomeDate(today, isEnglish) }}</text>
      </view>
      <text class="gj-title">
        {{ copy.home.title[0] }}
      </text>
      <text class="gj-title gj-title-accent">
        {{ copy.home.title[1] }}
      </text>
      <text class="gj-subtitle">
        {{ copy.home.subtitle }}
      </text>
    </view>

    <view class="gj-orbit" :class="{ active: isStartingAsk }" @click="startAsking">
      <view class="gj-orbit-ring gj-orbit-ring-inner" />
      <text class="gj-orbit-symbol">
        {{ taijiIcon }}
      </text>
      <view class="gj-orbit-action">
        <text>{{ copy.home.start }}</text><text>{{ copy.home.startHint }}</text>
      </view>
    </view>

    <DailyHexagramCard :record="dailyRecord" :revealing="isRevealingDaily" @activate="activateDaily" @open="openDaily" />

    <view class="gj-history-area">
      <view class="gj-history-heading">
        <text class="gj-section-label">
          {{ copy.home.recent }}
        </text><text class="gj-history-tip">
          {{ copy.home.localOnly }}
        </text>
      </view>
      <template v-if="history.length">
        <view v-for="record in history" :key="record.id" class="gj-history" @click="viewRecord(record)">
          <text class="gj-history-symbol">
            {{ hexagramIcon(record.hexagram.name) }}
          </text>
          <view class="gj-history-content">
            <text>{{ record.hexagram.name }}</text><view><text>{{ categoryLabel(record.category) }}</text><text>{{ record.question }}</text></view>
          </view>
          <text class="gj-history-date">
            {{ formatHistoryTime(record.createdAt) }}
          </text>
        </view>
      </template>
      <view v-else class="gj-empty-history">
        <text>{{ copy.home.emptyTitle }}</text><text>{{ copy.home.emptyHint }}</text>
      </view>
    </view>

    <text class="gj-disclaimer">
      {{ copy.home.disclaimer }}
    </text>

    <GuajianTabBar active="home" />
  </view>
</template>

<style scoped>
.guajian-page {
  min-height: 100vh;
  padding: 0 40rpx 56rpx;
  position: relative;
  display: flex;
  flex-direction: column;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.stars {
  position: fixed;
  z-index: 0;
  width: 6rpx;
  height: 6rpx;
  border-radius: 50%;
  background: var(--jn-color-primary);
  box-shadow: 70rpx 90rpx var(--jn-color-accent), 300rpx 20rpx var(--jn-color-primary), 570rpx 130rpx var(--jn-color-secondary), 620rpx 330rpx var(--jn-color-primary), 100rpx 470rpx var(--jn-color-secondary);
  opacity: .35;
  pointer-events: none;
}

.stars-one { top: 90rpx; left: 38rpx; }
.stars-two { top: 480rpx; left: 10rpx; opacity: .2; transform: scale(.7); }

.gj-particles {
  position: fixed;
  z-index: 2;
  inset: 0;
  pointer-events: none;
}

.gj-particle {
  position: absolute;
  top: var(--particle-top);
  left: var(--particle-left);
  width: 5rpx;
  height: 5rpx;
  border-radius: 50%;
  background: var(--jn-color-primary);
  box-shadow: 0 0 7rpx var(--jn-color-primary-soft);
  opacity: 0;
  animation: particle-float 9s ease-in-out var(--particle-delay) infinite alternate both;
  transition: .35s ease;
}

.gj-particles.active .gj-particle {
  background: var(--jn-color-accent);
  box-shadow: 0 0 14rpx var(--jn-color-primary-soft);
  opacity: .55;
  transform: scale(1.35);
}

.gj-particle:nth-child(3n) { width: 4rpx; height: 4rpx; }
.gj-particle:nth-child(4n) { width: 6rpx; height: 6rpx; }

@keyframes particle-float {
  0% { transform: translate3d(-7rpx, 12rpx, 0) scale(.45); opacity: 0; }
  17% { opacity: .14; }
  55% { opacity: .22; }
  100% { transform: translate3d(12rpx, -16rpx, 0) scale(1.1); opacity: .1; }
}

.gj-nav,
.gj-brand,
.gj-history-heading,
.gj-history {
  display: flex;
  align-items: center;
}

.gj-nav {
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 10;
  margin: 0 -40rpx;
  padding-left: 40rpx;
  background: var(--jn-color-page-bg);
  border-bottom: 1rpx solid var(--jn-color-divider);
  box-shadow: 0 8rpx 18rpx var(--jn-color-overlay-subtle);
  box-sizing: border-box;
}

.gj-brand {
  gap: 12rpx;
  color: var(--jn-color-text-primary);
  font-size: 34rpx;
  font-weight: 600;
  letter-spacing: 8rpx;
}

.gj-brand-logo {
  width: 52rpx;
  height: 52rpx;
  border-radius: 14rpx;
}

.gj-nav-actions {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding-right: 20rpx;
}

.gj-nav-link {
  color: var(--jn-color-text-secondary);
  font-size: 24rpx;
  white-space: nowrap;
}

.guajian-page.is-en .gj-nav-actions {
  gap: 14rpx;
  padding-right: 14rpx;
}

.gj-hero {
  margin-top: 46rpx;
  text-align: center;
  position: relative;
  z-index: 1;
}

.gj-date,
.gj-subtitle,
.gj-disclaimer {
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  letter-spacing: 2rpx;
}

.gj-date {
  display: flex;
  align-items: center;
  justify-content: center;
}

.gj-title {
  display: block;
  margin-top: 21rpx;
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 60rpx;
  letter-spacing: 11rpx;
  line-height: 1.1;
}

.gj-title-accent {
  margin-top: 9rpx;
  color: var(--jn-color-primary);
}

.gj-subtitle {
  display: block;
  margin-top: 21rpx;
}

.gj-orbit {
  width: 268rpx;
  height: 268rpx;
  margin: 28rpx auto 20rpx;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 20rpx 24rpx;
  box-sizing: border-box;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.gj-orbit-ring {
  position: absolute;
  inset: 0;
  border: 2rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  border-radius: 50%;
}

.gj-orbit-ring-inner {
  inset: 14rpx;
  transition: .3s ease;
}

.gj-orbit-symbol {
  position: relative;
  z-index: 1;
  font-family: 'GuajianIconfont';
  color: var(--jn-color-primary);
  font-size: 88rpx;
  line-height: 1;
  transition: .3s ease;
}

.gj-orbit.active .gj-orbit-ring {
  border-color: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
}

.gj-orbit.active .gj-orbit-symbol {
  color: var(--jn-color-primary-hover);
  transform: scale(1.05);
}

.gj-orbit-action {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
  max-width: 210rpx;
  text-align: center;
}

.gj-orbit-action text:first-child {
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 29rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
  line-height: 1.2;
}

.gj-orbit-action text:last-child {
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
  letter-spacing: 1rpx;
  line-height: 1.25;
}

.guajian-page.is-en .gj-brand {
  letter-spacing: 1rpx;
}

.guajian-page.is-en .gj-title {
  font-size: 48rpx;
  letter-spacing: 2rpx;
  line-height: 1.2;
}

.guajian-page.is-en .gj-date,
.guajian-page.is-en .gj-subtitle,
.guajian-page.is-en .gj-disclaimer,
.guajian-page.is-en .gj-section-label {
  letter-spacing: 0.5rpx;
}

.guajian-page.is-en .gj-orbit-action text:first-child {
  font-size: 26rpx;
  letter-spacing: 1rpx;
}

.guajian-page.is-en .gj-orbit-action text:last-child {
  font-size: 18rpx;
  letter-spacing: 0;
}

.gj-history-area {
  margin-top: 40rpx;
  position: relative;
  z-index: 1;
}

.gj-empty-history {
  display: flex;
  flex-direction: column;
  gap: 9rpx;
  padding: 25rpx 4rpx 8rpx;
}

.gj-empty-history text:first-child {
  color: var(--jn-color-text-secondary);
  font-family: serif;
  font-size: 25rpx;
  letter-spacing: 2rpx;
}

.gj-empty-history text:last-child {
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
}

.gj-section-label {
  color: var(--jn-color-text-primary);
  font-size: 26rpx;
  letter-spacing: 2rpx;
}

.gj-history-heading {
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.gj-history-tip,
.gj-history-date {
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
}

.gj-history {
  gap: 15rpx;
  padding: 17rpx 4rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.gj-history-symbol {
  color: var(--jn-color-primary);
  font-family: 'GuajianIconfont';
  font-size: 39rpx;
}

.gj-history-content {
  flex: 1;
  min-width: 0;
}

.gj-history-content > text {
  display: block;
}

.gj-history-content text:first-child {
  color: var(--jn-color-text-primary);
  font-size: 25rpx;
}

.gj-history-content view {
  display: flex;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
  margin-top: 5rpx;
}

.gj-history-content view text:first-child {
  flex: none;
  padding: 2rpx 7rpx;
  color: var(--jn-color-primary);
  font-size: 18rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-primary-soft);
}

.gj-history-content view text:last-child {
  overflow: hidden;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.gj-history-date {
  flex: none;
  max-width: 116rpx;
  line-height: 1.4;
  text-align: right;
}

.gj-disclaimer {
  position: relative;
  z-index: 1;
  display: block;
  margin-top: auto;
  padding-top: 64rpx;
  color: var(--jn-color-text-tertiary);
  text-align: center;
  font-size: 20rpx;
  line-height: 1.7;
  opacity: .8;
}
</style>
