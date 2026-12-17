<script setup lang="ts">
import CoinModel3D from './components/CoinModel3D.vue'
import GuajianNav from './components/GuajianNav.vue'
import { copy } from './copy'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
const modelId = ref('kaiyuan')
const model = ref<{ reset: () => void }>()
const modelName = computed(() => modelId.value === 'reverse' ? copy.models.back : copy.models.front)
const defaultFace = computed<'front' | 'back'>(() => modelId.value === 'reverse' ? 'back' : 'front')

onLoad((query) => {
  modelId.value = query?.id === 'reverse' ? 'reverse' : 'kaiyuan'
})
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
  <view class="jn-page preview-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="modelName" :right-text="copy.nav.reset" :bleed="0" :content-padding="40" @right-click="model?.reset()" />
    <view class="preview-body">
      <view class="viewer">
        <CoinModel3D ref="model" :face="defaultFace" :height="630" />
        <view class="viewer-compass">
          <text>{{ copy.models.rotateX }}</text><text>{{ copy.models.rotateY }}</text>
        </view>
      </view>
      <view class="model-detail">
        <text class="model-detail-title">
          {{ copy.models.detailTitle }}
        </text>
        <view class="model-detail-section">
          <text>{{ copy.models.descriptionTitle }}</text><text>{{ copy.models.description }}</text>
        </view>
        <view class="model-detail-section">
          <text>{{ copy.models.relationTitle }}</text><text>{{ copy.models.relation }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.preview-page {
  position: relative;
  min-height: 100vh;
  padding-bottom: 64rpx;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.preview-body {
  position: relative;
  z-index: 1;
}

.viewer {
  position: relative;
  height: 690rpx;
  overflow: hidden;
}

.viewer-compass {
  display: flex;
  justify-content: center;
  gap: 42rpx;
  position: absolute;
  right: 0;
  bottom: 20rpx;
  left: 0;
  color: var(--jn-color-text-secondary);
  font-size: 21rpx;
  letter-spacing: 1rpx;
  pointer-events: none;
}

.model-detail {
  display: flex;
  flex-direction: column;
  gap: 26rpx;
  margin: 0 32rpx;
  padding: 30rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.model-detail-title {
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 32rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
}

.model-detail-section {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.model-detail-section text:first-child {
  color: var(--jn-color-primary);
  font-size: 21rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
}

.model-detail-section text:last-child {
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  line-height: 1.8;
}
</style>
