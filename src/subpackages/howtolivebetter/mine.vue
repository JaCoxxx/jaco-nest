<script setup lang="ts">
import type { ReaderFontSize } from './types'
import { useI18n } from 'vue-i18n'
import HowToLiveBetterTabBar from './components/HowToLiveBetterTabBar.vue'
import ShareSheet from './components/ShareSheet.vue'
import { getChapterMeta, getGuideMeta } from './utils/catalog'
import { buildBookSharePayload } from './utils/share'
import { loadBookmarks, loadNotes, loadProgress, loadReaderPrefs, saveReaderPrefs } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const localeStore = useLocaleStore()
const { currentTheme, themeClass, currentThemeMeta } = storeToRefs(themeStore)
const { isEnglish } = storeToRefs(localeStore)

const meta = getGuideMeta()
const sourceUpdatedDate = computed(() => (meta.sourceUpdatedAt || meta.syncedAt || '').slice(0, 10))
const bookmarkCount = ref(0)
const noteCount = ref(0)
const progress = ref(loadProgress())
const prefs = ref(loadReaderPrefs())
const shareOpen = ref(false)

const sharePayload = computed(() =>
  buildBookSharePayload(
    t('howtolivebetter.appTitle'),
    t('howtolivebetter.appSubtitle'),
    progress.value.readChapters.length,
    meta.chapterCount,
  ),
)

onShareAppMessage(() => ({
  title: sharePayload.value.title,
  path: sharePayload.value.path,
}))

function refresh() {
  bookmarkCount.value = loadBookmarks().length
  noteCount.value = loadNotes().length
  progress.value = loadProgress()
  prefs.value = loadReaderPrefs()
}

onShow(() => {
  refresh()
  themeStore.syncNativeChrome()
})

const readPercent = computed(() =>
  meta.chapterCount > 0 ? Math.round((progress.value.readChapters.length / meta.chapterCount) * 100) : 0,
)

const lastChapter = computed(() =>
  progress.value.lastChapterNum ? getChapterMeta(progress.value.lastChapterNum) : undefined,
)

const currentThemeLabel = computed(() => t(`themePage.names.${currentTheme.value}`))

function setFontSize(size: ReaderFontSize) {
  prefs.value = saveReaderPrefs({ ...prefs.value, fontSize: size })
}

