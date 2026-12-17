import { zhouyiByNumber } from '../data/zhouyi'

export interface ZhouyiLineText {
  line: number
  text: string
  image: string
}

export function getHexagramClassics(number: number) {
  return zhouyiByNumber[number]
}

export function getMovingLineTexts(number: number, movingLines: number[]): ZhouyiLineText[] {
  const hexagram = getHexagramClassics(number)
  if (!hexagram)
    return []
  return movingLines.map(line => ({
    line,
    text: hexagram.yao_ci[line - 1] || '',
    image: hexagram.xiao_xiang[line - 1] || '',
  })).filter(item => item.text)
}
