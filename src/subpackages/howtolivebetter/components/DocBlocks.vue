<script setup lang="ts">
import type { TextMark } from '../types'
import RichMdText from './RichMdText.vue'

interface DocBlockHeading { type: 'heading', text: string }
interface DocBlockQuote { type: 'quote', text: string }
interface DocBlockList { type: 'list', items: string[] }
interface DocBlockTable { type: 'table', headers: string[], rows: string[][] }
interface DocBlockParagraph { type: 'paragraph', text: string }

type DocBlock = DocBlockHeading | DocBlockQuote | DocBlockList | DocBlockTable | DocBlockParagraph

const props = defineProps<{
  lines: string[]
  marks?: TextMark[]
}>()

const emit = defineEmits<{
  longpressText: [payload: { text: string }]
}>()

function isTableRow(line: string): boolean {
  const trimmed = line.trim()
  return trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2
}

function isTableSeparator(cells: string[]): boolean {
  return cells.length > 0 && cells.every(cell => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, '')))
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .slice(1, -1)
    .split('|')
    .map(cell => cell.trim())
}

const blocks = computed<DocBlock[]>(() => {
  const result: DocBlock[] = []
  let i = 0

  while (i < props.lines.length) {
    const raw = props.lines[i]?.trim() || ''
    if (!raw) {
      i += 1
      continue
    }

    if (isTableRow(raw)) {
      const tableLines: string[][] = []
      while (i < props.lines.length && isTableRow(props.lines[i])) {
        const cells = splitTableCells(props.lines[i])
        if (!isTableSeparator(cells))
          tableLines.push(cells)
        i += 1
      }
      if (tableLines.length) {
        const [headers, ...rows] = tableLines
        result.push({ type: 'table', headers, rows })
      }
      continue
    }

    if (raw.startsWith('### ') || raw.startsWith('## ')) {
      result.push({ type: 'heading', text: raw.replace(/^#{2,3}\s+/, '').trim() })
      i += 1
      continue
    }

    if (raw.startsWith('> ')) {
      const quotes: string[] = []
      while (i < props.lines.length && props.lines[i].trim().startsWith('> ')) {
        quotes.push(props.lines[i].trim().slice(2).trim())
        i += 1
      }
      result.push({ type: 'quote', text: quotes.join('\n') })
      continue
    }

    if (raw.startsWith('- ') || /^\d+\.\s+/.test(raw)) {
      const items: string[] = []
      while (i < props.lines.length && (props.lines[i].trim().startsWith('- ') || /^\d+\.\s+/.test(props.lines[i].trim()))) {
        items.push(props.lines[i].trim().replace(/^(?:-\s+|\d+\.\s+)/, '').trim())
        i += 1
      }
      result.push({ type: 'list', items })
      continue
    }

    result.push({ type: 'paragraph', text: raw })
    i += 1
  }

  return result
})
</script>

<template>
  <view class="doc-blocks">
    <template v-for="(block, idx) in blocks" :key="idx">
      <view v-if="block.type === 'heading'" class="doc-heading">
        <view class="doc-heading__bar" />
        <text class="jn-text-primary text-[27rpx] font-bold">
          {{ block.text }}
        </text>
      </view>

      <view
        v-else-if="block.type === 'quote'"
        class="doc-quote"
        @longpress.stop="emit('longpressText', { text: block.text })"
      >
        <view class="jn-text-secondary text-[24rpx] leading-[1.7]">
          <RichMdText :text="block.text" :marks="marks" />
        </view>
      </view>

      <scroll-view v-else-if="block.type === 'table'" scroll-x class="doc-table-scroll">
        <view class="doc-table">
          <view class="doc-table__row doc-table__row--head">
            <view
              v-for="(head, hIdx) in block.headers"
              :key="`h-${hIdx}`"
              class="doc-table__cell doc-table__cell--head"
            >
              <RichMdText :text="head" :marks="marks" />
            </view>
          </view>
          <view
            v-for="(row, rIdx) in block.rows"
            :key="`r-${rIdx}`"
            class="doc-table__row"
            :class="{ 'doc-table__row--alt': rIdx % 2 === 1 }"
          >
            <view
              v-for="(cell, cIdx) in row"
              :key="`c-${rIdx}-${cIdx}`"
              class="doc-table__cell"
            >
              <RichMdText :text="cell" :marks="marks" />
            </view>
          </view>
        </view>
      </scroll-view>

      <view v-else-if="block.type === 'list'" class="doc-list">
        <view
          v-for="(item, lIdx) in block.items"
          :key="`li-${lIdx}`"
          class="doc-list__item"
          @longpress.stop="emit('longpressText', { text: item })"
        >
          <view class="doc-list__dot" />
          <view class="jn-text-secondary min-w-0 flex-1 text-[25rpx] leading-[1.7]">
            <RichMdText :text="item" :marks="marks" />
          </view>
        </view>
      </view>

      <view
        v-else
        class="jn-text-secondary block text-[26rpx] leading-[1.75]"
        @longpress.stop="emit('longpressText', { text: block.text })"
      >
        <RichMdText :text="block.text" :marks="marks" />
      </view>
    </template>
  </view>
</template>

<style lang="scss" scoped>
.doc-blocks {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.doc-heading {
  display: flex;
  gap: 12rpx;
  align-items: center;
  margin-top: 8rpx;
}

.doc-heading__bar {
  flex-shrink: 0;
  width: 8rpx;
  height: 28rpx;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.doc-quote {
  padding: 16rpx 20rpx;
  background: var(--jn-color-surface-muted);
  border-left: 6rpx solid var(--jn-color-primary);
  border-radius: 0 14rpx 14rpx 0;
}

.doc-list {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.doc-list__item {
  display: flex;
  gap: 14rpx;
  align-items: flex-start;
}

.doc-list__dot {
  flex-shrink: 0;
  width: 10rpx;
  height: 10rpx;
  margin-top: 16rpx;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.doc-table-scroll {
  width: 100%;
}

.doc-table {
  display: table;
  min-width: 100%;
  overflow: hidden;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 14rpx;
}

.doc-table__row {
  display: table-row;
}

.doc-table__row--head {
  background: var(--jn-color-primary-soft);
}

.doc-table__row--alt {
  background: var(--jn-color-surface-muted);
}

.doc-table__cell {
  display: table-cell;
  min-width: 150rpx;
  padding: 14rpx 18rpx;
  font-size: 23rpx;
  line-height: 1.55;
  color: var(--jn-color-text-secondary);
  vertical-align: top;
  border-right: 1rpx solid var(--jn-color-divider);
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-right: 0;
  }
}

.doc-table__cell--head {
  font-weight: 700;
  color: var(--jn-color-primary);
}
</style>
