<script setup lang="ts">
import type { ChapterEntry, CrossReference, ReaderFontSize, ReaderNote, TextMark } from '../types'
import { useI18n } from 'vue-i18n'
import { extractCrossReferences } from '../utils/catalog'
import RichMdText from './RichMdText.vue'

const props = defineProps<{
  entry: ChapterEntry
  bookmarked: boolean
  pulsing?: boolean
  fontSize?: ReaderFontSize
  compactMode?: boolean
  notes?: ReaderNote[]
  marks?: TextMark[]
}>()

const emit = defineEmits<{
  toggleBookmark: [id: string]
  jumpRef: [ref: CrossReference]
  share: [entry: ChapterEntry]
  annotate: [entry: ChapterEntry]
  longpressText: [payload: { text: string, entryNum: number }]
}>()

const { t } = useI18n()
const expanded = ref(false)
const sourceExpanded = ref(false)

watch(
  () => props.pulsing,
  (val) => {
    if (val)
      expanded.value = true
  },
  { immediate: true },
)

const showFullDetail = computed(() => !props.compactMode || expanded.value)

const crossRefs = computed(() =>
  extractCrossReferences(`${props.entry.plain} ${props.entry.benefit} ${props.entry.note}`, props.entry.chapterNum),
)

const fontClass = computed(() => `font-scale--${props.fontSize || 'md'}`)

const metaTokens = computed(() => {
  const gradeLabel = props.entry.evidence === 'A'
    ? t('howtolivebetter.evidenceShortA')
    : props.entry.evidence === 'B'
      ? t('howtolivebetter.evidenceShortB')
      : t('howtolivebetter.evidenceShortC')
  const tokens: Array<{ text: string, tone?: 'a' | 'b' | 'c' | 'muted' }> = [
    {
      text: gradeLabel,
      tone: props.entry.evidence === 'A' ? 'a' : props.entry.evidence === 'B' ? 'b' : 'c',
    },
  ]
  const tags = props.entry.tags
  if (tags.metric)
    tokens.push({ text: tags.metric, tone: 'muted' })
  if (tags.money)
    tokens.push({ text: `${t('howtolivebetter.tags.money')} ${tags.money}`, tone: 'muted' })
  if (tags.time)
    tokens.push({ text: `${t('howtolivebetter.tags.time')} ${tags.time}`, tone: 'muted' })
  if (tags.willpower)
    tokens.push({ text: `${t('howtolivebetter.tags.willpower')} ${tags.willpower}`, tone: 'muted' })
  if (tags.gain)
    tokens.push({ text: `${t('howtolivebetter.tags.gain')} ${tags.gain}`, tone: 'muted' })
  return tokens
})

function copyEntry() {
  const lines = [
    `[${t('howtolivebetter.chapterNo', { num: props.entry.chapterNum })} · ${t('howtolivebetter.entryNo', { num: props.entry.entryNum })}] ${props.entry.title}`,
    props.entry.plain ? `${t('howtolivebetter.fields.plain')}: ${props.entry.plain}` : '',
    props.entry.cost ? `${t('howtolivebetter.fields.cost')}: ${props.entry.cost}` : '',
    props.entry.benefit ? `${t('howtolivebetter.fields.benefit')}: ${props.entry.benefit}` : '',
    t('howtolivebetter.evidenceLabel', { grade: props.entry.evidence }),
  ].filter(Boolean)

  uni.setClipboardData({
    data: lines.join('\n'),
    success: () => {
      uni.showToast({ icon: 'none', title: t('common.copied') })
    },
  })
}
</script>

