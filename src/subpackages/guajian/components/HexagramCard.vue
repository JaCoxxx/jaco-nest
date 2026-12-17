<script setup lang="ts">
import type { HexagramCatalogItem } from '../utils/hexagram-catalog'

defineProps<{ item: HexagramCatalogItem, favorite?: boolean }>()
defineEmits<{ select: [], favorite: [] }>()
</script>

<template>
  <view class="catalog-card" @click="$emit('select')">
    <view class="catalog-card-top">
      <text>{{ String(item.number).padStart(2, '0') }}</text><text class="favorite" :class="{ active: favorite }" @click.stop="$emit('favorite')">
        {{ favorite ? '★' : '☆' }}
      </text>
    </view>
    <text class="catalog-symbol">
      {{ item.symbol }}
    </text>
    <text class="catalog-name">
      {{ item.fullName }}
    </text>
    <text class="catalog-keywords">
      {{ item.keywords.slice(0, 2).join(' · ') }}
    </text>
  </view>
</template>

<style scoped>
.catalog-card {
  min-width: 0;
  padding: 15rpx 12rpx 18rpx;
  text-align: center;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-sizing: border-box;
}

.catalog-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--jn-color-text-tertiary);
  font-size: 18rpx;
}

.favorite {
  padding: 2rpx 5rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 23rpx;
}

.favorite.active {
  color: var(--jn-color-primary);
}

.catalog-symbol {
  display: block;
  margin-top: 4rpx;
  color: var(--jn-color-primary);
  font-family: 'GuajianIconfont';
  font-size: 54rpx;
  line-height: 1;
}

.catalog-name {
  display: block;
  overflow: hidden;
  margin-top: 8rpx;
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 23rpx;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.catalog-keywords {
  display: block;
  overflow: hidden;
  margin-top: 7rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 18rpx;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
