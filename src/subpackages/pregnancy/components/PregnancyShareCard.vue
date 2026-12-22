<script setup lang="ts">
import type { GestationInfo } from '../utils/calc'
import type { MinimalCanvasContext, PregnancyPosterData, PregnancyPosterStyle } from '../utils/poster'
import type { LocalizedWeeklyGuide } from '../utils/weekly'
import { useI18n } from 'vue-i18n'
import { drawPregnancyPoster } from '../utils/poster'

const props = defineProps<{
  modelValue: boolean
  info: GestationInfo
  weekly: LocalizedWeeklyGuide
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
}>()

const POSTER_W = 750
const POSTER_H = 1020

const { t } = useI18n()
const instance = getCurrentInstance()
const styleKey = ref<PregnancyPosterStyle>('blush')
const posterSrc = ref('')
const rendering = ref(false)

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const percent = computed(() => Math.round(props.info.progress * 100))
const weekLabel = computed(() => t('pregnancy.weekLabel', { week: props.info.weeks, days: props.info.days }))
const trimesterText = computed(() => t(`pregnancy.trimester.t${props.info.trimester}`))
const dueText = computed(() => {
  const n = props.info.daysToDue
  if (n > 0)
    return t('pregnancy.home.daysToDue', { n })
  if (n < 0)
    return t('pregnancy.home.overdue', { n: -n })
  return t('pregnancy.home.today')
})

const shareText = computed(() =>
  t('pregnancy.share.copyTemplate', {
    weekLabel: weekLabel.value,
    dueDate: props.info.dueDate,
    dueText: dueText.value,
    percent: percent.value,
    fruit: props.weekly.fruit,
    milestone: props.weekly.milestone,
  }),
)

function buildPosterData(): PregnancyPosterData {
  return {
    appName: t('pregnancy.appName'),
    trimester: trimesterText.value,
    weekLabel: weekLabel.value,
    dueLine: `${t('pregnancy.home.dueDate')} ${props.info.dueDate} · ${dueText.value}`,
    progressLabel: t('pregnancy.home.progress', { percent: percent.value }),
    daysPassedLabel: t('pregnancy.home.daysPassed', { n: props.info.totalDays }),
    progressRatio: props.info.progress,
    babyTitle: `${t('pregnancy.weekly.babySize')} · ${props.weekly.fruit}`,
    milestone: props.weekly.milestone,
    footer: `${t('pregnancy.appName')} · ${props.info.dueDate}`,
    styleKey: styleKey.value,
  }
}

async function generatePoster() {
  rendering.value = true
  posterSrc.value = ''
  const data = buildPosterData()

  // #ifdef H5
  try {
    const canvas = document.createElement('canvas')
    canvas.width = POSTER_W
    canvas.height = POSTER_H
    const ctx = canvas.getContext('2d')
    if (ctx) {
      drawPregnancyPoster(ctx as unknown as MinimalCanvasContext, POSTER_W, POSTER_H, data)
      posterSrc.value = canvas.toDataURL('image/png')
    }
  }
  catch {
    uni.showToast({ icon: 'none', title: t('pregnancy.share.failedToast') })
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
  query.select('#pregnancy-poster-canvas').fields({ node: true, size: true }, (res: any) => {
    const canvas = res?.node
    if (!canvas) {
      rendering.value = false
      uni.showToast({ icon: 'none', title: t('pregnancy.share.failedToast') })
      return
    }
    canvas.width = POSTER_W
    canvas.height = POSTER_H
    const ctx = canvas.getContext('2d')
    drawPregnancyPoster(ctx as unknown as MinimalCanvasContext, POSTER_W, POSTER_H, data)
    uni.canvasToTempFilePath({
      canvasId: 'pregnancy-poster-canvas',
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
        uni.showToast({ icon: 'none', title: t('pregnancy.share.failedToast') })
      },
    } as any)
  }).exec()
  // #endif
}

watch(
  () => props.modelValue,
  (open) => {
    if (open)
      void generatePoster()
  },
)

function selectStyle(key: PregnancyPosterStyle) {
  if (styleKey.value === key && posterSrc.value)
    return
  styleKey.value = key
  void generatePoster()
}

function previewImage() {
  if (!posterSrc.value)
    return
  uni.previewImage({
    urls: [posterSrc.value],
    current: posterSrc.value,
  })
}

