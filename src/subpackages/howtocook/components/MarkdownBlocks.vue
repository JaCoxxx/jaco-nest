<script setup lang="ts">
import { parseMarkdownBlocks } from '../utils/richtext'
import InlineRichText from './InlineRichText.vue'

const props = defineProps<{
  lines: string[]
}>()

const blocks = computed(() => parseMarkdownBlocks(props.lines))
</script>

<template>
  <view class="md-blocks">
    <template v-for="(block, idx) in blocks" :key="idx">
      <!-- 小标题 -->
      <view v-if="block.type === 'heading'" class="md-heading">
        <view class="md-heading__bar" />
        <text class="jn-text-primary text-[27rpx] font-bold">
          {{ block.text }}
        </text>
      </view>

      <!-- 引用提示块 -->
      <view v-else-if="block.type === 'quote'" class="md-quote">
        <view class="jn-text-secondary text-[24rpx] leading-[1.65]">
          <InlineRichText :text="block.text" />
        </view>
      </view>

      <!-- 格式化表格（横向可滚动） -->
      <scroll-view v-else-if="block.type === 'table'" scroll-x class="md-table-scroll">
        <view class="md-table">
          <view class="md-table__row md-table__row--head">
            <view
              v-for="(head, hIdx) in block.headers"
              :key="`h-${hIdx}`"
              class="md-table__cell md-table__cell--head"
            >
              <InlineRichText :text="head" />
            </view>
          </view>
          <view
            v-for="(row, rIdx) in block.rows"
            :key="`r-${rIdx}`"
            class="md-table__row"
            :class="{ 'md-table__row--alt': rIdx % 2 === 1 }"
          >
            <view
              v-for="(cell, cIdx) in row"
              :key="`c-${rIdx}-${cIdx}`"
              class="md-table__cell"
            >
              <InlineRichText :text="cell" />
            </view>
          </view>
        </view>
      </scroll-view>

      <!-- 无序列表 -->
      <view v-else-if="block.type === 'list'" class="md-list">
        <view v-for="(item, lIdx) in block.items" :key="`li-${lIdx}`" class="md-list__item">
          <view class="md-list__dot" />
          <view class="jn-text-secondary min-w-0 flex-1 text-[25rpx] leading-[1.65]">
            <InlineRichText :text="item" />
          </view>
        </view>
      </view>

      <!-- 普通段落 -->
      <view v-else class="jn-text-secondary text-[25rpx] leading-[1.7]">
        <InlineRichText :text="block.text" />
      </view>
    </template>
  </view>
</template>

<style lang="scss" scoped>
.md-blocks {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.md-heading {
  display: flex;
  gap: 12rpx;
  align-items: center;
  margin-top: 8rpx;
}

.md-heading__bar {
  flex-shrink: 0;
  width: 8rpx;
  height: 28rpx;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.md-quote {
  padding: 16rpx 20rpx;
  background: var(--jn-color-surface-muted);
  border-left: 6rpx solid var(--jn-color-primary);
  border-radius: 0 14rpx 14rpx 0;
}

.md-list {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.md-list__item {
  display: flex;
  gap: 14rpx;
  align-items: flex-start;
}

.md-list__dot {
  flex-shrink: 0;
  width: 10rpx;
  height: 10rpx;
  margin-top: 16rpx;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.md-table-scroll {
  width: 100%;
}

.md-table {
  display: table;
  min-width: 100%;
  overflow: hidden;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 14rpx;
}

.md-table__row {
  display: table-row;
}

.md-table__row--head {
  background: var(--jn-color-primary-soft);
}

.md-table__row--alt {
  background: var(--jn-color-surface-muted);
}

.md-table__cell {
  display: table-cell;
  min-width: 140rpx;
  padding: 14rpx 18rpx;
  font-size: 23rpx;
  line-height: 1.5;
  color: var(--jn-color-text-secondary);
  vertical-align: top;
  border-right: 1rpx solid var(--jn-color-divider);
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-right: 0;
  }
}

.md-table__cell--head {
  font-weight: 700;
  color: var(--jn-color-primary);
}
</style>
