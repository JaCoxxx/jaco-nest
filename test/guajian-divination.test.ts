import type { LineValue } from '../src/subpackages/guajian/utils/divination'
import { describe, expect, it } from 'vitest'
import { zhouyiHexagrams } from '../src/subpackages/guajian/data/zhouyi'
import { getHexagram } from '../src/subpackages/guajian/utils/divination'

function linesFromId(id: string): LineValue[] {
  return [...id].map(value => value === '1' ? 7 : 8) as LineValue[]
}

describe('getHexagram mapping', () => {
  it('maps all 64 Zhouyi binary ids to the correct King Wen sequence', () => {
    zhouyiHexagrams.forEach((hexagram, index) => {
      const result = getHexagram(linesFromId(hexagram.id))
      expect(result.number, `${hexagram.name}(${hexagram.id}) should map to ${index + 1}, got ${result.name}`).toBe(index + 1)
    })
  })
})
