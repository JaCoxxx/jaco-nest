<script setup lang="ts">
import type { TextMark, TextMarkStyle } from '../types'
import { useI18n } from 'vue-i18n'

export interface TextSelectionPayload {
  text: string
  entryNum?: number
}

const props = withDefaults(defineProps<{
  marks?: TextMark[]
}>(), {
  marks: () => [],
})

const emit = defineEmits<{
  share: [payload: TextSelectionPayload]
  comment: [payload: TextSelectionPayload]
  favorite: [payload: TextSelectionPayload]
  mark: [payload: { text: string, entryNum?: number, style: TextMarkStyle }]
}>()

const { t } = useI18n()
const visible = ref(false)
const chars = ref<string[]>([])
const startIdx = ref(0)
const endIdx = ref(0)
const pickPhase = ref<'start' | 'end'>('start')
const selectedEntryNum = ref<number | undefined>(undefined)

function stripMdForQuote(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

const selectedText = computed(() => {
  if (!chars.value.length)
    return ''
  const a = Math.max(0, Math.min(startIdx.value, endIdx.value))
  const b = Math.min(chars.value.length - 1, Math.max(startIdx.value, endIdx.value))
  return chars.value.slice(a, b + 1).join('').trim().slice(0, 300)
})

const rangeStart = computed(() => Math.min(startIdx.value, endIdx.value))
const rangeEnd = computed(() => Math.max(startIdx.value, endIdx.value))

const isBoldActive = computed(() => {
  const txt = selectedText.value
  if (!txt)
    return false
  return props.marks.some(m => m.text === txt && m.entryNum === selectedEntryNum.value && m.style === 'bold')
})

const isUnderlineActive = computed(() => {
  const txt = selectedText.value
  if (!txt)
    return false
  return props.marks.some(m => m.text === txt && m.entryNum === selectedEntryNum.value && m.style === 'underline')
})

function openFromLongPress(payload: TextSelectionPayload) {
  const clean = stripMdForQuote(payload.text)
  const list = Array.from(clean)
  if (!list.length)
    return
  uni.vibrateShort?.({ type: 'light' })
  selectedEntryNum.value = payload.entryNum
  chars.value = list
  startIdx.value = 0
  endIdx.value = Math.min(list.length - 1, 28)
  pickPhase.value = 'start'
  visible.value = true
}

function onTapChar(idx: number) {
  if (pickPhase.value === 'start') {
    startIdx.value = idx
    endIdx.value = idx
    pickPhase.value = 'end'
  }
  else {
    endIdx.value = idx
    pickPhase.value = 'start'
  }
}

function nudgeStart(delta: number) {
  const next = Math.max(0, Math.min(chars.value.length - 1, rangeStart.value + delta))
  startIdx.value = next
  if (endIdx.value < next)
    endIdx.value = next
}

function nudgeEnd(delta: number) {
  const next = Math.max(0, Math.min(chars.value.length - 1, rangeEnd.value + delta))
  endIdx.value = next
  if (startIdx.value > next)
    startIdx.value = next
}

function selectAllChars() {
  startIdx.value = 0
  endIdx.value = Math.max(0, chars.value.length - 1)
  pickPhase.value = 'start'
}

function clearSelection() {
  visible.value = false
  chars.value = []
  selectedEntryNum.value = undefined
  startIdx.value = 0
  endIdx.value = 0
  pickPhase.value = 'start'
}

function emitMark(style: TextMarkStyle) {
  if (!selectedText.value)
    return
  emit('mark', {
    text: selectedText.value,
    entryNum: selectedEntryNum.value,
    style,
  })
}

function copySelected() {
  if (!selectedText.value)
    return
  const text = selectedText.value
  clearSelection()
  uni.setClipboardData({
    data: text,
    success: () => {
      uni.showToast({ icon: 'none', title: t('common.copied') })
    },
  })
}

function trigger(action: 'share' | 'comment' | 'favorite') {
  if (!selectedText.value)
    return
  const payload: TextSelectionPayload = {
    text: selectedText.value,
    entryNum: selectedEntryNum.value,
  }
  clearSelection()
  if (action === 'share')
    emit('share', payload)
  else if (action === 'favorite')
    emit('favorite', payload)
  else
    emit('comment', payload)
}

defineExpose({
  openFromLongPress,
  clearSelection,
})
</script>

<template>
  <view v-if="visible" class="sel-mask" @click="clearSelection">
    <view class="sel-sheet jn-bg-solid jn-border" @click.stop>
      <view class="sel-head">
        <view class="min-w-0 flex-1">
          <text class="jn-text-primary block text-[30rpx] font-bold">
            {{ t('howtolivebetter.annotation.selectModalTitle') }}
          </text>
          <text class="jn-text-tertiary mt-[4rpx] block text-[21rpx]">
            {{ t('howtolivebetter.annotation.selectHint') }}
          </text>
        </view>
        <view class="flex shrink-0 items-center gap-[14rpx]">
          <text class="sel-all-btn" @click="selectAllChars">
            {{ t('howtolivebetter.annotation.selectAll') }}
          </text>
          <view class="sel-close-btn" @click="clearSelection">
            <view class="i-carbon-close h-[32rpx] w-[32rpx]" />
          </view>
        </view>
      </view>

      <!-- 实时预览当前选区与加粗/下划线效果 -->
      <view class="sel-preview">
        <text
          class="sel-preview__text"
          :class="{ 'is-bold': isBoldActive, 'is-underline': isUnderlineActive }"
        >
          「{{ selectedText || '…' }}」
        </text>
      </view>

      <!-- 自由逐字点选区域 -->
      <scroll-view scroll-y class="sel-chars-scroll">
        <view class="sel-chars-grid">
          <text
            v-for="(ch, idx) in chars"
            :key="idx"
            class="sel-char"
            :class="{
              'is-picked': idx >= rangeStart && idx <= rangeEnd,
              'is-edge': idx === rangeStart || idx === rangeEnd,
            }"
            @click="onTapChar(idx)"
          >
            {{ ch }}
          </text>
        </view>
      </scroll-view>

      <!-- 起点/终点微调 -->
      <view class="sel-nudge-row">
        <view class="nudge-group">
          <text class="jn-text-tertiary text-[21rpx]">
            {{ t('howtolivebetter.annotation.startCursor') }}
          </text>
          <text class="nudge-btn" @click="nudgeStart(-1)">
            ◀
          </text>
          <text class="nudge-btn" @click="nudgeStart(1)">
            ▶
          </text>
        </view>
        <view class="nudge-group">
          <text class="jn-text-tertiary text-[21rpx]">
            {{ t('howtolivebetter.annotation.endCursor') }}
          </text>
          <text class="nudge-btn" @click="nudgeEnd(-1)">
            ◀
          </text>
          <text class="nudge-btn" @click="nudgeEnd(1)">
            ▶
          </text>
        </view>
      </view>

      <!-- 正文样式标注：加粗 / 下划线 -->
      <view class="sel-style-row">
        <view class="style-btn" :class="{ 'is-active': isBoldActive }" @click="emitMark('bold')">
          <text class="style-glyph style-glyph--bold">
            B
          </text>
          <text>{{ t('howtolivebetter.annotation.boldAction') }}</text>
        </view>
        <view class="style-btn" :class="{ 'is-active': isUnderlineActive }" @click="emitMark('underline')">
          <text class="style-glyph style-glyph--underline">
            U
          </text>
          <text>{{ t('howtolivebetter.annotation.underlineAction') }}</text>
        </view>
      </view>

      <!-- 常用动作 -->
      <view class="sel-bar__actions">
        <view class="sel-action" @click="copySelected">
          <view class="i-carbon-copy h-[26rpx] w-[26rpx]" />
          <text>{{ t('common.copy') }}</text>
        </view>
        <view class="sel-action" @click="trigger('favorite')">
          <view class="i-carbon-bookmark h-[26rpx] w-[26rpx]" />
          <text>{{ t('howtolivebetter.annotation.favoriteAction') }}</text>
        </view>
        <view class="sel-action" @click="trigger('share')">
          <view class="i-carbon-share h-[26rpx] w-[26rpx]" />
          <text>{{ t('howtolivebetter.annotation.shareAction') }}</text>
        </view>
        <view class="sel-action sel-action--primary" @click="trigger('comment')">
          <view class="i-carbon-chat h-[26rpx] w-[26rpx]" />
          <text>{{ t('howtolivebetter.annotation.commentAction') }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.sel-mask {
  position: fixed;
  inset: 0;
  z-index: 1600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx 24rpx;
  background: rgb(0 0 0 / 50%);
  box-sizing: border-box;
}

.sel-sheet {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 82vh;
  padding: 28rpx 26rpx 24rpx;
  border-width: 1rpx;
  border-style: solid;
  border-radius: 28rpx;
  box-shadow: var(--jn-shadow-card);
  box-sizing: border-box;
}

.sel-head {
  display: flex;
  gap: 14rpx;
  align-items: flex-start;
  justify-content: space-between;
}

.sel-all-btn {
  padding: 6rpx 16rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.sel-close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48rpx;
  height: 48rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border-radius: 50%;
}

.sel-preview {
  padding: 16rpx 18rpx;
  margin-top: 16rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 14rpx;
}

.sel-preview__text {
  display: -webkit-box;
  overflow: hidden;
  font-size: 24rpx;
  line-height: 1.55;
  color: var(--jn-color-text-primary);
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;

  &.is-bold {
    font-weight: 800;
  }

  &.is-underline {
    text-decoration: underline;
    text-decoration-color: var(--jn-color-primary);
    text-decoration-thickness: 3rpx;
    text-underline-offset: 4rpx;
  }
}

.sel-chars-scroll {
  max-height: 360rpx;
  padding: 14rpx 6rpx;
  margin-top: 14rpx;
  border-top: 1rpx solid var(--jn-color-divider);
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.sel-chars-grid {
  display: flex;
  flex-wrap: wrap;
  row-gap: 8rpx;
}

.sel-char {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44rpx;
  height: 52rpx;
  padding: 0 4rpx;
  font-size: 28rpx;
  line-height: 1;
  color: var(--jn-color-text-primary);
  border-radius: 8rpx;

  &.is-picked {
    font-weight: 600;
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
  }

  &.is-edge {
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
  }
}

.sel-nudge-row {
  display: flex;
  gap: 12rpx;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.nudge-group {
  display: flex;
  gap: 8rpx;
  align-items: center;
}

.nudge-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48rpx;
  height: 44rpx;
  font-size: 20rpx;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border-radius: 10rpx;
}

.sel-style-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12rpx;
  padding: 14rpx 0 8rpx;
}

.style-btn {
  display: flex;
  gap: 10rpx;
  align-items: center;
  justify-content: center;
  height: 68rpx;
  font-size: 25rpx;
  font-weight: 600;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 14rpx;

  &.is-active {
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
    border-color: var(--jn-color-primary);
  }
}

.style-glyph {
  font-family: Georgia, serif;
  font-size: 28rpx;
}

.style-glyph--bold {
  font-weight: 800;
}

.style-glyph--underline {
  text-decoration: underline;
  text-underline-offset: 4rpx;
}

.sel-bar__actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8rpx;
  padding-top: 10rpx;
}

.sel-action {
  display: flex;
  gap: 6rpx;
  align-items: center;
  justify-content: center;
  padding: 14rpx 0;
  font-size: 23rpx;
  font-weight: 600;
  color: var(--jn-color-text-primary);
  border-radius: var(--jn-radius-control);

  &:active {
    background: var(--jn-color-surface-muted);
  }
}

.sel-action--primary {
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}
</style>
