<script setup lang="ts">
import type { StepDurationMatch } from './types'
import { useI18n } from 'vue-i18n'
import CookingTimerWidget from './components/CookingTimerWidget.vue'
import InlineRichText from './components/InlineRichText.vue'
import MarkdownBlocks from './components/MarkdownBlocks.vue'
import { getRecipeById } from './utils/catalog'
import { getCheckedSteps, markRecipeCooked, toggleRecipeStep } from './utils/storage'
import { extractStepDurations, formatTimerClock } from './utils/timer'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale, isEnglish } = storeToRefs(useLocaleStore())
const timerStore = useCookingTimerStore()

const recipeId = ref('')
const viewMode = ref<'step' | 'overview'>('step')
const currentIndex = ref(0)
const doneIndices = ref<number[]>([])
const elapsedSeconds = ref(0)
const elapsedRunning = ref(false)
const dosageDrawerOpen = ref(false)
const safeBottom = ref(0)
let elapsedHandle: ReturnType<typeof setInterval> | null = null

const recipe = computed(() => getRecipeById(recipeId.value, currentLocale.value))
const steps = computed(() => recipe.value?.displaySteps || [])
const stepDurationsMap = computed<StepDurationMatch[][]>(() =>
  steps.value.map(step => extractStepDurations(step, isEnglish.value)),
)
const currentStepText = computed(() => steps.value[currentIndex.value] || '')
const currentStepDurations = computed(() => stepDurationsMap.value[currentIndex.value] || [])
const isLastStep = computed(() => currentIndex.value >= steps.value.length - 1)
const doneSet = computed(() => new Set(doneIndices.value))
const elapsedClockText = computed(() => formatTimerClock(elapsedSeconds.value))
const hasDosageContent = computed(() =>
  Boolean(recipe.value?.displayCalculations.length || recipe.value?.displayIngredients.length),
)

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

function toggleStepDone(index: number) {
  if (!recipe.value)
    return
  doneIndices.value = toggleRecipeStep(recipe.value.id, index)
}

function markStepDone(index: number) {
  if (!recipe.value || doneSet.value.has(index))
    return
  doneIndices.value = toggleRecipeStep(recipe.value.id, index)
}

function jumpToStep(index: number) {
  currentIndex.value = index
  viewMode.value = 'step'
}

function prevStep() {
  if (currentIndex.value > 0)
    currentIndex.value -= 1
}

function nextStep() {
  markStepDone(currentIndex.value)
  if (!isLastStep.value) {
    currentIndex.value += 1
    return
  }
  finishCooking()
}

function startStepTimer(stepIndex: number, match: StepDurationMatch) {
  if (!recipe.value)
    return
  const label = `${recipe.value.displayName} · ${t('howtocook.timer.stepLabel', { step: stepIndex + 1 })}`
  timerStore.startTimer({
    label,
    seconds: match.seconds,
    recipeId: recipe.value.id,
  })
  uni.showToast({
    icon: 'none',
    title: t('howtocook.timer.startedToast', { label, duration: formatTimerClock(match.seconds) }),
  })
}

function navigateBackOrList() {
  const pages = getCurrentPages()
  if (pages.length > 1)
    uni.navigateBack()
  else
    uni.redirectTo({ url: '/subpackages/howtocook/index' })
}

function finishCooking() {
  if (!recipe.value)
    return
  const { record } = markRecipeCooked(recipe.value.id)
  stopElapsedInterval()
  setScreenKeepOn(false)
  uni.showToast({
    icon: 'none',
    title: t('howtocook.detail.markedCookedToast', { count: record.count }),
  })
  navigateBackOrList()
}

