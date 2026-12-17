import type { LineValue } from './divination'

export function isYangLine(line: LineValue) {
  return line === 7 || line === 9
}

export function isYinLine(line: LineValue) {
  return line === 6 || line === 8
}