<template>
  <view
    class="book-entry"
    :class="[fontClass, { 'is-pulsing': pulsing }]"
  >
    <!-- 条号 + 标题 + 极简右侧操作 -->
    <view class="book-entry__head">
      <text class="book-entry__idx">
        {{ String(entry.entryNum).padStart(2, '0') }}
      </text>
      <text class="book-entry__title jn-text-primary" user-select>
        {{ entry.title }}
      </text>
      <view class="book-entry__ops">
        <view class="book-op-btn" @click.stop="emit('share', entry)">
          <view class="i-carbon-share h-[26rpx] w-[26rpx]" />
        </view>
        <view class="book-op-btn" @click.stop="copyEntry">
          <view class="i-carbon-copy h-[26rpx] w-[26rpx]" />
        </view>
        <view
          class="book-op-btn"
          :class="{ 'is-active': bookmarked }"
          @click.stop="emit('toggleBookmark', entry.id)"
        >
          <view :class="bookmarked ? 'i-carbon-bookmark-filled' : 'i-carbon-bookmark'" class="h-[26rpx] w-[26rpx]" />
        </view>
      </view>
    </view>

    <!-- 极简无框元数据行 -->
    <view class="book-entry__meta">
      <template v-for="(token, idx) in metaTokens" :key="idx">
        <text v-if="idx > 0" class="meta-dot">
          ·
        </text>
        <text
          class="meta-item"
          :class="token.tone ? `meta-item--${token.tone}` : ''"
        >
          {{ token.text }}
        </text>
      </template>
    </view>

    <!-- 说人话：独立醒目核心结论块 -->
    <view
      v-if="entry.plain"
      class="book-entry__plain-wrap"
      @longpress.stop="emit('longpressText', { text: entry.plain, entryNum: entry.entryNum })"
    >
      <text class="field-kicker field-kicker--primary">
        {{ t('howtolivebetter.fields.plain') }}
      </text>
      <view class="book-entry__plain jn-text-primary">
        <RichMdText :text="entry.plain" :marks="marks" />
      </view>
    </view>

    <!-- 速览模式顶部展开/收起（展开时箭头朝下） -->
    <view
      v-if="compactMode"
      class="book-compact-toggle"
      @click.stop="expanded = !expanded"
    >
      <view
        class="book-caret-icon"
        :class="expanded ? 'i-carbon-caret-down' : 'i-carbon-caret-right'"
      />
      <text>{{ expanded ? t('howtolivebetter.collapseDetail') : t('howtolivebetter.expandDetail') }}</text>
    </view>

    <!-- 明显隔开的独立字段区块（成本 / 收益与依据 / 备注与边界） -->
    <view v-if="showFullDetail" class="book-entry__fields">
      <view
        v-if="entry.cost"
        class="field-section"
        @longpress.stop="emit('longpressText', { text: entry.cost, entryNum: entry.entryNum })"
      >
        <text class="field-kicker">
          {{ t('howtolivebetter.fields.cost') }}
        </text>
        <view class="field-body jn-text-secondary">
          <RichMdText :text="entry.cost" :marks="marks" />
        </view>
      </view>

      <view
        v-if="entry.benefit"
        class="field-section"
        @longpress.stop="emit('longpressText', { text: entry.benefit, entryNum: entry.entryNum })"
      >
        <text class="field-kicker">
          {{ t('howtolivebetter.fields.benefit') }}
        </text>
        <view class="field-body jn-text-secondary">
          <RichMdText :text="entry.benefit" :marks="marks" />
        </view>
      </view>

      <view
        v-if="entry.note"
        class="field-section"
        @longpress.stop="emit('longpressText', { text: entry.note, entryNum: entry.entryNum })"
      >
        <text class="field-kicker">
          {{ t('howtolivebetter.fields.note') }}
        </text>
        <view class="field-body jn-text-secondary">
          <RichMdText :text="entry.note" :marks="marks" />
        </view>
      </view>

      <!-- 虚线下划线交叉引用 -->
      <view v-if="crossRefs.length" class="field-section book-entry__refs">
        <text
          v-for="refItem in crossRefs"
          :key="`${refItem.chapterNum}-${refItem.entryNum}`"
          class="ref-link"
          @click.stop="emit('jumpRef', refItem)"
        >
          ↗ {{ refItem.label }}
        </text>
      </view>

      <!-- 原始文献折叠（自动拆分编号 + DOI/URL 可点击） -->
      <view v-if="entry.source" class="field-section book-source">
        <view class="book-source__toggle" @click.stop="sourceExpanded = !sourceExpanded">
          <view
            class="book-caret-icon"
            :class="sourceExpanded ? 'i-carbon-caret-down' : 'i-carbon-caret-right'"
          />
          <text class="book-source__label">
            {{ sourceExpanded ? t('howtolivebetter.hideSource') : t('howtolivebetter.showSource') }}
          </text>
        </view>
        <view v-if="sourceExpanded" class="book-source__body">
          <RichMdText :text="entry.source" mode="source" :marks="marks" />
        </view>
      </view>
    </view>

    <!-- 速览模式底部收起（仅展开时显示，箭头朝上） -->
    <view
      v-if="compactMode && expanded"
      class="book-compact-toggle"
      @click.stop="expanded = false"
    >
      <view class="book-caret-icon i-carbon-caret-up" />
      <text>{{ t('howtolivebetter.collapseDetail') }}</text>
    </view>

    <!-- 起点读书风格：条目底部想法气泡（点击弹出想法抽屉） -->
    <view class="qidian-entry-footer">
      <view
        class="qidian-comment-pill"
        :class="{ 'has-notes': notes && notes.length > 0 }"
        @click.stop="emit('annotate', entry)"
      >
        <view class="i-carbon-chat h-[24rpx] w-[24rpx]" />
        <text>
          {{ notes && notes.length > 0 ? t('howtolivebetter.annotation.qidianCount', { count: notes.length }) : t('howtolivebetter.annotation.qidianWrite') }}
        </text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.book-entry {
  padding: 36rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);
  user-select: none;

  &:last-child {
    border-bottom: 0;
  }

  &.is-pulsing {
    border-radius: 12rpx;
    animation: entry-locate-pulse 1.5s ease-out;
  }
}

