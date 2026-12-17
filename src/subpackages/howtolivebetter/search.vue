<script setup lang="ts">
import type { EvidenceGrade } from './types'
import { useI18n } from 'vue-i18n'
import { filterEntries, getChapterMeta } from './utils/catalog'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)

const keyword = ref('')
const evidence = ref<EvidenceGrade | 'all'>('all')
const freeOnly = ref(false)
const lowTimeOnly = ref(false)
const noWillpowerOnly = ref(false)
const highGainOnly = ref(false)
const pageSize = ref(30)

onShow(() => {
  themeStore.syncNativeChrome()
})

const matchedEntries = computed(() =>
  filterEntries({
    keyword: keyword.value,
    evidence: evidence.value,
    freeOnly: freeOnly.value,
    lowTimeOnly: lowTimeOnly.value,
    noWillpowerOnly: noWillpowerOnly.value,
    highGainOnly: highGainOnly.value,
  }),
)

const visibleEntries = computed(() => matchedEntries.value.slice(0, pageSize.value))

const hasActiveFilter = computed(() =>
  Boolean(keyword.value || evidence.value !== 'all' || freeOnly.value || lowTimeOnly.value || noWillpowerOnly.value || highGainOnly.value),
)

watch([keyword, evidence, freeOnly, lowTimeOnly, noWillpowerOnly, highGainOnly], () => {
  pageSize.value = 30
})

function resetFilters() {
  keyword.value = ''
  evidence.value = 'all'
  freeOnly.value = false
  lowTimeOnly.value = false
  noWillpowerOnly.value = false
  highGainOnly.value = false
}

function openEntry(chapterNum: number, entryNum: number) {
  uni.navigateTo({
    url: `/subpackages/howtolivebetter/chapter?num=${chapterNum}&entry=${entryNum}`,
  })
}

