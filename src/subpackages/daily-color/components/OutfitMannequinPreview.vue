<script setup lang="ts">
import type { GenderMode, MannequinRenderState, MannequinThreeController, OutfitBottomMode, StockingMode } from '../utils/mannequin-three'
import { useI18n } from 'vue-i18n'
import { createMannequinThree } from '../utils/mannequin-three'

const props = defineProps<{
  mainColor: { name: string, hex: string, ratio: number }
  supportColor: { name: string, hex: string, ratio: number }
  accentColor: { name: string, hex: string, ratio: number }
  defaultSkirt?: boolean
}>()

const { t } = useI18n()
const { currentThemeMeta } = storeToRefs(useThemeStore())
const instance = getCurrentInstance()
const canvasId = `outfit-model-3d-${instance?.uid || Date.now()}`
const h5Host = ref<HTMLElement>()
const ready = ref(false)
const loadProgress = ref(10)
let progressTimer: ReturnType<typeof setInterval> | undefined
let controller: MannequinThreeController | null = null
let loopTimer: ReturnType<typeof setInterval> | undefined
let velocityY = 0
let lastDragX = 0

const gender = ref<GenderMode>('female')
const bottomStyle = ref<OutfitBottomMode>(props.defaultSkirt ? 'longSkirt' : 'pants')
const topStyle = ref<'single' | 'layered'>('single')
const stocking = ref<StockingMode>('none')
const swapped = ref(false)

const rotX = ref(6)
const rotY = ref(-16)
const dragging = ref(false)
const autoRotate = ref(true)
const startPoint = ref({ x: 0, y: 0 })
const startRot = ref({ x: 6, y: -16 })

watch(() => props.defaultSkirt, (val) => {
  if (gender.value === 'female')
    bottomStyle.value = val ? 'longSkirt' : 'pants'
})

watch(() => [props.mainColor.hex, props.supportColor.hex, props.accentColor.hex], () => {
  swapped.value = false
})

const bottomOptions = computed<Array<{ value: OutfitBottomMode, label: string }>>(() => {
  if (gender.value === 'male') {
    return [
      { value: 'pants', label: t('dailyColor.mannequin.pants') },
      { value: 'shorts', label: t('dailyColor.mannequin.shorts') },
    ]
  }
  return [
    { value: 'pants', label: t('dailyColor.mannequin.pants') },
    { value: 'shorts', label: t('dailyColor.mannequin.shorts') },
    { value: 'hotpants', label: t('dailyColor.mannequin.hotpants') },
    { value: 'miniSkirt', label: t('dailyColor.mannequin.miniSkirt') },
    { value: 'longSkirt', label: t('dailyColor.mannequin.longSkirt') },
    { value: 'dress', label: t('dailyColor.mannequin.dress') },
  ]
})

const stockingOptions = computed<Array<{ value: StockingMode, label: string }>>(() => [
  { value: 'none', label: t('dailyColor.mannequin.stockingNone') },
  { value: 'black', label: t('dailyColor.mannequin.stockingBlack') },
  { value: 'nude', label: t('dailyColor.mannequin.stockingNude') },
  { value: 'white', label: t('dailyColor.mannequin.stockingWhite') },
  { value: 'gray', label: t('dailyColor.mannequin.stockingGray') },
])

function switchGender(next: GenderMode) {
  gender.value = next
  if (next === 'male') {
    if (bottomStyle.value !== 'pants' && bottomStyle.value !== 'shorts')
      bottomStyle.value = 'pants'
    stocking.value = 'none'
  }
}

const activeTopColor = computed(() => swapped.value ? props.supportColor : props.mainColor)
const activeBottomColor = computed(() => swapped.value ? props.mainColor : props.supportColor)
const activeAccentColor = computed(() => props.accentColor)
const isDress = computed(() => bottomStyle.value === 'dress')
const showStockingControls = computed(() => gender.value === 'female' && bottomStyle.value !== 'pants')

