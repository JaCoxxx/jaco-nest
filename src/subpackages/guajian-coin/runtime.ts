export interface GuajianCoinAssets {
  front: string
  back: string
  edge: string
}

const MP_COIN_ASSETS: GuajianCoinAssets = {
  front: '/subpackages/guajian-coin/static/coin-front.png',
  back: '/subpackages/guajian-coin/static/coin-back.png',
  edge: '/subpackages/guajian-coin/static/coin-edge.png',
}

export function getGuajianCoinAssets(): GuajianCoinAssets {
  // #ifdef MP-WEIXIN
  return MP_COIN_ASSETS
  // #endif

  // #ifndef MP-WEIXIN
  return {
    front: new URL('./static/coin-front.png', import.meta.url).href,
    back: new URL('./static/coin-back.png', import.meta.url).href,
    edge: new URL('./static/coin-edge.png', import.meta.url).href,
  }
  // #endif
}

;(globalThis as Record<string, unknown>).__jnGetGuajianCoinAssets = getGuajianCoinAssets
