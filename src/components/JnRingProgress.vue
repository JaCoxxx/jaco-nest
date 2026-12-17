<script setup lang="ts">
const props = withDefaults(defineProps<{
  progress: number
  size?: number
  strokeWidth?: number
  label?: string
}>(), {
  size: 112,
  strokeWidth: 8,
  label: '',
})

const clamped = computed(() => Math.max(0, Math.min(100, Math.round(props.progress))))

const ringStyle = computed(() => ({
  width: `${props.size}rpx`,
  height: `${props.size}rpx`,
  padding: `${props.strokeWidth}rpx`,
  background: `conic-gradient(var(--jn-color-primary) ${clamped.value * 3.6}deg, var(--jn-color-border) 0deg)`,
}))
</script>

<template>
  <view class="jn-ring-progress">
    <view class="jn-ring-progress__track" :style="ringStyle">
      <view class="jn-ring-progress__inner">
        <text class="jn-ring-progress__value">
          {{ clamped }}%
        </text>
      </view>
    </view>
    <text v-if="label" class="jn-ring-progress__label">
      {{ label }}
    </text>
  </view>
</template>

<style scoped>
.jn-ring-progress {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14rpx;
}

.jn-ring-progress__track {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  box-sizing: border-box;
  box-shadow: 0 8rpx 24rpx var(--jn-color-overlay-subtle);
}

.jn-ring-progress__inner {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--jn-color-surface-solid);
}

.jn-ring-progress__value {
  color: var(--jn-color-primary);
  font-size: 24rpx;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.jn-ring-progress__label {
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
  letter-spacing: 1rpx;
}
</style>