function toggleCompactMode() {
  prefs.value = saveReaderPrefs({ ...prefs.value, compactMode: !prefs.value.compactMode })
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

function openLastChapter() {
  if (!lastChapter.value)
    return
  const query = progress.value.lastEntryNum
    ? `?num=${lastChapter.value.num}&entry=${progress.value.lastEntryNum}`
    : `?num=${lastChapter.value.num}`
  uni.navigateTo({ url: `/subpackages/howtolivebetter/chapter${query}` })
}

function openBookmarks() {
  uni.redirectTo({ url: '/subpackages/howtolivebetter/bookmarks' })
}

function openNotes() {
  uni.navigateTo({ url: '/subpackages/howtolivebetter/notes' })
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
  <view :class="themeClass">
    <JnPageLayout
      :title="t('howtolivebetter.minePage.title')"
      back-mode="auto"
      home-path="/subpackages/howtolivebetter/index"
    >
      <view class="htlb-sheet">
        <!-- 阅读进度概览 -->
        <view class="mine-block">
          <view class="flex items-baseline justify-between">
            <text class="jn-text-primary text-[32rpx] font-bold">
              {{ t('howtolivebetter.minePage.progressTitle') }}
            </text>
            <text class="jn-primary text-[24rpx] font-bold">
              {{ progress.readChapters.length }} / {{ meta.chapterCount }} ({{ readPercent }}%)
            </text>
          </view>
          <view class="progress-track mt-[16rpx]">
            <view class="progress-fill" :style="{ width: `${readPercent}%` }" />
          </view>

          <view class="mine-stats mt-[18rpx]">
            <text class="jn-primary text-[22rpx] font-semibold" @click="openBookmarks">
              {{ t('howtolivebetter.tabs.bookmarks') }} {{ bookmarkCount }}
            </text>
            <text class="jn-text-tertiary text-[22rpx]">
              ·
            </text>
            <text class="jn-primary text-[22rpx] font-semibold" @click="openNotes">
              {{ t('howtolivebetter.annotation.noteLabel') }} {{ noteCount }}
            </text>
          </view>

          <view
            v-if="lastChapter"
            class="mine-continue mt-[18rpx]"
            @click="openLastChapter"
          >
            <text class="jn-text-secondary truncate text-[23rpx]">
              {{ t('howtolivebetter.continueReading') }}：{{ t('howtolivebetter.chapterTitleFmt', { num: lastChapter.num, title: lastChapter.shortTitle }) }}
            </text>
            <text class="jn-primary shrink-0 text-[22rpx]">
              →
            </text>
          </view>
        </view>

        <!-- 我的本地评论入口 -->
        <view class="mine-block">
          <view class="setting-row" @click="openNotes">
            <text class="jn-text-primary text-[26rpx]">
              {{ t('howtolivebetter.minePage.notesSection') }}
            </text>
            <view class="flex items-center gap-[10rpx]">
              <text class="jn-text-tertiary text-[23rpx]">
                {{ noteCount }}
              </text>
              <text class="jn-text-tertiary text-[24rpx]">
                →
              </text>
            </view>
          </view>
        </view>

        <!-- 阅读偏好设置 -->
        <view class="mine-block">
          <text class="block-kicker">
            {{ t('howtolivebetter.minePage.readingSection') }}
          </text>

          <view class="setting-row">
            <text class="jn-text-primary text-[26rpx]">
              {{ t('howtolivebetter.minePage.fontSize') }}
            </text>
            <view class="flex items-center gap-[22rpx]">
              <text
                v-for="size in (['sm', 'md', 'lg'] as const)"
                :key="size"
                class="option-text"
                :class="{ 'is-active': prefs.fontSize === size }"
                @click="setFontSize(size)"
              >
                {{ size === 'sm' ? 'A-' : size === 'md' ? 'A' : 'A+' }}
              </text>
            </view>
          </view>

          <view class="setting-row" @click="toggleCompactMode">
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[26rpx]">
                {{ t('howtolivebetter.minePage.readingMode') }}
              </text>
              <text class="jn-text-tertiary mt-[4rpx] block text-[21rpx]">
                {{ prefs.compactMode ? t('howtolivebetter.minePage.currentCompact') : t('howtolivebetter.minePage.currentFull') }}
              </text>
            </view>
            <text class="option-text is-active shrink-0">
              {{ prefs.compactMode ? t('howtolivebetter.fullToggle') : t('howtolivebetter.compactToggle') }}
            </text>
          </view>
        </view>

        <!-- 外观与语言 -->
        <view class="mine-block">
          <text class="block-kicker">
            {{ t('howtolivebetter.minePage.appearanceSection') }}
          </text>

          <view class="setting-row" @click="openThemes">
            <text class="jn-text-primary text-[26rpx]">
              {{ t('common.theme') }}
            </text>
            <view class="flex items-center gap-[10rpx]">
              <text class="jn-text-tertiary text-[23rpx]">
                {{ currentThemeLabel }}
              </text>
              <text class="jn-text-tertiary text-[24rpx]">
                →
              </text>
            </view>
          </view>

          <view class="setting-row" @click="toggleLanguage">
            <text class="jn-text-primary text-[26rpx]">
              {{ t('common.language') }}
            </text>
            <view class="flex items-center gap-[10rpx]">
              <text class="jn-text-tertiary text-[23rpx]">
                {{ isEnglish ? 'English' : '简体中文' }}
              </text>
              <text class="jn-text-tertiary text-[24rpx]">
                →
              </text>
            </view>
          </view>

          <!-- #ifdef MP-WEIXIN -->
          <button class="setting-row setting-row--btn" open-type="share">
            <text class="jn-text-primary text-[26rpx]">
              {{ t('howtolivebetter.share.shareBook') }}
            </text>
            <text class="jn-text-tertiary text-[24rpx]">
              →
            </text>
          </button>
          <!-- #endif -->
          <!-- #ifndef MP-WEIXIN -->
          <view class="setting-row" @click="shareOpen = true">
            <text class="jn-text-primary text-[26rpx]">
              {{ t('howtolivebetter.share.shareBook') }}
            </text>
            <text class="jn-text-tertiary text-[24rpx]">
              →
            </text>
          </view>
          <!-- #endif -->
        </view>

        <!-- 版权页与开源声明 -->
        <view class="colophon">
          <text class="jn-text-primary block text-[25rpx] font-bold">
            {{ t('howtolivebetter.minePage.aboutTitle') }}
          </text>
          <text class="jn-text-secondary mt-[10rpx] block text-[22rpx] leading-[1.7]">
            {{ t('howtolivebetter.minePage.aboutDesc') }}
          </text>
          <text class="jn-text-tertiary mt-[12rpx] block text-[20rpx]">
            {{ meta.sourceRepo }} · {{ meta.license }}<template v-if="sourceUpdatedDate">
              · {{ sourceUpdatedDate }}
            </template> ({{ meta.sourceCommit || 'local' }})
          </text>
        </view>
      </view>

      <ShareSheet v-model="shareOpen" :payload="sharePayload" />
      <HowToLiveBetterTabBar active="mine" :bookmark-count="bookmarkCount" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.htlb-sheet {
  padding: 28rpx 28rpx 24rpx;
  background: var(--jn-color-surface);
  border: 1rpx solid var(--jn-color-divider);
  border-radius: var(--jn-radius-card);
  backdrop-filter: var(--jn-card-backdrop-filter, none);
}

.mine-block {
  padding-bottom: 24rpx;
  margin-bottom: 24rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.progress-track {
  width: 100%;
  height: 8rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.progress-fill {
  height: 100%;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
  transition: width 240ms ease;
}

.mine-stats {
  display: flex;
  gap: 12rpx;
  align-items: baseline;
}

.mine-continue {
  display: flex;
  gap: 12rpx;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 14rpx;
  border-top: 1rpx dashed var(--jn-color-divider);

  &:active {
    opacity: 0.72;
  }
}

.block-kicker {
  display: block;
  margin-bottom: 8rpx;
  font-size: 21rpx;
  font-weight: 700;
  color: var(--jn-color-text-tertiary);
  letter-spacing: 1rpx;
}

.setting-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }

  &:active {
    opacity: 0.75;
  }
}

.setting-row--btn {
  width: 100%;
  margin: 0;
  line-height: inherit;
  text-align: left;
  background: transparent !important;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;

  &::after {
    border: 0;
  }
}

.option-text {
  padding-bottom: 2rpx;
  font-size: 24rpx;
  color: var(--jn-color-text-tertiary);
  border-bottom: 2rpx solid transparent;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-primary);
    border-bottom-color: var(--jn-color-primary);
  }
}

.colophon {
  padding-top: 4rpx;
}
</style>
