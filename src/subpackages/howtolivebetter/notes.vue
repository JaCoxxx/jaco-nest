<script setup lang="ts">
import type { ReaderNote } from './types'
import { useI18n } from 'vue-i18n'
import { loadNotes, removeNote } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)

const notes = ref<ReaderNote[]>([])

function refresh() {
  notes.value = loadNotes()
}

onShow(() => {
  refresh()
  themeStore.syncNativeChrome()
})

function openNoteTarget(note: ReaderNote) {
  const noteParam = `noteId=${encodeURIComponent(note.id)}`
  if (note.targetKey.startsWith('chapter:')) {
    const num = Number.parseInt(note.targetKey.slice('chapter:'.length), 10)
    if (Number.isFinite(num) && num > 0) {
      const query = note.entryNum ? `?num=${num}&entry=${note.entryNum}&${noteParam}` : `?num=${num}&${noteParam}`
      uni.navigateTo({ url: `/subpackages/howtolivebetter/chapter${query}` })
    }
    return
  }
  if (note.targetKey.startsWith('doc:')) {
    const docId = note.targetKey.slice('doc:'.length)
    uni.navigateTo({ url: `/subpackages/howtolivebetter/doc-detail?id=${encodeURIComponent(docId)}&${noteParam}` })
  }
}

function handleRemove(id: string) {
  notes.value = removeNote(id)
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
      :title="t('howtolivebetter.minePage.notesSection')"
      back-mode="auto"
      home-path="/subpackages/howtolivebetter/mine"
    >
      <view class="htlb-sheet mb-[40rpx]">
        <view class="notes-head">
          <text class="jn-text-primary text-[32rpx] font-bold">
            {{ t('howtolivebetter.minePage.notesSection') }}
          </text>
          <text class="jn-text-tertiary text-[22rpx]">
            {{ notes.length }}
          </text>
        </view>

        <view v-if="notes.length" class="note-list">
          <view
            v-for="note in notes"
            :key="note.id"
            class="note-row"
            @click="openNoteTarget(note)"
          >
            <view class="min-w-0 flex-1">
              <!-- 详细评论内容（完整展示） -->
              <text class="jn-text-primary block text-[27rpx] leading-[1.7]" user-select>
                {{ note.content }}
              </text>
              <!-- 部分摘录（单行截断） -->
              <text v-if="note.quote" class="note-excerpt jn-text-tertiary mt-[12rpx] block text-[22rpx] leading-[1.5]">
                「{{ note.quote }}」
              </text>
            </view>
            <view class="note-del" @click.stop="handleRemove(note.id)">
              <view class="i-carbon-close h-[26rpx] w-[26rpx]" />
            </view>
          </view>
        </view>

        <view v-else class="py-[64rpx] text-center">
          <text class="jn-text-tertiary block text-[24rpx] leading-[1.7]">
            {{ t('howtolivebetter.minePage.notesEmpty') }}
          </text>
        </view>
      </view>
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

.notes-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 20rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.note-list {
  display: flex;
  flex-direction: column;
}

.note-row {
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

.note-excerpt {
  display: -webkit-box;
  overflow: hidden;
  padding-left: 12rpx;
  border-left: 3rpx solid var(--jn-color-divider);
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}

.note-del {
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
