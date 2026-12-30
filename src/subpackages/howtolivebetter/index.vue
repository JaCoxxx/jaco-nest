<script setup lang="ts">
import type { ChapterGroupKey } from './types'
import { useI18n } from 'vue-i18n'
import HowToLiveBetterTabBar from './components/HowToLiveBetterTabBar.vue'
import { CHAPTER_GROUP_ORDER, getAllChapters, getChapterMeta, getGuideMeta, preloadChapterSubpackages } from './utils/catalog'
import { buildBookSharePayload } from './utils/share'
import { getChapterProgressPercent, loadBookmarks, loadProgress } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)

const meta = getGuideMeta()
const allChapters = getAllChapters()
const activeGroup = ref<ChapterGroupKey | 'all'>('all')
const bookmarkCount = ref(0)
const progress = ref(loadProgress())

const sharePayload = computed(() =>
  buildBookSharePayload(t('howtolivebetter.appTitle'), t('howtolivebetter.appSubtitle')),
)

function chapterPercent(num: number): number {
  return getChapterProgressPercent(progress.value, num)
}

function refreshState() {
  bookmarkCount.value = loadBookmarks().length
  progress.value = loadProgress()
}

onShow(() => {
  refreshState()
  themeStore.syncNativeChrome()
})

onMounted(() => {
  // 进入首页后在后台静默预加载两个章节子分包，点击章节时秒开
  setTimeout(() => {
    preloadChapterSubpackages()
  }, 200)
})

const lastChapter = computed(() =>
  progress.value.lastChapterNum ? getChapterMeta(progress.value.lastChapterNum) : undefined,
)

const readSet = computed(() => new Set(progress.value.readChapters))

const groupTabs = computed<Array<{ key: ChapterGroupKey | 'all', label: string }>>(() => [
  { key: 'all', label: t('common.all') },
  ...CHAPTER_GROUP_ORDER.map(key => ({
    key,
    label: t(`howtolivebetter.groups.${key}`),
  })),
])

const visibleChapters = computed(() => {
  if (activeGroup.value === 'all')
    return allChapters
  return allChapters.filter(ch => ch.group === activeGroup.value)
})

function openChapter(num: number, entryNum?: number) {
  const query = entryNum ? `?num=${num}&entry=${entryNum}` : `?num=${num}`
  uni.navigateTo({ url: `/subpackages/howtolivebetter/chapter${query}` })
}

function openSearch() {
  uni.navigateTo({ url: '/subpackages/howtolivebetter/search' })
}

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
      :title="t('howtolivebetter.appTitle')"
      back-mode="auto"
      home-path="/subpackages/howtolivebetter/index"
    >
      <view class="htlb-sheet">
        <!-- 书本扉页头部（无外框卡片） -->
        <view class="book-front">
          <view class="flex items-center gap-[20rpx]">
            <image class="book-front__logo" src="/static/logos/wenxu.png" mode="aspectFit" />
            <view class="min-w-0 flex-1">
              <text class="book-front__eyebrow">
                WENXU · {{ meta.license }}
              </text>
              <text class="book-front__title jn-text-primary">
                {{ t('howtolivebetter.appTitle') }}
              </text>
            </view>
          </view>
          <text class="book-front__desc jn-text-secondary">
            {{ t('howtolivebetter.appSubtitle') }}
          </text>

          <text class="book-front__stats jn-text-tertiary">
            {{ meta.chapterCount }} {{ t('howtolivebetter.stats.chapters') }} · {{ meta.entryCount }} {{ t('howtolivebetter.stats.entries') }} · {{ t('howtolivebetter.stats.gradeA') }} {{ meta.evidenceCounts.A }} · {{ meta.docCount }} {{ t('howtolivebetter.stats.docs') }}
          </text>

          <view class="book-front__links">
            <view class="text-action text-action--primary" @click="openSearch">
              <view class="i-carbon-search h-[24rpx] w-[24rpx]" />
              <text>{{ t('howtolivebetter.quickSearch') }}</text>
            </view>
          </view>
        </view>

        <!-- 极简继续阅读书签行 -->
        <view
          v-if="lastChapter"
          class="continue-strip"
          @click="openChapter(lastChapter.num, progress.lastEntryNum)"
        >
          <view class="min-w-0 flex-1">
            <text class="jn-primary text-[22rpx] font-semibold">
              {{ t('howtolivebetter.continueReading') }}
            </text>
            <text class="jn-text-primary ml-[12rpx] text-[24rpx]">
              {{ t('howtolivebetter.chapterTitleFmt', { num: lastChapter.num, title: lastChapter.shortTitle }) }}
            </text>
          </view>
          <text class="jn-text-tertiary shrink-0 text-[21rpx]">
            {{ progress.readChapters.length }}/{{ meta.chapterCount }} →
          </text>
        </view>

        <!-- 细线分卷导航 -->
        <scroll-view scroll-x class="group-tabs-scroll" :show-scrollbar="false">
          <view class="group-tabs">
            <view
              v-for="tab in groupTabs"
              :key="tab.key"
              class="group-tab"
              :class="{ 'is-active': activeGroup === tab.key }"
              @click="activeGroup = tab.key"
            >
              <text>{{ tab.label }}</text>
            </view>
          </view>
        </scroll-view>

        <!-- 出版物风格目录列表 -->
        <view class="toc-list">
          <view
            v-for="ch in visibleChapters"
            :key="ch.id"
            class="toc-row"
            @click="openChapter(ch.num)"
          >
            <text class="toc-row__num" :class="{ 'is-read': readSet.has(ch.num) }">
              {{ ch.id }}
            </text>
            <view class="min-w-0 flex-1">
              <view class="flex items-baseline gap-[10rpx]">
                <text class="toc-row__title jn-text-primary">
                  {{ ch.shortTitle }}
                </text>
                <text v-if="readSet.has(ch.num)" class="toc-row__read">
                  · {{ t('howtolivebetter.readBadge') }}
                </text>
                <text v-else-if="chapterPercent(ch.num) > 0" class="toc-row__progress">
                  · {{ t('howtolivebetter.progressBadge', { percent: chapterPercent(ch.num) }) }}
                </text>
              </view>
              <text v-if="ch.intro" class="toc-row__intro jn-text-tertiary">
                {{ ch.intro }}
              </text>
            </view>
            <text class="toc-row__count jn-text-tertiary">
              {{ ch.entryCount }}
            </text>
          </view>
        </view>
      </view>

      <HowToLiveBetterTabBar active="catalog" :bookmark-count="bookmarkCount" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.htlb-sheet {
  padding: 28rpx 28rpx 20rpx;
  background: var(--jn-color-surface);
  border: 1rpx solid var(--jn-color-divider);
  border-radius: var(--jn-radius-card);
  backdrop-filter: var(--jn-card-backdrop-filter, none);
}

