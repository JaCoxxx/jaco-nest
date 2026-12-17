import type { ExtrudeGeometry, Group, MeshPhysicalMaterial, Texture } from 'three'
import type { SharedThreeRuntime } from '@/subpackages/shared-three/runtime'

export interface AncientCoinGeometryOptions {
  radius?: number
  halfHole?: number
  depth?: number
  bevel?: number
  curveSegments?: number
  faceUvScale?: number
}

export interface AncientCoinMaterialSet {
  frontMat: MeshPhysicalMaterial
  backMat: MeshPhysicalMaterial
  edgeMat: MeshPhysicalMaterial
  all: [MeshPhysicalMaterial, MeshPhysicalMaterial, MeshPhysicalMaterial]
}

export interface AncientCoinMeshResult {
  group: Group
  geometries: ExtrudeGeometry[]
}

export const DEFAULT_COIN_RADIUS = 0.44
export const DEFAULT_COIN_HALF_HOLE = 0.108
export const DEFAULT_COIN_DEPTH = 0.044
export const DEFAULT_COIN_BEVEL = 0.011
export const DEFAULT_COIN_FACE_UV_SCALE = 0.47

/**
 * 将 ExtrudeGeometry 按法线拆分为 0=正面(+Z), 1=背面(-Z), 2=侧壁，
 * 并用统一铜钱半径做平面 UV 映射，保证钱肉、外郭、内郭贴图严丝合缝。
 */
function buildMappedExtrude(
  geo: ExtrudeGeometry,
  radius: number,
  halfThick: number,
  faceUvScale: number,
): ExtrudeGeometry {
  geo.computeVertexNormals()

  const pos = geo.getAttribute('position')
  const norm = geo.getAttribute('normal')
  const uv = geo.getAttribute('uv')
  const triCount = Math.floor(pos.count / 3)

  const frontVerts: number[] = []
  const frontNorms: number[] = []
  const frontUVs: number[] = []
  const backVerts: number[] = []
  const backNorms: number[] = []
  const backUVs: number[] = []
  const sideVerts: number[] = []
  const sideNorms: number[] = []
  const sideUVs: number[] = []

  const pushTri = (
    dstV: number[],
    dstN: number[],
    dstU: number[],
    i0: number,
    flipU: boolean,
    isSide: boolean,
  ) => {
    for (let k = 0; k < 3; k++) {
      const idx = i0 + k
      const x = pos.getX(idx)
      const y = pos.getY(idx)
      const z = pos.getZ(idx)
      dstV.push(x, y, z)
      dstN.push(norm.getX(idx), norm.getY(idx), norm.getZ(idx))
      if (isSide) {
        const angle = (Math.atan2(y, x) + Math.PI) / (Math.PI * 2)
        const vCoord = (z + halfThick) / (halfThick * 2)
        dstU.push(angle * 4 % 1, Math.max(0, Math.min(1, vCoord)))
      }
      else {
        const uCoord = 0.5 + (flipU ? -x : x) / radius * faceUvScale
        const vCoord = 0.5 + y / radius * faceUvScale
        dstU.push(uCoord, vCoord)
      }
    }
  }

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3
    const nz = (norm.getZ(i0) + norm.getZ(i0 + 1) + norm.getZ(i0 + 2)) / 3
    if (nz > 0.72) {
      pushTri(frontVerts, frontNorms, frontUVs, i0, false, false)
    }
    else if (nz < -0.72) {
      pushTri(backVerts, backNorms, backUVs, i0, true, false)
    }
    else {
      pushTri(sideVerts, sideNorms, sideUVs, i0, false, true)
    }
  }

  const mergedPos = new Float32Array(frontVerts.length + backVerts.length + sideVerts.length)
  const mergedNorm = new Float32Array(frontNorms.length + backNorms.length + sideNorms.length)
  const mergedUV = new Float32Array(frontUVs.length + backUVs.length + sideUVs.length)

  mergedPos.set(frontVerts, 0)
  mergedPos.set(backVerts, frontVerts.length)
  mergedPos.set(sideVerts, frontVerts.length + backVerts.length)

  mergedNorm.set(frontNorms, 0)
  mergedNorm.set(backNorms, frontNorms.length)
  mergedNorm.set(sideNorms, frontNorms.length + backNorms.length)

  mergedUV.set(frontUVs, 0)
  mergedUV.set(backUVs, frontUVs.length)
  mergedUV.set(sideUVs, frontUVs.length + backUVs.length)

  pos.array.set(mergedPos)
  norm.array.set(mergedNorm)
  uv.array.set(mergedUV)
  pos.needsUpdate = true
  norm.needsUpdate = true
  uv.needsUpdate = true

  geo.clearGroups()
  const frontCount = frontVerts.length / 3
  const backCount = backVerts.length / 3
  const sideCount = sideVerts.length / 3
  geo.addGroup(0, frontCount, 0)
  geo.addGroup(frontCount, backCount, 1)
  geo.addGroup(frontCount + backCount, sideCount, 2)

  return geo
}

