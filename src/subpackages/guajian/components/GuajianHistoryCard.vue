<script setup lang="ts">
import type { DivinationRecord, QuestionCategory } from '../utils/divination'
import { copy } from '../copy'
import { formatDate } from '../utils/divination'
import { guidedCategories } from '../utils/guided-question'
import { hexagramIcon } from '../utils/iconfont'

defineProps<{ record: DivinationRecord, deletable?: boolean }>()
const emit = defineEmits<{ select: [], delete: [] }>()

function categoryLabel(value: QuestionCategory) {
  const idx = guidedCategories.indexOf(value)
  return idx >= 0 && copy.common.categories[idx] ? copy.common.categories[idx] : value
}
</script>

<template>
  <view class="history-card" @click="emit('select')">
    <text class="history-symbol">
      {{ hexagramIcon(record.hexagram.name) }}
    </text>
    <view class="history-content">
      <view class="history-card-head">
        <text class="history-hexagram-name">
          {{ record.hexagram.name }}
        </text><text class="history-category">
          {{ categoryLabel(record.category) }}
        </text>
      </view>
      <text class="history-question">
        {{ record.question }}
      </text>
      <text class="history-date">
        {{ formatDate(record.createdAt) }}
      </text>
    </view>
    <view class="history-actions">
      <view v-if="deletable" class="history-delete" @click.stop="emit('delete')">
        <view class="i-carbon-trash-can h-[30rpx] w-[30rpx]" />
      </view>
      <view class="history-action">
        <view class="i-carbon-chevron-right h-[32rpx] w-[32rpx]" />
      </view>
    </view>
  </view>
</template>

<style scoped>
.history-card,
.history-card-head {
  display: flex;
  align-items: center;
}

.history-card {
  gap: 20rpx;
  min-height: 148rpx;
  padding: 24rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
  box-sizing: border-box;
}

.history-symbol {
  display: block;
  flex: 0 0 72rpx;
  color: var(--jn-color-primary);
  font-family: 'GuajianIconfont';
  font-size: 64rpx;
  line-height: 1;
  text-align: center;
}

.history-content {
  min-width: 0;
  flex: 1;
}

.history-card-head {
  justify-content: space-between;
  min-height: 38rpx;
  gap: 18rpx;
  font-family: serif;
  font-size: 30rpx;
  line-height: 1.2;
}

.history-hexagram-name {
  min-width: 0;
  overflow: hidden;
  color: var(--jn-color-text-primary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.history-category {
  flex: none;
  padding: 4rpx 11rpx;
  color: var(--jn-color-primary);
  font-family: sans-serif;
  font-size: 20rpx;
  line-height: 1.2;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-primary-soft);
}

.history-question {
  display: block;
  margin-top: 10rpx;
  overflow: hidden;
  color: var(--jn-color-text-secondary);
  font-size: 24rpx;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.history-date {
  display: block;
  margin-top: 11rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 20rpx;
}

.history-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8rpx;
}

.history-delete {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52rpx;
  height: 52rpx;
  color: var(--jn-color-text-tertiary);
}

.history-action {
  display: flex;
  flex: 0 0 32rpx;
  align-items: center;
  justify-content: flex-end;
  color: var(--jn-color-text-tertiary);
}
</style>
