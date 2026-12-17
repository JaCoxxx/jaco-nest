import type { GuajianCoinAssets } from '@/subpackages/guajian-coin/runtime'
import { loadThreeRuntime } from './three-runtime'

let cachedCoinAssets: GuajianCoinAssets | null = null
let loadingCoinAssetsPromise: Promise<GuajianCoinAssets> | null = null
let preloadPromise: Promise<void> | null = null

const FALLBACK_MP_ASSETS: GuajianCoinAssets = {
  front: '/subpackages/guajian-coin/static/coin-front.png',
  back: '/subpackages/guajian-coin/static/coin-back.png',
  edge: '/subpackages/guajian-coin/static/coin-edge.png',
}

/**
 * 异步加载问序高清铜钱贴图分包：
 * - 微信小程序端通过原生分包异步化 require.async 下载 subpackages/guajian-coin 分包，0 KB 占主包；
 * - H5 与测试环境通过动态 import() 按需加载。
 */
export async function loadGuajianCoinAssets(): Promise<GuajianCoinAssets> {
  if (cachedCoinAssets)
    return cachedCoinAssets
  if (loadingCoinAssetsPromise)
    return loadingCoinAssetsPromise

  loadingCoinAssetsPromise = (async (): Promise<GuajianCoinAssets> => {
    // #ifdef MP-WEIXIN
    const readGlobalGetter = () =>
      (globalThis as Record<string, unknown>).__jnGetGuajianCoinAssets as (() => GuajianCoinAssets) | undefined

    const existingGetter = readGlobalGetter()
    if (typeof existingGetter === 'function') {
      const assets = existingGetter()
      cachedCoinAssets = assets
      return assets
    }

    const wxRequire = require as unknown as {
      async?: (path: string) => Promise<{ getGuajianCoinAssets?: () => GuajianCoinAssets }>
    }
    if (typeof wxRequire.async === 'function') {
      const mod = await wxRequire.async('../subpackages/guajian-coin/runtime.js')
      const getter = mod?.getGuajianCoinAssets || readGlobalGetter()
      if (typeof getter === 'function') {
        const assets = getter()
        cachedCoinAssets = assets
        return assets
      }
    }
    cachedCoinAssets = FALLBACK_MP_ASSETS
    return FALLBACK_MP_ASSETS
    // #endif

    // #ifndef MP-WEIXIN
    const mod = await import('../subpackages/guajian-coin/runtime')
    const assets = mod.getGuajianCoinAssets()
    cachedCoinAssets = assets
    return assets
    // #endif
  })()

  try {
    return await loadingCoinAssetsPromise
  }
  catch (err) {
    loadingCoinAssetsPromise = null
    throw err
  }
}

/**
 * 后台静默预加载铜钱 3D 模型所需分包与贴图：
 * - 并行拉取 Three.js 运行时分包（shared-three）与高清铜钱贴图分包（guajian-coin）；
 * - 幂等单例，多次触发复用同一加载任务，不阻塞首屏渲染。
 */
export function preloadGuajianCoinModel(): Promise<void> {
  if (preloadPromise)
    return preloadPromise

  preloadPromise = Promise.allSettled([
    loadThreeRuntime(),
    loadGuajianCoinAssets().then((assets) => {
      // #ifdef H5
      if (typeof Image !== 'undefined') {
        for (const src of [assets.front, assets.back, assets.edge]) {
          const img = new Image()
          img.src = src
        }
      }
      // #endif
      return assets
    }),
  ]).then((results) => {
    const hasFailure = results.some(item => item.status === 'rejected')
    if (hasFailure)
      preloadPromise = null
  })

  return preloadPromise
}