function syncSafeBottom() {
  try {
    const info = uni.getSystemInfoSync()
    safeBottom.value = info.safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
}

onLoad((query) => {
  const rawId = typeof query?.id === 'string' ? query.id : ''
  recipeId.value = decodeURIComponent(rawId)
  doneIndices.value = recipeId.value ? getCheckedSteps(recipeId.value) : []
  syncSafeBottom()
})

onShow(() => {
  if (recipeId.value)
    doneIndices.value = getCheckedSteps(recipeId.value)
  setScreenKeepOn(true)
})

onHide(() => {
  stopElapsedInterval()
  setScreenKeepOn(false)
})

onUnload(() => {
  stopElapsedInterval()
  setScreenKeepOn(false)
})

onBeforeUnmount(() => {
  stopElapsedInterval()
  setScreenKeepOn(false)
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
  <view :class="themeClass">
    <JnPageLayout
      :title="recipe?.displayName || t('howtocook.focusMode.title')"
      back-mode="auto"
      home-path="/subpackages/howtocook/index"
    >
      <template v-if="recipe && steps.length">
        <!-- 状态与用量入口行 -->
        <view class="focus-meta-row">
          <view class="flex items-center gap-[8rpx]">
            <view class="i-carbon-sun jn-primary h-[24rpx] w-[24rpx]" />
            <text class="jn-text-tertiary text-[21rpx]">
              {{ t('howtocook.focusMode.screenOnHint') }}
            </text>
          </view>
          <view class="dosage-btn" @click="dosageDrawerOpen = true">
            <view class="i-carbon-list-boxes h-[26rpx] w-[26rpx]" />
            <text>{{ t('howtocook.focusMode.viewDosage') }}</text>
          </view>
        </view>

        <!-- 模式切换（单步 / 总览） + 整体正计时 -->
        <view class="focus-toolbar">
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
                @click="startStepTimer(currentIndex, dur)"
              >
                <view class="i-carbon-timer h-[30rpx] w-[30rpx]" />
                <text>{{ t('howtocook.focusMode.startTimer', { label: dur.label }) }}</text>
              </view>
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

          <view class="flex flex-col gap-[16rpx]">
            <view
              v-for="(step, idx) in steps"
              :key="`ov-${idx}`"
              class="jn-card overview-step"
              :class="{ 'is-done': doneSet.has(idx) }"
              @click="toggleStepDone(idx)"
            >
              <view class="overview-step__index">
                <view v-if="doneSet.has(idx)" class="i-carbon-checkmark h-[26rpx] w-[26rpx]" />
                <text v-else>
                  {{ idx + 1 }}
                </text>
              </view>
              <view class="min-w-0 flex-1">
                <InlineRichText class="overview-step__text jn-text-primary" :text="step" />
                <view v-if="stepDurationsMap[idx]?.length" class="mt-[12rpx] flex flex-wrap gap-[10rpx]">
                  <view
                    v-for="(dur, dIdx) in stepDurationsMap[idx]"
                    :key="`ov-dur-${idx}-${dIdx}`"
                    class="overview-timer-chip"
                    @click.stop="startStepTimer(idx, dur)"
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
        </template>

        <view class="focus-footer-spacer" :style="{ paddingBottom: `${safeBottom}px` }" />
        <view class="focus-footer jn-bg-solid jn-border" :style="{ paddingBottom: `${safeBottom}px` }">
          <view class="focus-footer__inner">
            <template v-if="viewMode === 'step'">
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
            </template>
            <view v-else class="jn-btn--primary focus-nav-btn" @click="finishCooking">
              <text>{{ t('howtocook.focusMode.finishBtn') }}</text>
            </view>
          </view>
        </view>

        <CookingTimerWidget :bottom-offset="160" />

        <JnDrawer
          v-model="dosageDrawerOpen"
          position="bottom"
          height="72vh"
          :title="t('howtocook.focusMode.dosageDrawerTitle')"
          :z-index="2005"
        >
          <scroll-view scroll-y class="dosage-scroll">
            <template v-if="hasDosageContent">
              <view v-if="recipe.displayCalculations.length" class="dosage-block">
                <text class="jn-text-primary mb-[12rpx] block text-[28rpx] font-bold">
                  {{ t('howtocook.focusMode.dosageSection') }}
                </text>
                <MarkdownBlocks :lines="recipe.displayCalculations" />
              </view>

              <view v-if="recipe.displayIngredients.length" class="dosage-block mt-[24rpx]">
                <text class="jn-text-primary mb-[12rpx] block text-[28rpx] font-bold">
                  {{ t('howtocook.focusMode.ingredientsSection') }}
                </text>
                <view class="flex flex-col gap-[10rpx]">
                  <view
                    v-for="(item, idx) in recipe.displayIngredients"
                    :key="`dos-ing-${idx}`"
                    class="dosage-ingredient"
                  >
                    <InlineRichText class="jn-text-primary text-[26rpx] leading-[1.55]" :text="item" />
                  </view>
                </view>
              </view>
            </template>
            <view v-else class="py-[48rpx] text-center">
              <text class="jn-text-tertiary text-[25rpx]">
                {{ t('howtocook.focusMode.emptyDosage') }}
              </text>
            </view>
          </scroll-view>
        </JnDrawer>
      </template>

      <view v-else class="jn-card empty-card">
        <text class="jn-text-secondary text-[28rpx]">
          {{ t('howtocook.detail.notFound') }}
        </text>
        <view class="jn-btn--primary mt-[24rpx] px-[36rpx] py-[16rpx] text-[26rpx]" @click="navigateBackOrList">
          <text>{{ t('howtocook.detail.backToList') }}</text>
        </view>
      </view>
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.focus-meta-row {
  display: flex;
  gap: 14rpx;
  align-items: center;
  justify-content: space-between;
}

.dosage-btn {
  display: inline-flex;
  flex-shrink: 0;
  gap: 8rpx;
  align-items: center;
  padding: 10rpx 22rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border: 1rpx solid var(--jn-color-primary);
  border-radius: 999rpx;

  &:active {
    opacity: 0.85;
  }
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
  margin-top: 6rpx;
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

.focus-step-card {
  min-height: 360rpx;
  padding: 44rpx 34rpx;
}

.focus-step-text {
  display: block;
  font-size: 38rpx;
  line-height: 1.78;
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
    opacity: 0.62;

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

.focus-footer-spacer {
  height: 148rpx;
}

.focus-footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 900;
  border-width: 1rpx 0 0;
  border-style: solid;
}

.focus-footer__inner {
  display: flex;
  gap: 18rpx;
  padding: 18rpx 28rpx;
}

.focus-nav-btn {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  height: 92rpx;
  font-size: 29rpx;
  font-weight: 700;

  &.is-disabled {
    opacity: 0.4;
  }
}

.dosage-scroll {
  max-height: 56vh;
  padding-bottom: 24rpx;
}

.dosage-block {
  padding: 20rpx 22rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 20rpx;
}

.dosage-ingredient {
  padding: 12rpx 16rpx;
  background: var(--jn-color-surface);
  border: 1rpx solid var(--jn-color-divider);
  border-radius: 14rpx;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 32rpx;
}
</style>
