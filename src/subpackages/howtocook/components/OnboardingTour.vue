<script setup lang="ts">
import { useI18n } from 'vue-i18n'

export interface TourStepItem {
  selector: string
  title: string
  desc: string
}

interface RectBox {
  top: number
  left: number
  width: number
  height: number
}

const props = defineProps<{
  modelValue: boolean
  steps: TourStepItem[]
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  'finish': []
}>()

const { t } = useI18n()
const currentIndex = ref(0)
const targetRect = ref<RectBox | null>(null)
const windowHeight = ref(667)
const windowWidth = ref(375)
const safeBottom = ref(0)
const statusBarHeight = ref(0)

const currentStep = computed(() => props.steps[currentIndex.value])
const isFirst = computed(() => currentIndex.value === 0)
const isLast = computed(() => currentIndex.value >= props.steps.length - 1)

const spotlightStyle = computed(() => {
  if (!targetRect.value)
    return null
  const pad = 6
  const top = Math.max(4, targetRect.value.top - pad)
  const left = Math.max(4, targetRect.value.left - pad)
  const width = Math.min(windowWidth.value - left - 4, targetRect.value.width + pad * 2)
  const height = targetRect.value.height + pad * 2
  return {
    top: `${top}px`,
    left: `${left}px`,
    width: `${width}px`,
    height: `${height}px`,
  }
})

// 自动决定气泡卡片放在高亮框下方还是上方，保证不超出可视区域。
const tooltipStyle = computed(() => {
  const margin = 16
  if (!targetRect.value) {
    return {
      left: `${margin}px`,
      right: `${margin}px`,
      top: `${Math.round(windowHeight.value * 0.32)}px`,
    }
  }

  const rect = targetRect.value
  const spaceBelow = windowHeight.value - (rect.top + rect.height) - safeBottom.value
  const spaceAbove = rect.top - statusBarHeight.value

  if (spaceBelow >= 210 || spaceBelow >= spaceAbove) {
    const top = Math.min(windowHeight.value - 220 - safeBottom.value, rect.top + rect.height + 16)
    return {
      left: `${margin}px`,
      right: `${margin}px`,
      top: `${Math.max(statusBarHeight.value + 12, top)}px`,
    }
  }

  const bottom = Math.max(safeBottom.value + 16, windowHeight.value - rect.top + 16)
  return {
    left: `${margin}px`,
    right: `${margin}px`,
    bottom: `${bottom}px`,
  }
})

function syncWindowMetrics() {
  try {
    const info = uni.getWindowInfo()
    windowHeight.value = info.windowHeight || 667
    windowWidth.value = info.windowWidth || 375
    safeBottom.value = info.safeAreaInsets?.bottom || 0
    statusBarHeight.value = info.statusBarHeight || 0
  }
  catch {
    // 保留默认尺寸
  }
}

function measureCurrentTarget(allowScroll = true) {
  const step = currentStep.value
  if (!step)
    return

  nextTick(() => {
    const query = uni.createSelectorQuery()
    query.select(step.selector).boundingClientRect(() => {})
    query.selectViewport().scrollOffset(() => {})
    query.exec((results) => {
      const rect = results?.[0] as RectBox | null | undefined
      const viewport = results?.[1] as { scrollTop?: number } | null | undefined

      if (!rect || !rect.width || !rect.height) {
        targetRect.value = null
        return
      }

      const safeTop = statusBarHeight.value + 56
      const safeBottomLine = windowHeight.value - safeBottom.value - 120
      const outOfView = rect.top < safeTop || rect.top > safeBottomLine

      if (allowScroll && outOfView && typeof viewport?.scrollTop === 'number') {
        const nextScrollTop = Math.max(0, viewport.scrollTop + rect.top - safeTop - 24)
        uni.pageScrollTo({ scrollTop: nextScrollTop, duration: 220 })
        setTimeout(() => measureCurrentTarget(false), 260)
        return
      }

      targetRect.value = {
        top: rect.top ?? 0,
        left: rect.left ?? 0,
        width: rect.width,
        height: rect.height,
      }
    })
  })
}

