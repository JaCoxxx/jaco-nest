<script setup lang="ts">
import ArtifactList from './components/ArtifactList.vue'
import GuajianNav from './components/GuajianNav.vue'
import { copy } from './copy'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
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
  <view class="jn-page model-list-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.catalog.artifacts" :bleed="0" :content-padding="40" />
    <view class="model-list-content">
      <view class="model-list-intro">
        <text>{{ copy.models.introTitle }}</text><text>{{ copy.models.introHint }}</text>
      </view>
      <ArtifactList />
    </view>
  </view>
</template>

<style scoped>
.model-list-page {
  position: relative;
  min-height: 100vh;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.model-list-content {
  position: relative;
  z-index: 1;
  padding: 0 32rpx 70rpx;
}

.model-list-intro {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 62rpx 10rpx 38rpx;
}

.model-list-intro text:first-child {
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 54rpx;
  letter-spacing: 9rpx;
}

.model-list-intro text:last-child {
  color: var(--jn-color-text-secondary);
  font-size: 24rpx;
  letter-spacing: 1rpx;
}
</style>
