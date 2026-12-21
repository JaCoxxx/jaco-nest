<script setup lang="ts">
import type { KickSession } from './utils/tools-storage'
import { useI18n } from 'vue-i18n'
import { addKickSession, getKickSessions, recordKickTimestamp, removeKickSession } from './utils/tools-storage'

definePage({
  layout: false,
})

const SESSION_SECONDS = 60 * 60

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())

const sessions = ref<KickSession[]>([])
const running = ref(false)
const startedAt = ref<number | null>(null)
const elapsedSec = ref(0)
const effectiveTimestamps = ref<number[]>([])
const totalTaps = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const remainingSec = computed(() => Math.max(0, SESSION_SECONDS - elapsedSec.value))
const formattedRemaining = computed(() => {
  const m = String(Math.floor(remainingSec.value / 60)).padStart(2, '0')
  const s = String(remainingSec.value % 60).padStart(2, '0')
  return `${m}:${s}`
})
const effectiveCount = computed(() => effectiveTimestamps.value.length)
const progressPercent = computed(() => Math.min(100, Math.round((elapsedSec.value / SESSION_SECONDS) * 100)))

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function finishSession() {
  if (!running.value || startedAt.value === null)
    return
  const now = Date.now()
  const durationSec = Math.max(1, Math.round((now - startedAt.value) / 1000))
  clearTimer()
  running.value = false
  if (totalTaps.value > 0) {
    sessions.value = addKickSession({
      startedAt: startedAt.value,
      endedAt: now,
      durationSec,
      effectiveCount: effectiveCount.value,
      totalTaps: totalTaps.value,
    })
    uni.showToast({ title: t('pregnancy.kick.savedToast'), icon: 'none' })
  }
  startedAt.value = null
  elapsedSec.value = 0
  effectiveTimestamps.value = []
  totalTaps.value = 0
}

function startSession() {
  if (running.value)
    return
  startedAt.value = Date.now()
  elapsedSec.value = 0
  effectiveTimestamps.value = []
  totalTaps.value = 0
  running.value = true
  clearTimer()
  timer = setInterval(() => {
    if (startedAt.value === null)
      return
    const nextElapsed = Math.floor((Date.now() - startedAt.value) / 1000)
    elapsedSec.value = Math.min(SESSION_SECONDS, nextElapsed)
    if (nextElapsed >= SESSION_SECONDS)
      finishSession()
  }, 1000)
}

function onTapKick() {
  if (!running.value) {
    startSession()
  }
  const now = Date.now()
  totalTaps.value += 1
  const res = recordKickTimestamp(effectiveTimestamps.value, now)
  effectiveTimestamps.value = res.next
  uni.showToast({
    title: res.effective ? t('pregnancy.kick.countedToast') : t('pregnancy.kick.mergedToast'),
    icon: 'none',
    duration: 1200,
  })
}

const pendingDeleteId = ref<string | null>(null)
const deleteDialogOpen = ref(false)

function remove(id: string) {
  pendingDeleteId.value = id
  deleteDialogOpen.value = true
}

function confirmRemove() {
  if (pendingDeleteId.value)
    sessions.value = removeKickSession(pendingDeleteId.value)
  pendingDeleteId.value = null
}

