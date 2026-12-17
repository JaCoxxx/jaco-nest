<script setup lang="ts">
import type { CoinFaceType, CoinTossThreeController } from '../utils/coin-toss-three'
import { loadGuajianCoinAssets } from '@/utils/guajian-coin'
import { createCoinTossThree } from '../utils/coin-toss-three'

const props = withDefaults(defineProps<{
  isDark?: boolean
}>(), {
  isDark: false,
})

const instance = getCurrentInstance()
const canvasId = `guajian-coin-toss-${instance?.uid || Date.now()}`
const h5Host = ref<HTMLElement>()
const ready = ref(false)
const loadProgress = ref(8)
let controller: CoinTossThreeController | null = null
let initTimer: ReturnType<typeof setTimeout> | undefined
let pendingToss: { faces: [CoinFaceType, CoinFaceType, CoinFaceType], onComplete?: () => void } | null = null

watch(() => props.isDark, (dark) => {
  controller?.setTheme(dark)
})

async function mountThree(canvas: any, width: number, height: number) {
  loadProgress.value = 15
  const coinAssets = await loadGuajianCoinAssets()
  controller = await createCoinTossThree(canvas, width, height, {
    frontSrc: coinAssets.front,
    backSrc: coinAssets.back,
    edgeSrc: coinAssets.edge,
    isDark: props.isDark,
    onImpact: () => {
      uni.vibrateShort?.({ type: 'medium' })
    },
    onProgress: (percent) => {
      loadProgress.value = Math.max(loadProgress.value, percent)
    },
    onReady: () => {
      loadProgress.value = 100
      ready.value = true
    },
  })
  if (pendingToss && controller) {
    const task = pendingToss
    pendingToss = null
    controller.toss(task.faces, task.onComplete)
  }
}

function initStage() {
  // #ifdef H5
  const host = (h5Host.value as any)?.$el || h5Host.value
  if (host && typeof host.appendChild === 'function') {
    const webCanvas: any = document.createElement('canvas')
    webCanvas.style.display = 'block'
    webCanvas.style.width = '100%'
    webCanvas.style.height = '100%'
    host.innerHTML = ''
    host.appendChild(webCanvas)
    mountThree(webCanvas, host.clientWidth || 320, host.clientHeight || 180)
  }
  // #endif
  // #ifndef H5
  const query: any = uni.createSelectorQuery()
  if (instance?.proxy)
    query.in(instance.proxy)
  query.select(`#${canvasId}`).fields({ node: true, size: true }, (res: any) => {
    if (!res?.node)
      return
    mountThree(res.node, res.width || 320, res.height || 180)
  }).exec()
  // #endif
}

function toss(faces: [CoinFaceType, CoinFaceType, CoinFaceType], onComplete?: () => void) {
  if (!controller) {
    pendingToss = { faces, onComplete }
    return
  }
  controller.toss(faces, onComplete)
}

function setFaces(faces: [CoinFaceType, CoinFaceType, CoinFaceType]) {
  controller?.setFaces(faces)
}

onMounted(() => {
  nextTick(() => {
    initTimer = setTimeout(initStage, 35)
  })
})

onBeforeUnmount(() => {
  if (initTimer) {
    clearTimeout(initTimer)
    initTimer = undefined
  }
  pendingToss = null
  controller?.dispose()
  controller = null
})

defineExpose({
  toss,
  setFaces,
})
</script>

<template>
  <view class="coin-toss-stage-3d">
    <!-- #ifdef H5 -->
    <view ref="h5Host" class="coin-toss-canvas" :class="{ 'is-ready': ready }" />
    <!-- #endif -->
    <!-- #ifndef H5 -->
    <canvas :id="canvasId" type="webgl" class="coin-toss-canvas" :class="{ 'is-ready': ready }" />
    <!-- #endif -->
    <view v-if="!ready" class="coin-toss-loading">
      <JnRingProgress :progress="loadProgress" :size="96" :stroke-width="7" />
    </view>
  </view>
</template>

<style scoped>
.coin-toss-stage-3d {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
}

.coin-toss-canvas {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 260ms ease;
}

.coin-toss-canvas.is-ready {
  opacity: 1;
}

.coin-toss-loading {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
</style>
