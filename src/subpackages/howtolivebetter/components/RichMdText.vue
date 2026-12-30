<script setup lang="ts">
import type { TextMark } from '../types'
import { useI18n } from 'vue-i18n'

interface MdToken {
  type: 'text' | 'bold' | 'code' | 'italic' | 'link'
  text: string
  url?: string
  userBold?: boolean
  userUnderline?: boolean
}

const props = withDefaults(defineProps<{
  text: string
  mode?: 'inline' | 'source'
  marks?: TextMark[]
}>(), {
  mode: 'inline',
  marks: () => [],
})

const { t } = useI18n()

// H5 保留原生鼠标划词，微信小程序关闭原生 user-select 避免吞掉长按选句写想法事件
let enableNativeSelect = true
// #ifdef MP-WEIXIN
enableNativeSelect = false
// #endif

function formatUrlLabel(url: string): string {
  const doiMatch = url.match(/doi\.org\/(.+)$/i)
  if (doiMatch)
    return `DOI: ${doiMatch[1]}`
  const clean = url.replace(/^https?:\/\/(?:www\.)?/i, '')
  return clean.length > 44 ? `${clean.slice(0, 42)}…` : clean
}

function tokenizeLine(input: string): MdToken[] {
  const tokens: MdToken[] = []
  // 匹配：[标题](url) | **加粗** | `代码` | *斜体* | 裸 http(s) 链接
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|\*([^*\n]+)\*|(https?:\/\/[^\s，。；、）】」》<>]+)/g
  let lastIdx = 0
  let match = pattern.exec(input)

  while (match !== null) {
    if (match.index > lastIdx) {
      tokens.push({ type: 'text', text: input.slice(lastIdx, match.index) })
    }

    if (match[1] && match[2]) {
      tokens.push({ type: 'link', text: match[1], url: match[2] })
    }
    else if (match[3]) {
      tokens.push({ type: 'bold', text: match[3] })
    }
    else if (match[4]) {
      tokens.push({ type: 'code', text: match[4] })
    }
    else if (match[5]) {
      tokens.push({ type: 'italic', text: match[5] })
    }
    else if (match[6]) {
      const rawUrl = match[6]
      const cleanUrl = rawUrl.replace(/[.,;)]+$/, '')
      const trailing = rawUrl.slice(cleanUrl.length)
      tokens.push({ type: 'link', text: formatUrlLabel(cleanUrl), url: cleanUrl })
      if (trailing)
        tokens.push({ type: 'text', text: trailing })
    }

    lastIdx = pattern.lastIndex
    match = pattern.exec(input)
  }

  if (lastIdx < input.length) {
    tokens.push({ type: 'text', text: input.slice(lastIdx) })
  }
  return tokens
}

function applyUserMarks(tokens: MdToken[], marks: TextMark[]): MdToken[] {
  if (!marks.length || !tokens.length)
    return tokens
  let result = tokens
  for (const mark of marks) {
    const needle = mark.text?.trim()
    if (!needle)
      continue
    const next: MdToken[] = []
    for (const tok of result) {
      if (tok.type === 'link' || !tok.text.includes(needle)) {
        next.push(tok)
        continue
      }
      const parts = tok.text.split(needle)
      parts.forEach((part, idx) => {
        if (part)
          next.push({ ...tok, text: part })
        if (idx < parts.length - 1) {
          next.push({
            ...tok,
            text: needle,
            userBold: tok.userBold || mark.style === 'bold',
            userUnderline: tok.userUnderline || mark.style === 'underline',
          })
        }
      })
    }
    result = next
  }
  return result
}

const paragraphs = computed(() => {
  const raw = (props.text || '').trim()
  if (!raw)
    return []

  const activeMarks = props.marks || []
  if (props.mode === 'source') {
    return raw
      .split(/\s*;\s+(?=[A-Z\u4E00-\u9FA5])|\n+/)
      .map(item => item.trim())
      .filter(Boolean)
      .map(item => applyUserMarks(tokenizeLine(item), activeMarks))
  }

  return raw
    .split(/\n+/)
    .map(item => item.trim())
    .filter(Boolean)
    .map(item => applyUserMarks(tokenizeLine(item), activeMarks))
})

function openLink(url?: string) {
  if (!url)
    return
  // #ifdef H5
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer')
    return
  }
  // #endif
  uni.setClipboardData({
    data: url,
    success: () => {
      uni.showToast({
        icon: 'none',
        title: t('howtolivebetter.linkCopiedHint'),
      })
    },
  })
}
</script>

