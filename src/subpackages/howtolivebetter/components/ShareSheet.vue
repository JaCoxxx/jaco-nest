<script setup lang="ts">
import type { MinimalCanvasContext, PosterStyleKey } from '../utils/poster'
import type { BookSharePayload } from '../utils/share'
import { useI18n } from 'vue-i18n'
import { drawSharePoster } from '../utils/poster'

const props = defineProps<{
  modelValue: boolean
  payload: BookSharePayload
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
}>()

const POSTER_W = 750
const POSTER_H = 1040

const { t } = useI18n()
const instance = getCurrentInstance()
const safeBottom = ref(0)
const posterMode = ref(false)
const posterStyle = ref<PosterStyleKey>('book')
const posterSrc = ref('')
const rendering = ref(false)

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const styleOptions = computed<Array<{ key: PosterStyleKey, label: string }>>(() => [
  { key: 'book', label: t('howtolivebetter.share.styleBook') },
  { key: 'minimal', label: t('howtolivebetter.share.styleMinimal') },
  { key: 'dark', label: t('howtolivebetter.share.styleDark') },
])

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      posterMode.value = false
      posterSrc.value = ''
    }
  },
)

onMounted(() => {
  try {
    safeBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
})

function close() {
  visible.value = false
}

function buildPosterData() {
  const cleanTitle = props.payload.title.replace(/^「|」$/g, '').trim()
  const rawBody = props.payload.subtitle?.trim() || ''
  const isQuote = props.payload.title.startsWith('「')
  const appTitle = t('howtolivebetter.appTitle')
  const sourceName = t('howtolivebetter.share.sourceName')
  return {
    eyebrow: `${appTitle} · HOW TO LIVE BETTER`,
    title: isQuote ? cleanTitle : cleanTitle.split('|')[0].trim(),
    body: isQuote ? '' : rawBody,
    footer: `${isQuote && rawBody ? `${rawBody}\n` : ''}${appTitle}小程序 · 数据源：${sourceName}`,
    stampText: t('howtolivebetter.share.posterStamp'),
    styleKey: posterStyle.value,
  }
}

async function generatePoster() {
  rendering.value = true
  const data = buildPosterData()

  // #ifdef H5
  try {
    const canvas = document.createElement('canvas')
    canvas.width = POSTER_W
    canvas.height = POSTER_H
    const ctx = canvas.getContext('2d')
    if (ctx) {
      drawSharePoster(ctx as unknown as MinimalCanvasContext, POSTER_W, POSTER_H, data)
      posterSrc.value = canvas.toDataURL('image/png')
    }
  }
  catch {
    uni.showToast({ icon: 'none', title: t('howtolivebetter.share.posterFailed') })
  }
  finally {
    rendering.value = false
  }
  return
  // #endif

  // #ifndef H5
  await nextTick()
  const query = uni.createSelectorQuery()
  const proxy = instance?.proxy
  if (proxy)
    query.in(proxy)
  query.select('#htlb-poster-canvas').fields({ node: true, size: true }, (res: any) => {
    const canvas = res?.node
    if (!canvas) {
      rendering.value = false
      uni.showToast({ icon: 'none', title: t('howtolivebetter.share.posterFailed') })
      return
    }
    canvas.width = POSTER_W
    canvas.height = POSTER_H
    const ctx = canvas.getContext('2d')
    drawSharePoster(ctx as unknown as MinimalCanvasContext, POSTER_W, POSTER_H, data)
    uni.canvasToTempFilePath({
      canvasId: 'htlb-poster-canvas',
      canvas,
      width: POSTER_W,
      height: POSTER_H,
      destWidth: POSTER_W,
      destHeight: POSTER_H,
      fileType: 'png',
      success: (fileRes: { tempFilePath: string }) => {
        posterSrc.value = fileRes.tempFilePath
        rendering.value = false
      },
      fail: () => {
        rendering.value = false
        uni.showToast({ icon: 'none', title: t('howtolivebetter.share.posterFailed') })
      },
    } as any)
  }).exec()
  // #endif
}

function openPosterMode() {
  posterMode.value = true
  generatePoster()
}

function selectPosterStyle(key: PosterStyleKey) {
  if (posterStyle.value === key && posterSrc.value)
    return
  posterStyle.value = key
  generatePoster()
}

function previewPosterImage() {
  if (!posterSrc.value)
    return
  uni.previewImage({
    urls: [posterSrc.value],
    current: posterSrc.value,
  })
}

function savePosterImage() {
  if (!posterSrc.value)
    return

  // #ifdef H5
  try {
    const link = document.createElement('a')
    link.href = posterSrc.value
    link.download = `howtolivebetter-${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    uni.showToast({ icon: 'none', title: t('howtolivebetter.share.posterSaved') })
  }
  catch {
    previewPosterImage()
  }
  return
  // #endif

  // #ifndef H5
  uni.saveImageToPhotosAlbum({
    filePath: posterSrc.value,
    success: () => {
      uni.showToast({ icon: 'none', title: t('howtolivebetter.share.posterSaved') })
    },
    fail: () => {
      previewPosterImage()
    },
  })
  // #endif
}

function copyShareText() {
  uni.setClipboardData({
    data: props.payload.copyText,
    success: () => {
      close()
      uni.showToast({ icon: 'none', title: t('howtolivebetter.share.copiedText') })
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
      uni.showToast({ icon: 'none', title: t('howtolivebetter.share.copiedLink') })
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
      // 用户取消或浏览器不支持时回退复制链接
    }
  }
  // #endif
  copyLink()
}
</script>

<template>
  <JnDrawer
    v-model="visible"
    position="bottom"
    :title="posterMode ? t('howtolivebetter.share.posterTitle') : t('howtolivebetter.share.sheetTitle')"
    :height="posterMode ? '82vh' : '58vh'"
    :z-index="2006"
  >
    <view class="share-sheet" :style="{ paddingBottom: `${safeBottom}px` }">
      <!-- 朋友圈文本图片模式 -->
      <template v-if="posterMode">
        <!-- 风格切换栏 -->
        <view class="style-tabs">
          <text
            v-for="opt in styleOptions"
            :key="opt.key"
            class="style-tab"
            :class="{ 'is-active': posterStyle === opt.key }"
            @click="selectPosterStyle(opt.key)"
          >
            {{ opt.label }}
          </text>
          <text class="style-back jn-text-tertiary" @click="posterMode = false">
            ← {{ t('common.back') }}
          </text>
        </view>

        <!-- 海报预览区 -->
        <view class="poster-stage" @click="previewPosterImage">
          <image
            v-if="posterSrc"
            class="poster-img"
            :src="posterSrc"
            mode="aspectFit"
          />
          <text v-else class="jn-text-tertiary text-[23rpx]">
            {{ t('howtolivebetter.share.posterGenerating') }}
          </text>
        </view>
        <text class="jn-text-tertiary mt-[10rpx] block text-center text-[20rpx]">
          {{ t('howtolivebetter.share.posterHint') }}
        </text>

        <view class="poster-actions mt-[18rpx]">
          <view class="share-btn share-btn--primary" @click="savePosterImage">
            <view class="i-carbon-download h-[28rpx] w-[28rpx]" />
            <text>{{ t('howtolivebetter.share.savePoster') }}</text>
          </view>
          <view class="share-btn share-btn--secondary" @click="previewPosterImage">
            <view class="i-carbon-zoom-in h-[28rpx] w-[28rpx]" />
            <text>{{ t('howtolivebetter.share.previewPoster') }}</text>
          </view>
        </view>
      </template>

      <!-- 默认分享面板 -->
      <template v-else>
        <view class="share-preview">
          <text class="jn-text-primary block text-[28rpx] font-bold leading-[1.4]">
            {{ payload.title }}
          </text>
          <text v-if="payload.subtitle" class="share-preview__sub jn-text-secondary mt-[10rpx] block text-[23rpx] leading-[1.6]">
            {{ payload.subtitle }}
          </text>
        </view>

        <view class="share-actions mt-[26rpx]">
          <!-- #ifdef MP-WEIXIN -->
          <button class="share-btn share-btn--primary" open-type="share" @click="close">
            <view class="i-carbon-logo-wechat h-[30rpx] w-[30rpx]" />
            <text>{{ t('howtolivebetter.share.sendWechat') }}</text>
          </button>
          <!-- #endif -->

          <view class="share-btn share-btn--primary" @click="openPosterMode">
            <view class="i-carbon-image h-[28rpx] w-[28rpx]" />
            <text>{{ t('howtolivebetter.share.makePoster') }}</text>
          </view>

          <view v-if="!payload.linkOnly" class="share-btn share-btn--secondary" @click="copyShareText">
            <view class="i-carbon-copy h-[28rpx] w-[28rpx]" />
            <text>{{ t('howtolivebetter.share.copyText') }}</text>
          </view>

          <view class="share-btn share-btn--secondary" @click="triggerSystemShare">
            <view class="i-carbon-link h-[28rpx] w-[28rpx]" />
            <text>{{ t('howtolivebetter.share.copyLink') }}</text>
          </view>
        </view>
      </template>

      <!-- 小程序离屏 2D 画布 -->
      <!-- #ifndef H5 -->
      <canvas
        id="htlb-poster-canvas"
        type="2d"
        class="offscreen-canvas"
        :style="{ width: `${POSTER_W}px`, height: `${POSTER_H}px` }"
      />
      <!-- #endif -->
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.share-sheet {
  padding-bottom: 24rpx;
}

.share-preview {
  padding: 20rpx 22rpx;
  background: var(--jn-color-surface-muted);
  border-left: 4rpx solid var(--jn-color-primary);
  border-radius: 0 12rpx 12rpx 0;
}

.share-preview__sub {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.share-actions {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.share-btn {
  display: flex;
  gap: 12rpx;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 82rpx;
  margin: 0;
  padding: 0 24rpx;
  font-size: 25rpx;
  font-weight: 600;
  border-radius: var(--jn-radius-control);
  box-sizing: border-box;

  &::after {
    border: 0;
  }

  &:active {
    opacity: 0.85;
  }
}

.share-btn--primary {
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
}

.share-btn--secondary {
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
}

.style-tabs {
  display: flex;
  gap: 24rpx;
  align-items: baseline;
  padding-bottom: 16rpx;
  margin-bottom: 16rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.style-tab {
  padding-bottom: 4rpx;
  font-size: 24rpx;
  color: var(--jn-color-text-tertiary);
  border-bottom: 3rpx solid transparent;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-primary);
    border-bottom-color: var(--jn-color-primary);
  }
}

.style-back {
  margin-left: auto;
  font-size: 22rpx;
}

.poster-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 54vh;
  background: var(--jn-color-surface-muted);
  border-radius: 12rpx;
  overflow: hidden;
}

.poster-img {
  width: 100%;
  height: 100%;
}

.poster-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14rpx;
}

.offscreen-canvas {
  position: fixed;
  top: -9999px;
  left: -9999px;
  pointer-events: none;
  opacity: 0;
}
</style>
