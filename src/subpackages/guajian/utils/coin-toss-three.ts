import type {
  Group,
  Mesh,
  MeshBasicMaterial,
  Texture,
} from 'three'
import { loadThreeRuntime } from '@/utils/three-runtime'
import {
  applyAncientCoinTextures,
  createAncientCoinMaterials,
  createAncientCoinMeshGroup,
  DEFAULT_COIN_BEVEL,
  DEFAULT_COIN_DEPTH,
  DEFAULT_COIN_RADIUS,
} from './coin-geometry'

export type CoinFaceType = 'front' | 'back'

export interface CoinTossStageOptions {
  frontSrc: string
  backSrc: string
  edgeSrc: string
  isDark?: boolean
  onImpact?: () => void
  onProgress?: (percent: number) => void
  onReady?: () => void
}

export interface CoinTossThreeController {
  setTheme: (isDark: boolean) => void
  setFaces: (faces: [CoinFaceType, CoinFaceType, CoinFaceType]) => void
  toss: (faces: [CoinFaceType, CoinFaceType, CoinFaceType], onComplete?: () => void) => void
  dispose: () => void
}

interface CoinRuntime {
  group: Group
  shadow: Mesh
  shadowMat: MeshBasicMaterial
  // 静止/起止位置
  restX: number
  restZ: number
  startX: number
  startZ: number
  targetX: number
  targetZ: number
  // 旋转目标与动画参数
  targetFace: CoinFaceType
  spinTurnsX: number
  spinTurnsZ: number
  yawStart: number
  yawTarget: number
  peakHeight: number
  phaseOffset: number
}

const COIN_RADIUS = DEFAULT_COIN_RADIUS
const COIN_HALF_THICK = DEFAULT_COIN_DEPTH * 0.5 + DEFAULT_COIN_BEVEL

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2
}