const renderState = computed<MannequinRenderState>(() => ({
  gender: gender.value,
  bottomStyle: bottomStyle.value,
  topStyle: topStyle.value,
  stocking: stocking.value,
  topHex: activeTopColor.value.hex,
  bottomHex: activeBottomColor.value.hex,
  accentHex: activeAccentColor.value.hex,
  isDark: currentThemeMeta.value.isDark,
}))

function drawFrame() {
  controller?.render(rotX.value, rotY.value)
}

function rebuildAndDraw() {
  if (!controller)
    return
  controller.updateModel(renderState.value)
  drawFrame()
}

function stopLoop() {
  if (loopTimer) {
    clearInterval(loopTimer)
    loopTimer = undefined
  }
}

function startLoop() {
  stopLoop()
  loopTimer = setInterval(() => {
    if (!controller || dragging.value)
      return
    if (Math.abs(velocityY) > 0.08) {
      rotY.value = (rotY.value + velocityY) % 360
      velocityY *= 0.91
      drawFrame()
    }
    else if (autoRotate.value) {
      velocityY = 0
      rotY.value = (rotY.value + 0.65) % 360
      drawFrame()
    }
  }, 32)
}

function resetView() {
  velocityY = 0
  rotX.value = 6
  rotY.value = -16
  autoRotate.value = true
  drawFrame()
  startLoop()
}

function readPoint(event: any) {
  return event.touches?.[0] || event.changedTouches?.[0] || event
}

function beginDrag(point: any) {
  autoRotate.value = false
  velocityY = 0
  dragging.value = true
  lastDragX = point.clientX
  startPoint.value = { x: point.clientX, y: point.clientY }
  startRot.value = { x: rotX.value, y: rotY.value }
}

function moveDrag(point: any) {
  if (!dragging.value)
    return
  velocityY = Math.max(-12, Math.min(12, (point.clientX - lastDragX) * 0.6))
  lastDragX = point.clientX
  rotY.value = startRot.value.y + (point.clientX - startPoint.value.x) * 0.78
  rotX.value = Math.max(-22, Math.min(24, startRot.value.x + (point.clientY - startPoint.value.y) * 0.35))
  drawFrame()
}

function endDrag() {
  dragging.value = false
}

function onTouchStart(event: any) {
  const pt = readPoint(event)
  if (pt)
    beginDrag(pt)
}

function onTouchMove(event: any) {
  const pt = readPoint(event)
  if (pt)
    moveDrag(pt)
}

function startLoadingProgress() {
  stopLoadingProgress()
  loadProgress.value = 14
  progressTimer = setInterval(() => {
    if (loadProgress.value < 88)
      loadProgress.value += Math.max(2, Math.round((90 - loadProgress.value) * 0.22))
  }, 90)
}

function stopLoadingProgress() {
  if (progressTimer) {
    clearInterval(progressTimer)
    progressTimer = undefined
  }
}

function finishLoading() {
  stopLoadingProgress()
  loadProgress.value = 100
  ready.value = true
}

async function initWebGL() {
  startLoadingProgress()
  // #ifdef H5
  const host = (h5Host.value as any)?.$el || h5Host.value
  if (host && typeof host.appendChild === 'function') {
    const webCanvas: any = document.createElement('canvas')
    webCanvas.style.display = 'block'
    webCanvas.style.width = '100%'
    webCanvas.style.height = '100%'
    host.innerHTML = ''
    host.appendChild(webCanvas)
    controller = await createMannequinThree(webCanvas, host.clientWidth || 180, host.clientHeight || 290)
    rebuildAndDraw()
    finishLoading()
    startLoop()
  }
  // #endif
  // #ifndef H5
  const query: any = uni.createSelectorQuery()
  if (instance?.proxy)
    query.in(instance.proxy)
  query.select(`#${canvasId}`).fields({ node: true, size: true }, async (res: any) => {
    if (!res?.node)
      return
    controller = await createMannequinThree(res.node, res.width || 180, res.height || 290)
    rebuildAndDraw()
    finishLoading()
    startLoop()
  }).exec()
  // #endif
}

onMounted(() => {
  nextTick(() => {
    setTimeout(initWebGL, 40)
  })
})