@keyframes entry-locate-pulse {
  0% {
    background-color: transparent;
    transform: scale(1);
  }

  22% {
    background-color: var(--jn-color-primary-soft);
    transform: scale(1.012);
  }

  55% {
    background-color: transparent;
    transform: scale(1);
  }

  78% {
    background-color: var(--jn-color-primary-soft);
    transform: scale(1.008);
  }

  100% {
    background-color: transparent;
    transform: scale(1);
  }
}

.qidian-entry-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 20rpx;
}

.qidian-comment-pill {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
  font-size: 21rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);

  &.has-notes {
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
    border-color: var(--jn-color-primary);
    font-weight: 600;
  }

  &:active {
    opacity: 0.78;
  }
}

.book-entry__head {
  display: flex;
  gap: 14rpx;
  align-items: baseline;
}

.book-entry__idx {
  flex-shrink: 0;
  min-width: 38rpx;
  font-size: 22rpx;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-text-tertiary);
}

.book-entry__title {
  flex: 1;
  min-width: 0;
  font-weight: 700;
  user-select: text;
}

.book-entry__ops {
  display: flex;
  flex-shrink: 0;
  gap: 6rpx;
  align-items: center;
  margin-left: 8rpx;
}

.book-op-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  color: var(--jn-color-text-tertiary);

  &.is-active {
    color: var(--jn-color-primary);
  }

  &:active {
    opacity: 0.7;
  }
}

.book-entry__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6rpx 10rpx;
  align-items: baseline;
  margin-top: 10rpx;
  padding-left: 52rpx;
  font-size: 21rpx;
  line-height: 1.5;
}

.meta-dot {
  color: var(--jn-color-text-tertiary);
  opacity: 0.6;
}

.meta-item--a {
  font-weight: 700;
  color: var(--jn-color-success);
}

.meta-item--b {
  font-weight: 600;
  color: var(--jn-color-warning);
}

.meta-item--c,
.meta-item--muted {
  color: var(--jn-color-text-tertiary);
}

.book-entry__plain-wrap {
  margin-top: 22rpx;
  margin-left: 52rpx;
  padding: 6rpx 0 6rpx 18rpx;
  border-left: 4rpx solid var(--jn-color-primary);
}

.book-entry__plain {
  display: block;
  margin-top: 8rpx;
  user-select: text;
}