.book-front {
  padding-bottom: 28rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.book-front__eyebrow {
  display: block;
  font-size: 19rpx;
  font-weight: 600;
  color: var(--jn-color-text-tertiary);
  letter-spacing: 2rpx;
}

.book-front__logo {
  flex-shrink: 0;
  width: 88rpx;
  height: 88rpx;
  border: 1rpx solid var(--jn-color-divider);
  border-radius: 22rpx;
}

.book-front__title {
  display: block;
  margin-top: 6rpx;
  font-size: 44rpx;
  font-weight: 700;
  line-height: 1.25;
}

.book-front__desc {
  display: block;
  margin-top: 14rpx;
  font-size: 26rpx;
  line-height: 1.7;
}

.book-front__stats {
  display: block;
  margin-top: 16rpx;
  font-size: 22rpx;
  font-variant-numeric: tabular-nums;
}

.book-front__links {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
  align-items: center;
  margin-top: 20rpx;
}

.text-action {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  font-size: 23rpx;
  color: var(--jn-color-text-secondary);
  padding-bottom: 2rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:active {
    opacity: 0.7;
  }
}

.text-action--primary {
  font-weight: 600;
  color: var(--jn-color-primary);
  border-bottom-color: var(--jn-color-primary);
}

.continue-strip {
  display: flex;
  gap: 12rpx;
  align-items: baseline;
  justify-content: space-between;
  padding: 20rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:active {
    opacity: 0.75;
  }
}

.group-tabs-scroll {
  width: 100%;
  white-space: nowrap;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.group-tabs {
  display: inline-flex;
  gap: 28rpx;
}

.group-tab {
  position: relative;
  flex-shrink: 0;
  padding: 20rpx 2rpx 18rpx;
  font-size: 24rpx;
  color: var(--jn-color-text-tertiary);
  transition: color 160ms ease;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-primary);

    &::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      left: 0;
      height: 4rpx;
      background: var(--jn-color-primary);
      border-radius: 2rpx;
    }
  }
}

.toc-list {
  display: flex;
  flex-direction: column;
}

.toc-row {
  display: flex;
  gap: 18rpx;
  align-items: baseline;
  padding: 24rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }

  &:active {
    opacity: 0.72;
  }
}

.toc-row__num {
  flex-shrink: 0;
  min-width: 40rpx;
  font-size: 22rpx;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-text-tertiary);

  &.is-read {
    font-weight: 700;
    color: var(--jn-color-primary);
  }
}

.toc-row__title {
  font-size: 29rpx;
  font-weight: 700;
  line-height: 1.4;
}

.toc-row__read {
  flex-shrink: 0;
  font-size: 20rpx;
  color: var(--jn-color-success);
}

.toc-row__progress {
  flex-shrink: 0;
  font-size: 20rpx;
  color: var(--jn-color-primary);
  font-variant-numeric: tabular-nums;
}

.toc-row__intro {
  display: -webkit-box;
  margin-top: 6rpx;
  overflow: hidden;
  font-size: 22rpx;
  line-height: 1.55;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}

.toc-row__count {
  flex-shrink: 0;
  font-size: 22rpx;
  font-variant-numeric: tabular-nums;
}
</style>