export async function createCoinTossThree(
  canvas: any,
  width: number,
  height: number,
  options: CoinTossStageOptions,
): Promise<CoinTossThreeController | null> {
  options.onProgress?.(12)
  const {
    THREE,
    createCrossPlatformWebGLRenderer,
    loadCrossPlatformTexture,
  } = await loadThreeRuntime()
  options.onProgress?.(42)
  const {
    CircleGeometry,
    Color,
    DirectionalLight,
    Group: ThreeGroup,
    HemisphereLight,
    Mesh: ThreeMesh,
    MeshBasicMaterial: ThreeMeshBasicMaterial,
    PerspectiveCamera,
    PointLight,
    Scene,
  } = THREE

  const createdRenderer = createCrossPlatformWebGLRenderer(canvas, width, height, {
    alpha: true,
    antialias: true,
    exposure: 1.02,
  })
  if (!createdRenderer)
    return null
  const renderer = createdRenderer

  const scene = new Scene()
  const camera = new PerspectiveCamera(34, width / Math.max(1, height), 0.1, 30)
  camera.position.set(0, 4.35, 3.25)
  camera.lookAt(0, 0.1, 0.05)

  const hemiLight = new HemisphereLight(0xFFF0D4, 0x3D2E1E, options.isDark ? 0.82 : 0.72)
  const keyLight = new DirectionalLight(0xFFEAC2, 2.35)
  keyLight.position.set(3.2, 4.2, 2.6)

  const fillLight = new DirectionalLight(0xB8C8E0, 0.52)
  fillLight.position.set(-3.0, 2.4, 2.0)

  const rimLight = new DirectionalLight(0xF5C27A, 1.35)
  rimLight.position.set(-0.4, 2.6, -3.4)

  const shimmerLight = new PointLight(0xFFDCA0, 0.95, 11)
  shimmerLight.position.set(1.2, 2.4, 1.5)

  scene.add(hemiLight, keyLight, fillLight, rimLight, shimmerLight)

  const coinMaterials = createAncientCoinMaterials(THREE)
  const baseCoinModel = createAncientCoinMeshGroup(THREE, coinMaterials)
  const coinGeometries = baseCoinModel.geometries
  const shadowGeo = new CircleGeometry(COIN_RADIUS * 1.06, 36)

  const baseSlots: Array<[number, number]> = [
    [-1.08, 0.08],
    [0, -0.14],
    [1.08, 0.08],
  ]

  const coins: CoinRuntime[] = baseSlots.map(([x, z], idx) => {
    const group = new ThreeGroup()
    coinGeometries.forEach((geo) => {
      group.add(new ThreeMesh(geo, coinMaterials.all))
    })
    group.position.set(x, COIN_HALF_THICK, z)
    group.rotation.set(-Math.PI / 2, 0, (idx - 1) * 0.16)
    scene.add(group)

    const shadowMat = new ThreeMeshBasicMaterial({
      color: new Color('#1A140E'),
      transparent: true,
      opacity: options.isDark ? 0.38 : 0.2,
      depthWrite: false,
    })
    const shadow = new ThreeMesh(shadowGeo, shadowMat)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(x, 0.002, z)
    scene.add(shadow)

    return {
      group,
      shadow,
      shadowMat,
      restX: x,
      restZ: z,
      startX: x,
      startZ: z,
      targetX: x,
      targetZ: z,
      targetFace: 'front',
      spinTurnsX: 4,
      spinTurnsZ: 1,
      yawStart: (idx - 1) * 0.16,
      yawTarget: (idx - 1) * 0.16,
      peakHeight: 1.8,
      phaseOffset: idx * 0.04,
    }
  })

  let loadedTextures: Texture[] = []
  let disposed = false
  let animTimer: ReturnType<typeof setInterval> | undefined
  let idleTimer: ReturnType<typeof setInterval> | undefined
  let isTossing = false
  let isDarkTheme = Boolean(options.isDark)
  let idleTick = 0

  function updateShadow(coin: CoinRuntime, heightAboveGround: number) {
    const h = Math.max(0, heightAboveGround)
    const scale = 1 + h * 0.26
    coin.shadow.position.set(coin.group.position.x, 0.002, coin.group.position.z)
    coin.shadow.scale.set(scale, scale, 1)
    const baseOpacity = isDarkTheme ? 0.42 : 0.22
    coin.shadowMat.opacity = Math.max(0.04, baseOpacity / (1 + h * 1.15))
  }

  function renderFrame() {
    if (disposed)
      return
    renderer.render(scene, camera)
  }

  function stopAnim() {
    if (animTimer) {
      clearInterval(animTimer)
      animTimer = undefined
    }
  }

  function stopIdle() {
    if (idleTimer) {
      clearInterval(idleTimer)
      idleTimer = undefined
    }
  }

  function startIdleShimmer() {
    stopIdle()
    idleTimer = setInterval(() => {
      if (disposed || isTossing)
        return
      idleTick += 0.055
      shimmerLight.position.x = Math.sin(idleTick) * 1.65
      shimmerLight.position.z = 1.35 + Math.cos(idleTick * 0.7) * 0.75
      renderFrame()
    }, 45)
  }

  options.onProgress?.(58)
  let texDone = 0
  const trackTex = <T>(p: Promise<T>) => p.then((val) => {
    texDone += 1
    options.onProgress?.(58 + Math.round((texDone / 3) * 38))
    return val
  })

  // 异步加载古铜钱正/反/边贴图并绑定 bumpMap 浮雕法线
  Promise.all([
    trackTex(loadCrossPlatformTexture(canvas, options.frontSrc)),
    trackTex(loadCrossPlatformTexture(canvas, options.backSrc)),
    trackTex(loadCrossPlatformTexture(canvas, options.edgeSrc)),
  ]).then(([frontTex, backTex, edgeTex]) => {
    if (disposed) {
      ;[frontTex, backTex, edgeTex].forEach(t => t?.dispose())
      return
    }
    loadedTextures = [frontTex, backTex, edgeTex].filter(Boolean) as Texture[]
    applyAncientCoinTextures(coinMaterials, frontTex, backTex, edgeTex, 0.028)
    renderFrame()
    options.onProgress?.(100)
    options.onReady?.()
  })

  renderFrame()
  startIdleShimmer()

  function setTheme(isDark: boolean) {
    isDarkTheme = isDark
    hemiLight.intensity = isDark ? 0.85 : 0.72
    coins.forEach(c => updateShadow(c, c.group.position.y - COIN_HALF_THICK))
    renderFrame()
  }

  function setFaces(faces: [CoinFaceType, CoinFaceType, CoinFaceType]) {
    if (disposed || isTossing)
      return
    coins.forEach((coin, i) => {
      const face = faces[i] || 'front'
      coin.targetFace = face
      coin.group.position.set(coin.restX, COIN_HALF_THICK, coin.restZ)
      coin.group.rotation.set(face === 'front' ? -Math.PI / 2 : Math.PI / 2, 0, coin.yawTarget)
      updateShadow(coin, 0)
    })
    renderFrame()
  }

  function toss(faces: [CoinFaceType, CoinFaceType, CoinFaceType], onComplete?: () => void) {
    if (disposed)
      return
    stopAnim()
    isTossing = true

    // 为三枚铜钱分配互不重叠的随机安全落点与差异化抛飞轨迹
    const landingZones: Array<[number, number]> = [
      [-1.12 + (Math.random() - 0.5) * 0.24, 0.08 + (Math.random() - 0.5) * 0.34],
      [(Math.random() - 0.5) * 0.28, -0.18 + (Math.random() - 0.5) * 0.28],
      [1.12 + (Math.random() - 0.5) * 0.24, 0.08 + (Math.random() - 0.5) * 0.34],
    ]

    coins.forEach((coin, i) => {
      coin.startX = coin.group.position.x
      coin.startZ = coin.group.position.z
      coin.targetX = landingZones[i][0]
      coin.targetZ = landingZones[i][1]
      coin.restX = coin.targetX
      coin.restZ = coin.targetZ
      coin.targetFace = faces[i] || 'front'
      coin.spinTurnsX = 4 + Math.floor(Math.random() * 2) // 4~5 整圈翻转
      coin.spinTurnsZ = (i === 1 ? -1 : 1) * (0.45 + Math.random() * 0.35)
      coin.yawStart = coin.group.rotation.z
      coin.yawTarget = (Math.random() - 0.5) * 0.65
      coin.peakHeight = 1.75 + Math.random() * 0.42
      coin.phaseOffset = i * 0.035
    })

    const totalMs = 2350
    const gatherEnd = 0.16
    const flightEnd = 0.62
    const bounceEnd = 0.88
    const startedAt = Date.now()
    let impactTriggered = false

    animTimer = setInterval(() => {
      if (disposed) {
        stopAnim()
        return
      }
      const rawT = Math.min(1, (Date.now() - startedAt) / totalMs)

      if (rawT >= flightEnd && !impactTriggered) {
        impactTriggered = true
        options.onImpact?.()
      }

      coins.forEach((coin, idx) => {
        const finalRotX = coin.targetFace === 'front' ? -Math.PI / 2 : Math.PI / 2
        const t = Math.max(0, Math.min(1, (rawT - coin.phaseOffset) / (1 - coin.phaseOffset)))

        if (t < gatherEnd) {
          // 阶段 1：聚拢合掌蓄力
          const p = easeInOutQuad(t / gatherEnd)
          const gx = (idx - 1) * 0.08
          const gz = 0.22
          const x = coin.startX + (gx - coin.startX) * p
          const z = coin.startZ + (gz - coin.startZ) * p
          const y = COIN_HALF_THICK + idx * 0.055 * p + Math.sin(p * Math.PI) * 0.08
          coin.group.position.set(x, y, z)
          coin.group.rotation.set(
            -Math.PI / 2 + Math.sin(p * Math.PI * 2) * 0.12,
            0,
            coin.yawStart,
          )
          updateShadow(coin, y - COIN_HALF_THICK)
        }
        else if (t < flightEnd) {
          // 阶段 2：3D 抛物线腾空与高速翻滚
          const p = (t - gatherEnd) / (flightEnd - gatherEnd)
          const gx = (idx - 1) * 0.08
          const gz = 0.22
          const x = gx + (coin.targetX - gx) * easeOutCubic(p)
          const z = gz + (coin.targetZ - gz) * easeOutCubic(p)
          // 抛物线高度 4 * p * (1 - p)
          const arc = 4 * p * (1 - p)
          const y = COIN_HALF_THICK + arc * coin.peakHeight
          coin.group.position.set(x, y, z)

          const spinX = -Math.PI / 2 + (finalRotX + Math.PI / 2 + coin.spinTurnsX * Math.PI * 2) * p
          const wobbleY = Math.sin(p * Math.PI * 2) * coin.spinTurnsZ
          const yaw = coin.yawStart + (coin.yawTarget - coin.yawStart) * p
          coin.group.rotation.set(spinX, wobbleY, yaw)
          updateShadow(coin, y - COIN_HALF_THICK)
        }
        else if (t < bounceEnd) {
          // 阶段 3：3 次衰减弹性弹跳
          const p = (t - flightEnd) / (bounceEnd - flightEnd)
          let bounceH = 0
          if (p < 0.52) {
            const bp = p / 0.52
            bounceH = Math.sin(bp * Math.PI) * 0.36
          }
          else if (p < 0.82) {
            const bp = (p - 0.52) / 0.3
            bounceH = Math.sin(bp * Math.PI) * 0.14
          }
          else {
            const bp = (p - 0.82) / 0.18
            bounceH = Math.sin(bp * Math.PI) * 0.045
          }
          const drift = 1 - p
          const y = COIN_HALF_THICK + bounceH
          coin.group.position.set(
            coin.targetX + Math.sin(p * Math.PI * 2) * 0.025 * drift,
            y,
            coin.targetZ + Math.cos(p * Math.PI * 2) * 0.02 * drift,
          )
          // 落地后绕最终面衰减倾斜晃动
          const tiltAmp = 0.34 * ((1 - p) ** 1.4)
          coin.group.rotation.set(
            finalRotX + Math.sin(p * Math.PI * 4) * tiltAmp,
            Math.cos(p * Math.PI * 4) * tiltAmp * 0.7,
            coin.yawTarget,
          )
          updateShadow(coin, bounceH)
        }
        else {
          // 阶段 4：案面轻微进动滚停
          const p = (t - bounceEnd) / (1 - bounceEnd)
          const damp = (1 - p) ** 2
          const rock = Math.sin(p * Math.PI * 3.5) * 0.08 * damp
          coin.group.position.set(coin.targetX, COIN_HALF_THICK + Math.abs(rock) * 0.12, coin.targetZ)
          coin.group.rotation.set(finalRotX + rock, rock * 0.6, coin.yawTarget)
          updateShadow(coin, 0)
        }
      })

      shimmerLight.position.x = Math.sin(rawT * Math.PI * 3) * 1.8
      renderFrame()

      if (rawT >= 1) {
        stopAnim()
        isTossing = false
        coins.forEach((coin) => {
          const finalRotX = coin.targetFace === 'front' ? -Math.PI / 2 : Math.PI / 2
          coin.group.position.set(coin.targetX, COIN_HALF_THICK, coin.targetZ)
          coin.group.rotation.set(finalRotX, 0, coin.yawTarget)
          updateShadow(coin, 0)
        })
        renderFrame()
        onComplete?.()
      }
    }, 16)
  }

  function dispose() {
    if (disposed)
      return
    disposed = true
    stopAnim()
    stopIdle()
    coinGeometries.forEach(g => g.dispose())
    shadowGeo.dispose()
    coinMaterials.all.forEach(m => m.dispose())
    coins.forEach(c => c.shadowMat.dispose())
    loadedTextures.forEach(t => t.dispose())
    loadedTextures = []
    renderer.dispose()
  }

  return {
    setTheme,
    setFaces,
    toss,
    dispose,
  }
}
