<script setup lang="ts">
import { useMiniProgramHeader } from '@/composables/useMiniProgramHeader'

defineProps<{ title: string }>()
const { headerStyle } = useMiniProgramHeader()
function goBack() {
  if (getCurrentPages().length > 1) {
    uni.navigateBack()
    return
  }
  uni.reLaunch({ url: '/pages/index' })
}
</script>

<template>
  <view class="daily-color-nav" :style="headerStyle">
    <view class="daily-color-nav__back" @click="goBack">
      <view class="i-carbon-chevron-left h-[40rpx] w-[40rpx]" />
    </view>
    <text class="daily-color-nav__title">
      {{ title }}
    </text>
    <view />
  </view>
</template>

<style scoped>
.daily-color-nav {
  display: grid;
  grid-template-columns: 60rpx 1fr 60rpx;
  align-items: center;
  position: sticky;
  z-index: 20;
  top: 0;
  padding: 0 28rpx;
  background: var(--jn-color-page-bg);
  border-bottom: 1rpx solid var(--jn-color-divider);
  box-shadow: 0 8rpx 20rpx var(--jn-color-overlay-subtle);
  box-sizing: border-box;
}

.daily-color-nav__back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 60rpx;
  height: 60rpx;
  color: var(--jn-color-text-secondary);
}

.daily-color-nav__title {
  color: var(--jn-color-primary);
  font-size: 29rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
  text-align: center;
}
</style>
