<script setup lang="ts">
import { loadGuajianCoinAssets } from '@/utils/guajian-coin'
import { copy } from '../copy'

const coinImage = ref('')

const artifacts = computed(() => [
  { id: 'kaiyuan', name: copy.models.coin, dynasty: copy.models.dynasty, image: coinImage.value, tag: copy.models.interactive },
])

onMounted(async () => {
  try {
    const assets = await loadGuajianCoinAssets()
    coinImage.value = assets.front
  }
  catch {
    // 忽略加载异常
  }
})

function previewArtifact(id: string) {
  uni.navigateTo({ url: `/subpackages/guajian/model-preview?id=${id}` })
}
</script>

<template>
  <view class="artifact-list">
    <view v-for="artifact in artifacts" :key="artifact.id" class="artifact-card" @click="previewArtifact(artifact.id)">
      <view class="artifact-card-preview">
        <image :src="artifact.image" mode="aspectFill" />
      </view>
      <view class="artifact-card-info">
        <text class="artifact-card-tag">
          {{ artifact.tag }}
        </text>
        <text class="artifact-card-name">
          {{ artifact.name }}
        </text>
        <text class="artifact-card-dynasty">
          {{ artifact.dynasty }}
        </text>
      </view>
      <view class="i-carbon-chevron-right artifact-card-arrow h-[32rpx] w-[32rpx]" />
    </view>
    <text class="artifact-list-tip">
      {{ copy.models.more }}
    </text>
  </view>
</template>

<style scoped>
.artifact-list {
  padding-top: 28rpx;
}

.artifact-card {
  display: flex;
  align-items: center;
  min-height: 190rpx;
  margin-bottom: 20rpx;
  padding: 20rpx 24rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
  box-sizing: border-box;
}

.artifact-card-preview {
  position: relative;
  width: 144rpx;
  height: 144rpx;
  margin-right: 28rpx;
}

.artifact-card-preview > image:first-child {
  width: 144rpx;
  height: 144rpx;
  border-radius: 50%;
  box-shadow: 0 9rpx 15rpx var(--jn-color-overlay-medium);
}

.artifact-card-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 11rpx;
}

.artifact-card-name {
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 34rpx;
  letter-spacing: 3rpx;
}

.artifact-card-dynasty {
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
}

.artifact-card-tag {
  width: fit-content;
  padding: 3rpx 10rpx;
  color: var(--jn-color-primary);
  font-size: 19rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-primary-soft);
}

.artifact-card-arrow {
  color: var(--jn-color-primary);
}

.artifact-list-tip {
  display: block;
  margin-top: 38rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
  letter-spacing: 2rpx;
  text-align: center;
}
</style>