function shareImage() {
  if (!posterSrc.value)
    return
  // #ifdef MP-WEIXIN
  const uniApi = uni as any
  const wxApi = (globalThis as any).wx
  const showShareImageMenu = typeof uniApi?.showShareImageMenu === 'function'
    ? uniApi.showShareImageMenu
    : wxApi?.showShareImageMenu
  if (typeof showShareImageMenu === 'function') {
    showShareImageMenu({
      path: posterSrc.value,
      fail: () => {
        previewImage()
      },
    })
    return
  }
  // #endif
  previewImage()
}

function saveImage() {
  if (!posterSrc.value)
    return
  // #ifdef H5
  try {
    const link = document.createElement('a')
    link.href = posterSrc.value
    link.download = `pregnancy-w${props.info.weeks}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    uni.showToast({ icon: 'none', title: t('pregnancy.share.savedToast') })
  }
  catch {
    uni.showToast({ icon: 'none', title: t('pregnancy.share.failedToast') })
  }
  return
  // #endif

  // #ifndef H5
  uni.saveImageToPhotosAlbum({
    filePath: posterSrc.value,
    success: () => {
      uni.showToast({ icon: 'none', title: t('pregnancy.share.savedToast') })
    },
    fail: () => {
      uni.showToast({ icon: 'none', title: t('pregnancy.share.failedToast') })
    },
  })
  // #endif
}

function copyText() {
  uni.setClipboardData({
    data: shareText.value,
    success: () => {
      uni.showToast({ icon: 'none', title: t('pregnancy.share.copiedToast') })
    },
  })
}
</script>

<template>
  <JnDrawer
    v-model="visible"
    position="bottom"
    height="82vh"
    :title="t('pregnancy.share.title')"
    :z-index="2005"
  >
    <view class="share-sheet">
      <view class="style-row">
        <text
          v-for="key in (['blush', 'mist', 'night'] as const)"
          :key="key"
          class="style-chip"
          :class="{ 'is-active': styleKey === key }"
          @click="selectStyle(key)"
        >
          {{ t(`pregnancy.share.styles.${key}`) }}
        </text>
      </view>

      <!-- 海报图片预览 -->
      <view class="poster-box" @click="previewImage">
        <image
          v-if="posterSrc"
          class="poster-img"
          :src="posterSrc"
          mode="aspectFit"
        />
        <view v-else class="poster-loading">
          <view class="i-carbon-image h-[48rpx] w-[48rpx] opacity-60" />
          <text class="jn-text-tertiary mt-[12rpx] text-[23rpx]">
            {{ rendering ? t('pregnancy.share.generating') : t('pregnancy.share.failedToast') }}
          </text>
        </view>
      </view>

      <text class="jn-text-tertiary mt-[10rpx] block text-center text-[21rpx]">
        {{ t('pregnancy.share.previewHint') }}
      </text>

      <view class="action-row mt-[20rpx]">
        <view class="action-btn action-btn--primary" :class="{ 'is-disabled': !posterSrc }" @click="shareImage">
          {{ t('pregnancy.share.shareImageBtn') }}
        </view>
        <view class="action-btn action-btn--secondary" :class="{ 'is-disabled': !posterSrc }" @click="saveImage">
          {{ t('pregnancy.share.saveImageBtn') }}
        </view>
      </view>

      <text class="copy-link mt-[16rpx] block text-center text-[22rpx]" @click="copyText">
        {{ t('pregnancy.share.copyLink') }}
      </text>

      <!-- #ifndef H5 -->
      <canvas
        id="pregnancy-poster-canvas"
        canvas-id="pregnancy-poster-canvas"
        type="2d"
        class="hidden-canvas"
      />
      <!-- #endif -->
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.share-sheet {
  padding-bottom: 32rpx;
}

.style-row {
  display: flex;
  gap: 12rpx;
  margin-bottom: 18rpx;
}

.style-chip {
  flex: 1;
  padding: 12rpx 0;
  font-size: 23rpx;
  color: var(--jn-color-text-secondary);
  text-align: center;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
  }
}

.poster-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 540rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 24rpx;
}

.poster-img {
  width: 100%;
  height: 100%;
}

.poster-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-tertiary);
}

.action-row {
  display: flex;
  gap: 14rpx;
}

.action-btn {
  flex: 1;
  height: 82rpx;
  font-size: 26rpx;
  font-weight: 600;
  line-height: 82rpx;
  text-align: center;
  border-radius: 999rpx;

  &.is-disabled {
    opacity: 0.45;
  }
}

.action-btn--primary {
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.action-btn--secondary {
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}

.copy-link {
  color: var(--jn-color-text-tertiary);
}

.hidden-canvas {
  position: fixed;
  top: -9999px;
  left: -9999px;
  width: 750px;
  height: 1020px;
  pointer-events: none;
}
</style>
