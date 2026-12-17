<script setup lang="ts">
import type { HowToCookSharePayload } from '../utils/share'
import { useI18n } from 'vue-i18n'
import RecipeCoverImage from './RecipeCoverImage.vue'

const props = defineProps<{
  modelValue: boolean
  payload: HowToCookSharePayload
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
}>()

const { t } = useI18n()
const safeBottom = ref(0)

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const isTwoColGrid = computed(() => {
  let twoCol = false
  // #ifdef MP-WEIXIN
  twoCol = !props.payload.ingredientsText
  // #endif
  return twoCol
})

function close() {
  visible.value = false
}

function copyShareText() {
  uni.setClipboardData({
    data: props.payload.copyText,
    success: () => {
      close()
      uni.showToast({ icon: 'none', title: t('howtocook.share.copiedText') })
    },
  })
}

function copyIngredients() {
  if (!props.payload.ingredientsText)
    return
  uni.setClipboardData({
    data: props.payload.ingredientsText,
    success: () => {
      close()
      uni.showToast({ icon: 'none', title: t('common.copied') })
    },
  })
}

function resolveCurrentLink(): string {
  // #ifdef H5
  if (typeof window !== 'undefined' && window.location?.href)
    return window.location.href
  // #endif
  return props.payload.path
}

function copyLink() {
  uni.setClipboardData({
    data: resolveCurrentLink(),
    success: () => {
      close()
      uni.showToast({ icon: 'none', title: t('howtocook.share.copiedLink') })
    },
  })
}

async function triggerSystemShare() {
  // #ifdef H5
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: props.payload.title,
        text: props.payload.subtitle || props.payload.title,
        url: resolveCurrentLink(),
      })
      close()
      return
    }
    catch {
      // 用户取消或环境受限时回退复制链接
    }
  }
  // #endif
  copyLink()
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
  <JnDrawer
    v-model="visible"
    position="bottom"
    :title="t('howtocook.share.sheetTitle')"
    height="64vh"
    :z-index="2006"
  >
    <view class="share-sheet" :style="{ paddingBottom: `${safeBottom}px` }">
      <!-- 分享内容预览卡 -->
      <view class="share-preview">
        <view v-if="payload.imageUrl" class="share-preview__thumb">
          <RecipeCoverImage :src="payload.imageUrl" radius="16rpx" :compact="true" />
        </view>
        <view class="min-w-0 flex-1">
          <text class="jn-text-primary block truncate text-[28rpx] font-bold">
            {{ payload.title }}
          </text>
          <text v-if="payload.subtitle" class="jn-text-secondary share-preview__sub mt-[8rpx] block text-[22rpx] leading-[1.5]">
            {{ payload.subtitle }}
          </text>
        </view>
      </view>

      <!-- 分享动作网格 -->
      <view class="share-grid mt-[24rpx]" :class="{ 'share-grid--two': isTwoColGrid }">
        <!-- #ifdef MP-WEIXIN -->
        <button class="share-action share-action--button" open-type="share" @click="close">
          <view class="share-action__icon share-action__icon--primary">
            <view class="i-carbon-share h-[36rpx] w-[36rpx]" />
          </view>
          <text class="jn-text-primary text-[22rpx] font-semibold">
            {{ t('howtocook.share.wechatFriend') }}
          </text>
        </button>
        <!-- #endif -->

        <!-- #ifndef MP-WEIXIN -->
        <view class="share-action" @click="triggerSystemShare">
          <view class="share-action__icon share-action__icon--primary">
            <view class="i-carbon-share h-[36rpx] w-[36rpx]" />
          </view>
          <text class="jn-text-primary text-[22rpx] font-semibold">
            {{ t('howtocook.share.systemShare') }}
          </text>
        </view>
        <!-- #endif -->

        <view class="share-action" @click="copyShareText">
          <view class="share-action__icon">
            <view class="i-carbon-document h-[36rpx] w-[36rpx]" />
          </view>
          <text class="jn-text-primary text-[22rpx] font-semibold">
            {{ payload.kind === 'tip' ? t('howtocook.share.copyTipText') : t('howtocook.share.copyText') }}
          </text>
        </view>

        <view v-if="payload.ingredientsText" class="share-action" @click="copyIngredients">
          <view class="share-action__icon">
            <view class="i-carbon-list-checked h-[36rpx] w-[36rpx]" />
          </view>
          <text class="jn-text-primary text-[22rpx] font-semibold">
            {{ t('howtocook.share.copyIngredients') }}
          </text>
        </view>

        <!-- #ifndef MP-WEIXIN -->
        <view class="share-action" @click="copyLink">
          <view class="share-action__icon">
            <view class="i-carbon-link h-[36rpx] w-[36rpx]" />
          </view>
          <text class="jn-text-primary text-[22rpx] font-semibold">
            {{ t('howtocook.share.copyLink') }}
          </text>
        </view>
        <!-- #endif -->
      </view>

      <!-- #ifdef MP-WEIXIN -->
      <text class="jn-text-tertiary mt-[20rpx] block text-center text-[20rpx]">
        {{ t('howtocook.share.timelineHint') }}
      </text>
      <!-- #endif -->
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.share-sheet {
  display: flex;
  flex-direction: column;
}

.share-preview {
  display: flex;
  gap: 18rpx;
  align-items: center;
  padding: 20rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.share-preview__thumb {
  flex-shrink: 0;
  width: 108rpx;
  height: 108rpx;
}

.share-preview__sub {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.share-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
}

.share-grid--two {
  grid-template-columns: repeat(2, 1fr);
}

.share-action {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  align-items: center;
  justify-content: center;
  padding: 22rpx 12rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);

  &:active {
    opacity: 0.85;
  }
}

.share-action--button {
  margin: 0;
  line-height: normal;

  &::after {
    border: 0;
  }
}

.share-action__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76rpx;
  height: 76rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.share-action__icon--primary {
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}
</style>
