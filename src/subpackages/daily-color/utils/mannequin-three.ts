import type {
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from 'three'
import type { SharedThreeRuntime } from '@/subpackages/shared-three/runtime'
import { loadThreeRuntime } from '@/utils/three-runtime'
import { MANNEQUIN_FEMALE_GLB_BASE64, MANNEQUIN_MALE_GLB_BASE64 } from '../assets/mannequin-models'

export type GenderMode = 'female' | 'male'
export type OutfitBottomMode = 'pants' | 'shorts' | 'hotpants' | 'miniSkirt' | 'longSkirt' | 'dress'
export type StockingMode = 'none' | 'black' | 'nude' | 'white' | 'gray'

export interface MannequinRenderState {
  gender: GenderMode
  bottomStyle: OutfitBottomMode
  topStyle: 'single' | 'layered'
  stocking: StockingMode
  topHex: string
  bottomHex: string
  accentHex: string
  isDark: boolean
}

export interface MannequinThreeController {
  updateModel: (state: MannequinRenderState) => void
  render: (rotXDeg: number, rotYDeg: number) => void
  dispose: () => void
}

interface RingSpec {
  y: number
  rx: number
  rz: number
  cx?: number
  cz?: number
  pleatAmp?: number
  pleatCount?: number
}

const DEG_TO_RAD = Math.PI / 180

export async function createMannequinThree(canvas: any, width: number, height: number): Promise<MannequinThreeController | null> {
  if (!canvas)
    return null

  const runtime: SharedThreeRuntime = await loadThreeRuntime()
  const {
    THREE,
    createCrossPlatformWebGLRenderer,
    decodeBase64ToArrayBuffer,
    ensureThreeGlbPolyfills,
  } = runtime
  const {
    BufferGeometry: ThreeBufferGeometry,
    Color: ThreeColor,
    CylinderGeometry,
    DirectionalLight,
    DoubleSide,
    Float32BufferAttribute,
    FrontSide,
    GLTFLoader,
    Group: ThreeGroup,
    HemisphereLight,
    Mesh: ThreeMesh,
    MeshPhysicalMaterial: ThreeMeshPhysicalMaterial,
    MeshStandardMaterial: ThreeMeshStandardMaterial,
    PerspectiveCamera,
    Scene,
    TorusGeometry,
  } = THREE

  function safeColor(hex: string, fallback = '#8A9A86'): Color {
    try {
      return new ThreeColor(hex)
    }
    catch {
      return new ThreeColor(fallback)
    }
  }

  function mixHex(hexA: string, hexB: string, ratioB: number): Color {
    return safeColor(hexA).lerp(safeColor(hexB), ratioB)
  }

  function brightenColor(color: Color, factor: number): Color {
    const c = color.clone()
    c.r = Math.min(1, c.r * factor)
    c.g = Math.min(1, c.g * factor)
    c.b = Math.min(1, c.b * factor)
    return c
  }

  function createLoftGeometry(rings: RingSpec[], options: {
    segments?: number
    startAngle?: number
    endAngle?: number
    capTop?: boolean
    capBottom?: boolean
  } = {}): BufferGeometry {
    const segs = options.segments ?? 48
    const startA = options.startAngle ?? 0
    const endA = options.endAngle ?? Math.PI * 2
    const ringCount = rings.length
    const cols = segs + 1

    const positions: number[] = []
    const indices: number[] = []

    for (let r = 0; r < ringCount; r++) {
      const ring = rings[r]
      const cx = ring.cx ?? 0
      const cz = ring.cz ?? 0
      for (let s = 0; s <= segs; s++) {
        const a = startA + (endA - startA) * (s / segs)
        const pleat = ring.pleatAmp && ring.pleatCount
          ? Math.sin(a * ring.pleatCount) * ring.pleatAmp
          : 0
        const rx = Math.max(0.002, ring.rx + pleat)
        const rz = Math.max(0.002, ring.rz + pleat)
        positions.push(cx + Math.sin(a) * rx, ring.y, cz + Math.cos(a) * rz)
      }
    }

    for (let r = 0; r < ringCount - 1; r++) {
      for (let s = 0; s < segs; s++) {
        const i00 = r * cols + s
        const i01 = i00 + 1
        const i10 = (r + 1) * cols + s
        const i11 = i10 + 1
        indices.push(i00, i10, i11)
        indices.push(i00, i11, i01)
      }
    }

    if (options.capTop && ringCount > 0) {
      const top = rings[0]
      const centerIdx = positions.length / 3
      positions.push(top.cx ?? 0, top.y, top.cz ?? 0)
      for (let s = 0; s < segs; s++) {
        indices.push(centerIdx, s, s + 1)
      }
    }

    if (options.capBottom && ringCount > 0) {
      const bot = rings[ringCount - 1]
      const baseOffset = (ringCount - 1) * cols
      const centerIdx = positions.length / 3
      positions.push(bot.cx ?? 0, bot.y, bot.cz ?? 0)
      for (let s = 0; s < segs; s++) {
        indices.push(centerIdx, baseOffset + s + 1, baseOffset + s)
      }
    }

    const geo = new ThreeBufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }

  function createRoundedBoxGeometry(w: number, h: number, d: number, segments = 16): BufferGeometry {
    const hw = w * 0.5
    const hh = h * 0.5
    const hd = d * 0.5
    const r = Math.min(hw, hh, hd) * 0.22
    return createLoftGeometry([
      { y: hh, rx: hw - r, rz: hd - r },
      { y: hh - r * 0.5, rx: hw, rz: hd },
      { y: -hh + r * 0.5, rx: hw, rz: hd },
      { y: -hh, rx: hw - r, rz: hd - r },
    ], { segments, capTop: true, capBottom: true })
  }

  function createFabricMaterial(color: Color, options: { doubleSide?: boolean, structured?: boolean } = {}): MeshPhysicalMaterial {
    return new ThreeMeshPhysicalMaterial({
      color,
      roughness: options.structured ? 0.7 : 0.82,
      metalness: 0.02,
      sheen: options.structured ? 0.5 : 0.72,
      sheenRoughness: 0.6,
      sheenColor: brightenColor(color, 1.38),
      side: options.doubleSide ? DoubleSide : FrontSide,
    })
  }

  function createSkinMaterial(isFemale: boolean): MeshPhysicalMaterial {
    return new ThreeMeshPhysicalMaterial({
      color: new ThreeColor(isFemale ? '#E4BFA5' : '#D9AE90'),
      roughness: 0.52,
      metalness: 0.0,
      sheen: 0.28,
      sheenRoughness: 0.65,
      sheenColor: new ThreeColor('#F7DEC8'),
      clearcoat: 0.06,
      clearcoatRoughness: 0.58,
    })
  }

  function createStockingMaterial(stocking: StockingMode, isFemale: boolean): MeshPhysicalMaterial {
    if (stocking === 'none')
      return createSkinMaterial(isFemale)

    const skinHex = isFemale ? '#E4BFA5' : '#D9AE90'
    const palette: Record<Exclude<StockingMode, 'none'>, { hex: string, mix: number, sheen: string, rough: number, coat: number }> = {
      black: { hex: '#1B1A20', mix: 0.76, sheen: '#5A586B', rough: 0.36, coat: 0.22 },
      nude: { hex: '#E8C3A4', mix: 0.45, sheen: '#FFEAD6', rough: 0.34, coat: 0.24 },
      white: { hex: '#F3F4F7', mix: 0.86, sheen: '#FFFFFF', rough: 0.42, coat: 0.16 },
      gray: { hex: '#7A7E89', mix: 0.78, sheen: '#C2C7D4', rough: 0.38, coat: 0.18 },
    }
    const spec = palette[stocking]
    return new ThreeMeshPhysicalMaterial({
      color: mixHex(skinHex, spec.hex, spec.mix),
      roughness: spec.rough,
      metalness: 0.04,
      sheen: 0.85,
      sheenRoughness: 0.34,
      sheenColor: new ThreeColor(spec.sheen),
      clearcoat: spec.coat,
      clearcoatRoughness: 0.42,
    })
  }

  function createLeatherMaterial(color: Color): MeshPhysicalMaterial {
    return new ThreeMeshPhysicalMaterial({
      color,
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.44,
      clearcoatRoughness: 0.28,
    })
  }

  function createHairMaterial(isFemale: boolean): MeshPhysicalMaterial {
    return new ThreeMeshPhysicalMaterial({
      color: new ThreeColor(isFemale ? '#2B211C' : '#241E1B'),
      roughness: 0.44,
      metalness: 0.08,
      sheen: 0.56,
      sheenRoughness: 0.38,
      sheenColor: new ThreeColor('#5A463B'),
      clearcoat: 0.22,
      clearcoatRoughness: 0.42,
    })
  }

  function disposeGroup(group: Group, keepGeometries = false) {
    const geometries = new Set<BufferGeometry>()
    const materials = new Set<MeshPhysicalMaterial | MeshStandardMaterial>()

    group.traverse((obj) => {
      const mesh = obj as Mesh
      if (mesh.isMesh) {
        if (!keepGeometries && mesh.geometry)
          geometries.add(mesh.geometry)
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach(m => materials.add(m as MeshStandardMaterial))
        }
        else if (mesh.material) {
          materials.add(mesh.material as MeshStandardMaterial)
        }
      }
    })

    geometries.forEach(g => g.dispose())
    materials.forEach(m => m.dispose())
    group.clear()
  }

  function createFittedCoatGeometry(body: Group, isFemale: boolean): BufferGeometry | null {
    let topMesh: Mesh | null = null
    body.traverse((obj) => {
      const m = obj as Mesh
      if (m.isMesh && m.name === 'top')
        topMesh = m
    })
    if (!topMesh)
      return null

    const srcGeo = (topMesh as Mesh).geometry
    const posAttr = srcGeo.getAttribute('position')
    const normAttr = srcGeo.getAttribute('normal')
    const idxAttr = srcGeo.getIndex()
    if (!posAttr || !normAttr || !idxAttr)
      return null

    const inflate = 0.013
    const openHalfW = isFemale ? 0.062 : 0.072
    const outPositions = new Float32Array(posAttr.count * 3)
    for (let i = 0; i < posAttr.count; i++) {
      outPositions[i * 3] = posAttr.getX(i) + normAttr.getX(i) * inflate
      outPositions[i * 3 + 1] = posAttr.getY(i) + normAttr.getY(i) * inflate
      outPositions[i * 3 + 2] = posAttr.getZ(i) + normAttr.getZ(i) * inflate
    }

    const outIndices: number[] = []
    for (let t = 0; t < idxAttr.count; t += 3) {
      const i0 = idxAttr.getX(t)
      const i1 = idxAttr.getX(t + 1)
      const i2 = idxAttr.getX(t + 2)
      const mx = (posAttr.getX(i0) + posAttr.getX(i1) + posAttr.getX(i2)) / 3
      const my = (posAttr.getY(i0) + posAttr.getY(i1) + posAttr.getY(i2)) / 3
      const mz = (posAttr.getZ(i0) + posAttr.getZ(i1) + posAttr.getZ(i2)) / 3

      const isFrontOpening = mz > 0.01 && Math.abs(mx) < openHalfW && my < 0.66
      if (!isFrontOpening)
        outIndices.push(i0, i1, i2)
    }

    const coatGeo = new ThreeBufferGeometry()
    coatGeo.setAttribute('position', new Float32BufferAttribute(outPositions, 3))
    coatGeo.setIndex(outIndices)
    coatGeo.computeVertexNormals()
    return coatGeo
  }

  function buildOverlayGroup(state: MannequinRenderState, body: Group, materials: {
    outerCoatMat: MeshPhysicalMaterial
    bottomMat: MeshPhysicalMaterial
    accentLeatherMat: MeshPhysicalMaterial
    goldMat: MeshStandardMaterial
    baseMat: MeshPhysicalMaterial
    baseRimMat: MeshStandardMaterial
  }): Group {
    const overlay = new ThreeGroup()
    const isFemale = state.gender === 'female'
    const isDress = state.bottomStyle === 'dress'
    const isSkirt = state.bottomStyle === 'miniSkirt' || state.bottomStyle === 'longSkirt' || isDress

    const addMesh = (geo: BufferGeometry, mat: MeshPhysicalMaterial | MeshStandardMaterial, pos?: [number, number, number], rot?: [number, number, number]) => {
      const mesh = new ThreeMesh(geo, mat)
      if (pos)
        mesh.position.set(pos[0], pos[1], pos[2])
      if (rot)
        mesh.rotation.set(rot[0], rot[1], rot[2])
      overlay.add(mesh)
      return mesh
    }

    addMesh(new CylinderGeometry(0.42, 0.46, 0.055, 56), materials.baseMat, [0, -1.03, 0])
    addMesh(new TorusGeometry(0.418, 0.009, 14, 56), materials.baseRimMat, [0, -1.003, 0], [Math.PI / 2, 0, 0])

    const waistW = isFemale ? 0.154 : 0.174
    const waistZ = isFemale ? 0.118 : 0.134
    const waistCz = isFemale ? -0.024 : -0.026
    addMesh(createLoftGeometry([
      { y: 0.178, rx: waistW, rz: waistZ, cz: waistCz },
      { y: 0.132, rx: waistW + 0.005, rz: waistZ + 0.005, cz: waistCz },
    ], { segments: 44, capTop: true, capBottom: true }), materials.accentLeatherMat)
    addMesh(createRoundedBoxGeometry(0.048, 0.036, 0.018), materials.goldMat, [0, 0.155, waistCz + waistZ + 0.006])

    if (state.topStyle === 'layered') {
      const coatGeo = createFittedCoatGeometry(body, isFemale)
      if (coatGeo)
        addMesh(coatGeo, materials.outerCoatMat)
    }

    if (isSkirt) {
      const skirtBottomY = state.bottomStyle === 'miniSkirt'
        ? -0.26
        : state.bottomStyle === 'longSkirt'
          ? -0.78
          : -0.7
      const hemW = state.bottomStyle === 'miniSkirt'
        ? 0.285
        : state.bottomStyle === 'longSkirt'
          ? 0.37
          : 0.345
      const hemZ = state.bottomStyle === 'miniSkirt'
        ? 0.205
        : state.bottomStyle === 'longSkirt'
          ? 0.255
          : 0.24
      const pleatCount = state.bottomStyle === 'miniSkirt' ? 14 : 16
      const maxPleat = state.bottomStyle === 'miniSkirt' ? 0.014 : 0.02

      const skirtRings: RingSpec[] = [
        { y: 0.165, rx: waistW + 0.004, rz: waistZ + 0.004, cz: waistCz, pleatAmp: 0, pleatCount },
        { y: 0.03, rx: 0.212, rz: 0.166, cz: waistCz - 0.008, pleatAmp: maxPleat * 0.18, pleatCount },
        { y: (0.03 + skirtBottomY) * 0.5, rx: (0.212 + hemW) * 0.5, rz: (0.166 + hemZ) * 0.5, cz: waistCz - 0.005, pleatAmp: maxPleat * 0.62, pleatCount },
        { y: skirtBottomY, rx: hemW, rz: hemZ, cz: waistCz, pleatAmp: maxPleat, pleatCount },
      ]
      addMesh(createLoftGeometry(skirtRings, { segments: 64, capTop: true }), materials.bottomMat)
    }
    else {
      const legCenterX = isFemale ? 0.092 : 0.1
      const legCenterZ = isFemale ? -0.026 : -0.022
      const legStopY = state.bottomStyle === 'pants'
        ? -0.875
        : state.bottomStyle === 'shorts'
          ? -0.35
          : -0.155
      const topR = isFemale ? 0.094 : 0.102

      const pelvisRings: RingSpec[] = [
        { y: 0.162, rx: waistW + 0.003, rz: waistZ + 0.003, cz: waistCz },
        { y: 0.075, rx: isFemale ? 0.196 : 0.2, rz: isFemale ? 0.152 : 0.15, cz: waistCz - 0.012 },
        { y: -0.01, rx: legCenterX + topR * 0.96, rz: topR * 1.12, cz: legCenterZ - 0.006 },
      ]
      addMesh(createLoftGeometry(pelvisRings, { segments: 48, capTop: true }), materials.bottomMat)

      for (const side of [-1, 1]) {
        const cx = side * legCenterX
        if (state.bottomStyle === 'pants') {
          const pantRings: RingSpec[] = [
            { y: 0.02, rx: topR, rz: topR * 1.08, cx, cz: legCenterZ - 0.005 },
            { y: -0.2, rx: topR * 0.88, rz: topR * 0.94, cx, cz: legCenterZ - 0.002 },
            { y: -0.46, rx: topR * 0.74, rz: topR * 0.78, cx, cz: legCenterZ },
            { y: -0.7, rx: topR * 0.68, rz: topR * 0.72, cx, cz: legCenterZ + 0.003 },
            { y: legStopY, rx: topR * 0.64, rz: topR * 0.66, cx, cz: legCenterZ + 0.005 },
          ]
          addMesh(createLoftGeometry(pantRings, { segments: 36, capTop: true, capBottom: true }), materials.bottomMat)
        }
        else {
          const shortRings: RingSpec[] = [
            { y: 0.02, rx: topR, rz: topR * 1.08, cx, cz: legCenterZ - 0.005 },
            { y: (0.02 + legStopY) * 0.5, rx: topR * 0.96, rz: topR * 1.02, cx, cz: legCenterZ - 0.002 },
            { y: legStopY, rx: topR * 0.95, rz: topR * 1.0, cx, cz: legCenterZ },
          ]
          addMesh(createLoftGeometry(shortRings, { segments: 36, capTop: true, capBottom: true }), materials.bottomMat)
        }
      }
    }

    return overlay
  }

  ensureThreeGlbPolyfills()
  const createdRenderer = createCrossPlatformWebGLRenderer(canvas, width, height, {
    alpha: true,
    antialias: true,
    exposure: 1.12,
  })
  if (!createdRenderer)
    return null
  const renderer = createdRenderer

  const scene = new Scene()
  const camera = new PerspectiveCamera(31, width / Math.max(1, height), 0.1, 30)
  camera.position.set(0, 0.08, 4.35)
  camera.lookAt(0, -0.02, 0)

  const hemiLight = new HemisphereLight(0xFFFDF8, 0xD8DFEC, 1.18)
  const keyLight = new DirectionalLight(0xFFF8EE, 1.88)
  keyLight.position.set(2.5, 3.6, 3.2)

  const fillLight = new DirectionalLight(0xE6EEFF, 0.76)
  fillLight.position.set(-2.8, 1.7, 2.3)

  const rimLight = new DirectionalLight(0xFFE9CF, 0.98)
  rimLight.position.set(0.5, 2.3, -3.2)

  scene.add(hemiLight, keyLight, fillLight, rimLight)

  const pivot = new ThreeGroup()
  scene.add(pivot)

  const loader = new GLTFLoader()
  const cachedBodies: Partial<Record<GenderMode, Group>> = {}
  const loadingBodies: Partial<Record<GenderMode, boolean>> = {}

  let activeGender: GenderMode | null = null
  let overlayGroup: Group | null = null
  let activeMaterials: Array<MeshPhysicalMaterial | MeshStandardMaterial> = []
  let latestState: MannequinRenderState | null = null
  let lastRotX = 6
  let lastRotY = -16
  let disposed = false

  function disposeActiveMaterials() {
    activeMaterials.forEach(m => m.dispose())
    activeMaterials = []
  }

  function applyStateToScene(state: MannequinRenderState) {
    if (disposed)
      return

    const body = cachedBodies[state.gender]
    if (!body)
      return

    hemiLight.intensity = state.isDark ? 1.32 : 1.16
    rimLight.intensity = state.isDark ? 1.18 : 0.94

    if (activeGender !== state.gender) {
      if (activeGender && cachedBodies[activeGender])
        pivot.remove(cachedBodies[activeGender]!)
      pivot.add(body)
      activeGender = state.gender
    }

    if (overlayGroup) {
      pivot.remove(overlayGroup)
      disposeGroup(overlayGroup)
      overlayGroup = null
    }
    disposeActiveMaterials()

    const isFemale = state.gender === 'female'
    const isDress = state.bottomStyle === 'dress'
    const isLayered = state.topStyle === 'layered'
    const isSkirt = state.bottomStyle === 'miniSkirt' || state.bottomStyle === 'longSkirt' || isDress
    const hasStockings = isFemale && state.bottomStyle !== 'pants' && state.stocking !== 'none'

    const topColor = safeColor(state.topHex, '#7F957D')
    const bottomColor = safeColor(state.bottomHex, '#C9B99F')
    const accentColor = safeColor(state.accentHex, '#4A3628')

    const mainTopMat = createFabricMaterial(topColor)
    const innerTopMat = createFabricMaterial(
      isLayered && !isDress ? mixHex(state.bottomHex, '#F4F1EA', 0.52) : topColor,
    )
    const outerCoatMat = createFabricMaterial(
      isDress ? bottomColor : topColor,
      { doubleSide: true, structured: true },
    )
    const bottomMat = createFabricMaterial(isDress ? topColor : bottomColor, { doubleSide: isSkirt })
    const skinMat = createSkinMaterial(isFemale)
    const legMat = createStockingMaterial(hasStockings ? state.stocking : 'none', isFemale)
    const hairMat = createHairMaterial(isFemale)
    const accentLeatherMat = createLeatherMaterial(accentColor)
    const shoeMat = createLeatherMaterial(mixHex(state.accentHex, '#231F1D', 0.36))
    const goldMat = new ThreeMeshStandardMaterial({ color: new ThreeColor('#E6C36A'), roughness: 0.22, metalness: 0.88 })
    const baseMat = new ThreeMeshPhysicalMaterial({
      color: new ThreeColor(state.isDark ? '#2B313B' : '#DCE2EA'),
      roughness: 0.55,
      metalness: 0.08,
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
    })
    const baseRimMat = new ThreeMeshStandardMaterial({
      color: new ThreeColor(state.isDark ? '#3F4856' : '#B9C4D2'),
      roughness: 0.4,
      metalness: 0.22,
    })

    activeMaterials = [
      mainTopMat,
      innerTopMat,
      outerCoatMat,
      bottomMat,
      skinMat,
      legMat,
      hairMat,
      accentLeatherMat,
      shoeMat,
      goldMat,
      baseMat,
      baseRimMat,
    ]

    body.traverse((obj) => {
      const mesh = obj as Mesh
      if (!mesh.isMesh)
        return
      const name = mesh.name
      if (name === 'hair') {
        mesh.material = hairMat
      }
      else if (name === 'head' || name === 'hands') {
        mesh.material = skinMat
      }
      else if (name === 'top') {
        mesh.material = isLayered && !isDress ? innerTopMat : mainTopMat
      }
      else if (name === 'hip') {
        mesh.material = bottomMat
      }
      else if (name === 'thigh_upper') {
        mesh.material = isSkirt ? legMat : bottomMat
      }
      else if (name === 'thigh_lower') {
        mesh.material = (state.bottomStyle === 'pants' || state.bottomStyle === 'shorts') ? bottomMat : legMat
      }
      else if (name === 'calf') {
        mesh.material = state.bottomStyle === 'pants' ? bottomMat : legMat
      }
      else if (name === 'shoes') {
        mesh.material = shoeMat
      }
    })

    overlayGroup = buildOverlayGroup(state, body, {
      outerCoatMat,
      bottomMat,
      accentLeatherMat,
      goldMat,
      baseMat,
      baseRimMat,
    })
    pivot.add(overlayGroup)
    renderer.render(scene, camera)
  }

  function ensureGenderLoaded(gender: GenderMode) {
    if (cachedBodies[gender] || loadingBodies[gender] || disposed)
      return
    loadingBodies[gender] = true
    const b64 = gender === 'female' ? MANNEQUIN_FEMALE_GLB_BASE64 : MANNEQUIN_MALE_GLB_BASE64
    const buffer = decodeBase64ToArrayBuffer(b64)
    loader.parse(
      buffer,
      '',
      (gltf) => {
        loadingBodies[gender] = false
        if (disposed) {
          disposeGroup(gltf.scene)
          return
        }
        cachedBodies[gender] = gltf.scene
        if (latestState && latestState.gender === gender) {
          applyStateToScene(latestState)
          pivot.rotation.x = lastRotX * DEG_TO_RAD
          pivot.rotation.y = lastRotY * DEG_TO_RAD
          renderer.render(scene, camera)
        }
      },
      () => {
        loadingBodies[gender] = false
      },
    )
  }

  function updateModel(state: MannequinRenderState) {
    if (disposed)
      return
    latestState = state
    if (cachedBodies[state.gender]) {
      applyStateToScene(state)
    }
    else {
      ensureGenderLoaded(state.gender)
    }
  }

  function render(rotXDeg: number, rotYDeg: number) {
    if (disposed)
      return
    lastRotX = rotXDeg
    lastRotY = rotYDeg
    pivot.rotation.x = rotXDeg * DEG_TO_RAD
    pivot.rotation.y = rotYDeg * DEG_TO_RAD
    renderer.render(scene, camera)
  }

  function dispose() {
    if (disposed)
      return
    disposed = true
    if (overlayGroup) {
      pivot.remove(overlayGroup)
      disposeGroup(overlayGroup)
      overlayGroup = null
    }
    for (const gender of ['female', 'male'] as GenderMode[]) {
      const body = cachedBodies[gender]
      if (body) {
        pivot.remove(body)
        disposeGroup(body)
        delete cachedBodies[gender]
      }
    }
    disposeActiveMaterials()
    renderer.dispose()
  }

  return {
    updateModel,
    render,
    dispose,
  }
}
