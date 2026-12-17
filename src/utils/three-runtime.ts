import type { SharedThreeRuntime } from '@/subpackages/shared-three/runtime'

let cachedRuntime: SharedThreeRuntime | null = null
let loadingPromise: Promise<SharedThreeRuntime> | null = null

/**
 * 微信小程序缺少浏览器全局 AbortController / DOMException，
 * 必须在 require.async 加载 Three.js 0.187 分包之前补齐。
 */
function ensureMiniProgramThreeGlobals() {
  const g = globalThis as Record<string, unknown>

  if (typeof g.AbortController === 'undefined') {
    class SimpleAbortSignal {
      aborted = false
      reason: unknown = undefined
      private listeners = new Set<() => void>()

      addEventListener(type: string, cb: () => void) {
        if (type === 'abort' && typeof cb === 'function')
          this.listeners.add(cb)
      }

      removeEventListener(type: string, cb: () => void) {
        if (type === 'abort')
          this.listeners.delete(cb)
      }

      _triggerAbort(reason?: unknown) {
        if (this.aborted)
          return
        this.aborted = true
        this.reason = reason
        this.listeners.forEach(cb => cb())
      }
    }

    class SimpleAbortController {
      signal = new SimpleAbortSignal()

      abort(reason?: unknown) {
        this.signal._triggerAbort(reason)
      }
    }

    g.AbortController = SimpleAbortController
    if (typeof g.AbortSignal === 'undefined')
      g.AbortSignal = SimpleAbortSignal
  }

  if (typeof g.DOMException === 'undefined') {
    class SimpleDOMException extends Error {
      constructor(message = '', name = 'Error') {
        super(message)
        this.name = name
      }
    }
    g.DOMException = SimpleDOMException
  }
}

/**
 * 异步加载公共 Three.js 运行时：
 * - 微信小程序端通过原生分包异步化 require.async 从独立分包 subpackages/shared-three 加载，零主包体积占用；
 * - H5 与测试环境通过标准动态 import() 按需加载。
 */
export async function loadThreeRuntime(): Promise<SharedThreeRuntime> {
  ensureMiniProgramThreeGlobals()
  if (cachedRuntime)
    return cachedRuntime
  if (loadingPromise)
    return loadingPromise

  loadingPromise = (async () => {
    // #ifdef MP-WEIXIN
    const readGlobalGetter = () =>
      (globalThis as Record<string, unknown>).__jnGetSharedThreeRuntime as (() => SharedThreeRuntime) | undefined

    const existingGetter = readGlobalGetter()
    if (typeof existingGetter === 'function') {
      cachedRuntime = existingGetter()
      return cachedRuntime
    }

    const wxRequire = require as unknown as {
      async?: (path: string) => Promise<{ getSharedThreeRuntime?: () => SharedThreeRuntime }>
    }
    if (typeof wxRequire.async === 'function') {
      const mod = await wxRequire.async('../subpackages/shared-three/runtime.js')
      const getter = mod?.getSharedThreeRuntime || readGlobalGetter()
      if (typeof getter === 'function') {
        cachedRuntime = getter()
        return cachedRuntime
      }
    }
    // #endif
    // #ifndef MP-WEIXIN
    const mod = await import('../subpackages/shared-three/runtime')
    cachedRuntime = mod.getSharedThreeRuntime()
    return cachedRuntime
    // #endif

    throw new Error('Failed to load shared Three.js runtime')
  })()

  try {
    return await loadingPromise
  }
  catch (err) {
    loadingPromise = null
    throw err
  }
}