function finishTour() {
  emit('update:modelValue', false)
  emit('finish')
}

function prevStep() {
  if (isFirst.value)
    return
  currentIndex.value -= 1
  measureCurrentTarget()
}

function nextStep() {
  if (isLast.value) {
    finishTour()
    return
  }
  currentIndex.value += 1
  measureCurrentTarget()
}

watch(() => props.modelValue, (visible) => {
  if (visible) {
    currentIndex.value = 0
    syncWindowMetrics()
    setTimeout(measureCurrentTarget, 80)
  }
  else {
    targetRect.value = null
  }
})

onMounted(() => {
  syncWindowMetrics()
  if (props.modelValue)
    setTimeout(measureCurrentTarget, 120)
})
</script>

<template>
  <view v-if="modelValue && currentStep" class="tour-root" @touchmove.stop.prevent>
    <!-- 无目标节点时显示全屏遮罩 -->
    <view v-if="!spotlightStyle" class="tour-fallback-mask" />

    <!-- 聚光灯挖空高亮框（利用超大 box-shadow 形成圆角镂空遮罩） -->
    <view v-if="spotlightStyle" class="tour-spotlight" :style="spotlightStyle" />

    <!-- 引导气泡卡片 -->
    <view class="jn-card tour-tooltip" :style="tooltipStyle">
      <view class="flex items-center justify-between gap-[12rpx]">
        <view class="flex items-center gap-[10rpx]">
          <text class="tour-badge">
            {{ currentIndex + 1 }} / {{ steps.length }}
          </text>
          <view class="flex items-center gap-[6rpx]">
            <view
              v-for="(_, idx) in steps"
              :key="idx"
              class="tour-dot"
              :class="{ 'is-active': idx === currentIndex }"
            />
          </view>
        </view>
        <text class="jn-text-tertiary text-[24rpx]" @click="finishTour">
          {{ t('howtocook.tour.skip') }}
        </text>
      </view>

      <text class="jn-text-primary mt-[16rpx] block text-[30rpx] font-bold">
        {{ currentStep.title }}
      </text>
      <text class="jn-text-secondary mt-[10rpx] block text-[24rpx] leading-[1.6]">
        {{ currentStep.desc }}
      </text>

      <view class="mt-[22rpx] flex items-center justify-end gap-[14rpx]">
        <view v-if="!isFirst" class="jn-btn--secondary tour-btn" @click="prevStep">
          <text>{{ t('howtocook.tour.prev') }}</text>
        </view>
        <view class="jn-btn--primary tour-btn" @click="nextStep">
          <text>{{ isLast ? t('howtocook.tour.done') : t('howtocook.tour.next') }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.tour-root {
  position: fixed;
  inset: 0;
  z-index: 2100;
  overflow: hidden;
}

.tour-fallback-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.64);
}

.tour-spotlight {
  position: fixed;
  pointer-events: none;
  border: 2px solid var(--jn-color-primary);
  border-radius: 22rpx;
  box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.64);
  transition: top 260ms ease, left 260ms ease, width 260ms ease, height 260ms ease;
}

.tour-tooltip {
  position: fixed;
  z-index: 2101;
  padding: 26rpx;
  background: var(--jn-color-surface-solid);
  box-shadow: var(--jn-shadow-card);
  transition: top 240ms ease, bottom 240ms ease;
}

.tour-badge {
  padding: 4rpx 14rpx;
  font-size: 20rpx;
  font-weight: 700;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.tour-dot {
  width: 10rpx;
  height: 10rpx;
  background: var(--jn-color-divider);
  border-radius: 999rpx;
  transition: width 180ms ease, background-color 180ms ease;

  &.is-active {
    width: 24rpx;
    background: var(--jn-color-primary);
  }
}

.tour-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 148rpx;
  height: 70rpx;
  padding: 0 24rpx;
  font-size: 24rpx;
  font-weight: 600;
}
</style>