function getChapterShortTitle(num: number): string {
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
      :title="t('howtolivebetter.searchPage.title')"
      back-mode="auto"
      home-path="/subpackages/howtolivebetter/index"
    >
      <view class="htlb-sheet mb-[40rpx]">
        <!-- 极简细框搜索栏 -->
        <view class="search-box">
          <view class="i-carbon-search jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          <input
            v-model="keyword"
            class="search-input jn-text-primary"
            :placeholder="t('howtolivebetter.searchPage.placeholder')"
            placeholder-class="jn-text-tertiary"
            confirm-type="search"
          >
          <view
            v-if="keyword"
            class="i-carbon-close jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0"
            @click="keyword = ''"
          />
        </view>

        <!-- 轻量文本筛选行 -->
        <view class="filter-section">
          <view class="filter-row">
            <text class="filter-label jn-text-tertiary">
              {{ t('howtolivebetter.searchPage.evidenceFilter') }}
            </text>
            <text
              v-for="grade in (['all', 'A', 'B', 'C'] as const)"
              :key="grade"
              class="filter-item"
              :class="{ 'is-active': evidence === grade }"
              @click="evidence = grade"
            >
              {{ grade === 'all' ? t('common.all') : t('howtolivebetter.gradeShortFmt', { grade }) }}
            </text>
          </view>

          <view class="filter-row">
            <text
              class="filter-item"
              :class="{ 'is-active': freeOnly }"
              @click="freeOnly = !freeOnly"
            >
              {{ t('howtolivebetter.searchPage.freeOnly') }}
            </text>
            <text
              class="filter-item"
              :class="{ 'is-active': lowTimeOnly }"
              @click="lowTimeOnly = !lowTimeOnly"
            >
              {{ t('howtolivebetter.searchPage.lowTimeOnly') }}
            </text>
            <text
              class="filter-item"
              :class="{ 'is-active': noWillpowerOnly }"
              @click="noWillpowerOnly = !noWillpowerOnly"
            >
              {{ t('howtolivebetter.searchPage.noWillpowerOnly') }}
            </text>
            <text
              class="filter-item"
              :class="{ 'is-active': highGainOnly }"
              @click="highGainOnly = !highGainOnly"
            >
              {{ t('howtolivebetter.searchPage.highGainOnly') }}
            </text>
          </view>
        </view>

        <!-- 匹配统计行 -->
        <view class="result-meta">
          <text class="jn-text-tertiary text-[22rpx]">
            {{ t('howtolivebetter.searchPage.resultCount', { count: matchedEntries.length }) }}
          </text>
          <text
            v-if="hasActiveFilter"
            class="jn-primary text-[22rpx] font-semibold"
            @click="resetFilters"
          >
            {{ t('common.reset') }}
          </text>
        </view>

        <!-- 细线分隔的结果流 -->
        <view class="result-list">
          <view
            v-for="item in visibleEntries"
            :key="item.id"
            class="result-row"
            @click="openEntry(item.chapterNum, item.entryNum)"
          >
            <view class="flex items-baseline justify-between gap-[12rpx]">
              <text class="jn-text-tertiary truncate text-[21rpx]">
                {{ t('howtolivebetter.chapterEntryRefFmt', { chapter: item.chapterNum, title: getChapterShortTitle(item.chapterNum), entry: item.entryNum }) }}
              </text>
              <text
                class="grade-text"
                :class="item.evidence === 'A' ? 'grade-text--a' : item.evidence === 'B' ? 'grade-text--b' : ''"
              >
                {{ t('howtolivebetter.gradeShortFmt', { grade: item.evidence }) }}
              </text>
            </view>
            <text class="jn-text-primary mt-[8rpx] block text-[28rpx] font-bold leading-[1.4]">
              {{ item.title }}
            </text>
            <text v-if="item.plain" class="result-plain jn-text-secondary mt-[8rpx] block text-[24rpx] leading-[1.6]">
              {{ item.plain }}
            </text>
          </view>

          <view
            v-if="visibleEntries.length < matchedEntries.length"
            class="load-more-link"
            @click="pageSize += 30"
          >
            <text>{{ t('howtolivebetter.searchPage.loadMore', { left: matchedEntries.length - visibleEntries.length }) }}</text>
          </view>

          <view v-if="!matchedEntries.length" class="py-[48rpx] text-center">
            <text class="jn-text-tertiary text-[24rpx]">
              {{ t('howtolivebetter.emptyFilter') }}
            </text>
          </view>
        </view>
      </view>
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.htlb-sheet {
  padding: 24rpx 28rpx 20rpx;
  background: var(--jn-color-surface);
  border: 1rpx solid var(--jn-color-divider);
  border-radius: var(--jn-radius-card);
  backdrop-filter: var(--jn-card-backdrop-filter, none);
}

.search-box {
  display: flex;
  gap: 12rpx;
  align-items: center;
  padding: 14rpx 16rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 10rpx;
}

.search-input {
  flex: 1;
  min-width: 0;
  font-size: 26rpx;
}

.filter-section {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  padding: 18rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx 22rpx;
  align-items: baseline;
}

.filter-label {
  font-size: 21rpx;
}

.filter-item {
  padding-bottom: 2rpx;
  font-size: 23rpx;
  color: var(--jn-color-text-secondary);
  border-bottom: 2rpx solid transparent;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-primary);
    border-bottom-color: var(--jn-color-primary);
  }
}

.result-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 16rpx 0 8rpx;
}

.result-list {
  display: flex;
  flex-direction: column;
}

.result-row {
  padding: 24rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }

  &:active {
    opacity: 0.72;
  }
}

.grade-text {
  flex-shrink: 0;
  font-size: 21rpx;
  color: var(--jn-color-text-tertiary);
}

.grade-text--a {
  font-weight: 700;
  color: var(--jn-color-success);
}

.grade-text--b {
  font-weight: 600;
  color: var(--jn-color-warning);
}

.result-plain {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.load-more-link {
  padding: 28rpx 0 12rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  text-align: center;
}
</style>
