<script setup lang="ts">
import type { ContractionRecord } from './utils/tools-storage'
import { useI18n } from 'vue-i18n'
import {
  addContraction,
  clearContractions,
  computeIntervalSec,
  getContractions,
  shouldAlertLabor,
} from './utils/tools-storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())

const records = ref<ContractionRecord[]>([])
const activeStart = ref<number | null>(null)
const currentDuration = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const isAlerting = computed(() => shouldAlertLabor(records.value))
const lastInterval = computed(() => records.value[0]?.intervalSec ?? null)

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function formatSec(sec: number | null): string {
  if (sec === null || sec < 0)
    return '—'
  const m = Math.floor(sec / 60)
  const s = sec % 60
  if (m === 0)
    return `${s}s`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

function toggleTimer() {
  if (activeStart.value === null) {
    activeStart.value = Date.now()
    currentDuration.value = 0
    clearTimer()
    timer = setInterval(() => {
      if (activeStart.value !== null)
        currentDuration.value = Math.max(0, Math.floor((Date.now() - activeStart.value) / 1000))
    }, 1000)
    return
  }
  const endAt = Date.now()
  const durationSec = Math.max(1, Math.round((endAt - activeStart.value) / 1000))
  const prevStart = records.value[0]?.startAt ?? null
  const intervalSec = computeIntervalSec(prevStart, activeStart.value)
  records.value = addContraction({
    startAt: activeStart.value,
    endAt,
    durationSec,
    intervalSec,
  })
  activeStart.value = null
  currentDuration.value = 0
  clearTimer()
}

const clearDialogOpen = ref(false)

function onClear() {
  clearDialogOpen.value = true
}

function confirmClear() {
  records.value = clearContractions()
}

onShow(() => {
  records.value = getContractions()
})

onUnload(clearTimer)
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
  <view :class="themeClass">
    <JnPageLayout
      :title="t('pregnancy.contraction.title')"
      back-mode="auto"
      home-path="/subpackages/pregnancy/index"
    >
      <!-- 临产提醒 -->
      <view v-if="isAlerting" class="jn-card alert-card">
        <view class="flex items-center gap-[10rpx]">
          <view class="i-carbon-warning-alt alert-icon h-[32rpx] w-[32rpx]" />
          <text class="jn-text-primary text-[27rpx] font-bold">
            {{ t('pregnancy.contraction.alertTitle') }}
          </text>
        </view>
        <text class="jn-text-secondary mt-[8rpx] block text-[23rpx] leading-[1.55]">
          {{ t('pregnancy.contraction.alertDesc') }}
        </text>
      </view>

      <!-- 计时主卡 -->
      <view class="jn-card hero-card">
        <text class="jn-text-secondary block text-center text-[23rpx] leading-[1.55]">
          {{ t('pregnancy.contraction.idleHint') }}
        </text>

        <view class="stats-row mt-[24rpx]">
          <view class="stat-item">
            <text class="stat-value">
              {{ activeStart !== null ? formatSec(currentDuration) : formatSec(records[0]?.durationSec ?? null) }}
            </text>
            <text class="stat-label">
              {{ t('pregnancy.contraction.durationLabel') }}
            </text>
          </view>
          <view class="stat-sep" />
          <view class="stat-item">
            <text class="stat-value">
              {{ formatSec(lastInterval) }}
            </text>
            <text class="stat-label">
              {{ t('pregnancy.contraction.intervalLabel') }}
            </text>
          </view>
        </view>

        <view class="mt-[32rpx] flex justify-center">
          <view class="con-btn" :class="{ 'con-btn--active': activeStart !== null }" @click="toggleTimer">
            <view class="i-carbon-activity h-[46rpx] w-[46rpx]" />
            <text class="mt-[8rpx] text-[30rpx] font-bold">
              {{ activeStart !== null ? t('pregnancy.contraction.stopBtn') : t('pregnancy.contraction.startBtn') }}
            </text>
          </view>
        </view>
      </view>

      <!-- 历史记录 -->
      <view class="jn-card section">
        <view class="flex items-center justify-between">
          <text class="jn-text-primary text-[28rpx] font-bold">
            {{ t('pregnancy.contraction.historyTitle') }}
          </text>
          <text v-if="records.length" class="clear-link" @click="onClear">
            {{ t('pregnancy.contraction.clearBtn') }}
          </text>
        </view>

        <view v-if="!records.length" class="empty-box">
          <text class="jn-text-tertiary text-[24rpx]">
            {{ t('pregnancy.contraction.empty') }}
          </text>
        </view>

        <view v-else class="mt-[10rpx]">
          <view v-for="item in records" :key="item.id" class="history-row">
            <text class="jn-text-primary text-[26rpx] font-bold">
              {{ formatTime(item.startAt) }}
            </text>
            <view class="flex items-center gap-[12rpx]">
              <text class="pill">
                {{ t('pregnancy.contraction.durShort', { s: formatSec(item.durationSec) }) }}
              </text>
              <text class="pill pill--muted">
                {{ item.intervalSec !== null ? t('pregnancy.contraction.intShort', { s: formatSec(item.intervalSec) }) : t('pregnancy.contraction.firstTag') }}
              </text>
            </view>
          </view>
        </view>
      </view>
    </JnPageLayout>

    <JnDialog
      v-model="clearDialogOpen"
      :title="t('common.confirm')"
      :cancel-text="t('common.cancel')"
      :confirm-text="t('common.confirm')"
      @confirm="confirmClear"
    >
      <text class="jn-text-secondary text-[25rpx] leading-[1.6]">
        {{ t('pregnancy.contraction.clearConfirm') }}
      </text>
    </JnDialog>
  </view>
</template>

<style lang="scss" scoped>
.alert-card {
  padding: 24rpx 26rpx;
  background: var(--jn-color-warning-soft);
  border-color: var(--jn-color-warning);
}

.alert-icon {
  color: var(--jn-color-warning);
}

.hero-card,
.section {
  padding: 28rpx 26rpx;
}

.stats-row {
  display: flex;
  align-items: center;
  padding: 22rpx 12rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 20rpx;
}

.stat-item {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6rpx;
  align-items: center;
}

.stat-value {
  font-size: 40rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-primary);
}

.stat-label {
  font-size: 21rpx;
  color: var(--jn-color-text-tertiary);
}

.stat-sep {
  width: 1rpx;
  height: 44rpx;
  background: var(--jn-color-divider);
}

.con-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 240rpx;
  height: 240rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 50%;
  box-shadow: var(--jn-shadow-button);
  transition: transform 120ms ease;

  &:active {
    transform: scale(0.94);
  }
}

.con-btn--active {
  background: var(--jn-color-danger);
  outline: 14rpx solid var(--jn-color-danger-soft);
}

.clear-link {
  font-size: 23rpx;
  color: var(--jn-color-text-tertiary);
}

.empty-box {
  padding: 40rpx 0 16rpx;
  text-align: center;
}

.history-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }
}

.pill {
  padding: 4rpx 14rpx;
  font-size: 21rpx;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.pill--muted {
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
}
</style>
