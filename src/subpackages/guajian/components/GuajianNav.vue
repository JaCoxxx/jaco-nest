<script setup lang="ts">
import { useMiniProgramHeader } from '@/composables/useMiniProgramHeader'
import { useGuajianBrowserBrand } from '../utils/useGuajianBrowserBrand'

const props = withDefaults(defineProps<{
  title: string
  rightText?: string
  showBack?: boolean
  customBack?: boolean
  bleed?: number
  contentPadding?: number
  rightWidth?: number
}>(), {
  rightText: '',
  showBack: true,
  customBack: false,
  bleed: 40,
  contentPadding: 40,
  rightWidth: 52,
})

const emit = defineEmits<{ rightClick: [], back: [] }>()
const { isEnglish } = storeToRefs(useLocaleStore())
const { headerStyle } = useMiniProgramHeader()
useGuajianBrowserBrand()

const navStyle = computed(() => ({
  ...headerStyle.value,
  marginLeft: `-${props.bleed ?? 40}rpx`,
  marginRight: `-${props.bleed ?? 40}rpx`,
  paddingLeft: `${props.contentPadding ?? 40}rpx`,
}))

function goBack() {
  if (props.customBack) {
    emit('back')
    return
  }
  if (getCurrentPages().length > 1) {
    uni.navigateBack()
    return
  }
  uni.redirectTo({ url: '/subpackages/guajian/index' })
}
</script>

<template>
  <view class="guajian-nav" :style="navStyle">
    <view class="guajian-nav-back" @click="showBack && goBack()">
      <view v-if="showBack" class="i-carbon-chevron-left h-[40rpx] w-[40rpx]" />
    </view>
    <text class="guajian-nav-title" :class="{ 'is-en': isEnglish }">
      {{ title }}
    </text>
    <view class="guajian-nav-right" :style="{ width: `${rightWidth}rpx` }" @click="emit('rightClick')">
      <slot><text>{{ rightText }}</text></slot>
    </view>
  </view>
</template>

<style scoped>
.guajian-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--jn-color-page-bg);
  border-bottom: 1rpx solid var(--jn-color-divider);
  box-shadow: 0 8rpx 20rpx var(--jn-color-overlay-subtle);
  box-sizing: border-box;
}

.guajian-nav-title {
  position: absolute;
  left: 50%;
  max-width: 56%;
  overflow: hidden;
  color: var(--jn-color-primary);
  font-size: 29rpx;
  font-weight: 600;
  letter-spacing: 6rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
  transform: translateX(-50%);
}

.guajian-nav-title.is-en {
  letter-spacing: 1rpx;
}

.guajian-nav-back,
.guajian-nav-right {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52rpx;
  height: 52rpx;
  color: var(--jn-color-text-secondary);
}

.guajian-nav-right {
  margin-right: 32rpx;
  font-size: 25rpx;
}
</style>
