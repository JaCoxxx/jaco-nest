<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import DailyColorNav from './components/DailyColorNav.vue'

definePage({ layout: 'blank' })

const { t } = useI18n()
const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)

const periods = [
  ['子时', '23:00—00:59'],
  ['丑时', '01:00—02:59'],
  ['寅时', '03:00—04:59'],
  ['卯时', '05:00—06:59'],
  ['辰时', '07:00—08:59'],
  ['巳时', '09:00—10:59'],
  ['午时', '11:00—12:59'],
  ['未时', '13:00—14:59'],
  ['申时', '15:00—16:59'],
  ['酉时', '17:00—18:59'],
  ['戌时', '19:00—20:59'],
  ['亥时', '21:00—22:59'],
]

onMounted(() => {
  themeStore.syncNativeChrome()
})

onShow(() => {
  themeStore.syncNativeChrome()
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
  <view class="jn-page guide-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <DailyColorNav :title="t('dailyColor.guideTitle')" />
    <view class="guide-content">
      <view class="period-list">
        <view v-for="item in periods" :key="item[0]" class="period-row">
          <text>{{ item[0] }}</text><text>{{ item[1] }}</text>
        </view>
      </view>
      <text class="guide-note">
        {{ t('dailyColor.guideNote') }}
      </text>
    </view>
  </view>
</template>

<style scoped>
.guide-page {
  position: relative;
  min-height: 100vh;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
}

.guide-content {
  position: relative;
  z-index: 1;
  padding: 30rpx 32rpx 70rpx;
}

.period-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1rpx solid var(--jn-color-border);
  border-left: 1rpx solid var(--jn-color-border);
}

.period-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 82rpx;
  padding: 0 20rpx;
  border-right: 1rpx solid var(--jn-color-border);
  border-bottom: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-sizing: border-box;
}

.period-row text:first-child {
  color: var(--jn-color-primary);
  font-size: 24rpx;
  font-weight: 600;
}

.period-row text:last-child {
  color: var(--jn-color-text-secondary);
  font-size: 20rpx;
}

.guide-note {
  display: block;
  margin-top: 26rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
  line-height: 1.65;
}
</style>
