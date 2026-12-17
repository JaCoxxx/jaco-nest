<script setup lang="ts">
import type { Texture } from 'three'
import { loadGuajianCoinAssets } from '@/utils/guajian-coin'
import { loadThreeRuntime } from '@/utils/three-runtime'
import {
  applyAncientCoinTextures,
  createAncientCoinMaterials,
  createAncientCoinMeshGroup,
} from '../utils/coin-geometry'

const props = withDefaults(defineProps<{
  face?: 'front' | 'back'
  interactive?: boolean
  height?: number
  distance?: number
  spinning?: boolean
  spinTilt?: number
}>(), {
  face: 'front',
  interactive: true,
  height: 630,
  distance: 3.1,
  spinning: false,
  spinTilt: 38,
})

const instance = getCurrentInstance()
const canvasId = `coin-model-${instance?.uid || Date.now()}`
const ready = ref(false)
const loadProgress = ref(8)
const rotationX = ref(0)
const rotationY = ref(props.face === 'back' ? 180 : 0)
const startPoint = ref({ x: 0, y: 0 })
const startRotation = ref({ x: 0, y: 0 })
const mouseDragging = ref(false)
const h5Host = ref<HTMLElement>()

let spinTimer: ReturnType<typeof setInterval> | undefined
let idleTimer: ReturnType<typeof setInterval> | undefined
let initTimer: ReturnType<typeof setTimeout> | undefined
let disposed = false

interface ThreeViewerHandle {
  syncRotation: () => void
  dispose: () => void
}

const viewer = shallowRef<ThreeViewerHandle>()
const canvasStyle = computed(() => ({ height: `${props.height}rpx` }))

watch(() => props.face, reset)
watch(() => props.spinning, (spinning) => {
  if (spinning)
    startSpin()
  else
    stopSpin()
})

onMounted(() => {
  disposed = false
  initTimer = setTimeout(initStage, 35)
})

onBeforeUnmount(() => {
  disposed = true
  if (initTimer) {
    clearTimeout(initTimer)
    initTimer = undefined
  }
  stopSpin()
  stopIdle()
  viewer.value?.dispose()
  viewer.value = undefined
  // #ifdef H5
  const host = (h5Host.value as any)?.$el || h5Host.value
  if (host && typeof host.innerHTML === 'string')
    host.innerHTML = ''
  // #endif
})

function reset() {
  rotationX.value = 0
  rotationY.value = props.face === 'back' ? 180 : 0
  viewer.value?.syncRotation()
}

function readTouch(event: any) {
  return event.touches?.[0] || event.changedTouches?.[0]
}

function beginRotate(point: any) {
  startPoint.value = { x: point.clientX, y: point.clientY }
  startRotation.value = { x: rotationX.value, y: rotationY.value }
}

function updateRotate(point: any) {
  rotationY.value = startRotation.value.y + (point.clientX - startPoint.value.x) * 0.55
  rotationX.value = startRotation.value.x + (point.clientY - startPoint.value.y) * 0.42
  viewer.value?.syncRotation()
}

function touchStart(event: any) {
  if (!props.interactive)
    return
  const touch = readTouch(event)
  if (touch)
    beginRotate(touch)
}

function touchMove(event: any) {
  if (!props.interactive)
    return
  const touch = readTouch(event)
  if (touch)
    updateRotate(touch)
}

function mouseDown(event: MouseEvent) {
  if (!props.interactive)
    return
  mouseDragging.value = true
  beginRotate(event)
}

function mouseMove(event: MouseEvent) {
  if (mouseDragging.value)
    updateRotate(event)
}

function mouseEnd() {
  mouseDragging.value = false
}

function stopSpin() {
  if (spinTimer) {
    clearInterval(spinTimer)
    spinTimer = undefined
  }
}

function stopIdle() {
  if (idleTimer) {
    clearInterval(idleTimer)
    idleTimer = undefined
  }
}

function startSpin() {
  if (!viewer.value || spinTimer)
    return
  const startedAt = Date.now()
  const initialY = rotationY.value
  const finalY = props.face === 'back' ? 180 : 0
  const duration = 1500
  spinTimer = setInterval(() => {
    const progress = Math.min((Date.now() - startedAt) / duration, 1)
    const eased = 1 - (1 - progress) ** 3
    rotationY.value = initialY + (720 + finalY - initialY) * eased
    rotationX.value = Math.sin(progress * Math.PI * 3) * props.spinTilt
    viewer.value?.syncRotation()
    if (progress === 1) {
      stopSpin()
      rotationX.value = 0
      rotationY.value = finalY
      viewer.value?.syncRotation()
    }
  }, 16)
}

function initStage() {
  loadProgress.value = 16
  // #ifdef H5
  const host = (h5Host.value as any)?.$el || h5Host.value
  if (host && typeof host.appendChild === 'function') {
    const webCanvas: any = document.createElement('canvas')
    webCanvas.style.display = 'block'
    webCanvas.style.width = '100%'
    webCanvas.style.height = '100%'
    host.innerHTML = ''
    host.appendChild(webCanvas)
    mountThree(webCanvas, host.clientWidth || 320, host.clientHeight || 315)
  }
  // #endif
  // #ifndef H5
  const query: any = uni.createSelectorQuery()
  if (instance?.proxy)
    query.in(instance.proxy)
  query.select(`#${canvasId}`).fields({ node: true, size: true }, (result: any) => {
    const canvas = result?.node
    if (!canvas)
      return
    const width = result.width || uni.getWindowInfo().windowWidth
    mountThree(canvas, width, result.height || width * 0.84)
  }).exec()
  // #endif
}

