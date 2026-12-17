<script setup lang="ts">
import type { HeaderAction, HeaderBackMode, HeaderTitleAlign } from '@/types/header'

const props = withDefaults(defineProps<{
  title?: string
  titleAlign?: HeaderTitleAlign
  backMode?: HeaderBackMode
  isListPage?: boolean
  homePath?: string
  actions?: HeaderAction[]
}>(), {
  title: '',
  titleAlign: 'center',
  backMode: 'auto',
  isListPage: false,
  homePath: '/pages/index',
  actions: () => [],
})

const {
  statusBarHeight,
  navBarHeight,
  capsuleRightInset,
  leftType,
  actionList,
  onBack,
  onHome,
} = useAppHeader(props)

const navBarStyle = computed(() => ({
  height: `${navBarHeight.value}px`,
  paddingLeft: '8px',
  paddingRight: `${capsuleRightInset.value > 0 ? capsuleRightInset.value : 8}px`,
}))

// 标题相对于整块屏幕居中时，两侧使用对称留白，既保证绝对居中又不与返回键或微信胶囊重叠。
const titleCenterStyle = computed(() => {
  if (props.titleAlign !== 'center')
    return undefined
  const sideInset = Math.max(capsuleRightInset.value, 56)
  return {
    paddingLeft: `${sideInset}px`,
    paddingRight: `${sideInset}px`,
  }
})

const actionPopup = ref<{ open: (type?: string) => void, close: () => void }>()
const actionPopupBottom = ref(0)
const actionMaskBackgroundColor = computed(() => {
  // #ifdef MP-WEIXIN
  return 'rgba(0, 0, 0, 0.62)'
  // #endif
  // #ifndef MP-WEIXIN
  return 'var(--jn-color-overlay)'
  // #endif
})

onMounted(() => {
  actionPopupBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
})

function openActions() {
  actionPopup.value?.open('bottom')
}

function runAction(action: HeaderAction) {
  actionPopup.value?.close()
  action.onClick?.()
}
</script>

<template>
  <view
    class="jn-bg-solid jn-border sticky top-0 z-[1000] border-b border-b-1"
    :style="{ paddingTop: `${statusBarHeight}px` }"
  >
    <view class="relative flex items-center" :style="navBarStyle">
      <view class="relative z-[2] min-w-[88rpx] flex items-center">
        <view
          v-if="leftType === 'back'"
          class="header-icon-trigger rounded-[12rpx] px-[12rpx] py-[8rpx] active:opacity-60"
          @click="onBack"
        >
          <view class="i-carbon-arrow-left header-nav-icon jn-text-primary" />
        </view>
        <view
          v-else-if="leftType === 'home'"
          class="header-icon-trigger rounded-[12rpx] px-[12rpx] py-[8rpx] active:opacity-60"
          @click="onHome"
        >
          <view class="i-carbon-home header-nav-icon jn-text-primary" />
        </view>
      </view>

      <view
        v-if="titleAlign === 'center'"
        class="header-title-center"
        :style="titleCenterStyle"
      >
        <text class="jn-text-primary block truncate text-[32rpx] font-bold">
          {{ title }}
        </text>
      </view>
      <view
        v-else
        class="min-w-0 flex-1"
        :class="{
          'text-left': titleAlign === 'left',
          'text-right': titleAlign === 'right',
        }"
      >
        <text class="jn-text-primary block truncate text-[32rpx] font-bold">
          {{ title }}
        </text>
      </view>

      <view v-if="titleAlign === 'center'" class="flex-1" />

      <view class="relative z-[2] min-w-[88rpx] flex items-center justify-end">
        <view
          v-if="actionList.length"
          class="header-icon-trigger rounded-[12rpx] px-[12rpx] py-[8rpx] active:opacity-60"
          @click="openActions"
        >
          <view class="i-carbon-overflow-menu-horizontal header-menu-icon jn-text-primary" />
        </view>
      </view>
    </view>

    <uni-popup
      ref="actionPopup"
      class="jn-overlay-popup"
      type="bottom"
      background-color="transparent"
      :mask-background-color="actionMaskBackgroundColor"
      :z-index="2001"
      :safe-area="false"
    >
      <view class="jn-card action-popup" :style="{ paddingBottom: `${actionPopupBottom}px` }">
        <view
          v-for="action in actionList"
          :key="action.text"
          class="action-popup__item"
          @click="runAction(action)"
        >
          <text class="jn-text-primary text-[30rpx]">
            {{ action.text }}
          </text>
        </view>
      </view>
    </uni-popup>
  </view>
</template>

<style lang="scss" scoped>
.header-icon-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-title-center {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  pointer-events: none;
  box-sizing: border-box;
}

.header-nav-icon {
  width: 32rpx;
  height: 32rpx;
}

.header-menu-icon {
  width: 32rpx;
  height: 32rpx;
}

.action-popup {
  overflow: hidden;
  border-bottom: 0;
  border-radius: var(--jn-radius-card) var(--jn-radius-card) 0 0;
}

.action-popup__item {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 96rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }
}
</style>
