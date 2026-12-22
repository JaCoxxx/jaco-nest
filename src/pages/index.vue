<script setup lang="ts">
import { useI18n } from 'vue-i18n'

definePage({
  type: 'home',
  // 显式渲染主题根节点，避免 MP 构建时布局自动注入与 UnoCSS 预处理发生冲突。
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const localeStore = useLocaleStore()
const { isEnglish } = storeToRefs(localeStore)
const isDev = import.meta.env.DEV
const backupOpen = ref(false)

const COLOR_HEX_MAP: Record<string, string> = {
  mistBlue: '#8EA6B4',
  navy: '#26384A',
  skyBlue: '#9CBBC4',
  sage: '#9BA58C',
  forest: '#426B63',
  turquoise: '#4D8A87',
  ivory: '#E8E0CF',
  beige: '#CCBFA8',
  khaki: '#A58F6F',
  camel: '#9A7353',
  brown: '#594438',
  charcoal: '#44484C',
  gray: '#B5B5B0',
  black: '#202124',
  white: '#F3F0E8',
  burgundy: '#743F49',
  rose: '#B78F91',
  lavender: '#958DA7',
  orange: '#C77745',
}

const dailyHexagramName = ref('')
const likedColorHexes = ref<string[]>([])
const cookSummaryText = ref('')
const liveBetterSummaryText = ref('')

function readPortalSummaries() {
  try {
    const now = new Date()
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const dailyList = uni.getStorageSync('guajian-daily-records')
    if (Array.isArray(dailyList)) {
      const todayRec = dailyList.find((item: any) => item?.date === todayKey)
      dailyHexagramName.value = todayRec?.hexagram?.name || ''
    }
    else {
      dailyHexagramName.value = ''
    }
  }
  catch {
    dailyHexagramName.value = ''
  }

  try {
    const colorProfile = uni.getStorageSync('daily-color-profile')
    if (colorProfile && Array.isArray(colorProfile.likedColors))
      likedColorHexes.value = colorProfile.likedColors.slice(0, 4).map((id: string) => COLOR_HEX_MAP[id]).filter(Boolean)
    else
      likedColorHexes.value = []
  }
  catch {
    likedColorHexes.value = []
  }

  try {
    const favs = uni.getStorageSync('howtocook-favorites-v1')
    const shopping = uni.getStorageSync('howtocook-shopping-v1')
    const favCount = Array.isArray(favs) ? favs.length : 0
    const pendingCount = Array.isArray(shopping) ? shopping.filter((item: any) => !item?.checked).length : 0
    const parts: string[] = []
    if (favCount > 0)
      parts.push(`${t('howtocook.minePage.statFavorites')} ${favCount}`)
    if (pendingCount > 0)
      parts.push(`${t('howtocook.minePage.statShopping')} ${pendingCount}`)
    cookSummaryText.value = parts.join(' · ')
  }
  catch {
    cookSummaryText.value = ''
  }

  try {
    const bm = uni.getStorageSync('howtolivebetter-bookmarks-v1')
    const prog = uni.getStorageSync('howtolivebetter-progress-v1')
    const bmCount = Array.isArray(bm) ? bm.length : 0
    const readCount = prog && Array.isArray(prog.readChapters) ? prog.readChapters.length : 0
    const parts: string[] = []
    if (readCount > 0)
      parts.push(t('howtolivebetter.readProgress', { read: readCount, total: 35 }))
    if (bmCount > 0)
      parts.push(`${t('howtolivebetter.tabs.bookmarks')} ${bmCount}`)
    liveBetterSummaryText.value = parts.join(' · ')
  }
  catch {
    liveBetterSummaryText.value = ''
  }
}

onShow(() => {
  readPortalSummaries()
})

interface FeatureEntry {
  id: string
  title: string
  tag: string
  description: string
  icon: string
  logo?: string
  url: '/subpackages/howtocook/index' | '/subpackages/howtolivebetter/index' | '/subpackages/guajian/index' | '/subpackages/guajian/models' | '/subpackages/daily-color/index' | '/subpackages/pregnancy/index'
}

const featureEntries = computed<FeatureEntry[]>(() => [
  {
    id: 'howtocook',
    title: t('portal.entries.howtocookTitle'),
    tag: t('portal.entries.howtocookTag'),
    description: t('portal.entries.howtocookDesc'),
    icon: 'i-carbon-restaurant',
    logo: '/static/logos/zaobian.png',
    url: '/subpackages/howtocook/index',
  },
  {
    id: 'howtolivebetter',
    title: t('portal.entries.howtolivebetterTitle'),
    tag: t('portal.entries.howtolivebetterTag'),
    description: t('portal.entries.howtolivebetterDesc'),
    icon: 'i-carbon-book',
    logo: '/static/logos/wenxu.png',
    url: '/subpackages/howtolivebetter/index',
  },
  {
    id: 'guajian',
    title: t('portal.entries.guajianTitle'),
    tag: t('portal.entries.guajianTag'),
    description: t('portal.entries.guajianDesc'),
    icon: 'i-carbon-compass',
    logo: '/static/logos/guajian.png',
    url: '/subpackages/guajian/index',
  },
  {
    id: 'models',
    title: t('portal.entries.modelsTitle'),
    tag: t('portal.entries.modelsTag'),
    description: t('portal.entries.modelsDesc'),
    icon: 'i-carbon-cube',
    url: '/subpackages/guajian/models',
  },
  {
    id: 'daily-color',
    title: t('portal.entries.dailyColorTitle'),
    tag: t('portal.entries.dailyColorTag'),
    description: t('portal.entries.dailyColorDesc'),
    icon: 'i-carbon-color-palette',
    url: '/subpackages/daily-color/index',
  },
  {
    id: 'pregnancy',
    title: t('portal.entries.pregnancyTitle'),
    tag: t('portal.entries.pregnancyTag'),
    description: t('portal.entries.pregnancyDesc'),
    icon: 'i-carbon-favorite',
    logo: '/static/logos/pregnancy.png',
    url: '/subpackages/pregnancy/index',
  },
])

interface DevEntry {
  id: string
  title: string
  description: string
  icon: string
  url: '/pages/ui' | '/pages/overlay'
}

const devEntries = computed<DevEntry[]>(() => [
  {
    id: 'ui',
    title: t('portal.devEntries.uiTitle'),
    description: t('portal.devEntries.uiDesc'),
    icon: 'i-carbon-template',
    url: '/pages/ui',
  },
  {
    id: 'overlay',
    title: t('portal.devEntries.overlayTitle'),
    description: t('portal.devEntries.overlayDesc'),
    icon: 'i-carbon-popup',
    url: '/pages/overlay',
  },
])

function navigate(url: FeatureEntry['url'] | DevEntry['url']) {
  uni.navigateTo({ url })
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

onShareAppMessage(() => ({
  title: `${t('portal.brandTitle')} · ${t('portal.brandSubtitle')}`,
  path: '/pages/index',
}))

onShareTimeline(() => ({
  title: `${t('portal.brandTitle')} · ${t('portal.brandSubtitle')}`,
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
    <JnPageLayout :title="t('portal.brandTitle')" back-mode="none">
      <!-- 顶部品牌卡片 -->
      <view class="jn-card portal-hero">
        <view class="flex items-start justify-between gap-[16rpx]">
          <view class="min-w-0 flex-1">
            <text class="jn-text-primary block text-[42rpx] font-bold tracking-[1rpx]">
              {{ t('portal.brandTitle') }}
            </text>
            <text class="jn-text-secondary mt-[10rpx] block text-[24rpx] leading-[1.5]">
              {{ t('portal.brandSubtitle') }}
            </text>
          </view>
          <image class="portal-logo" src="/static/logos/daybox.png" mode="aspectFit" />
        </view>

        <view class="mt-[22rpx] flex flex-wrap gap-[12rpx]">
          <view class="portal-pill" @click="openThemes">
            <view class="i-carbon-color-palette h-[26rpx] w-[26rpx]" />
            <text>{{ t('common.theme') }}</text>
          </view>
          <view class="portal-pill" @click="toggleLanguage">
            <view class="i-carbon-translate h-[26rpx] w-[26rpx]" />
            <text>{{ isEnglish ? '中文' : 'English' }}</text>
          </view>
          <view class="portal-pill" @click="backupOpen = true">
            <view class="i-carbon-cloud-download h-[26rpx] w-[26rpx]" />
            <text>{{ t('portal.backupEntry') }}</text>
          </view>
        </view>
      </view>

      <!-- 功能入口区 -->
      <view class="flex items-center justify-between px-[6rpx] pt-[6rpx]">
        <text class="jn-text-primary text-[28rpx] font-bold">
          {{ t('portal.sectionTitle') }}
        </text>
        <text class="jn-text-tertiary text-[22rpx]">
          {{ t('portal.sectionCount', { count: featureEntries.length }) }}
        </text>
      </view>

      <view class="flex flex-col gap-[18rpx]" :class="isDev ? 'pb-[12rpx]' : 'pb-[48rpx]'">
        <view
          v-for="entry in featureEntries"
          :key="entry.id"
          class="jn-card feature-card"
          @click="navigate(entry.url)"
        >
          <image v-if="entry.logo" class="feature-logo" :src="entry.logo" mode="aspectFit" />
          <view v-else class="feature-icon">
            <view :class="entry.icon" class="h-[44rpx] w-[44rpx]" />
          </view>

          <view class="min-w-0 flex-1">
            <view class="flex items-center gap-[12rpx]">
              <text class="jn-text-primary truncate text-[32rpx] font-bold">
                {{ entry.title }}
              </text>
              <text class="feature-tag">
                {{ entry.tag }}
              </text>
            </view>
            <text class="jn-text-secondary mt-[10rpx] block text-[24rpx] leading-[1.5]">
              {{ entry.description }}
            </text>
            <!-- 轻量今日动态摘要 -->
            <view v-if="entry.id === 'howtocook' && cookSummaryText" class="feature-digest mt-[10rpx]">
              <text class="jn-primary text-[21rpx] font-semibold">
                {{ cookSummaryText }}
              </text>
            </view>
            <view v-else-if="entry.id === 'howtolivebetter' && liveBetterSummaryText" class="feature-digest mt-[10rpx]">
              <text class="jn-primary text-[21rpx] font-semibold">
                {{ liveBetterSummaryText }}
              </text>
            </view>
            <view v-else-if="entry.id === 'guajian'" class="feature-digest mt-[10rpx]">
              <text class="text-[21rpx]" :class="dailyHexagramName ? 'jn-primary font-semibold' : 'jn-text-tertiary'">
                {{ dailyHexagramName ? t('portal.summaryDailyOpened', { name: dailyHexagramName }) : t('portal.summaryDailyUnopened') }}
              </text>
            </view>
            <view v-else-if="entry.id === 'daily-color' && likedColorHexes.length" class="feature-digest mt-[10rpx] flex items-center gap-[8rpx]">
              <text class="jn-text-tertiary text-[21rpx]">
                {{ t('portal.summaryColorPref') }}
              </text>
              <view
                v-for="(hex, idx) in likedColorHexes"
                :key="`${hex}-${idx}`"
                class="digest-color-dot"
                :style="{ backgroundColor: hex }"
              />
            </view>
          </view>

          <view class="feature-arrow">
            <view class="i-carbon-arrow-right h-[30rpx] w-[30rpx]" />
          </view>
        </view>
      </view>

      <!-- 开发调试入口（仅本地开发环境可见，生产构建自动剔除） -->
      <template v-if="isDev">
        <view class="flex items-center justify-between px-[6rpx] pt-[12rpx]">
          <text class="jn-text-tertiary text-[24rpx] font-semibold">
            {{ t('portal.devSectionTitle') }}
          </text>
          <text class="jn-text-tertiary text-[20rpx]">
            {{ t('portal.devSectionTag') }}
          </text>
        </view>
        <view class="grid grid-cols-2 gap-[16rpx] pb-[48rpx]">
          <view
            v-for="entry in devEntries"
            :key="entry.id"
            class="jn-card dev-card"
            @click="navigate(entry.url)"
          >
            <view class="dev-card__icon">
              <view :class="entry.icon" class="h-[34rpx] w-[34rpx]" />
            </view>
            <text class="jn-text-primary mt-[14rpx] block text-[26rpx] font-bold">
              {{ entry.title }}
            </text>
            <text class="jn-text-tertiary mt-[6rpx] block text-[21rpx] leading-[1.45]">
              {{ entry.description }}
            </text>
          </view>
        </view>
      </template>
      <JnBackupDrawer v-model="backupOpen" @restored="readPortalSummaries" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.portal-hero {
  padding: 32rpx 28rpx;
}

.portal-logo {
  flex-shrink: 0;
  width: 96rpx;
  height: 96rpx;
  border-radius: 26rpx;
  box-shadow: var(--jn-shadow-button);
}

.feature-logo {
  flex-shrink: 0;
  width: 84rpx;
  height: 84rpx;
  border: 1rpx solid var(--jn-color-divider);
  border-radius: 22rpx;
}

.portal-emblem {
  position: relative;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  overflow: hidden;
  color: var(--jn-color-text-inverse);
  background: linear-gradient(145deg, var(--jn-color-primary), var(--jn-color-primary-hover));
  border: 2rpx solid var(--jn-color-border);
  border-radius: 28rpx;
  box-shadow: var(--jn-shadow-button);
}

.portal-emblem__glow {
  position: absolute;
  top: -18rpx;
  right: -14rpx;
  width: 64rpx;
  height: 64rpx;
  background: var(--jn-color-accent);
  border-radius: 999rpx;
  opacity: 0.28;
}

.portal-emblem__tray {
  position: relative;
  z-index: 1;
  width: 44rpx;
  height: 6rpx;
  margin-top: 6rpx;
  background: var(--jn-color-text-inverse);
  border-radius: 999rpx;
  opacity: 0.72;
}

.portal-pill {
  display: inline-flex;
  gap: 8rpx;
  align-items: center;
  padding: 10rpx 20rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;

  &:active {
    opacity: 0.85;
  }
}

.feature-card {
  display: flex;
  gap: 22rpx;
  align-items: center;
  padding: 28rpx 24rpx;
  transition: transform 150ms ease, opacity 150ms ease;

  &:active {
    opacity: 0.9;
    transform: scale(0.99);
  }
}

.feature-icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 26rpx;
}

.feature-tag {
  flex-shrink: 0;
  padding: 4rpx 14rpx;
  font-size: 20rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.feature-arrow {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  color: var(--jn-color-text-tertiary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.feature-digest {
  display: flex;
  align-items: center;
}

.digest-color-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  border: 1rpx solid var(--jn-color-overlay-light);
}

.dev-card {
  padding: 24rpx;

  &:active {
    opacity: 0.88;
  }
}

.dev-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 18rpx;
}
</style>
