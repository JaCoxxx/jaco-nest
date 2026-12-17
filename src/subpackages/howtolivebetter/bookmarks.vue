<script setup lang="ts">
import type { EntrySummary, SavedExcerpt } from './types'
import { useI18n } from 'vue-i18n'
import HowToLiveBetterTabBar from './components/HowToLiveBetterTabBar.vue'
import { getChapterMeta, getEntrySummaryById } from './utils/catalog'
import { loadBookmarks, loadExcerpts, removeExcerpt, toggleBookmark } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)

const activeTab = ref<'entries' | 'excerpts'>('entries')
const bookmarkIds = ref<string[]>([])
const excerpts = ref<SavedExcerpt[]>([])

function refresh() {
  bookmarkIds.value = loadBookmarks()
  excerpts.value = loadExcerpts()
}

onShow(() => {
  refresh()
  themeStore.syncNativeChrome()
})

const bookmarkedEntries = computed<EntrySummary[]>(() =>
  bookmarkIds.value
    .map(id => getEntrySummaryById(id))
    .filter((item): item is EntrySummary => Boolean(item)),
)

const totalSavedCount = computed(() => bookmarkedEntries.value.length + excerpts.value.length)

function openEntry(entry: EntrySummary) {
  uni.navigateTo({
    url: `/subpackages/howtolivebetter/chapter?num=${entry.chapterNum}&entry=${entry.entryNum}`,
  })
}

function openExcerpt(item: SavedExcerpt) {
  if (item.targetKey.startsWith('chapter:')) {
    const num = item.targetKey.slice('chapter:'.length)
    const entryPart = item.entryNum ? `&entry=${item.entryNum}` : ''
    uni.navigateTo({
      url: `/subpackages/howtolivebetter/chapter?num=${num}${entryPart}`,
    })
    return
  }
  if (item.targetKey.startsWith('doc:')) {
    const id = encodeURIComponent(item.targetKey.slice('doc:'.length))
    uni.navigateTo({
      url: `/subpackages/howtolivebetter/doc-detail?id=${id}`,
    })
  }
}

function removeBookmark(id: string) {
  const res = toggleBookmark(id)
  bookmarkIds.value = res.ids
  uni.showToast({ icon: 'none', title: t('howtolivebetter.unbookmarkedToast') })
}

function handleRemoveExcerpt(id: string) {
  excerpts.value = removeExcerpt(id)
  uni.showToast({ icon: 'none', title: t('howtolivebetter.unbookmarkedToast') })
}

function getChapterName(num: number): string {
  return getChapterMeta(num)?.shortTitle || ''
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
      :title="t('howtolivebetter.bookmarksPage.title')"
      back-mode="auto"
      home-path="/subpackages/howtolivebetter/index"
    >
      <view class="htlb-sheet">
        <view class="bookmark-head">
          <view class="bookmark-tabs">
            <text
              class="bookmark-tab"
              :class="{ 'is-active': activeTab === 'entries' }"
              @click="activeTab = 'entries'"
            >
              {{ t('howtolivebetter.bookmarksPage.entriesTab') }} ({{ bookmarkedEntries.length }})
            </text>
            <text
              class="bookmark-tab"
              :class="{ 'is-active': activeTab === 'excerpts' }"
              @click="activeTab = 'excerpts'"
            >
              {{ t('howtolivebetter.bookmarksPage.excerptsTab') }} ({{ excerpts.length }})
            </text>
          </view>
        </view>

        <!-- 条目书签列表 -->
        <template v-if="activeTab === 'entries'">
          <view v-if="bookmarkedEntries.length" class="bookmark-list">
            <view
              v-for="entry in bookmarkedEntries"
              :key="entry.id"
              class="bookmark-row"
              @click="openEntry(entry)"
            >
              <view class="min-w-0 flex-1">
                <text class="jn-text-tertiary block text-[21rpx]">
                  {{ t('howtolivebetter.chapterEntryRefFmt', { chapter: entry.chapterNum, title: getChapterName(entry.chapterNum), entry: entry.entryNum }) }}
                </text>
                <text class="jn-text-primary mt-[6rpx] block text-[28rpx] font-bold leading-[1.4]">
                  {{ entry.title }}
                </text>
                <text v-if="entry.plain" class="bookmark-plain jn-text-secondary mt-[6rpx] block text-[24rpx] leading-[1.6]">
                  {{ entry.plain }}
                </text>
              </view>
              <view class="remove-link" @click.stop="removeBookmark(entry.id)">
                <view class="i-carbon-close h-[28rpx] w-[28rpx]" />
              </view>
            </view>
          </view>

          <view v-else class="py-[64rpx] text-center">
            <text class="jn-text-tertiary block text-[24rpx] leading-[1.7]">
              {{ t('howtolivebetter.bookmarksPage.emptyHint') }}
            </text>
          </view>
        </template>

        <!-- 收藏的文本摘录列表 -->
        <template v-else>
          <view v-if="excerpts.length" class="bookmark-list">
            <view
              v-for="item in excerpts"
              :key="item.id"
              class="bookmark-row"
              @click="openExcerpt(item)"
            >
              <view class="min-w-0 flex-1">
                <text class="jn-text-tertiary block text-[21rpx]">
                  {{ item.sourceLabel }}
                </text>
                <text class="excerpt-text jn-text-primary mt-[8rpx] block text-[25rpx] leading-[1.68]">
                  {{ item.text }}
                </text>
              </view>
              <view class="remove-link" @click.stop="handleRemoveExcerpt(item.id)">
                <view class="i-carbon-close h-[28rpx] w-[28rpx]" />
              </view>
            </view>
          </view>

          <view v-else class="py-[64rpx] text-center">
            <text class="jn-text-tertiary block text-[24rpx] leading-[1.7]">
              {{ t('howtolivebetter.bookmarksPage.excerptsEmptyHint') }}
            </text>
          </view>
        </template>
      </view>

      <HowToLiveBetterTabBar active="bookmarks" :bookmark-count="totalSavedCount" />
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

.bookmark-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 18rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.bookmark-tabs {
  display: flex;
  align-items: center;
  gap: 28rpx;
}

.bookmark-tab {
  padding-bottom: 6rpx;
  font-size: 27rpx;
  color: var(--jn-color-text-tertiary);
  border-bottom: 3rpx solid transparent;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-primary);
    border-bottom-color: var(--jn-color-primary);
  }
}

.bookmark-list {
  display: flex;
  flex-direction: column;
}

.bookmark-row {
  display: flex;
  gap: 16rpx;
  align-items: flex-start;
  padding: 24rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }

  &:active {
    opacity: 0.72;
  }
}

.bookmark-plain {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.excerpt-text {
  padding-left: 14rpx;
  border-left: 4rpx solid var(--jn-color-primary);
}

.remove-link {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  color: var(--jn-color-text-tertiary);

  &:active {
    color: var(--jn-color-danger);
  }
}
</style>
