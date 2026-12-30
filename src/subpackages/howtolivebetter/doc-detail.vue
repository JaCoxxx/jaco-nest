<script setup lang="ts">
import type { TextSelectionPayload } from './components/SelectionBar.vue'
import type { ReaderNote, TextMark, TextMarkStyle } from './types'
import { useI18n } from 'vue-i18n'
import AnnotationDrawer from './components/AnnotationDrawer.vue'
import DocBlocks from './components/DocBlocks.vue'
import SelectionBar from './components/SelectionBar.vue'
import ShareSheet from './components/ShareSheet.vue'
import { getDocById } from './utils/catalog'
import { buildBookSharePayload, buildDocSharePayload, buildQuoteSharePayload } from './utils/share'
import { addExcerpt, addNote, loadNotes, loadTextMarks, removeNote, toggleTextMark } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const localeStore = useLocaleStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)
const { isEnglish } = storeToRefs(localeStore)

const docId = ref('')
const doc = computed(() => getDocById(docId.value))
const shareOpen = ref(false)
const sharingQuote = ref('')
const annoOpen = ref(false)
const annoQuote = ref('')
const selectionBarRef = ref<InstanceType<typeof SelectionBar>>()
const notes = ref<ReaderNote[]>([])
const marks = ref<TextMark[]>([])
const pulseSectionIdx = ref<number | null>(null)
const menuVisible = ref(false)
const statusBarHeight = ref(0)
const topSafeOffset = ref(14)
const capsuleRightPad = ref(0)
const safeBottom = ref(0)

const targetKey = computed(() => `doc:${docId.value}`)

function refreshAnnotations() {
  if (!docId.value)
    return
  notes.value = loadNotes(targetKey.value)
  marks.value = loadTextMarks(targetKey.value)
}

const sharePayload = computed(() => {
  if (sharingQuote.value && doc.value) {
    return buildQuoteSharePayload(
      sharingQuote.value,
      `《${t('howtolivebetter.appTitle')}》${doc.value.shortTitle}`,
      `/subpackages/howtolivebetter/doc-detail?id=${encodeURIComponent(doc.value.id)}`,
      `id=${encodeURIComponent(doc.value.id)}`,
    )
  }
  return doc.value
    ? buildDocSharePayload(doc.value, t('howtolivebetter.appTitle'))
    : buildBookSharePayload(t('howtolivebetter.appTitle'), t('howtolivebetter.appSubtitle'))
})

function toggleReaderMenu() {
  menuVisible.value = !menuVisible.value
}

function handleBack() {
  if (getCurrentPages().length > 1) {
    uni.navigateBack()
    return
  }
  uni.reLaunch({ url: '/subpackages/howtolivebetter/docs' })
}

function openThoughts() {
  menuVisible.value = false
  annoQuote.value = ''
  annoOpen.value = true
}

function openDocShare() {
  menuVisible.value = false
  sharingQuote.value = ''
  shareOpen.value = true
}

onPageScroll(() => {
  if (menuVisible.value)
    menuVisible.value = false
})

function handleSelectionShare(sel: TextSelectionPayload) {
  sharingQuote.value = sel.text
  shareOpen.value = true
}

function handleSelectionComment(sel: TextSelectionPayload) {
  annoQuote.value = sel.text
  annoOpen.value = true
}

function handleSelectionFavorite(sel: TextSelectionPayload) {
  if (!doc.value)
    return
  addExcerpt({
    targetKey: targetKey.value,
    text: sel.text,
    sourceLabel: doc.value.shortTitle,
  })
  uni.showToast({ icon: 'none', title: t('howtolivebetter.annotation.excerptSavedToast') })
}

function handleLongPressText(payload: TextSelectionPayload) {
  menuVisible.value = false
  selectionBarRef.value?.openFromLongPress(payload)
}

