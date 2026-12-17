import type { ChapterDetail } from '../howtolivebetter/types'

const extendedChapterModules = import.meta.glob('./chapters/ch-*.json')

export async function loadExtendedChapterByNum(num: number): Promise<ChapterDetail | null> {
  const padded = String(num).padStart(2, '0')
  const key = `./chapters/ch-${padded}.json`
  const loader = extendedChapterModules[key]
  if (!loader)
    return null
  const mod = await loader() as { default?: ChapterDetail } | ChapterDetail
  return ('default' in mod && mod.default ? mod.default : mod) as ChapterDetail
}

// 显式挂载到全局作为副作用，防止 Rollup 在小程序分包异步化构建时将其 tree-shake。
;(globalThis as any).__htlbExtendedChapterLoader = loadExtendedChapterByNum