async function mountThree(canvas: any, width: number, height: number) {
  let runtime
  let coinAssets
  try {
    loadProgress.value = 24
    ;[runtime, coinAssets] = await Promise.all([
      loadThreeRuntime(),
      loadGuajianCoinAssets(),
    ])
  }
  catch {
    return
  }
  if (disposed)
    return

  loadProgress.value = 48

  const {
    THREE,
    createCrossPlatformWebGLRenderer,
    loadCrossPlatformTexture,
  } = runtime

  const renderer = createCrossPlatformWebGLRenderer(canvas, width, height, {
    alpha: true,
    antialias: true,
    exposure: 1.02,
  })
  if (!renderer || disposed)
    return

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, width / Math.max(1, height), 0.1, 30)
  camera.position.set(0, 0, props.distance * 1.12)
  camera.lookAt(0, 0, 0)

  // 古器展馆侧向掠射布光：压低平铺环境光，突出外郭、方形内郭与浮雕文字的明暗层次
  const hemiLight = new THREE.HemisphereLight(0xFFF0D4, 0x3A2B1C, 0.72)
  const keyLight = new THREE.DirectionalLight(0xFFEAC2, 2.45)
  keyLight.position.set(3.2, 3.0, 2.6)
  const fillLight = new THREE.DirectionalLight(0xB8C8E0, 0.5)
  fillLight.position.set(-3.2, 1.0, 2.0)
  const rimLight = new THREE.DirectionalLight(0xF5C27A, 1.45)
  rimLight.position.set(-0.6, -2.4, -3.2)
  const shimmerLight = new THREE.PointLight(0xFFDCA0, 0.95, 11)
  shimmerLight.position.set(1.5, 1.5, 2.4)
  scene.add(hemiLight, keyLight, fillLight, rimLight, shimmerLight)

  const coinMaterials = createAncientCoinMaterials(THREE)
  const coinModel = createAncientCoinMeshGroup(THREE, coinMaterials, {
    radius: 0.82,
    halfHole: 0.201,
    depth: 0.082,
    bevel: 0.02,
    curveSegments: 64,
    faceUvScale: 0.47,
  })
  const coinGroup = coinModel.group
  scene.add(coinGroup)

  const renderFrame = () => {
    if (disposed)
      return
    coinGroup.rotation.x = rotationX.value * Math.PI / 180
    coinGroup.rotation.y = rotationY.value * Math.PI / 180
    renderer.render(scene, camera)
  }

  let loadedTextures: Texture[] = []
  let shimmerPhase = 0

  const dispose = () => {
    stopIdle()
    coinModel.geometries.forEach(geo => geo.dispose())
    coinMaterials.all.forEach(mat => mat.dispose())
    loadedTextures.forEach(tex => tex.dispose())
    loadedTextures = []
    renderer.dispose()
  }

  viewer.value = { syncRotation: renderFrame, dispose }
  loadProgress.value = 60

  let texDone = 0
  function trackTex<T>(p: Promise<T>) {
    return p.then((val) => {
      texDone += 1
      loadProgress.value = 60 + Math.round((texDone / 3) * 36)
      return val
    })
  }

  const [frontTex, backTex, edgeTex] = await Promise.all([
    trackTex(loadCrossPlatformTexture(canvas, coinAssets.front)),
    trackTex(loadCrossPlatformTexture(canvas, coinAssets.back)),
    trackTex(loadCrossPlatformTexture(canvas, coinAssets.edge)),
  ])

  if (disposed) {
    ;[frontTex, backTex, edgeTex].forEach(tex => tex?.dispose())
    dispose()
    return
  }

  loadedTextures = [frontTex, backTex, edgeTex].filter((t): t is Texture => Boolean(t))
  applyAncientCoinTextures(coinMaterials, frontTex, backTex, edgeTex, 0.042)

  renderFrame()
  loadProgress.value = 100
  ready.value = true

  if (props.spinning)
    startSpin()

  // 微光缓慢游弋，轻拂外郭与浮雕边缘
  stopIdle()
  idleTimer = setInterval(() => {
    if (disposed || spinTimer)
      return
    shimmerPhase += 0.04
    shimmerLight.position.x = Math.sin(shimmerPhase) * 2.0
    shimmerLight.position.y = 1.1 + Math.cos(shimmerPhase * 0.7) * 0.8
    renderFrame()
  }, 55)
}

defineExpose({ reset })
</script>

<template>
  <view
    class="coin-model-viewer"
    @touchstart="touchStart"
    @touchmove.stop.prevent="touchMove"
    @mousedown="mouseDown"
    @mousemove="mouseMove"
    @mouseup="mouseEnd"
    @mouseleave="mouseEnd"
  >
    <!-- #ifdef H5 -->
    <view ref="h5Host" class="coin-model-h5-host" :class="{ 'is-ready': ready }" :style="canvasStyle" />
    <!-- #endif -->
    <!-- #ifndef H5 -->
    <canvas :id="canvasId" type="webgl" class="coin-model-canvas" :class="{ 'is-ready': ready }" :style="canvasStyle" />
    <!-- #endif -->
    <view v-if="!ready" class="coin-model-loading">
      <JnRingProgress :progress="loadProgress" :size="116" :stroke-width="8" />
    </view>
  </view>
</template>

<style scoped>
.coin-model-viewer {
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 100%;
}

.coin-model-canvas,
.coin-model-h5-host {
  width: 100%;
  opacity: 0;
  transition: opacity 280ms ease;
}

.coin-model-canvas.is-ready,
.coin-model-h5-host.is-ready {
  opacity: 1;
}

.coin-model-h5-host :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}

.coin-model-loading {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
</style>