function handleSelectionMark(payload: { text: string, entryNum?: number, style: TextMarkStyle }) {
  const res = toggleTextMark({
    targetKey: targetKey.value,
    entryNum: payload.entryNum,
    text: payload.text,
    style: payload.style,
  })
  marks.value = res.marks
  const toastKey = payload.style === 'bold'
    ? (res.active ? 'howtolivebetter.annotation.boldToggledOn' : 'howtolivebetter.annotation.boldToggledOff')
    : (res.active ? 'howtolivebetter.annotation.underlineToggledOn' : 'howtolivebetter.annotation.underlineToggledOff')
  uni.showToast({ icon: 'none', title: t(toastKey) })
}

function handleSaveNote(payload: { quote: string, content: string }) {
  addNote({ targetKey: targetKey.value, quote: payload.quote, content: payload.content })
  refreshAnnotations()
  uni.showToast({ icon: 'none', title: t('howtolivebetter.annotation.noteSavedToast') })
}

function handleRemoveNote(id: string) {
  removeNote(id)
  refreshAnnotations()
}

function scrollNoteToCenter(selector: string, retry = 0) {
  const winHeight = (() => {
    try {
      return uni.getWindowInfo().windowHeight || 667
    }
    catch {
      return 667
    }
  })()

  // #ifdef H5
  if (typeof document !== 'undefined') {
    const el = document.querySelector(selector) as HTMLElement | null
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (retry < 4)
      setTimeout(() => scrollNoteToCenter(selector, retry + 1), 100)
    return
  }
  // #endif

  const query = uni.createSelectorQuery()
  query.select(selector).boundingClientRect(() => {})
  query.selectViewport().scrollOffset(() => {})
  query.exec((res) => {
    const rect = res?.[0] as { top?: number, height?: number } | null
    const viewport = res?.[1] as { scrollTop?: number } | null
    if (rect && typeof rect.top === 'number' && viewport && typeof viewport.scrollTop === 'number') {
      const targetTop = Math.max(0, viewport.scrollTop + rect.top - (winHeight - (rect.height || 0)) / 2)
      uni.pageScrollTo({ scrollTop: targetTop, duration: 320 })
    }
    else if (retry < 4) {
      setTimeout(() => scrollNoteToCenter(selector, retry + 1), 100)
    }
  })
}

onLoad((query) => {
  try {
    const win = uni.getWindowInfo()
    statusBarHeight.value = win.statusBarHeight || 0
    safeBottom.value = win.safeAreaInsets?.bottom || 0
    // #ifdef MP-WEIXIN
    const menuRect = uni.getMenuButtonBoundingClientRect?.()
    if (menuRect && menuRect.bottom > 0) {
      topSafeOffset.value = Math.ceil(menuRect.bottom) + 12
      capsuleRightPad.value = Math.max(96, Math.ceil(win.windowWidth - menuRect.left) + 12)
    }
    else {
      topSafeOffset.value = statusBarHeight.value + 52
      capsuleRightPad.value = 96
    }
    // #endif
    // #ifndef MP-WEIXIN
    topSafeOffset.value = statusBarHeight.value + 16
    capsuleRightPad.value = 0
    // #endif
  }
  catch {
    statusBarHeight.value = 0
    topSafeOffset.value = 56
    capsuleRightPad.value = 96
    safeBottom.value = 0
  }
  const rawId = typeof query?.id === 'string' ? query.id : ''
  const targetNoteId = typeof query?.noteId === 'string' ? decodeURIComponent(query.noteId) : ''
  docId.value = decodeURIComponent(rawId)
  refreshAnnotations()
  if (targetNoteId && doc.value) {
    const matched = notes.value.find(n => n.id === targetNoteId)
    const quote = (matched?.quote || '').trim()
    let targetSecIdx = 0
    if (quote) {
      const idx = doc.value.sections.findIndex(sec =>
        sec.heading.includes(quote) || sec.items.some(line => line.includes(quote)),
      )
      if (idx >= 0)
        targetSecIdx = idx
    }
    nextTick(() => {
      setTimeout(() => {
        scrollNoteToCenter(`#doc-sec-${targetSecIdx}`)
        pulseSectionIdx.value = targetSecIdx
        setTimeout(() => {
          if (pulseSectionIdx.value === targetSecIdx)
            pulseSectionIdx.value = null
        }, 1600)
      }, 160)
    })
  }
})