<template>
  <view v-if="mode === 'source'" class="md-source-list">
    <view v-for="(tokens, pIdx) in paragraphs" :key="pIdx" class="md-source-item">
      <text class="md-source-num">
        {{ pIdx + 1 }}.
      </text>
      <view class="md-source-content">
        <template v-for="(tok, tIdx) in tokens" :key="tIdx">
          <text
            v-if="tok.type === 'link'"
            class="md-link md-link--chip"
            @click.stop="openLink(tok.url)"
          >
            ↗ {{ tok.text }}
          </text>
          <text
            v-else-if="tok.type === 'bold'"
            class="md-bold"
            :class="{ 'md-user-bold': tok.userBold, 'md-user-underline': tok.userUnderline }"
            :user-select="enableNativeSelect"
          >
            {{ tok.text }}
          </text>
          <text
            v-else-if="tok.type === 'code'"
            class="md-code"
            :class="{ 'md-user-bold': tok.userBold, 'md-user-underline': tok.userUnderline }"
            :user-select="enableNativeSelect"
          >
            {{ tok.text }}
          </text>
          <text
            v-else-if="tok.type === 'italic'"
            class="md-italic"
            :class="{ 'md-user-bold': tok.userBold, 'md-user-underline': tok.userUnderline }"
            :user-select="enableNativeSelect"
          >
            {{ tok.text }}
          </text>
          <text
            v-else
            :class="{ 'md-user-bold': tok.userBold, 'md-user-underline': tok.userUnderline }"
            :user-select="enableNativeSelect"
          >
            {{ tok.text }}
          </text>
        </template>
      </view>
    </view>
  </view>

  <view v-else class="md-inline-wrap">
    <view v-for="(tokens, pIdx) in paragraphs" :key="pIdx" class="md-para">
      <template v-for="(tok, tIdx) in tokens" :key="tIdx">
        <text
          v-if="tok.type === 'link'"
          class="md-link"
          @click.stop="openLink(tok.url)"
        >
          {{ tok.text }} ↗
        </text>
        <text
          v-else-if="tok.type === 'bold'"
          class="md-bold"
          :class="{ 'md-user-bold': tok.userBold, 'md-user-underline': tok.userUnderline }"
          :user-select="enableNativeSelect"
        >
          {{ tok.text }}
        </text>
        <text
          v-else-if="tok.type === 'code'"
          class="md-code"
          :class="{ 'md-user-bold': tok.userBold, 'md-user-underline': tok.userUnderline }"
          :user-select="enableNativeSelect"
        >
          {{ tok.text }}
        </text>
        <text
          v-else-if="tok.type === 'italic'"
          class="md-italic"
          :class="{ 'md-user-bold': tok.userBold, 'md-user-underline': tok.userUnderline }"
          :user-select="enableNativeSelect"
        >
          {{ tok.text }}
        </text>
        <text
          v-else
          :class="{ 'md-user-bold': tok.userBold, 'md-user-underline': tok.userUnderline }"
          :user-select="enableNativeSelect"
        >
          {{ tok.text }}
        </text>
      </template>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.md-inline-wrap {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.md-para {
  display: block;
  word-break: break-word;
}

.md-bold {
  font-weight: 700;
  color: var(--jn-color-text-primary);
}

.md-user-bold {
  font-weight: 800;
  color: var(--jn-color-text-primary);
}

.md-user-underline {
  padding-bottom: 2rpx;
  border-bottom: 3rpx solid var(--jn-color-primary);
}

.md-italic {
  font-style: italic;
}

.md-code {
  padding: 2rpx 10rpx;
  margin: 0 4rpx;
  font-family: monospace;
  font-size: 0.9em;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 6rpx;
}

.md-link {
  color: var(--jn-color-primary);
  text-decoration: underline;
  text-underline-offset: 4rpx;
  word-break: break-all;
}

.md-link--chip {
  display: inline;
  padding: 2rpx 8rpx;
  font-size: 0.92em;
  text-decoration: none;
  background: var(--jn-color-primary-soft);
  border-radius: 6rpx;
}

.md-source-list {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.md-source-item {
  display: flex;
  gap: 10rpx;
  align-items: flex-start;
  padding: 12rpx 14rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-divider);
  border-radius: 10rpx;
}

.md-source-num {
  flex-shrink: 0;
  font-size: 21rpx;
  font-weight: 700;
  line-height: 1.65;
  color: var(--jn-color-primary);
}

.md-source-content {
  flex: 1;
  min-width: 0;
  font-size: 22rpx;
  line-height: 1.68;
  color: var(--jn-color-text-secondary);
  word-break: break-word;
}
</style>
