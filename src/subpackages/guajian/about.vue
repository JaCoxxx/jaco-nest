<script setup lang="ts">
import GuajianNav from './components/GuajianNav.vue'
import { copy } from './copy'
import wenxuLogo from './static/wenxu-logo.jpg'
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
  <view class="jn-page about-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.about.title" :bleed="0" :content-padding="40" />

    <view class="about-content">
      <view class="about-hero">
        <image class="about-logo" :src="wenxuLogo" mode="aspectFit" />
        <text class="about-brand">
          {{ copy.brand }}
        </text>
        <text class="about-version">
          {{ copy.about.versionLabel }} {{ copy.about.versionValue }}
        </text>
      </view>

      <view class="about-card">
        <text class="about-card-title">
          {{ copy.about.introTitle }}
        </text>
        <text class="about-card-body">
          {{ copy.about.introBody }}
        </text>
      </view>

      <view class="about-card">
        <text class="about-card-title">
          {{ copy.about.privacyTitle }}
        </text>
        <text class="about-card-body">
          {{ copy.about.privacyBody }}
        </text>
      </view>

      <view class="about-card">
        <text class="about-card-title">
          {{ copy.about.disclaimerTitle }}
        </text>
        <text class="about-card-body">
          {{ copy.about.disclaimerBody }}
        </text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.about-page {
  position: relative;
  min-height: 100vh;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
}

.about-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  padding: 32rpx 32rpx 72rpx;
  box-sizing: border-box;
}

.about-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  padding: 40rpx 24rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.about-logo {
  width: 112rpx;
  height: 112rpx;
  border-radius: 24rpx;
}

.about-brand {
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 40rpx;
  font-weight: 600;
  letter-spacing: 8rpx;
}

.about-version {
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;
  letter-spacing: 1rpx;
}

.about-card {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  padding: 28rpx 30rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.about-card-title {
  color: var(--jn-color-primary);
  font-size: 26rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.about-card-body {
  color: var(--jn-color-text-secondary);
  font-size: 24rpx;
  line-height: 1.75;
}
</style>