onBeforeUnmount(() => {
  stopLoadingProgress()
  stopLoop()
  controller?.dispose()
  controller = null
})

watch(renderState, () => {
  rebuildAndDraw()
})
</script>

<template>
  <view class="mannequin-card">
    <!-- 顶行：标题 + 男女切换 + 调换主辅色 -->
    <view class="mannequin-head">
      <text class="mannequin-title">
        {{ t('dailyColor.mannequin.title') }}
      </text>
      <view class="mannequin-controls">
        <view class="gender-switch">
          <text :class="{ active: gender === 'female' }" @click="switchGender('female')">
            {{ t('dailyColor.mannequin.female') }}
          </text>
          <text :class="{ active: gender === 'male' }" @click="switchGender('male')">
            {{ t('dailyColor.mannequin.male') }}
          </text>
        </view>
        <view
          class="mannequin-pill"
          :class="{ active: swapped }"
          @click="swapped = !swapped"
        >
          <text>{{ t('dailyColor.mannequin.swapColors') }}</text>
        </view>
      </view>
    </view>

    <!-- 第二行：款式切换 -->
    <view class="mannequin-style-row">
      <view
        class="mannequin-pill"
        :class="{ active: topStyle === 'layered' }"
        @click="topStyle = topStyle === 'single' ? 'layered' : 'single'"
      >
        <text>{{ topStyle === 'layered' ? t('dailyColor.mannequin.layeredTop') : t('dailyColor.mannequin.singleTop') }}</text>
      </view>
      <view class="style-divider" />
      <view
        v-for="opt in bottomOptions"
        :key="opt.value"
        class="mannequin-pill"
        :class="{ active: bottomStyle === opt.value }"
        @click="bottomStyle = opt.value"
      >
        <text>{{ opt.label }}</text>
      </view>
    </view>

    <!-- 第三行：女款露腿款式显示丝袜选项 -->
    <view v-if="showStockingControls" class="mannequin-style-row">
      <text class="stocking-label">
        {{ t('dailyColor.mannequin.stockingsLabel') }}
      </text>
      <view
        v-for="opt in stockingOptions"
        :key="opt.value"
        class="mannequin-pill"
        :class="{ active: stocking === opt.value }"
        @click="stocking = opt.value"
      >
        <text>{{ opt.label }}</text>
      </view>
    </view>

    <!-- 3D WebGL 试衣舞台 -->
    <view class="mannequin-stage">
      <view
        class="canvas-wrap"
        @touchstart="onTouchStart"
        @touchmove.stop.prevent="onTouchMove"
        @touchend="endDrag"
        @mousedown="beginDrag"
        @mousemove="moveDrag"
        @mouseup="endDrag"
        @mouseleave="endDrag"
      >
        <!-- #ifdef H5 -->
        <view ref="h5Host" class="model-canvas" :class="{ 'is-ready': ready }" />
        <!-- #endif -->
        <!-- #ifndef H5 -->
        <canvas :id="canvasId" type="webgl" class="model-canvas" :class="{ 'is-ready': ready }" />
        <!-- #endif -->
        <view v-if="!ready" class="model-loading">
          <JnRingProgress :progress="loadProgress" :size="96" :stroke-width="7" />
        </view>
        <view class="drag-bar">
          <text class="drag-hint">
            {{ t('dailyColor.mannequin.dragHint') }}
          </text>
          <text class="reset-btn" @click.stop="resetView">
            {{ t('dailyColor.mannequin.resetView') }}
          </text>
        </view>
      </view>

      <!-- 右侧色卡说明 -->
      <view class="mannequin-legend">
        <view class="legend-card">
          <view class="legend-swatch" :style="{ backgroundColor: activeTopColor.hex }">
            <view class="fabric-shade" />
          </view>
          <view class="min-w-0 flex-1">
            <text class="legend-part">
              {{ isDress ? t('dailyColor.mannequin.dressLabel') : t('dailyColor.mannequin.mainLabel') }}
            </text>
            <text class="legend-color">
              {{ activeTopColor.name }}
            </text>
          </view>
        </view>

        <view class="legend-card">
          <view class="legend-swatch" :style="{ backgroundColor: activeBottomColor.hex }">
            <view class="fabric-shade" />
          </view>
          <view class="min-w-0 flex-1">
            <text class="legend-part">
              {{ isDress ? t('dailyColor.mannequin.coatLabel') : t('dailyColor.mannequin.supportLabel') }}
            </text>
            <text class="legend-color">
              {{ activeBottomColor.name }}
            </text>
          </view>
        </view>

        <view class="legend-card">
          <view class="legend-swatch" :style="{ backgroundColor: activeAccentColor.hex }">
            <view class="fabric-shade" />
          </view>
          <view class="min-w-0 flex-1">
            <text class="legend-part">
              {{ t('dailyColor.mannequin.accentLabel') }}
            </text>
            <text class="legend-color">
              {{ activeAccentColor.name }}
            </text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.mannequin-card {
  margin-top: 22rpx;
  padding: 20rpx;
  border: 1rpx solid var(--jn-color-divider);
  border-radius: 16rpx;
  background: var(--jn-color-surface-muted);
}

