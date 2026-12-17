<script setup lang="ts">
import type { DailyHexagramRecord } from '../utils/daily-hexagram'
import { copy } from '../copy'
import { createDailyInterpretation } from '../utils/daily-hexagram'
import { isYinLine } from '../utils/hexagram-lines'

const props = defineProps<{ record: DailyHexagramRecord | null, revealing?: boolean }>()
const emit = defineEmits<{ activate: [], open: [] }>()
const interpretation = computed(() => props.record ? createDailyInterpretation(props.record) : null)

function handleRowClick() {
  if (props.revealing)
    return
  if (props.record)
    emit('open')
  else
    emit('activate')
}
</script>

<template>
  <view class="daily-card" :class="{ revealing }">
    <text class="daily-card-title">
      {{ copy.daily.today }}
    </text>
    <view class="daily-row" @click="handleRowClick">
      <text class="daily-row-label">
        {{ copy.daily.observe }}
      </text>
      <view v-if="revealing && record" class="daily-reveal" aria-hidden="true">
        <view v-for="index in [6, 5, 4, 3, 2, 1]" :key="index" class="daily-line" :class="{ yin: isYinLine(record.lines[index - 1]) }">
          <view /><view v-if="isYinLine(record.lines[index - 1])" />
        </view>
      </view>
      <text v-else class="daily-row-copy">
        {{ record ? `${record.hexagram.name} · ${interpretation?.theme}` : copy.daily.notOpened }}
      </text>
      <text class="daily-arrow">
        ›
      </text>
    </view>
  </view>
</template>

<style scoped>
.daily-card {
  position: relative;
  z-index: 3;
  margin: 18rpx 0 4rpx;
  padding: 17rpx 22rpx 8rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
  box-sizing: border-box;
}

.daily-card-title {
  display: block;
  padding-bottom: 8rpx;
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 22rpx;
  letter-spacing: 3rpx;
}

.daily-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) 24rpx;
  gap: 16rpx;
  align-items: center;
  min-height: 66rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.daily-row-label {
  color: var(--jn-color-text-primary);
  font-size: 22rpx;
  white-space: nowrap;
}

.daily-row-copy {
  overflow: hidden;
  color: var(--jn-color-text-secondary);
  font-size: 20rpx;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.daily-arrow {
  color: var(--jn-color-primary);
  font-size: 32rpx;
  text-align: right;
}

.daily-reveal {
  width: 94rpx;
  display: flex;
  flex-direction: column;
  gap: 5rpx;
}

.daily-line {
  display: flex;
  gap: 9rpx;
  opacity: 0;
  animation: daily-line-in .18s ease forwards;
}

.daily-line:nth-child(6) { animation-delay: .05s; }
.daily-line:nth-child(5) { animation-delay: .2s; }
.daily-line:nth-child(4) { animation-delay: .35s; }
.daily-line:nth-child(3) { animation-delay: .5s; }
.daily-line:nth-child(2) { animation-delay: .65s; }
.daily-line:nth-child(1) { animation-delay: .8s; }

.daily-line view {
  width: 100%;
  height: 4rpx;
  background: var(--jn-color-primary);
}

.daily-line.yin view {
  width: calc(50% - 5rpx);
}

@keyframes daily-line-in {
  from { opacity: 0; transform: translateY(7rpx); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
