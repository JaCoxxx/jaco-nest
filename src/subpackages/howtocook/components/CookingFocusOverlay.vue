<script setup lang="ts">
import type { StepDurationMatch } from '../types'
import { useI18n } from 'vue-i18n'
import { formatTimerClock } from '../utils/timer'
import InlineRichText from './InlineRichText.vue'

const props = defineProps<{
  modelValue: boolean
  recipeName: string
  steps: string[]
  stepDurations: StepDurationMatch[][]
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  'startTimer': [stepIdx: number, duration: StepDurationMatch]
  'finish': []
}>()

const { t } = useI18n()
const { themeClass } = storeToRefs(useThemeStore())
const viewMode = ref<'step' | 'overview'>('step')
const currentIndex = ref(0)
const doneIndices = ref<number[]>([])
const elapsedSeconds = ref(0)
const elapsedRunning = ref(false)
let elapsedHandle: ReturnType<typeof setInterval> | null = null

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const currentStepText = computed(() => props.steps[currentIndex.value] || '')
const currentStepDurations = computed(() => props.stepDurations[currentIndex.value] || [])
const isLastStep = computed(() => currentIndex.value >= props.steps.length - 1)
const doneSet = computed(() => new Set(doneIndices.value))
const elapsedClockText = computed(() => formatTimerClock(elapsedSeconds.value))

function setScreenKeepOn(keepOn: boolean) {
  try {
    uni.setKeepScreenOn?.({ keepScreenOn: keepOn })
  }
  catch {
    // 非小程序环境静默忽略
  }
}

function stopElapsedInterval() {
  if (elapsedHandle) {
    clearInterval(elapsedHandle)
    elapsedHandle = null
  }
  elapsedRunning.value = false
}

function startElapsedTimer() {
  if (elapsedHandle)
    return
  elapsedRunning.value = true
  elapsedHandle = setInterval(() => {
    elapsedSeconds.value += 1
  }, 1000)
}

function toggleElapsedTimer() {
  if (elapsedRunning.value)
    stopElapsedInterval()
  else
    startElapsedTimer()
}

function switchViewMode(mode: 'step' | 'overview') {
  viewMode.value = mode
  // 进入总览后自动开始整体计时
  if (mode === 'overview' && !elapsedRunning.value)
    startElapsedTimer()
}

function toggleOverviewDone(index: number) {
  if (doneSet.value.has(index))
    doneIndices.value = doneIndices.value.filter(item => item !== index)
  else
    doneIndices.value = [...doneIndices.value, index]
}

function jumpToStep(index: number) {
  currentIndex.value = index
  viewMode.value = 'step'
}

watch(visible, (open) => {
  if (open) {
    viewMode.value = 'step'
    currentIndex.value = 0
    doneIndices.value = []
    elapsedSeconds.value = 0
    stopElapsedInterval()
    setScreenKeepOn(true)
  }
  else {
    stopElapsedInterval()
    setScreenKeepOn(false)
  }
})

onBeforeUnmount(() => {
  stopElapsedInterval()
  setScreenKeepOn(false)
})

function prevStep() {
  if (currentIndex.value > 0)
    currentIndex.value -= 1
}

function nextStep() {
  if (!doneSet.value.has(currentIndex.value))
    doneIndices.value = [...doneIndices.value, currentIndex.value]
  if (!isLastStep.value) {
    currentIndex.value += 1
    return
  }
  finishCooking()
}

function finishCooking() {
  visible.value = false
  emit('finish')
}

function closeFocus() {
  visible.value = false
}
</script>

