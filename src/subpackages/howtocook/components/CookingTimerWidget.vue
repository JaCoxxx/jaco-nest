<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { formatTimerClock } from '../utils/timer'

const props = withDefaults(defineProps<{
  bottomOffset?: number
}>(), {
  bottomOffset: 132,
})

const { t } = useI18n()
const timerStore = useCookingTimerStore()
const { timers, activeCount, doneCount, primaryTimer } = storeToRefs(timerStore)

const drawerOpen = ref(false)
const safeBottom = ref(0)
const customLabel = ref('')
const customMinutes = ref('5')
const customSeconds = ref('0')

const PRESET_MINUTES = [1, 3, 5, 10, 15, 30] as const

const fabBottomStyle = computed(() => ({
  bottom: `calc(${props.bottomOffset}rpx + ${safeBottom.value}px)`,
}))

function openPanel() {
  drawerOpen.value = true
}

function startPreset(minutes: number) {
  const seconds = minutes * 60
  const label = `${minutes} ${t('howtocook.timer.minutesUnit')}`
  timerStore.startTimer({ label, seconds })
  uni.showToast({
    icon: 'none',
    title: t('howtocook.timer.startedToast', { label, duration: formatTimerClock(seconds) }),
  })
}

function startCustom() {
  const mins = Math.max(0, Number.parseInt(customMinutes.value || '0', 10) || 0)
  const secs = Math.max(0, Number.parseInt(customSeconds.value || '0', 10) || 0)
  const totalSeconds = mins * 60 + secs
  if (totalSeconds < 5) {
    uni.showToast({
      icon: 'none',
      title: t('howtocook.timer.invalidDuration'),
    })
    return
  }
  const label = customLabel.value.trim() || formatTimerClock(totalSeconds)
  timerStore.startTimer({ label, seconds: totalSeconds })
  customLabel.value = ''
  uni.showToast({
    icon: 'none',
    title: t('howtocook.timer.startedToast', { label, duration: formatTimerClock(totalSeconds) }),
  })
}

function progressPercent(remaining: number, total: number): string {
  if (total <= 0)
    return '0%'
  const doneRatio = Math.max(0, Math.min(1, (total - remaining) / total))
  return `${Math.round(doneRatio * 100)}%`
}