function formatDateTime(ts: number): string {
  const d = new Date(ts)
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const da = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${mo}-${da} ${hh}:${mm}`
}

onShow(() => {
  sessions.value = getKickSessions()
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
      :title="t('pregnancy.kick.title')"
      back-mode="auto"
      home-path="/subpackages/pregnancy/index"
    >
      <!-- 计时主卡 -->
      <view class="jn-card hero-card">
        <text class="jn-text-secondary block text-center text-[23rpx] leading-[1.55]">
          {{ running ? t('pregnancy.kick.runningHint') : t('pregnancy.kick.idleHint') }}
        </text>

        <view class="stats-row mt-[24rpx]">
          <view class="stat-item">
            <text class="stat-value">
              {{ formattedRemaining }}
            </text>
            <text class="stat-label">
              {{ t('pregnancy.kick.remaining') }}
            </text>
          </view>
          <view class="stat-sep" />
          <view class="stat-item">
            <text class="stat-value">
              {{ effectiveCount }}
            </text>
            <text class="stat-label">
              {{ t('pregnancy.kick.effective') }}
            </text>
          </view>
          <view class="stat-sep" />
          <view class="stat-item">
            <text class="stat-value">
              {{ totalTaps }}
            </text>
            <text class="stat-label">
              {{ t('pregnancy.kick.totalTaps') }}
            </text>
          </view>
        </view>

        <view class="bar mt-[18rpx]">
          <view class="bar__fill" :style="{ width: `${progressPercent}%` }" />
        </view>

        <view class="mt-[32rpx] flex justify-center">
          <view class="kick-btn" :class="{ 'kick-btn--on': running }" @click="onTapKick">
            <view class="i-carbon-favorite-filled h-[48rpx] w-[48rpx]" />
            <text class="mt-[8rpx] text-[30rpx] font-bold">
              {{ running ? t('pregnancy.kick.tapBtn') : t('pregnancy.kick.startBtn') }}
            </text>
          </view>
        </view>

        <view v-if="running" class="finish-btn mt-[28rpx]" @click="finishSession">
          {{ t('pregnancy.kick.finishBtn') }}
        </view>
      </view>

      <!-- 历史记录 -->
      <view class="jn-card section">
        <text class="jn-text-primary block text-[28rpx] font-bold">
          {{ t('pregnancy.kick.historyTitle') }}
        </text>
        <view v-if="!sessions.length" class="empty-box">
          <text class="jn-text-tertiary text-[24rpx]">
            {{ t('pregnancy.kick.empty') }}
          </text>
        </view>
        <view v-else class="mt-[10rpx]">
          <view v-for="item in sessions" :key="item.id" class="history-row">
            <view class="min-w-0 flex-1">
              <view class="flex items-center gap-[10rpx]">
                <text class="jn-text-primary text-[26rpx] font-bold">
                  {{ formatDateTime(item.startedAt) }}
                </text>
                <text v-if="item.effectiveCount < 3" class="low-tag">
                  &lt; 3
                </text>
              </view>
              <text class="jn-text-secondary mt-[4rpx] block text-[22rpx]">
                {{ t('pregnancy.kick.recordMeta', { count: item.effectiveCount, taps: item.totalTaps, mins: Math.max(1, Math.round(item.durationSec / 60)) }) }}
              </text>
              <text v-if="item.effectiveCount < 3 && item.durationSec >= 1800" class="warn-text mt-[4rpx] block text-[21rpx] leading-[1.45]">
                {{ t('pregnancy.kick.lowAlert') }}
              </text>
            </view>
            <view class="del-btn" @click="remove(item.id)">
              <view class="i-carbon-trash-can h-[26rpx] w-[26rpx]" />
            </view>
          </view>
        </view>
      </view>
    </JnPageLayout>

    <JnDialog
      v-model="deleteDialogOpen"
      :title="t('common.confirm')"
      :cancel-text="t('common.cancel')"
      :confirm-text="t('common.confirm')"
      @confirm="confirmRemove"
    >
      <text class="jn-text-secondary text-[25rpx] leading-[1.6]">
        {{ t('pregnancy.kick.deleteConfirm') }}
      </text>
    </JnDialog>
  </view>
</template>

<style lang="scss" scoped>
.hero-card,
.section {
  padding: 28rpx 26rpx;
}

.stats-row {
  display: flex;
  align-items: center;
  padding: 20rpx 10rpx;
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
  font-size: 36rpx;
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

.bar {
  height: 10rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.bar__fill {
  height: 100%;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
  transition: width 300ms linear;
}

.kick-btn {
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

.kick-btn--on {
  outline: 14rpx solid var(--jn-color-primary-soft);
}

.finish-btn {
  padding: 20rpx 0;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  text-align: center;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.empty-box {
  padding: 40rpx 0 16rpx;
  text-align: center;
}

.history-row {
  display: flex;
  gap: 12rpx;
  align-items: center;
  padding: 18rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }
}

.low-tag {
  padding: 2rpx 10rpx;
  font-size: 19rpx;
  font-weight: 700;
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
  border-radius: 999rpx;
}

.warn-text {
  color: var(--jn-color-warning);
}

.del-btn {
  flex-shrink: 0;
  padding: 10rpx;
  color: var(--jn-color-text-tertiary);
}
</style>
