<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const props = withDefaults(defineProps<{
  modelValue: boolean
  title: string
  options: Array<{ value: string, label: string }>
  selected?: string
}>(), { selected: '' })

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  'select': [value: string]
}>()

const { t } = useI18n()
const { themeClass } = storeToRefs(useThemeStore())
const popup = ref<{ open: (type?: string) => void, close: () => void }>()

watch(() => props.modelValue, async (visible) => {
  await nextTick()
  if (visible)
    popup.value?.open('bottom')
  else
    popup.value?.close()
}, { immediate: true })

function close() {
  emit('update:modelValue', false)
}

function handleChange(event: { show: boolean }) {
  if (!event.show && props.modelValue)
    close()
}

function select(value: string) {
  emit('select', value)
  close()
}
</script>

<template>
  <uni-popup
    ref="popup"
    type="bottom"
    background-color="transparent"
    :is-mask-click="true"
    mask-background-color="rgba(0, 0, 0, 0.52)"
    :z-index="2100"
    @change="handleChange"
  >
    <view class="picker-sheet" :class="themeClass">
      <view class="picker-handle" />
      <view class="picker-head">
        <text>{{ title }}</text>
        <text @click="close">
          {{ t('common.cancel') }}
        </text>
      </view>
      <view class="picker-options">
        <view v-for="item in options" :key="item.value" class="picker-option" :class="{ active: selected === item.value }" @click="select(item.value)">
          <text>{{ item.label }}</text>
          <view v-if="selected === item.value" class="i-carbon-checkmark h-[26rpx] w-[26rpx]" />
        </view>
      </view>
    </view>
  </uni-popup>
</template>

<style scoped>
.picker-sheet {
  padding: 14rpx 32rpx calc(28rpx + env(safe-area-inset-bottom));
  color: var(--jn-color-text-primary);
  border-top: 1rpx solid var(--jn-color-border);
  border-top-left-radius: var(--jn-radius-card);
  border-top-right-radius: var(--jn-radius-card);
  background: var(--jn-color-surface-solid);
  box-shadow: var(--jn-shadow-card);
  box-sizing: border-box;
}

.picker-handle {
  width: 68rpx;
  height: 6rpx;
  margin: 0 auto 17rpx;
  border-radius: 999rpx;
  background: var(--jn-color-border);
}

.picker-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 68rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.picker-head text:first-child {
  color: var(--jn-color-text-primary);
  font-size: 27rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.picker-head text:last-child {
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;
}

.picker-options {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12rpx;
  padding-top: 24rpx;
}

.picker-option {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5rpx;
  min-height: 70rpx;
  color: var(--jn-color-text-secondary);
  font-size: 24rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-muted);
  box-sizing: border-box;
}

.picker-option.active {
  color: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  font-weight: 600;
}
</style>
