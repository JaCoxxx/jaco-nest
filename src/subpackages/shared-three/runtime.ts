import {
  ACESFilmicToneMapping,
  BufferGeometry,
  CircleGeometry,
  ClampToEdgeWrapping,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  FrontSide,
  Group,
  HemisphereLight,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  PointLight,
  Scene,
  Shape,
  SRGBColorSpace,
  Texture,
  TorusGeometry,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export interface ThreeRendererOptions {
  alpha?: boolean
  antialias?: boolean
  exposure?: number
  maxDpr?: number
}

export function ensureThreeGlbPolyfills() {
  if (typeof globalThis.TextDecoder === 'undefined') {
    class SimpleUtf8TextDecoder {
      decode(input?: ArrayBufferView | ArrayBuffer): string {
        if (!input)
          return ''
        const bytes = input instanceof ArrayBuffer
          ? new Uint8Array(input)
          : new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
        let out = ''
        let i = 0
        while (i < bytes.length) {
          const c = bytes[i++]
          if (c < 128) {
            out += String.fromCharCode(c)
          }
          else if (c > 191 && c < 224) {
            out += String.fromCharCode(((c & 31) << 6) | (bytes[i++] & 63))
          }
          else {
            out += String.fromCharCode(((c & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63))
          }
        }
        return out
      }
    }
    ;(globalThis as any).TextDecoder = SimpleUtf8TextDecoder
  }
}

export function decodeBase64ToArrayBuffer(b64: string): ArrayBuffer {
  if (typeof uni !== 'undefined' && typeof uni.base64ToArrayBuffer === 'function') {
    return uni.base64ToArrayBuffer(b64)
  }
  const clean = b64.replace(/=+$/, '')
  const byteLen = Math.floor((clean.length * 3) / 4)
  const bytes = new Uint8Array(byteLen)
  let p = 0
  for (let i = 0; i < clean.length; i += 4) {
    const a = BASE64_CHARS.indexOf(clean[i])
    const b = BASE64_CHARS.indexOf(clean[i + 1])
    const c = i + 2 < clean.length ? BASE64_CHARS.indexOf(clean[i + 2]) : 0
    const d = i + 3 < clean.length ? BASE64_CHARS.indexOf(clean[i + 3]) : 0
    const trip = (a << 18) | (b << 12) | (c << 6) | d
    if (p < byteLen)
      bytes[p++] = (trip >> 16) & 255
    if (p < byteLen)
      bytes[p++] = (trip >> 8) & 255
    if (p < byteLen)
      bytes[p++] = trip & 255
  }
  return bytes.buffer
}

export function getThreeDevicePixelRatio(maxDpr = 2): number {
  try {
    const info = typeof uni !== 'undefined'
      ? (uni.getWindowInfo?.() || uni.getSystemInfoSync?.())
      : undefined
    const dpr = info?.pixelRatio || (typeof window !== 'undefined' ? window.devicePixelRatio : 2) || 2
    return Math.min(maxDpr, Math.max(1, dpr))
  }
  catch {
    return Math.min(maxDpr, 2)
  }
}

export function createCrossPlatformWebGLRenderer(
  canvas: any,
  width: number,
  height: number,
  options: ThreeRendererOptions = {},
): WebGLRenderer | null {
  if (!canvas)
    return null

  if (!canvas.style)
    canvas.style = { width: `${width}px`, height: `${height}px` }
  if (typeof canvas.addEventListener !== 'function')
    canvas.addEventListener = () => {}
  if (typeof canvas.removeEventListener !== 'function')
    canvas.removeEventListener = () => {}

  const dpr = getThreeDevicePixelRatio(options.maxDpr ?? 2)
  const pixelWidth = Math.max(1, Math.round(width * dpr))
  const pixelHeight = Math.max(1, Math.round(height * dpr))
  canvas.width = pixelWidth
  canvas.height = pixelHeight

  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: options.antialias ?? true,
      alpha: options.alpha ?? true,
      powerPreference: 'high-performance',
    })
  }
  catch {
    return null
  }

  renderer.setPixelRatio(1)
  renderer.setSize(pixelWidth, pixelHeight, false)
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = options.exposure ?? 1.12
  renderer.outputColorSpace = SRGBColorSpace
  return renderer
}

export function loadCrossPlatformTexture(canvas: any, src: string): Promise<Texture | null> {
  return new Promise((resolve) => {
    const image = typeof canvas?.createImage === 'function' ? canvas.createImage() : new Image()
    image.onload = () => {
      const texture = new Texture(image)
      texture.colorSpace = SRGBColorSpace
      texture.wrapS = ClampToEdgeWrapping
      texture.wrapT = ClampToEdgeWrapping
      texture.minFilter = LinearFilter
      texture.magFilter = LinearFilter
      texture.generateMipmaps = false
      texture.flipY = true
      texture.needsUpdate = true
      resolve(texture)
    }
    image.onerror = () => resolve(null)
    image.src = src
  })
}

export const THREE = {
  ACESFilmicToneMapping,
  BufferGeometry,
  CircleGeometry,
  ClampToEdgeWrapping,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  FrontSide,
  GLTFLoader,
  Group,
  HemisphereLight,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  PointLight,
  Scene,
  Shape,
  SRGBColorSpace,
  Texture,
  TorusGeometry,
  WebGLRenderer,
}

export interface SharedThreeRuntime {
  THREE: typeof THREE
  createCrossPlatformWebGLRenderer: typeof createCrossPlatformWebGLRenderer
  decodeBase64ToArrayBuffer: typeof decodeBase64ToArrayBuffer
  ensureThreeGlbPolyfills: typeof ensureThreeGlbPolyfills
  loadCrossPlatformTexture: typeof loadCrossPlatformTexture
}

export function getSharedThreeRuntime(): SharedThreeRuntime {
  return {
    THREE,
    createCrossPlatformWebGLRenderer,
    decodeBase64ToArrayBuffer,
    ensureThreeGlbPolyfills,
    loadCrossPlatformTexture,
  }
}

// 显式挂载副作用，防止 Rollup 在小程序分包异步化构建时将其 tree-shake。
;(globalThis as Record<string, unknown>).__jnGetSharedThreeRuntime = getSharedThreeRuntime

// 挂载到 globalThis 作为小程序分包异步化 require.async 的稳定获取入口，
// 同时作为显式模块副作用避免 Rollup 将 getSharedThreeRuntime 及 Three.js 运行时 tree-shake 掉。
;(globalThis as Record<string, unknown>).__jnGetSharedThreeRuntime = getSharedThreeRuntime