/**
 * 构建带真实 3D 物理外郭圆环与中心方形凸起内郭的古铜钱模型组：
 * - 钱肉主体（下凹钱地）
 * - 正反面凸起外郭圆环（外径 R，内径 0.855R）
 * - 正反面凸起方形内郭（回字形方框，紧贴方孔外缘）
 */
export function createAncientCoinMeshGroup(
  THREE: SharedThreeRuntime['THREE'],
  materials: AncientCoinMaterialSet,
  options: AncientCoinGeometryOptions = {},
): AncientCoinMeshResult {
  const radius = options.radius ?? DEFAULT_COIN_RADIUS
  const halfHole = options.halfHole ?? DEFAULT_COIN_HALF_HOLE
  const depth = options.depth ?? DEFAULT_COIN_DEPTH
  const bevel = options.bevel ?? DEFAULT_COIN_BEVEL
  const curveSegments = options.curveSegments ?? 48
  const faceUvScale = options.faceUvScale ?? DEFAULT_COIN_FACE_UV_SCALE

  // 1. 钱肉主体（较外郭略薄，留出钱地下凹空间）
  const bodyDepth = depth * 0.68
  const bodyBevel = bevel * 0.65
  const bodyHalfThick = bodyDepth * 0.5 + bodyBevel

  const bodyOuter = new THREE.Shape()
  bodyOuter.absarc(0, 0, radius, 0, Math.PI * 2, false)
  const bodyHole = new THREE.Path()
  bodyHole.moveTo(-halfHole, -halfHole)
  bodyHole.lineTo(halfHole, -halfHole)
  bodyHole.lineTo(halfHole, halfHole)
  bodyHole.lineTo(-halfHole, halfHole)
  bodyHole.closePath()
  bodyOuter.holes.push(bodyHole)

  const bodyGeo = new THREE.ExtrudeGeometry(bodyOuter, {
    depth: bodyDepth,
    bevelEnabled: true,
    bevelThickness: bodyBevel,
    bevelSize: bodyBevel,
    bevelSegments: 2,
    curveSegments,
  })
  bodyGeo.translate(0, 0, -bodyDepth * 0.5)
  buildMappedExtrude(bodyGeo, radius, bodyHalfThick, faceUvScale)

  // 2. 物理凸起外郭圆环（贯通正反两面，比钱肉高出真实台阶）
  const rimDepth = depth
  const rimBevel = bevel
  const rimHalfThick = rimDepth * 0.5 + rimBevel
  const outerRimShape = new THREE.Shape()
  outerRimShape.absarc(0, 0, radius, 0, Math.PI * 2, false)
  const outerRimInner = new THREE.Path()
  outerRimInner.absarc(0, 0, radius * 0.855, 0, Math.PI * 2, true)
  outerRimShape.holes.push(outerRimInner)

  const outerRimGeo = new THREE.ExtrudeGeometry(outerRimShape, {
    depth: rimDepth,
    bevelEnabled: true,
    bevelThickness: rimBevel,
    bevelSize: rimBevel * 0.72,
    bevelSegments: 2,
    curveSegments,
  })
  outerRimGeo.translate(0, 0, -rimDepth * 0.5)
  buildMappedExtrude(outerRimGeo, radius, rimHalfThick, faceUvScale)

  // 3. 物理凸起中心方形内郭（回字形凸框，正反两面均呈现立体方框台阶）
  const collarDepth = depth * 0.94
  const collarBevel = bevel * 0.85
  const collarHalfThick = collarDepth * 0.5 + collarBevel
  const collarOuterHalf = halfHole * 1.38
  const innerCollarShape = new THREE.Shape()
  innerCollarShape.moveTo(-collarOuterHalf, -collarOuterHalf)
  innerCollarShape.lineTo(collarOuterHalf, -collarOuterHalf)
  innerCollarShape.lineTo(collarOuterHalf, collarOuterHalf)
  innerCollarShape.lineTo(-collarOuterHalf, collarOuterHalf)
  innerCollarShape.closePath()

  const innerCollarHole = new THREE.Path()
  innerCollarHole.moveTo(-halfHole, -halfHole)
  innerCollarHole.lineTo(halfHole, -halfHole)
  innerCollarHole.lineTo(halfHole, halfHole)
  innerCollarHole.lineTo(-halfHole, halfHole)
  innerCollarHole.closePath()
  innerCollarShape.holes.push(innerCollarHole)

  const innerCollarGeo = new THREE.ExtrudeGeometry(innerCollarShape, {
    depth: collarDepth,
    bevelEnabled: true,
    bevelThickness: collarBevel,
    bevelSize: collarBevel * 0.65,
    bevelSegments: 2,
    curveSegments: 8,
  })
  innerCollarGeo.translate(0, 0, -collarDepth * 0.5)
  buildMappedExtrude(innerCollarGeo, radius, collarHalfThick, faceUvScale)

  const group = new THREE.Group()
  group.add(
    new THREE.Mesh(bodyGeo, materials.all),
    new THREE.Mesh(outerRimGeo, materials.all),
    new THREE.Mesh(innerCollarGeo, materials.all),
  )

  return {
    group,
    geometries: [bodyGeo, outerRimGeo, innerCollarGeo],
  }
}

