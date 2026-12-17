import type { ZhouyiHexagramData } from '../data/zhouyi'
import type { DivinationRecord, Hexagram, LineValue } from './divination'
import { zhouyiHexagrams } from '../data/zhouyi'
import { getHexagram } from './divination'
import { getHistory } from './history'
import { hexagramIcon } from './iconfont'
import { getHexagramPlainMeaning } from './interpretation'
import { setStorage } from './storage'

export interface HexagramCatalogItem {
  number: number
  hexagram: Hexagram
  fullName: string
  symbol: string
  upperTrigram: string
  lowerTrigram: string
  keywords: string[]
  meaning: string
  structure: string
  classics: ZhouyiHexagramData
}

const favoritesKey = 'guajian-catalog-favorites'
const viewedKey = 'guajian-catalog-viewed'
const trigramNames: Record<string, string> = {
  '111': '乾',
  '110': '兑',
  '101': '离',
  '100': '震',
  '011': '巽',
  '010': '坎',
  '001': '艮',
  '000': '坤',
}
const keywordAliases: Record<number, string[]> = {
  1: ['进取', '守正'],
  2: ['承载', '顺势'],
  3: ['起步', '建序'],
  5: ['等待', '准备'],
  18: ['调整', '整顿'],
  24: ['回归', '重启'],
  46: ['积累', '上升'],
  49: ['改变', '更新'],
  53: ['渐进', '积累'],
  60: ['节制', '边界'],
}

function linesFromId(id: string) {
  return [...id].map(value => value === '1' ? 7 : 8) as LineValue[]
}

export const hexagramCatalog: HexagramCatalogItem[] = zhouyiHexagrams.map((classics, index) => {
  const hexagram = getHexagram(linesFromId(classics.id))
  const lowerTrigram = trigramNames[classics.id.slice(0, 3)] || ''
  const upperTrigram = trigramNames[classics.id.slice(3, 6)] || ''
  return {
    number: index + 1,
    hexagram,
    fullName: hexagram.name,
    symbol: hexagramIcon(hexagram.name),
    upperTrigram,
    lowerTrigram,
    keywords: keywordAliases[index + 1] || hexagram.keywords.slice(0, 2),
    meaning: getHexagramPlainMeaning(hexagram.name) || hexagram.summary,
    structure: `上卦为${upperTrigram}，下卦为${lowerTrigram}。${hexagram.summary}`,
    classics,
  }
})

export function getCatalogItem(number: number) {
  return hexagramCatalog[number - 1] || null
}

export function searchCatalog(query: string) {
  const keyword = query.trim().toLowerCase()
  if (!keyword)
    return hexagramCatalog
  return hexagramCatalog.filter(item => [
    String(item.number),
    item.fullName,
    item.classics.name,
    ...item.keywords,
    item.meaning,
    item.classics.gua_ci,
    item.classics.da_xiang,
  ].some(value => value.toLowerCase().includes(keyword)))
}

function getNumberList(key: string): number[] {
  try {
    const saved = uni.getStorageSync(key)
    return Array.isArray(saved) ? saved.filter(value => Number.isInteger(value) && value >= 1 && value <= 64) : []
  }
  catch {
    return []
  }
}

export function getFavoriteHexagrams() {
  return getNumberList(favoritesKey)
}

export function toggleFavoriteHexagram(number: number) {
  const favorites = getFavoriteHexagrams()
  const next = favorites.includes(number) ? favorites.filter(item => item !== number) : [number, ...favorites]
  setStorage(favoritesKey, next)
  return next
}

export function getViewedHexagrams() {
  return getNumberList(viewedKey)
}

export function markHexagramViewed(number: number) {
  const viewed = getViewedHexagrams()
  setStorage(viewedKey, [number, ...viewed.filter(item => item !== number)].slice(0, 64))
}

export function getRelatedRecords(number: number): DivinationRecord[] {
  return getHistory().filter(record => record.hexagram.number === number || record.changedHexagram.number === number)
}

export function openHexagramCatalog(number: number, replace = false) {
  const url = `/subpackages/guajian/hexagram-detail?number=${number}` as '/subpackages/guajian/hexagram-detail'
  if (replace) {
    uni.redirectTo({ url })
    return
  }
  uni.navigateTo({ url })
}