.book-entry__fields {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  margin-top: 26rpx;
  padding-left: 52rpx;
}

.field-section {
  padding-top: 20rpx;
  border-top: 1rpx dashed var(--jn-color-divider);
}

.field-kicker {
  display: block;
  font-size: 21rpx;
  font-weight: 700;
  color: var(--jn-color-text-tertiary);
  letter-spacing: 1.5rpx;
}

.field-kicker--primary {
  color: var(--jn-color-primary);
}

.field-body {
  display: block;
  margin-top: 8rpx;
  word-break: break-word;
  user-select: text;
}

.book-entry__refs {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx 22rpx;
}

.ref-link {
  font-size: 22rpx;
  color: var(--jn-color-primary);
  border-bottom: 1rpx dashed var(--jn-color-primary);
  padding-bottom: 2rpx;

  &:active {
    opacity: 0.75;
  }
}

.book-source__toggle {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;

  &:active {
    color: var(--jn-color-text-primary);
  }
}

.book-caret-icon {
  flex-shrink: 0;
  width: 24rpx;
  height: 24rpx;
}

.book-source__label {
  font-size: 22rpx;
}

.book-source__body {
  display: block;
  margin-top: 10rpx;
  padding-left: 18rpx;
  font-size: 21rpx;
  line-height: 1.65;
  word-break: break-all;
  border-left: 2rpx solid var(--jn-color-divider);
  user-select: text;
}

.book-compact-toggle {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  margin-top: 18rpx;
  padding-left: 52rpx;
  font-size: 22rpx;
  color: var(--jn-color-text-tertiary);

  &:active {
    color: var(--jn-color-primary);
  }
}

.entry-annotations {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 24rpx;
  margin-left: 52rpx;
  padding-top: 18rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.anno-item {
  padding: 14rpx 18rpx;
  background: var(--jn-color-surface-muted);
  border-left: 4rpx solid var(--jn-color-primary);
  border-radius: 0 10rpx 10rpx 0;
}

.anno-item--note {
  border-left-color: var(--jn-color-accent);
}

.anno-item.is-note-focused {
  animation: note-focus-pulse 1.8s ease-out;
}

@keyframes note-focus-pulse {
  0% {
    background: var(--jn-color-primary-soft);
    box-shadow: 0 0 0 0 var(--jn-color-primary-soft);
    transform: scale(1);
  }

  20% {
    background: var(--jn-color-primary-soft);
    box-shadow: 0 0 0 8rpx var(--jn-color-primary-soft);
    transform: scale(1.015);
  }

  45% {
    background: var(--jn-color-surface-muted);
    box-shadow: 0 0 0 2rpx var(--jn-color-primary-soft);
    transform: scale(1);
  }

  68% {
    background: var(--jn-color-primary-soft);
    box-shadow: 0 0 0 8rpx var(--jn-color-primary-soft);
    transform: scale(1.012);
  }

  100% {
    background: var(--jn-color-surface-muted);
    box-shadow: 0 0 0 0 transparent;
    transform: scale(1);
  }
}

.anno-quote {
  padding-left: 12rpx;
  border-left: 2rpx solid var(--jn-color-divider);
}

.anno-mini-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38rpx;
  height: 38rpx;
  color: var(--jn-color-text-tertiary);

  &:active {
    color: var(--jn-color-primary);
  }
}

.font-scale--sm {
  .book-entry__title {
    font-size: 29rpx;
    line-height: 1.4;
  }

  .book-entry__plain,
  .field-body {
    font-size: 25rpx;
    line-height: 1.72;
  }
}

.font-scale--md {
  .book-entry__title {
    font-size: 33rpx;
    line-height: 1.4;
  }

  .book-entry__plain,
  .field-body {
    font-size: 28rpx;
    line-height: 1.78;
  }
}

.font-scale--lg {
  .book-entry__title {
    font-size: 37rpx;
    line-height: 1.4;
  }

  .book-entry__plain,
  .field-body {
    font-size: 32rpx;
    line-height: 1.84;
  }
}
</style>