.mannequin-head {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  align-items: center;
  justify-content: space-between;
}

.mannequin-title {
  color: var(--jn-color-primary);
  font-size: 21rpx;
  font-weight: 600;
  letter-spacing: 1rpx;
}

.mannequin-controls {
  display: flex;
  gap: 10rpx;
  align-items: center;
}

.gender-switch {
  display: inline-flex;
  padding: 3rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  border-radius: 999rpx;
}

.gender-switch text {
  padding: 4rpx 14rpx;
  color: var(--jn-color-text-secondary);
  font-size: 19rpx;
  border-radius: 999rpx;
}

.gender-switch text.active {
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  font-weight: 600;
}

.mannequin-style-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
  align-items: center;
  margin-top: 12rpx;
}

.stocking-label {
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
  margin-right: 4rpx;
}

.style-divider {
  width: 1rpx;
  height: 22rpx;
  background: var(--jn-color-border);
}

.mannequin-pill {
  padding: 6rpx 14rpx;
  color: var(--jn-color-text-secondary);
  font-size: 19rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  border-radius: 999rpx;
}

.mannequin-pill.active {
  color: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  font-weight: 600;
}

.mannequin-stage {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-top: 18rpx;
  padding: 14rpx 18rpx 16rpx 10rpx;
  overflow: hidden;
  border: 1rpx solid var(--jn-color-divider);
  border-radius: 20rpx;
  background: var(--jn-color-surface);
}

.canvas-wrap {
  position: relative;
  width: 320rpx;
  height: 520rpx;
  flex-shrink: 0;
}

.model-canvas {
  display: block;
  width: 100%;
  height: 484rpx;
  opacity: 0;
  transition: opacity 260ms ease;
}

.model-canvas.is-ready {
  opacity: 1;
}

.model-loading {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 36rpx;
  left: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.drag-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4rpx 10rpx 0;
}

.drag-hint {
  color: var(--jn-color-text-tertiary);
  font-size: 17rpx;
}

.reset-btn {
  color: var(--jn-color-primary);
  font-size: 18rpx;
  font-weight: 600;
}

.mannequin-legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.legend-card {
  display: flex;
  gap: 14rpx;
  align-items: center;
  padding: 12rpx 14rpx;
  border: 1rpx solid var(--jn-color-divider);
  border-radius: 12rpx;
  background: var(--jn-color-surface-muted);
}

.legend-swatch {
  position: relative;
  width: 38rpx;
  height: 38rpx;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 10rpx;
  border: 1rpx solid var(--jn-color-overlay-light);
  transition: background-color 280ms ease;
}

.fabric-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, rgba(255, 255, 255, 0.24) 0%, transparent 45%, rgba(0, 0, 0, 0.16) 100%);
  pointer-events: none;
}

.legend-part {
  display: block;
  color: var(--jn-color-text-tertiary);
  font-size: 18rpx;
}

.legend-color {
  display: block;
  margin-top: 2rpx;
  color: var(--jn-color-text-primary);
  font-size: 23rpx;
  font-weight: 600;
}
</style>