onShow(() => {
  refreshAnnotations()
  themeStore.syncNativeChrome()
})

onShareAppMessage(() => ({
  title: sharePayload.value.title,
  path: sharePayload.value.path,
}))

onShareTimeline(() => ({
  title: sharePayload.value.title,
  query: sharePayload.value.query || '',
}))
</script>

<template>
  <!-- #ifdef MP-WEIXIN -->
  <page-meta
    :background-color="currentThemeMeta.bgColor"
    :background-color-top="currentThemeMeta.bgColor"
    :background-color-bottom="currentThemeMeta.bgColor"
    :page-style="`background-color: ${currentThemeMeta.bgColor}`"
  />
  <!-- #endif -->
  <view :class="themeClass" class="immersive-page" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />

    <!-- 沉浸式顶部弹出 Header（与章节详情页一致） -->
    <view
      class="reader-header"
      :class="{ 'is-open': menuVisible }"
      :style="{ paddingTop: `${statusBarHeight}px` }"
      @click.stop
    >
      <view class="reader-header__inner" :style="{ paddingRight: capsuleRightPad ? `${capsuleRightPad}px` : undefined }">
        <view class="reader-header__back" @click="handleBack">
          <view class="i-carbon-arrow-left h-[36rpx] w-[36rpx]" />
        </view>
        <text class="reader-header__title jn-text-primary">
          {{ doc ? doc.shortTitle : t('howtolivebetter.docsPage.title') }}
        </text>
        <view class="reader-header__spacer" />
      </view>
    </view>

    <!-- 正文区：点击呼出 / 收起顶底栏 -->
    <view
      class="immersive-body"
      :style="{ paddingTop: `${topSafeOffset}px` }"
      @click="toggleReaderMenu"
    >
      <view class="htlb-sheet mb-[40rpx]">
        <template v-if="doc">
          <view class="article-head">
            <text class="article-kicker">
              {{ doc.group === 'timeline' ? t('howtolivebetter.docsPage.timelineGroup') : t('howtolivebetter.docsPage.guideGroup') }}
            </text>
            <text class="jn-text-primary mt-[10rpx] block text-[38rpx] font-bold leading-[1.3]">
              {{ doc.title }}
            </text>
            <text v-if="doc.summary" class="jn-text-secondary mt-[14rpx] block text-[25rpx] leading-[1.7]">
              {{ doc.summary }}
            </text>
            <text v-if="isEnglish" class="jn-text-tertiary mt-[12rpx] block text-[21rpx] leading-[1.55]">
              {{ t('howtolivebetter.bilingualFallback') }}
            </text>
          </view>

          <view
            v-for="(section, sIdx) in doc.sections"
            :id="`doc-sec-${sIdx}`"
            :key="`sec-${sIdx}`"
            class="article-section"
            :class="{ 'is-pulsing': pulseSectionIdx === sIdx }"
          >
            <text v-if="section.heading" class="jn-text-primary mb-[16rpx] block text-[32rpx] font-bold leading-[1.35]">
              {{ section.heading }}
            </text>
            <DocBlocks :lines="section.items" :marks="marks" @longpress-text="handleLongPressText" />
          </view>
        </template>

        <view v-else class="py-[64rpx] text-center">
          <text class="jn-text-tertiary text-[25rpx]">
            {{ t('common.empty') }}
          </text>
        </view>
      </view>
    </view>

    <!-- 沉浸式底部弹出操作栏（想法 + 分享） -->
    <view
      class="reader-dock"
      :class="{ 'is-open': menuVisible }"
      :style="{ paddingBottom: `${safeBottom + 10}px` }"
      @click.stop
    >
      <view class="dock-bar">
        <view class="dock-item" @click="openThoughts">
          <view class="i-carbon-chat h-[34rpx] w-[34rpx]" />
          <text class="text-[21rpx]">
            {{ notes.length ? t('howtolivebetter.annotation.qidianCount', { count: notes.length }) : t('howtolivebetter.annotation.qidianDrawerTitle') }}
          </text>
        </view>
        <view class="dock-item" @click="openDocShare">
          <view class="i-carbon-share h-[34rpx] w-[34rpx]" />
          <text class="text-[21rpx]">
            {{ t('common.share') }}
          </text>
        </view>
      </view>
    </view>

    <SelectionBar
      ref="selectionBarRef"
      :marks="marks"
      @share="handleSelectionShare"
      @comment="handleSelectionComment"
      @favorite="handleSelectionFavorite"
      @mark="handleSelectionMark"
    />
    <AnnotationDrawer
      v-model="annoOpen"
      :initial-quote="annoQuote"
      :context-label="doc?.shortTitle"
      :notes="notes"
      @save-note="handleSaveNote"
      @remove-note="handleRemoveNote"
      @share-quote="q => handleSelectionShare({ text: q })"
    />
    <ShareSheet v-model="shareOpen" :payload="sharePayload" />
  </view>