onMounted(() => {
  try {
    safeBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
})
</script>

<template>
  <!-- 悬浮计时器胶囊 -->
  <view
    class="timer-fab"
    :class="{
      'is-running': primaryTimer?.status === 'running',
      'is-done': primaryTimer?.status === 'done',
    }"
    :style="fabBottomStyle"
    @click="openPanel"
  >
    <view class="i-carbon-timer h-[32rpx] w-[32rpx] shrink-0" />
    <text v-if="primaryTimer" class="timer-fab__clock">
      {{ primaryTimer.status === 'done' ? t('howtocook.timer.done') : formatTimerClock(primaryTimer.remainingSeconds) }}
    </text>
    <text v-else class="timer-fab__text">
      {{ t('howtocook.timer.fabLabel') }}
    </text>
    <text v-if="activeCount > 1" class="timer-fab__count">
      +{{ activeCount - 1 }}
    </text>
  </view>

  <!-- 主题化底部抽屉（复用 JnDrawer，完整兼容 25 套主题与高层级 zIndex） -->
  <JnDrawer
    v-model="drawerOpen"
    position="bottom"
    :title="t('howtocook.timer.title')"
    height="78vh"
    :z-index="2005"
  >
    <view class="timer-body" :style="{ paddingBottom: `${safeBottom}px` }">
      <view v-if="doneCount > 0" class="mb-[14rpx] flex justify-end">
        <text class="jn-primary text-[24rpx] font-semibold" @click="timerStore.clearDoneTimers()">
          {{ t('howtocook.timer.clearDone') }}
        </text>
      </view>

      <!-- 活跃计时器列表 -->
      <view v-if="timers.length" class="flex flex-col gap-[16rpx]">
        <view
          v-for="item in timers"
          :key="item.id"
          class="timer-item"
          :class="`is-${item.status}`"
        >
          <view class="flex items-center justify-between gap-[16rpx]">
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block truncate text-[26rpx] font-semibold">
                {{ item.label }}
              </text>
              <text class="timer-item__status mt-[4rpx] block text-[20rpx]">
                {{ t(`howtocook.timer.${item.status}`) }}
              </text>
            </view>
            <text class="timer-item__clock">
              {{ formatTimerClock(item.remainingSeconds) }}
            </text>
          </view>

          <view class="timer-progress mt-[14rpx]">
            <view
              class="timer-progress__bar"
              :style="{ width: progressPercent(item.remainingSeconds, item.totalSeconds) }"
            />
          </view>

          <view class="mt-[16rpx] flex items-center justify-between gap-[12rpx]">
            <view class="flex items-center gap-[12rpx]">
              <view class="timer-op-btn timer-op-btn--primary" @click="timerStore.toggleTimer(item.id)">
                <text>
                  {{
                    item.status === 'running'
                      ? t('howtocook.timer.pause')
                      : item.status === 'paused'
                        ? t('howtocook.timer.resume')
                        : t('howtocook.timer.restart')
                  }}
                </text>
              </view>
              <view class="timer-op-btn" @click="timerStore.addSeconds(item.id, 60)">
                <text>{{ t('howtocook.timer.addOneMin') }}</text>
              </view>
              <view class="timer-op-btn" @click="timerStore.resetTimer(item.id, false)">
                <text>{{ t('howtocook.timer.restart') }}</text>
              </view>
            </view>
            <view class="timer-del-btn" @click="timerStore.removeTimer(item.id)">
              <view class="i-carbon-trash-can jn-text-tertiary h-[28rpx] w-[28rpx]" />
            </view>
          </view>
        </view>
      </view>

      <view v-else class="timer-empty">
        <text class="jn-text-tertiary text-center text-[24rpx] leading-[1.6]">
          {{ t('howtocook.timer.empty') }}
        </text>
      </view>

      <!-- 快捷时长预设 -->
      <view class="mt-[28rpx]">
        <text class="jn-text-primary block text-[26rpx] font-bold">
          {{ t('howtocook.timer.presets') }}
        </text>
        <view class="preset-grid mt-[14rpx]">
          <view
            v-for="min in PRESET_MINUTES"
            :key="min"
            class="preset-chip"
            @click="startPreset(min)"
          >
            <text>{{ min }} {{ t('howtocook.timer.minutesUnit') }}</text>
          </view>
        </view>
      </view>

      <!-- 自定义倒计时 -->
      <view class="mt-[28rpx]">
        <text class="jn-text-primary block text-[26rpx] font-bold">
          {{ t('howtocook.timer.customTitle') }}
        </text>
        <view class="mt-[14rpx] flex flex-col gap-[14rpx]">
          <input
            v-model="customLabel"
            class="custom-input jn-text-primary"
            :placeholder="t('howtocook.timer.labelPlaceholder')"
            placeholder-class="jn-text-tertiary"
          >
          <view class="flex items-center gap-[14rpx]">
            <view class="time-box">
              <input
                v-model="customMinutes"
                class="time-box__input jn-text-primary"
                type="number"
                :maxlength="3"
              >
              <text class="jn-text-tertiary text-[22rpx]">
                {{ t('howtocook.timer.minutesUnit') }}
              </text>
            </view>
            <view class="time-box">
              <input
                v-model="customSeconds"
                class="time-box__input jn-text-primary"
                type="number"
                :maxlength="2"
              >
              <text class="jn-text-tertiary text-[22rpx]">
                {{ t('howtocook.timer.secondsUnit') }}
              </text>
            </view>
            <view class="jn-btn--primary custom-start-btn" @click="startCustom">
              <text>{{ t('howtocook.timer.start') }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.timer-fab {
  position: fixed;
  right: 28rpx;
  z-index: 85;
  display: flex;
  gap: 8rpx;
  align-items: center;
  height: 76rpx;
  padding: 0 24rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-surface-solid);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;
  box-shadow: var(--jn-shadow-card);

  &.is-running {
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
    border-color: var(--jn-color-primary);
  }

  &.is-done {
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-warning);
    border-color: var(--jn-color-warning);
  }

  &:active {
    transform: scale(0.96);
  }
}

.timer-fab__clock,
.timer-fab__text {
  font-size: 24rpx;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.timer-fab__count {
  padding: 2rpx 10rpx;
  font-size: 20rpx;
  font-weight: 700;
  background: var(--jn-color-overlay-light);
  border-radius: 999rpx;
}

.timer-body {
  display: flex;
  flex-direction: column;
}

.timer-item {
  padding: 22rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);

  &.is-done {
    border-color: var(--jn-color-warning);
  }
}

.timer-item__status {
  color: var(--jn-color-text-tertiary);
}

.timer-item.is-running .timer-item__status {
  color: var(--jn-color-primary);
}

.timer-item.is-done .timer-item__status {
  color: var(--jn-color-warning);
  font-weight: 700;
}

.timer-item__clock {
  font-size: 42rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-text-primary);
}

.timer-progress {
  width: 100%;
  height: 10rpx;
  overflow: hidden;
  background: var(--jn-color-divider);
  border-radius: 999rpx;
}

.timer-progress__bar {
  height: 100%;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
  transition: width 300ms linear;
}

.timer-item.is-done .timer-progress__bar {
  background: var(--jn-color-warning);
}

.timer-op-btn {
  padding: 10rpx 20rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-solid);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;
}

.timer-op-btn--primary {
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
}

.timer-del-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
}

.timer-empty {
  display: flex;
  justify-content: center;
  padding: 36rpx 24rpx;
  background: var(--jn-color-surface-muted);
  border-radius: var(--jn-radius-control);
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12rpx;
}

.preset-chip {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 70rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: var(--jn-radius-control);

  &:active {
    opacity: 0.85;
  }
}

.custom-input {
  height: 76rpx;
  padding: 0 22rpx;
  font-size: 26rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.time-box {
  display: flex;
  flex: 1;
  gap: 8rpx;
  align-items: center;
  height: 76rpx;
  padding: 0 18rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.time-box__input {
  flex: 1;
  min-width: 0;
  font-size: 28rpx;
  font-weight: 700;
  text-align: center;
}

.custom-start-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 76rpx;
  padding: 0 28rpx;
  font-size: 24rpx;
  font-weight: 700;
}
</style>
