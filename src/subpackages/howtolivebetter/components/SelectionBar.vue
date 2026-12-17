<script setup lang="ts">
import { useI18n } from 'vue-i18n'

export interface TextSelectionPayload {
  text: string
  entryNum?: number
}

const emit = defineEmits<{
  share: [payload: TextSelectionPayload]
  comment: [payload: TextSelectionPayload]
  favorite: [payload: TextSelectionPayload]
}>()

const { t } = useI18n()
const selectedText = ref('')
const selectedEntryNum = ref<number | undefined>(undefined)
const sentences = ref<string[]>([])
const pickedIndexes = ref<number[]>([])

function stripMdForQuote(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function splitSentences(text: string): string[] {
  const clean = stripMdForQuote(text)
  if (!clean)
    return []
  const parts = clean
    .split(/(?<=[。！？；!?;\n])/)
    .map(s => s.trim())
    .filter(Boolean)
  return parts.length > 1 ? parts : [clean]
}

function syncPickedText() {
  if (!sentences.value.length)
    return
  const sorted = [...pickedIndexes.value].sort((a, b) => a - b)
  const merged = sorted.map(i => sentences.value[i]).filter(Boolean).join('')
  selectedText.value = merged.slice(0, 300)
}

function openFromLongPress(payload: TextSelectionPayload) {
  const list = splitSentences(payload.text)
  if (!list.length)
    return
  uni.vibrateShort?.({ type: 'light' })
  selectedEntryNum.value = payload.entryNum
  sentences.value = list
  // 默认选中全部（若较短）或前两句，用户可自由点选增减句子
  if (list.length <= 2) {
    pickedIndexes.value = list.map((_, idx) => idx)
  }
  else {
    pickedIndexes.value = [0]
  }
  syncPickedText()
}

function toggleSentence(idx: number) {
  const exists = pickedIndexes.value.includes(idx)
  if (exists) {
    if (pickedIndexes.value.length <= 1)
      return
    pickedIndexes.value = pickedIndexes.value.filter(i => i !== idx)
  }
  else {
    pickedIndexes.value = [...pickedIndexes.value, idx]
  }
  syncPickedText()
}

function selectAllSentences() {
  pickedIndexes.value = sentences.value.map((_, idx) => idx)
  syncPickedText()
}

function clearSelection() {
  selectedText.value = ''
  selectedEntryNum.value = undefined
  sentences.value = []
  pickedIndexes.value = []
  // #ifdef H5
  if (typeof window !== 'undefined')
    window.getSelection?.()?.removeAllRanges?.()
  // #endif
}

// #ifdef H5
function detectEntryNum(node: Node | null): number | undefined {
  let el: HTMLElement | null = node && node.nodeType === 1 ? node as HTMLElement : node?.parentElement || null
  while (el) {
    if (el.id && el.id.startsWith('entry-')) {
      const parsed = Number.parseInt(el.id.slice('entry-'.length), 10)
      if (Number.isFinite(parsed) && parsed > 0)
        return parsed
    }
    el = el.parentElement
  }
  return undefined
}

function readWindowSelection() {
  if (typeof window === 'undefined' || typeof document === 'undefined')
    return
  const activeTag = document.activeElement?.tagName?.toLowerCase()
  if (activeTag === 'input' || activeTag === 'textarea')
    return

  const sel = window.getSelection?.()
  const raw = sel ? sel.toString().replace(/\s+/g, ' ').trim() : ''
  if (raw.length >= 2) {
    sentences.value = []
    pickedIndexes.value = []
    selectedText.value = raw.slice(0, 300)
    selectedEntryNum.value = detectEntryNum(sel?.anchorNode || null)
  }
  else if (!sentences.value.length) {
    selectedText.value = ''
    selectedEntryNum.value = undefined
  }
}

let timer: ReturnType<typeof setTimeout> | null = null
function scheduleRead() {
  if (timer)
    clearTimeout(timer)
  timer = setTimeout(readWindowSelection, 120)
}

onMounted(() => {
  if (typeof document === 'undefined')
    return
  document.addEventListener('selectionchange', scheduleRead)
  document.addEventListener('mouseup', scheduleRead)
  document.addEventListener('touchend', scheduleRead)
})

onUnmounted(() => {
  if (timer)
    clearTimeout(timer)
  if (typeof document === 'undefined')
    return
  document.removeEventListener('selectionchange', scheduleRead)
  document.removeEventListener('mouseup', scheduleRead)
  document.removeEventListener('touchend', scheduleRead)
})
// #endif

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
  <view v-if="selectedText" class="sel-bar jn-bg-solid jn-border" @click.stop>
    <view class="sel-bar__preview">
      <text class="jn-text-secondary line-clamp-2 flex-1 text-[22rpx] leading-[1.5]">
        「{{ selectedText }}」
      </text>
      <view class="i-carbon-close jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" @click="clearSelection" />
    </view>

    <!-- 多句段落时展示可点选分句列表（适配微信小程序精准选句） -->
    <view v-if="sentences.length > 1" class="sel-sentences">
      <view class="mb-[10rpx] flex items-center justify-between">
        <text class="jn-text-tertiary text-[20rpx]">
          {{ pickedIndexes.length }}/{{ sentences.length }}
        </text>
        <text
          v-if="pickedIndexes.length < sentences.length"
          class="jn-primary text-[20rpx]"
          @click="selectAllSentences"
        >
          {{ t('common.all') }}
        </text>
      </view>
      <scroll-view scroll-y class="sel-sentences__scroll">
        <view class="sel-sentences__list">
          <view
            v-for="(seg, idx) in sentences"
            :key="idx"
            class="sel-sentence-chip"
            :class="{ 'is-picked': pickedIndexes.includes(idx) }"
            @click="toggleSentence(idx)"
          >
            <text>{{ seg }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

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
</template>

<style lang="scss" scoped>
.sel-bar {
  position: fixed;
  right: 24rpx;
  bottom: 32rpx;
  left: 24rpx;
  z-index: 160;
  padding: 20rpx 22rpx;
  border-width: 1rpx;
  border-style: solid;
  border-radius: var(--jn-radius-card);
  box-shadow: var(--jn-shadow-card);
}

.sel-bar__preview {
  display: flex;
  gap: 12rpx;
  align-items: flex-start;
  justify-content: space-between;
  padding-bottom: 14rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.sel-sentences {
  padding: 14rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.sel-sentences__scroll {
  max-height: 240rpx;
}

.sel-sentences__list {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.sel-sentence-chip {
  padding: 12rpx 16rpx;
  border-radius: 10rpx;
  font-size: 22rpx;
  line-height: 1.55;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);

  &.is-picked {
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
    border-color: var(--jn-color-primary);
    font-weight: 600;
  }
}

.sel-bar__actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8rpx;
  padding-top: 14rpx;
}

.sel-action {
  display: flex;
  gap: 8rpx;
  align-items: center;
  justify-content: center;
  padding: 12rpx 0;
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