/**
 * 创建做旧古青铜包浆材质组：压低清漆与镜面反射，增强漫反射与浮雕凹凸层次。
 */
export function createAncientCoinMaterials(THREE: SharedThreeRuntime['THREE']): AncientCoinMaterialSet {
  const frontMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#BFA075'),
    metalness: 0.42,
    roughness: 0.68,
    clearcoat: 0.04,
    clearcoatRoughness: 0.65,
    bumpScale: 0.032,
  })
  const backMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#BFA075'),
    metalness: 0.42,
    roughness: 0.68,
    clearcoat: 0.04,
    clearcoatRoughness: 0.65,
    bumpScale: 0.032,
  })
  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#9F7D4C'),
    metalness: 0.5,
    roughness: 0.58,
    clearcoat: 0.05,
    clearcoatRoughness: 0.58,
  })
  return {
    frontMat,
    backMat,
    edgeMat,
    all: [frontMat, backMat, edgeMat],
  }
}

export function applyAncientCoinTextures(
  materials: AncientCoinMaterialSet,
  frontTex: Texture | null,
  backTex: Texture | null,
  edgeTex: Texture | null,
  bumpScale = 0.032,
) {
  if (frontTex) {
    materials.frontMat.map = frontTex
    materials.frontMat.bumpMap = frontTex
    materials.frontMat.bumpScale = bumpScale
    materials.frontMat.color.set('#D8C4A3')
    materials.frontMat.needsUpdate = true
  }
  if (backTex) {
    materials.backMat.map = backTex
    materials.backMat.bumpMap = backTex
    materials.backMat.bumpScale = bumpScale
    materials.backMat.color.set('#D8C4A3')
    materials.backMat.needsUpdate = true
  }
  if (edgeTex) {
    materials.edgeMat.map = edgeTex
    materials.edgeMat.color.set('#C9AA7A')
    materials.edgeMat.needsUpdate = true
  }
}