</template>

<style lang="scss" scoped>
.immersive-page {
  position: relative;
  min-height: 100vh;
}

.immersive-body {
  position: relative;
  z-index: 1;
  padding: 0 24rpx 48rpx;
}

.reader-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 120;
  background: var(--jn-color-surface);
  border-bottom: 1rpx solid var(--jn-color-divider);
  transform: translateY(-110%);
  opacity: 0;
  pointer-events: none;
  transition: transform 220ms ease, opacity 200ms ease;

  &.is-open {
    transform: translateY(0);
    opacity: 1;
    pointer-events: auto;
  }
}

.reader-header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  height: 88rpx;
  padding: 0 20rpx;
}

.reader-header__back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
  color: var(--jn-color-text-primary);
}

.reader-header__title {
  flex: 1;
  min-width: 0;
  text-align: center;
  font-size: 28rpx;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reader-header__spacer {
  width: 64rpx;
  height: 64rpx;
  flex-shrink: 0;
}

.reader-dock {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 120;
  background: var(--jn-color-surface);
  border-top: 1rpx solid var(--jn-color-divider);
  box-shadow: 0 -8rpx 32rpx rgba(0, 0, 0, 0.08);
  transform: translateY(110%);
  opacity: 0;
  pointer-events: none;
  transition: transform 220ms ease, opacity 200ms ease;

  &.is-open {
    transform: translateY(0);
    opacity: 1;
    pointer-events: auto;
  }
}

.dock-bar {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 14rpx 16rpx 8rpx;
}

.dock-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  min-width: 140rpx;
  padding: 8rpx 16rpx;
  color: var(--jn-color-text-secondary);
}

.htlb-sheet {
  padding: 28rpx 28rpx 36rpx;
  background: var(--jn-color-surface);
  border: 1rpx solid var(--jn-color-divider);
  border-radius: var(--jn-radius-card);
  backdrop-filter: var(--jn-card-backdrop-filter, none);
}

.article-head {
  padding-bottom: 24rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.article-kicker {
  display: block;
  font-size: 21rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  letter-spacing: 1rpx;
}

.article-section {
  padding: 28rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }

  &.is-pulsing {
    border-radius: 12rpx;
    animation: doc-note-pulse 1.5s ease-out;
  }
}

.doc-notes {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.doc-anno-item {
  padding: 14rpx 18rpx;
  background: var(--jn-color-surface-muted);
  border-left: 4rpx solid var(--jn-color-primary);
  border-radius: 0 10rpx 10rpx 0;
}

.doc-anno-item--note {
  border-left-color: var(--jn-color-accent);
}

.doc-anno-item.is-note-focused {
  animation: doc-note-pulse 1.8s ease-out;
}

@keyframes doc-note-pulse {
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
</style>
