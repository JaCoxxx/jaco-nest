<script setup lang="ts">
import type { DivinationRecord } from '../utils/divination'
import { copy, formatCopy } from '../copy'
import { formatDate } from '../utils/divination'

const props = defineProps<{ record: DivinationRecord, summary: string, visible: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { currentThemeMeta } = storeToRefs(useThemeStore())
const posterPath = ref('')
const posterError = ref('')
const posterCanvasId = 'guajian-share-poster'
const componentInstance = getCurrentInstance()?.proxy

watch(() => props.visible, (visible) => {
  if (visible) {
    posterPath.value = ''
    posterError.value = ''
    nextTick(drawPoster)
  }
})

function getPosterColors() {
  const { bgColor, isDark } = currentThemeMeta.value
  if (isDark) {
    return {
      bg: bgColor,
      border: '#876735',
      divider: '#5f4a28',
      accent: '#e5bd67',
      accentSoft: '#c9a967',
      textPrimary: '#f1e6d2',
      textSecondary: '#c4b6a2',
      textMuted: '#8d806d',
    }
  }
  return {
    bg: bgColor,
    border: '#b89f74',
    divider: '#d6c7ae',
    accent: '#9a6f28',
    accentSoft: '#7c5d2a',
    textPrimary: '#24201a',
    textSecondary: '#544b3e',
    textMuted: '#7d7263',
  }
}

function drawWrappedText(ctx: ReturnType<typeof uni.createCanvasContext>, value: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) {
  let line = ''
  let row = 0
  for (const char of value) {
    const next = `${line}${char}`
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, y + row * lineHeight)
      row += 1
      if (row >= maxLines)
        return
      line = char
    }
    else {
      line = next
    }
  }
  if (line && row < maxLines)
    ctx.fillText(line, x, y + row * lineHeight)
}

function drawHexagram(ctx: ReturnType<typeof uni.createCanvasContext>, accent: string) {
  ctx.setFillStyle(accent)
  props.record.lines.slice().reverse().forEach((line, index) => {
    const y = 298 + index * 24
    if (line === 7 || line === 9) {
      ctx.fillRect(272, y, 206, 10)
    }
    else {
      ctx.fillRect(272, y, 91, 10)
      ctx.fillRect(387, y, 91, 10)
    }
  })
}

function drawPoster() {
  const palette = getPosterColors()
  const ctx = uni.createCanvasContext(posterCanvasId, componentInstance)
  ctx.setFillStyle(palette.bg)
  ctx.fillRect(0, 0, 750, 1120)
  ctx.setStrokeStyle(palette.border)
  ctx.setLineWidth(2)
  ctx.strokeRect(32, 32, 686, 1056)
  ctx.setFillStyle(palette.accent)
  ctx.setFontSize(24)
  ctx.setTextAlign('center')
  ctx.fillText(copy.poster.brand, 375, 92)
  ctx.setFillStyle(palette.textMuted)
  ctx.setFontSize(18)
  ctx.fillText(formatDate(props.record.createdAt), 375, 128)
  ctx.setStrokeStyle(palette.divider)
  ctx.setLineWidth(1)
  ctx.beginPath()
  ctx.moveTo(110, 165)
  ctx.lineTo(640, 165)
  ctx.stroke()
  drawHexagram(ctx, palette.accent)
  ctx.setFillStyle(palette.textPrimary)
  ctx.setFontSize(44)
  ctx.fillText(props.record.hexagram.name, 375, 502)
  ctx.setFillStyle(palette.accentSoft)
  ctx.setFontSize(20)
  ctx.fillText(props.record.hexagram.keywords.join(' · '), 375, 540)
  ctx.setFillStyle(palette.textMuted)
  ctx.setTextAlign('left')
  ctx.setFontSize(19)
  ctx.fillText(formatCopy(copy.poster.question, { category: props.record.category }), 90, 628)
  ctx.setFillStyle(palette.textPrimary)
  ctx.setFontSize(28)
  drawWrappedText(ctx, props.record.question, 90, 678, 570, 42, 2)
  ctx.setStrokeStyle(palette.divider)
  ctx.beginPath()
  ctx.moveTo(90, 790)
  ctx.lineTo(660, 790)
  ctx.stroke()
  ctx.setFillStyle(palette.textSecondary)
  ctx.setFontSize(20)
  drawWrappedText(ctx, props.summary, 90, 844, 570, 32, 4)
  ctx.setFillStyle(palette.textMuted)
  ctx.setFontSize(17)
  ctx.setTextAlign('center')
  ctx.fillText(copy.poster.disclaimer, 375, 1030)
  ctx.draw(false, () => {
    uni.canvasToTempFilePath({
      canvasId: posterCanvasId,
      width: 750,
      height: 1120,
      destWidth: 1125,
      destHeight: 1680,
      success: ({ tempFilePath }) => { posterPath.value = tempFilePath },
      fail: () => { posterError.value = copy.poster.generateFailed },
    }, componentInstance)
  })
}