<template>
  <view v-if="visible" class="focus-overlay" :class="themeClass">
    <view class="focus-header">
      <view class="min-w-0 flex-1">
        <text class="jn-text-primary block truncate text-[30rpx] font-bold">
          {{ recipeName }}
        </text>
        <view class="mt-[6rpx] flex items-center gap-[8rpx]">
          <view class="i-carbon-sun jn-primary h-[24rpx] w-[24rpx]" />
          <text class="jn-text-tertiary text-[21rpx]">
            {{ t('howtocook.focusMode.screenOnHint') }}
          </text>
        </view>
      </view>
      <view class="focus-exit-btn" @click="closeFocus">
        <text>{{ t('howtocook.focusMode.exitBtn') }}</text>
      </view>
    </view>

    <!-- 模式切换（单步 / 总览） + 整体正计时 -->
    <view class="focus-toolbar mt-[22rpx]">
      <view class="focus-segment">
        <view
          class="focus-segment__item"
          :class="{ 'is-active': viewMode === 'step' }"
          @click="switchViewMode('step')"
        >
          <text>{{ t('howtocook.focusMode.tabStep') }}</text>
        </view>
        <view
          class="focus-segment__item"
          :class="{ 'is-active': viewMode === 'overview' }"
          @click="switchViewMode('overview')"
        >
          <text>{{ t('howtocook.focusMode.tabOverview') }}</text>
        </view>
      </view>

      <view
        class="focus-stopwatch"
        :class="{ 'is-running': elapsedRunning }"
        @click="toggleElapsedTimer"
      >
        <view :class="elapsedRunning ? 'i-carbon-pause-filled' : 'i-carbon-play-filled-alt'" class="h-[24rpx] w-[24rpx]" />
        <text class="focus-stopwatch__label">
          {{ t('howtocook.focusMode.totalElapsed') }}
        </text>
        <text class="focus-stopwatch__clock">
          {{ elapsedClockText }}
        </text>
      </view>
    </view>

    <!-- 单步视图 -->
    <template v-if="viewMode === 'step'">
      <view class="focus-progress">
        <text class="jn-primary text-[26rpx] font-bold">
          {{ t('howtocook.focusMode.stepProgress', { current: currentIndex + 1, total: steps.length }) }}
        </text>
        <view class="focus-progress-track mt-[12rpx]">
          <view
            class="focus-progress-fill"
            :style="{ width: `${((currentIndex + 1) / Math.max(steps.length, 1)) * 100}%` }"
          />
        </view>
      </view>

      <scroll-view scroll-y class="focus-card-scroll">
        <view class="jn-card focus-step-card">
          <InlineRichText
            class="focus-step-text jn-text-primary"
            :text="currentStepText"
          />

          <view v-if="currentStepDurations.length" class="mt-[28rpx] flex flex-wrap gap-[14rpx]">
            <view
              v-for="dur in currentStepDurations"
              :key="`${currentIndex}-${dur.seconds}-${dur.label}`"
              class="focus-timer-btn"
              @click="emit('startTimer', currentIndex, dur)"
            >
              <view class="i-carbon-timer h-[30rpx] w-[30rpx]" />
              <text>{{ t('howtocook.focusMode.startTimer', { label: dur.label }) }}</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <view class="focus-footer">
        <view
          class="jn-btn--secondary focus-nav-btn"
          :class="{ 'is-disabled': currentIndex === 0 }"
          @click="prevStep"
        >
          <text>{{ t('howtocook.focusMode.prevStep') }}</text>
        </view>
        <view class="jn-btn--primary focus-nav-btn" @click="nextStep">
          <text>{{ isLastStep ? t('howtocook.focusMode.finishBtn') : t('howtocook.focusMode.nextStep') }}</text>
        </view>
      </view>
    </template>

    <!-- 总览视图 -->
    <template v-else>
      <view class="focus-progress">
        <text class="jn-primary text-[24rpx] font-bold">
          {{ t('howtocook.focusMode.overviewProgress', { done: doneIndices.length, total: steps.length }) }}
        </text>
        <view class="focus-progress-track mt-[12rpx]">
          <view
            class="focus-progress-fill"
            :style="{ width: `${(doneIndices.length / Math.max(steps.length, 1)) * 100}%` }"
          />
        </view>
      </view>

      <scroll-view scroll-y class="focus-card-scroll">
        <view class="flex flex-col gap-[16rpx] pb-[16rpx]">
          <view
            v-for="(step, idx) in steps"
            :key="`ov-${idx}`"
            class="jn-card overview-step"
            :class="{ 'is-done': doneSet.has(idx) }"
            @click="toggleOverviewDone(idx)"
          >
            <view class="overview-step__index">
              <view v-if="doneSet.has(idx)" class="i-carbon-checkmark h-[26rpx] w-[26rpx]" />
              <text v-else>
                {{ idx + 1 }}
              </text>
            </view>
            <view class="min-w-0 flex-1">
              <InlineRichText class="overview-step__text jn-text-primary" :text="step" />
              <view v-if="stepDurations[idx]?.length" class="mt-[12rpx] flex flex-wrap gap-[10rpx]">
                <view
                  v-for="(dur, dIdx) in stepDurations[idx]"
                  :key="`ov-dur-${idx}-${dIdx}`"
                  class="overview-timer-chip"
                  @click.stop="emit('startTimer', idx, dur)"
                >
                  <view class="i-carbon-timer h-[24rpx] w-[24rpx]" />
                  <text>{{ t('howtocook.focusMode.startTimer', { label: dur.label }) }}</text>
                </view>
              </view>
            </view>
            <view class="overview-step__jump" @click.stop="jumpToStep(idx)">
              <text>{{ t('howtocook.focusMode.jumpStep') }}</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <view class="focus-footer">
        <view class="jn-btn--primary focus-nav-btn" @click="finishCooking">
          <text>{{ t('howtocook.focusMode.finishBtn') }}</text>
        </view>
      </view>
    </template>
  </view>
