<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import HowToLiveBetterTabBar from './components/HowToLiveBetterTabBar.vue'
import { getAllDocs } from './utils/catalog'
import { loadBookmarks } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)

const allDocs = getAllDocs()
const timelineDocs = computed(() => allDocs.filter(doc => doc.group === 'timeline'))
const guideDocs = computed(() => allDocs.filter(doc => doc.group === 'guide'))
const bookmarkCount = ref(0)

onShow(() => {
  bookmarkCount.value = loadBookmarks().length
  themeStore.syncNativeChrome()
})

function openDoc(id: string) {
  uni.navigateTo({
    url: `/subpackages/howtolivebetter/doc-detail?id=${encodeURIComponent(id)}`,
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
  <view :class="themeClass">
    <JnPageLayout
      :title="t('howtolivebetter.docsPage.title')"
      back-mode="auto"
      home-path="/subpackages/howtolivebetter/index"
    >
      <view class="htlb-sheet">
        <!-- 顶部引语 -->
        <view class="docs-intro">
          <text class="jn-text-primary block text-[36rpx] font-bold leading-[1.3]">
            {{ t('howtolivebetter.docsPage.bannerTitle') }}
          </text>
        </view>

        <!-- 场景时间线清单 -->
        <view class="section-heading">
          <text class="jn-primary text-[23rpx] font-bold">
            {{ t('howtolivebetter.docsPage.timelineGroup') }}
          </text>
          <text class="jn-text-tertiary text-[21rpx]">
            {{ t('howtolivebetter.docCountFmt', { count: timelineDocs.length }) }}
          </text>
        </view>

        <view class="doc-list">
          <view
            v-for="(doc, idx) in timelineDocs"
            :key="doc.id"
            class="doc-row"
            @click="openDoc(doc.id)"
          >
            <text class="doc-row__num jn-text-tertiary">
              {{ String(idx + 1).padStart(2, '0') }}
            </text>
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[29rpx] font-bold leading-[1.4]">
                {{ doc.shortTitle }}
              </text>
              <text v-if="doc.summary" class="doc-summary jn-text-secondary mt-[6rpx] block text-[23rpx] leading-[1.6]">
                {{ doc.summary }}
              </text>
            </view>
            <text class="jn-text-tertiary shrink-0 text-[24rpx]">
              →
            </text>
          </view>
        </view>

        <!-- 核心深度专题 -->
        <view class="section-heading mt-[28rpx]">
          <text class="jn-primary text-[23rpx] font-bold">
            {{ t('howtolivebetter.docsPage.guideGroup') }}
          </text>
          <text class="jn-text-tertiary text-[21rpx]">
            {{ t('howtolivebetter.docCountFmt', { count: guideDocs.length }) }}
          </text>
        </view>

        <view class="doc-list">
          <view
            v-for="(doc, idx) in guideDocs"
            :key="doc.id"
            class="doc-row"
            @click="openDoc(doc.id)"
          >
            <text class="doc-row__num jn-text-tertiary">
              {{ String(idx + 1).padStart(2, '0') }}
            </text>
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[29rpx] font-bold leading-[1.4]">
                {{ doc.shortTitle }}
              </text>
              <text v-if="doc.summary" class="doc-summary jn-text-secondary mt-[6rpx] block text-[23rpx] leading-[1.6]">
                {{ doc.summary }}
              </text>
            </view>
            <text class="jn-text-tertiary shrink-0 text-[24rpx]">
              →
            </text>
          </view>
        </view>
      </view>

      <HowToLiveBetterTabBar active="docs" :bookmark-count="bookmarkCount" />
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

.docs-intro {
  padding-bottom: 24rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 22rpx 0 8rpx;
}

.doc-list {
  display: flex;
  flex-direction: column;
}

.doc-row {
  display: flex;
  gap: 16rpx;
  align-items: baseline;
  padding: 22rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }

  &:active {
    opacity: 0.72;
  }
}

.doc-row__num {
  flex-shrink: 0;
  min-width: 38rpx;
  font-size: 22rpx;
  font-variant-numeric: tabular-nums;
}

.doc-summary {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
</style>