function savePoster() {
  if (!posterPath.value) {
    uni.showToast({ icon: 'none', title: copy.poster.generating })
    return
  }
  // #ifdef MP-WEIXIN
  uni.saveImageToPhotosAlbum({
    filePath: posterPath.value,
    success: () => uni.showToast({ icon: 'success', title: copy.poster.saved }),
    fail: () => uni.showToast({ icon: 'none', title: copy.poster.authorize }),
  })
  // #endif
  // #ifndef MP-WEIXIN
  uni.showToast({ icon: 'none', title: copy.poster.saveUnsupported })
  // #endif
}

function sharePoster() {
  if (!posterPath.value) {
    uni.showToast({ icon: 'none', title: copy.poster.generating })
    return
  }
  // #ifdef MP-WEIXIN
  const wechat = globalThis as typeof globalThis & { wx?: { showShareImageMenu?: (options: { path: string, fail?: () => void }) => void } }
  if (wechat.wx?.showShareImageMenu) {
    wechat.wx.showShareImageMenu({ path: posterPath.value, fail: () => uni.showToast({ icon: 'none', title: copy.poster.shareUnavailable }) })
    return
  }
  uni.showToast({ icon: 'none', title: copy.poster.wechatUnsupported })
  // #endif
  // #ifndef MP-WEIXIN
  uni.showToast({ icon: 'none', title: copy.poster.saveFirst })
  // #endif
}
</script>

<template>
  <view v-if="visible" class="poster-mask" @click="emit('close')">
    <view class="poster-panel" @click.stop>
      <view class="poster-close" @click="emit('close')">
        <view class="i-carbon-close h-[32rpx] w-[32rpx]" />
      </view>
      <view class="poster-preview">
        <image v-if="posterPath" :src="posterPath" mode="widthFix" />
        <view v-else class="poster-loading">
          <view :class="posterError ? 'i-carbon-warning' : 'i-carbon-renew'" class="poster-loading-icon h-[44rpx] w-[44rpx]" /><text>{{ posterError || copy.poster.loading }}</text>
        </view>
      </view>
      <view class="poster-actions">
        <view class="poster-share" @click="sharePoster">
          <view class="i-carbon-send h-[30rpx] w-[30rpx]" /><text>{{ copy.poster.share }}</text>
        </view>
        <view class="poster-save" @click="savePoster">
          <view class="i-carbon-download h-[30rpx] w-[30rpx]" /><text>{{ copy.poster.save }}</text>
        </view>
      </view>
    </view>
  </view>
  <canvas :canvas-id="posterCanvasId" class="poster-canvas" />
</template>

<style scoped>
.poster-mask {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32rpx 28rpx calc(32rpx + env(safe-area-inset-bottom));
  background: var(--jn-color-overlay-heavy);
  box-sizing: border-box;
}

.poster-panel {
  position: relative;
  width: 100%;
  max-width: 620rpx;
  padding: 26rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-solid);
  box-shadow: var(--jn-shadow-card);
  box-sizing: border-box;
}

.poster-close {
  position: absolute;
  z-index: 1;
  top: -62rpx;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48rpx;
  height: 48rpx;
  color: var(--jn-color-text-primary);
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-solid);
}

.poster-preview {
  min-height: 720rpx;
  overflow: hidden;
  background: var(--jn-color-page-bg);
}

.poster-preview image {
  display: block;
  width: 100%;
}

.poster-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 720rpx;
  gap: 20rpx;
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
}

.poster-loading-icon {
  color: var(--jn-color-primary);
}

.poster-actions {
  display: flex;
  gap: 16rpx;
  margin-top: 24rpx;
}

.poster-share,
.poster-save {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  padding: 22rpx;
  color: var(--jn-color-text-inverse);
  font-size: 22rpx;
  font-weight: 600;
  letter-spacing: 1rpx;
  background: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
}

.poster-save {
  flex: 0 0 190rpx;
}

.poster-canvas {
  position: fixed;
  left: -2000px;
  top: 0;
  width: 750px;
  height: 1120px;
  opacity: 0;
  pointer-events: none;
}
</style>
