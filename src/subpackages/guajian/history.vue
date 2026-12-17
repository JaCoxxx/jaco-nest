<script setup lang="ts">
import type { DivinationRecord } from './utils/divination'
import GuajianHistoryCard from './components/GuajianHistoryCard.vue'
import GuajianNav from './components/GuajianNav.vue'
import GuajianTabBar from './components/GuajianTabBar.vue'
import { copy } from './copy'
import { clearHistory, deleteHistory, getHistory } from './utils/history'
import { taijiIcon } from './utils/iconfont'
import { setStorage } from './utils/storage'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
const history = ref<DivinationRecord[]>([])
const clearDialogOpen = ref(false)

onShow(() => {
  history.value = getHistory()
})

function viewRecord(record: DivinationRecord) {
  setStorage('guajian-current', record)
  uni.navigateTo({ url: `/subpackages/guajian/result?id=${encodeURIComponent(record.id)}` })
}

function handleDelete(id: string) {
  history.value = deleteHistory(id)
  uni.showToast({ icon: 'none', title: copy.history.deleted })
}

function handleRequestClear() {
  if (!history.value.length)
    return
  clearDialogOpen.value = true
}

function confirmClearAll() {
  clearHistory()
  history.value = []
  uni.showToast({ icon: 'none', title: copy.history.cleared })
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
  <view class="jn-page history-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav
      :title="copy.nav.history"
      :show-back="false"
      :right-text="history.length ? copy.history.clear : ''"
      :right-width="80"
      :bleed="0"
      :content-padding="40"
      @right-click="handleRequestClear"
    />

    <view class="history-content-page">
      <view class="history-intro">
        <text class="history-tip">
          {{ copy.history.tip }}
        </text>
      </view>

      <view v-if="history.length" class="history-list">
        <GuajianHistoryCard
          v-for="record in history"
          :key="record.id"
          :record="record"
          :deletable="true"
          @select="viewRecord(record)"
          @delete="handleDelete(record.id)"
        />
      </view>

      <view v-else class="history-empty">
        <text class="history-empty-symbol">
          {{ taijiIcon }}
        </text>
        <text>{{ copy.history.emptyTitle }}</text>
        <text>{{ copy.history.emptyHint }}</text>
      </view>
    </view>

    <JnDialog
      v-model="clearDialogOpen"
      :title="copy.history.clear"
      @confirm="confirmClearAll"
    >
      <text class="jn-text-secondary text-[26rpx] leading-[1.6]">
        {{ copy.history.clearConfirm }}
      </text>
    </JnDialog>

    <GuajianTabBar active="history" />
  </view>
</template>

<style scoped>
.history-page {
  position: relative;
  min-height: 100vh;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
}

.history-content-page {
  position: relative;
  z-index: 1;
  padding: 0 40rpx 64rpx;
  box-sizing: border-box;
}

.history-symbol,
.history-empty-symbol {
  font-family: 'GuajianIconfont';
}

.history-intro {
  padding: 38rpx 0 30rpx;
}

.history-tip {
  display: block;
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  letter-spacing: 1rpx;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.history-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18rpx;
  padding: 130rpx 20rpx;
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 33rpx;
}

.history-empty-symbol {
  color: var(--jn-color-primary);
  font-size: 100rpx;
}

.history-empty text:last-child {
  color: var(--jn-color-text-tertiary);
  font-family: sans-serif;
  font-size: 23rpx;
}
</style>