</template>

<style lang="scss" scoped>
.focus-overlay {
  position: fixed;
  inset: 0;
  z-index: 1800;
  display: flex;
  flex-direction: column;
  padding: calc(env(safe-area-inset-top) + 88rpx) 32rpx calc(env(safe-area-inset-bottom) + 32rpx);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.focus-header {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
}

.focus-exit-btn {
  flex-shrink: 0;
  padding: 12rpx 24rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;
}

.focus-toolbar {
  display: flex;
  gap: 14rpx;
  align-items: center;
  justify-content: space-between;
}

.focus-segment {
  display: inline-flex;
  padding: 6rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;
}

.focus-segment__item {
  padding: 8rpx 24rpx;
  font-size: 23rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  border-radius: 999rpx;

  &.is-active {
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
  }
}

.focus-stopwatch {
  display: inline-flex;
  gap: 8rpx;
  align-items: center;
  padding: 12rpx 20rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;

  &.is-running {
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
    border-color: var(--jn-color-primary);
  }
}

.focus-stopwatch__label {
  font-size: 21rpx;
  font-weight: 600;
}

.focus-stopwatch__clock {
  font-size: 25rpx;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.focus-progress {
  margin-top: 22rpx;
}

.focus-progress-track {
  width: 100%;
  height: 10rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.focus-progress-fill {
  height: 100%;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
  transition: width 220ms ease;
}

.focus-card-scroll {
  flex: 1;
  height: 0;
  min-height: 0;
  margin: 22rpx 0;
}

.focus-step-card {
  padding: 40rpx 32rpx;
}

.focus-step-text {
  display: block;
  font-size: 38rpx;
  line-height: 1.75;
}

.focus-timer-btn {
  display: inline-flex;
  gap: 10rpx;
  align-items: center;
  padding: 16rpx 28rpx;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.overview-step {
  display: flex;
  gap: 16rpx;
  align-items: flex-start;
  padding: 22rpx 20rpx;

  &.is-done {
    opacity: 0.6;

    .overview-step__index {
      color: var(--jn-color-text-inverse);
      background: var(--jn-color-success);
    }

    .overview-step__text {
      text-decoration: line-through;
    }
  }
}

.overview-step__index {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  margin-top: 4rpx;
  font-size: 22rpx;
  font-weight: 700;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.overview-step__text {
  display: block;
  font-size: 28rpx;
  line-height: 1.65;
}

.overview-timer-chip {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  padding: 8rpx 18rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.overview-step__jump {
  flex-shrink: 0;
  padding: 6rpx 16rpx;
  font-size: 21rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.focus-footer {
  display: flex;
  gap: 18rpx;
}

.focus-nav-btn {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  height: 96rpx;
  font-size: 30rpx;
  font-weight: 700;

  &.is-disabled {
    opacity: 0.4;
  }
}
</style>
