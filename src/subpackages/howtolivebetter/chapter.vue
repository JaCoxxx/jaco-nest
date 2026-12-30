<script setup lang="ts">
import type { TextSelectionPayload } from './components/SelectionBar.vue'
import type { ChapterDetail, ChapterEntry, CrossReference, EvidenceGrade, ReaderFontSize, ReaderNote, TextMark, TextMarkStyle } from './types'
import { useI18n } from 'vue-i18n'
import AnnotationDrawer from './components/AnnotationDrawer.vue'
import EntryCard from './components/EntryCard.vue'
import SelectionBar from './components/SelectionBar.vue'
import ShareSheet from './components/ShareSheet.vue'
import { getAllChapters, getChapterMeta, getGuideMeta, loadChapterByNum } from './utils/catalog'
import { buildBookSharePayload, buildChapterSharePayload, buildEntrySharePayload, buildQuoteSharePayload } from './utils/share'
import {
  addExcerpt,
  addNote,
  getChapterProgressPercent,
  loadBookmarks,
  loadNotes,
  loadReaderPrefs,
  loadTextMarks,
  recordChapterProgress,
  recordChapterRead,
  removeNote,
  saveReaderPrefs,
  toggleBookmark,
  toggleTextMark,
} from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const localeStore = useLocaleStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)
const { isEnglish } = storeToRefs(localeStore)

const totalChapters = getGuideMeta().chapterCount
const allChapters = getAllChapters()
const chapterNum = ref(1)
const focusEntryNum = ref<number | null>(null)
const pulseEntryNum = ref<number | null>(null)
const pulseChapterHead = ref(false)
const chapter = ref<ChapterDetail | null>(null)
const loading = ref(true)
const evidenceFilter = ref<EvidenceGrade | 'all'>('all')
const evidenceHelpOpen = ref(false)
const tocOpen = ref(false)
const tocTab = ref<'entries' | 'chapters'>('entries')
const guideExpanded = ref(false)
const menuVisible = ref(false)
const activeDockPanel = ref<'none' | 'filter' | 'settings'>('none')
const statusBarHeight = ref(0)
const topSafeOffset = ref(14)
const capsuleRightPad = ref(0)
const safeBottom = ref(0)
const bookmarks = ref<string[]>([])
const notes = ref<ReaderNote[]>([])
const marks = ref<TextMark[]>([])
const prefs = ref(loadReaderPrefs())
const currentProgress = ref(0)
const shareOpen = ref(false)
const sharingEntry = ref<ChapterEntry | null>(null)
const sharingQuote = ref<{ quote: string, entryNum?: number } | null>(null)
const annoOpen = ref(false)
const annoQuote = ref('')
const annoEntryNum = ref<number | undefined>(undefined)
const selectionBarRef = ref<InstanceType<typeof SelectionBar>>()
const instance = getCurrentInstance()
let lastScrollTrackAt = 0

const targetKey = computed(() => `chapter:${chapterNum.value}`)

const annoContextLabel = computed(() => {
  if (!chapter.value)
    return ''
  return annoEntryNum.value
    ? t('howtolivebetter.chapterEntryRefFmt', { chapter: chapter.value.num, title: chapter.value.shortTitle, entry: annoEntryNum.value })
    : t('howtolivebetter.chapterTitleFmt', { num: chapter.value.num, title: chapter.value.shortTitle })
})

const notesByEntry = computed(() => {
  const map = new Map<number, ReaderNote[]>()
  for (const item of notes.value) {
    if (!item.entryNum)
      continue
    const arr = map.get(item.entryNum) || []
    arr.push(item)
    map.set(item.entryNum, arr)
  }
  return map
})

const marksByEntry = computed(() => {
  const map = new Map<number, TextMark[]>()
  for (const item of marks.value) {
    if (!item.entryNum)
      continue
    const arr = map.get(item.entryNum) || []
    arr.push(item)
    map.set(item.entryNum, arr)
  }
  return map
})

const generalNotes = computed(() => notes.value.filter(item => !item.entryNum))

const activeDrawerNotes = computed(() =>
  annoEntryNum.value ? (notesByEntry.value.get(annoEntryNum.value) || []) : generalNotes.value,
)

interface GuideChip {
  label: string
  entryNum: number
}

// 解析导览中的「xxx（第 N 条）」结构，使每项导览均可直接点击跳转
function parseGuideChips(summary: string): GuideChip[] {
  const chips: GuideChip[] = []
  const re = /([^，。；,;\n（(]+)[（(]\s*第\s*(\d+)\s*条\s*[）)]/g
  let m = re.exec(summary)
  while (m !== null) {
    const label = m[1].trim()
    const num = Number.parseInt(m[2], 10)
    if (label && Number.isFinite(num))
      chips.push({ label, entryNum: num })
    m = re.exec(summary)
  }
  return chips
}

const parsedGuideGroups = computed(() =>
  (chapter.value?.guideGroups || []).map(g => ({
    ...g,
    chips: parseGuideChips(g.summary),
  })),
)

function jumpToEntry(entryNum: number, highlight = false) {
  evidenceFilter.value = 'all'
  focusEntryNum.value = highlight ? entryNum : null
  tocOpen.value = false
  menuVisible.value = false
  activeDockPanel.value = 'none'
  nextTick(() => {
    setTimeout(() => {
      scrollElementToCenter(`#entry-${entryNum}`)
      triggerEntryPulse(entryNum)
    }, 100)
  })
}

function toggleReaderMenu() {
  if (menuVisible.value) {
    menuVisible.value = false
    activeDockPanel.value = 'none'
  }
  else {
    menuVisible.value = true
  }
}

function toggleDockPanel(panel: 'filter' | 'settings') {
  activeDockPanel.value = activeDockPanel.value === panel ? 'none' : panel
}

function openTocDrawer() {
  menuVisible.value = false
  activeDockPanel.value = 'none'
  tocTab.value = 'entries'
  tocOpen.value = true
}

function handleBack() {
  if (getCurrentPages().length > 1) {
    uni.navigateBack()
    return
  }
  uni.reLaunch({ url: '/subpackages/howtolivebetter/index' })
}

function getEvidenceFilterLabel(grade: 'all' | EvidenceGrade): string {
  if (grade === 'all')
    return t('common.all')
  if (grade === 'A')
    return t('howtolivebetter.evidenceShortA')
  if (grade === 'B')
    return t('howtolivebetter.evidenceShortB')
  return t('howtolivebetter.evidenceShortC')
}

function refreshAnnotations() {
  notes.value = loadNotes(targetKey.value)
  marks.value = loadTextMarks(targetKey.value)
}

const sharePayload = computed(() => {
  if (sharingQuote.value && chapter.value) {
    const entryPart = sharingQuote.value.entryNum ? ` 第${sharingQuote.value.entryNum}条` : ''
    const query = sharingQuote.value.entryNum
      ? `num=${chapter.value.num}&entry=${sharingQuote.value.entryNum}`
      : `num=${chapter.value.num}`
    return buildQuoteSharePayload(
      sharingQuote.value.quote,
      `《${t('howtolivebetter.appTitle')}》第${chapter.value.num}节 ${chapter.value.shortTitle}${entryPart}`,
      `/subpackages/howtolivebetter/chapter?${query}`,
      query,
    )
  }
  if (sharingEntry.value && chapter.value)
    return buildEntrySharePayload(sharingEntry.value, chapter.value.shortTitle, t('howtolivebetter.appTitle'))
  if (chapter.value)
    return buildChapterSharePayload(chapter.value, t('howtolivebetter.appTitle'))
  return buildBookSharePayload(t('howtolivebetter.appTitle'), t('howtolivebetter.appSubtitle'))
})

const bookmarkSet = computed(() => new Set(bookmarks.value))

const filteredEntries = computed(() => {
  if (!chapter.value)
    return []
  if (evidenceFilter.value === 'all')
    return chapter.value.entries
  return chapter.value.entries.filter(item => item.evidence === evidenceFilter.value)
})

const prevChapter = computed(() =>
  chapterNum.value > 1 ? getChapterMeta(chapterNum.value - 1) : undefined,
)

const nextChapter = computed(() =>
  chapterNum.value < totalChapters ? getChapterMeta(chapterNum.value + 1) : undefined,
)

function scrollElementToCenter(selector: string, retry = 0) {
  // #ifdef H5
  if (typeof document !== 'undefined') {
    const el = document.querySelector(selector) as HTMLElement | null
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (retry < 8) {
      setTimeout(() => scrollElementToCenter(selector, retry + 1), 120)
    }
    return
  }
  // #endif

  const query = uni.createSelectorQuery()
  if (instance?.proxy)
    query.in(instance.proxy)
  query.select(selector).boundingClientRect(() => {})
  query.selectViewport().scrollOffset(() => {})
  query.exec((res) => {
    const rect = res?.[0] as { top?: number, height?: number } | null
    const viewport = res?.[1] as { scrollTop?: number } | null
    if (rect && typeof rect.top === 'number' && viewport && typeof viewport.scrollTop === 'number') {
      const targetTop = Math.max(0, viewport.scrollTop + rect.top - topSafeOffset.value - 12)
      uni.pageScrollTo({ scrollTop: targetTop, duration: 320 })
    }
    else if (retry < 8) {
      setTimeout(() => scrollElementToCenter(selector, retry + 1), 120)
    }
  })
}

function triggerEntryPulse(entryNum?: number) {
  if (entryNum) {
    pulseEntryNum.value = entryNum
    setTimeout(() => {
      if (pulseEntryNum.value === entryNum)
        pulseEntryNum.value = null
    }, 1600)
  }
  else {
    pulseChapterHead.value = true
    setTimeout(() => {
      pulseChapterHead.value = false
    }, 1600)
  }
}

async function fetchChapter(num: number, targetEntry?: number, targetNoteId?: string) {
  loading.value = true
  chapterNum.value = num
  evidenceFilter.value = 'all'
  focusEntryNum.value = targetEntry || null
  pulseEntryNum.value = null
  pulseChapterHead.value = false

  const loaded = await loadChapterByNum(num)
  chapter.value = loaded
  loading.value = false
  refreshAnnotations()

  if (loaded) {
    const matchedNote = targetNoteId ? notes.value.find(n => n.id === targetNoteId) : undefined
    const resolvedEntry = targetEntry || matchedNote?.entryNum
    const initialPercent = resolvedEntry && loaded.entries.length > 0
      ? Math.min(90, Math.max(5, Math.round((resolvedEntry / loaded.entries.length) * 90)))
      : 5
    const nextProg = recordChapterProgress(loaded.num, initialPercent, resolvedEntry)
    currentProgress.value = getChapterProgressPercent(nextProg, loaded.num)

    if (resolvedEntry) {
      nextTick(() => {
        setTimeout(() => {
          scrollElementToCenter(`#entry-${resolvedEntry}`)
          triggerEntryPulse(resolvedEntry)
        }, 160)
      })
    }
    else if (targetNoteId) {
      uni.pageScrollTo({ scrollTop: 0, duration: 240 })
      nextTick(() => {
        setTimeout(() => {
          triggerEntryPulse()
        }, 140)
      })
    }
    else {
      uni.pageScrollTo({ scrollTop: 0, duration: 0 })
    }
  }
}

function updateScrollProgress(scrollTop: number) {
  if (!chapter.value || loading.value)
    return
  const now = Date.now()
  if (now - lastScrollTrackAt < 250)
    return
  lastScrollTrackAt = now

  const winHeight = (() => {
    try {
      return uni.getWindowInfo().windowHeight || 667
    }
    catch {
      return 667
    }
  })()

  const query = uni.createSelectorQuery()
  if (instance?.proxy)
    query.in(instance.proxy)
  query.select('.htlb-sheet').boundingClientRect((rect) => {
    const box = Array.isArray(rect) ? rect[0] : rect
    if (!box || !box.height || !chapter.value)
      return
    const totalScrollable = Math.max(1, box.height - winHeight * 0.7)
    const ratio = Math.min(1, Math.max(0.05, (scrollTop + winHeight * 0.2) / totalScrollable))
    const percent = Math.round(ratio * 100)
    const nextProg = recordChapterProgress(chapter.value.num, percent)
    currentProgress.value = getChapterProgressPercent(nextProg, chapter.value.num)
  }).exec()
}

onPageScroll((e) => {
  if (menuVisible.value) {
    menuVisible.value = false
    activeDockPanel.value = 'none'
  }
  updateScrollProgress(e.scrollTop)
})

onReachBottom(() => {
  if (!chapter.value || loading.value)
    return
  const nextProg = recordChapterRead(chapter.value.num)
  currentProgress.value = getChapterProgressPercent(nextProg, chapter.value.num)
})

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
  const num = Number.parseInt(String(query?.num || '1'), 10)
  const entry = query?.entry ? Number.parseInt(String(query.entry), 10) : undefined
  const noteId = typeof query?.noteId === 'string' ? decodeURIComponent(query.noteId) : undefined
  bookmarks.value = loadBookmarks()
  fetchChapter(
    Number.isFinite(num) && num >= 1 ? num : 1,
    entry && Number.isFinite(entry) ? entry : undefined,
    noteId || undefined,
  )
})

onShow(() => {
  bookmarks.value = loadBookmarks()
  refreshAnnotations()
  themeStore.syncNativeChrome()
})

function handleToggleBookmark(id: string) {
  const res = toggleBookmark(id)
  bookmarks.value = res.ids
  uni.showToast({
    icon: 'none',
    title: res.bookmarked ? t('howtolivebetter.bookmarkedToast') : t('howtolivebetter.unbookmarkedToast'),
  })
}

function handleJumpRef(refItem: CrossReference) {
  if (refItem.chapterNum === chapterNum.value) {
    jumpToEntry(refItem.entryNum, true)
    return
  }
  fetchChapter(refItem.chapterNum, refItem.entryNum)
}

function setFontSize(size: ReaderFontSize) {
  prefs.value = saveReaderPrefs({ ...prefs.value, fontSize: size })
}

function toggleCompactMode() {
  prefs.value = saveReaderPrefs({ ...prefs.value, compactMode: !prefs.value.compactMode })
}

function handleShareEntry(entry: ChapterEntry) {
  sharingQuote.value = null
  sharingEntry.value = entry
  shareOpen.value = true
}

function handleShareQuote(payload: { quote: string, entryNum?: number }) {
  sharingEntry.value = null
  sharingQuote.value = payload
  shareOpen.value = true
}

function handleAnnotateEntry(entry: ChapterEntry) {
  annoEntryNum.value = entry.entryNum
  annoQuote.value = entry.plain || entry.title
  annoOpen.value = true
}

function handleSelectionShare(sel: TextSelectionPayload) {
  handleShareQuote({ quote: sel.text, entryNum: sel.entryNum })
}

function handleSelectionComment(sel: TextSelectionPayload) {
  annoEntryNum.value = sel.entryNum
  annoQuote.value = sel.text
  annoOpen.value = true
}

function handleSelectionFavorite(sel: TextSelectionPayload) {
  if (!chapter.value)
    return
  const sourceLabel = sel.entryNum
    ? t('howtolivebetter.chapterEntryRefFmt', { chapter: chapter.value.num, title: chapter.value.shortTitle, entry: sel.entryNum })
    : t('howtolivebetter.chapterTitleFmt', { num: chapter.value.num, title: chapter.value.shortTitle })
  addExcerpt({
    targetKey: targetKey.value,
    entryNum: sel.entryNum,
    text: sel.text,
    sourceLabel,
  })
  uni.showToast({ icon: 'none', title: t('howtolivebetter.annotation.excerptSavedToast') })
}

function handleLongPressText(payload: TextSelectionPayload) {
  menuVisible.value = false
  activeDockPanel.value = 'none'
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
  addNote({
    targetKey: targetKey.value,
    entryNum: annoEntryNum.value,
    quote: payload.quote,
    content: payload.content,
  })
  refreshAnnotations()
  uni.showToast({ icon: 'none', title: t('howtolivebetter.annotation.noteSavedToast') })
}

function handleRemoveNote(id: string) {
  removeNote(id)
  refreshAnnotations()
}

function openChapterShare() {
  sharingEntry.value = null
  sharingQuote.value = null
  shareOpen.value = true
}

function goNextChapter(num: number) {
  if (chapter.value)
    recordChapterRead(chapter.value.num)
  fetchChapter(num)
}

onShareAppMessage(() => ({
  title: sharePayload.value.title,
  path: sharePayload.value.path,
}))

onShareTimeline(() => ({
  title: sharePayload.value.title,
  query: sharePayload.value.query || `num=${chapterNum.value}`,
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

    <!-- 沉浸式顶部弹出 Header（点击正文呼出，小程序端避开右侧胶囊按钮） -->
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
          {{ chapter ? chapter.shortTitle : t('howtolivebetter.appTitle') }}
        </text>
        <view class="reader-header__spacer" />
      </view>
    </view>

    <!-- 正文区：点击呼出 / 收起顶栏与底部阅读设置栏 -->
    <view
      class="immersive-body"
      :style="{ paddingTop: `${topSafeOffset}px` }"
      @click="toggleReaderMenu"
    >
      <view class="htlb-sheet mb-[40rpx]">
        <view v-if="loading" class="py-[64rpx] text-center">
          <text class="jn-text-tertiary text-[25rpx]">
            {{ t('howtolivebetter.loadingChapter') }}
          </text>
        </view>

        <template v-else-if="chapter">
          <!-- 章节扉页 -->
          <view class="chapter-head" :class="{ 'is-pulsing': pulseChapterHead }">
            <view class="flex items-baseline justify-between gap-[12rpx]">
              <text class="chapter-kicker">
                {{ t('howtolivebetter.chapterNo', { num: chapter.num }) }} · {{ t(`howtolivebetter.groups.${chapter.group}`) }}
              </text>
              <text class="jn-text-tertiary text-[21rpx]">
                {{ t('howtolivebetter.entryCountFmt', { count: chapter.entryCount }) }} · {{ currentProgress >= 100 ? t('howtolivebetter.readBadge') : t('howtolivebetter.progressBadge', { percent: currentProgress }) }}
              </text>
            </view>

            <text class="chapter-title jn-text-primary">
              {{ chapter.title }}
            </text>

            <text v-if="chapter.intro" class="chapter-intro jn-text-secondary">
              {{ chapter.intro }}
            </text>

            <text v-if="isEnglish" class="jn-text-tertiary mt-[12rpx] block text-[21rpx] leading-[1.55]">
              {{ t('howtolivebetter.bilingualFallback') }}
            </text>

            <!-- 导览折叠（点击分组或任意条号即可快速跳转到对应条目） -->
            <view v-if="parsedGuideGroups.length" class="chapter-guide" @click.stop>
              <view class="chapter-guide__toggle" @click="guideExpanded = !guideExpanded">
                <view
                  class="h-[24rpx] w-[24rpx] shrink-0"
                  :class="guideExpanded ? 'i-carbon-caret-down' : 'i-carbon-caret-right'"
                />
                <text class="text-[23rpx] font-semibold">
                  {{ t('howtolivebetter.chapterGuide', { count: parsedGuideGroups.length }) }}
                </text>
              </view>
              <view v-if="guideExpanded" class="chapter-guide__list">
                <view v-for="(g, idx) in parsedGuideGroups" :key="idx" class="chapter-guide__item">
                  <view
                    class="chapter-guide__label"
                    @click="g.chips.length && jumpToEntry(g.chips[0].entryNum)"
                  >
                    <text class="jn-text-primary text-[23rpx] font-bold">
                      {{ g.label }}
                    </text>
                    <text v-if="g.chips.length" class="jn-primary text-[20rpx]">
                      ↗
                    </text>
                  </view>
                  <view v-if="g.chips.length" class="chapter-guide__chips">
                    <view
                      v-for="(chip, cIdx) in g.chips"
                      :key="cIdx"
                      class="guide-chip"
                      @click="jumpToEntry(chip.entryNum)"
                    >
                      <text class="guide-chip__num">
                        #{{ chip.entryNum }}
                      </text>
                      <text class="guide-chip__text">
                        {{ chip.label }}
                      </text>
                    </view>
                  </view>
                  <text v-else class="jn-text-secondary text-[22rpx] leading-[1.65]">
                    {{ g.summary }}
                  </text>
                </view>
              </view>
            </view>

            <!-- 若用户设置了筛选条件，给一条极简提示方便一键恢复 -->
            <view v-if="evidenceFilter !== 'all'" class="active-filter-banner" @click.stop="evidenceFilter = 'all'">
              <text class="jn-primary text-[21rpx]">
                {{ getEvidenceFilterLabel(evidenceFilter) }} · {{ t('common.all') }} ✕
              </text>
            </view>
          </view>

          <!-- 连续书页条目流（外层包裹页面自身节点，确保小程序端 createSelectorQuery 可直接定位） -->
          <view class="entry-stream">
            <view
              v-for="entry in filteredEntries"
              :id="`entry-${entry.entryNum}`"
              :key="entry.id"
            >
              <EntryCard
                :entry="entry"
                :bookmarked="bookmarkSet.has(entry.id)"
                :pulsing="pulseEntryNum === entry.entryNum"
                :font-size="prefs.fontSize"
                :compact-mode="prefs.compactMode"
                :notes="notesByEntry.get(entry.entryNum)"
                :marks="marksByEntry.get(entry.entryNum)"
                @toggle-bookmark="handleToggleBookmark"
                @jump-ref="handleJumpRef"
                @share="handleShareEntry"
                @annotate="handleAnnotateEntry"
                @longpress-text="handleLongPressText"
              />
            </view>
          </view>

          <view v-if="!filteredEntries.length" class="py-[48rpx] text-center">
            <text class="jn-text-tertiary text-[24rpx]">
              {{ t('howtolivebetter.emptyFilter') }}
            </text>
          </view>

          <!-- 极简翻页栏 -->
          <view class="chapter-pager" @click.stop>
            <view
              v-if="prevChapter"
              class="pager-link"
              @click="fetchChapter(prevChapter.num)"
            >
              <text class="jn-text-tertiary block text-[20rpx]">
                ← {{ t('howtolivebetter.prevChapter') }}
              </text>
              <text class="jn-text-primary mt-[6rpx] block truncate text-[25rpx] font-semibold">
                {{ prevChapter.num }}. {{ prevChapter.shortTitle }}
              </text>
            </view>
            <view v-else class="flex-1" />

            <view
              v-if="nextChapter"
              class="pager-link pager-link--next"
              @click="goNextChapter(nextChapter.num)"
            >
              <text class="jn-text-tertiary block text-[20rpx]">
                {{ t('howtolivebetter.nextChapter') }} →
              </text>
              <text class="jn-text-primary mt-[6rpx] block truncate text-[25rpx] font-semibold">
                {{ nextChapter.num }}. {{ nextChapter.shortTitle }}
              </text>
            </view>
            <view v-else class="flex-1" />
          </view>
        </template>

        <view v-else class="py-[64rpx] text-center">
          <text class="jn-text-tertiary text-[25rpx]">
            {{ t('howtolivebetter.chapterNotFound') }}
          </text>
        </view>
      </view>
    </view>

    <!-- 沉浸式底部弹出阅读设置栏（唯一目录入口 + 筛选 + 字号/显示设置） -->
    <view
      class="reader-dock"
      :class="{ 'is-open': menuVisible }"
      :style="{ paddingBottom: `${safeBottom + 10}px` }"
      @click.stop
    >
      <!-- 展开子面板：证据等级筛选 -->
      <view v-if="activeDockPanel === 'filter'" class="dock-subpanel">
        <view class="dock-subpanel__head">
          <text class="jn-text-primary text-[25rpx] font-semibold leading-[1]">
            {{ t('howtolivebetter.evidenceFilterLabel') }}
          </text>
          <view class="help-icon-btn" @click="evidenceHelpOpen = true">
            <view class="i-carbon-help h-[28rpx] w-[28rpx]" />
          </view>
        </view>
        <view class="reader-bar__pills">
          <view
            v-for="grade in (['all', 'A', 'B', 'C'] as const)"
            :key="grade"
            class="filter-pill"
            :class="{ 'is-active': evidenceFilter === grade }"
            @click="evidenceFilter = grade"
          >
            <text>{{ getEvidenceFilterLabel(grade) }}</text>
          </view>
        </view>
      </view>

      <!-- 展开子面板：与「我的」页保持一致的正文字号与正文显示 -->
      <view v-if="activeDockPanel === 'settings'" class="dock-subpanel">
        <view class="dock-setting-row">
          <text class="jn-text-primary text-[26rpx]">
            {{ t('howtolivebetter.minePage.fontSize') }}
          </text>
          <view class="flex items-center gap-[12rpx]">
            <text
              v-for="size in (['sm', 'md', 'lg'] as const)"
              :key="size"
              class="option-text"
              :class="{ 'is-active': prefs.fontSize === size }"
              @click="setFontSize(size)"
            >
              {{ size === 'sm' ? 'A-' : size === 'md' ? 'A' : 'A+' }}
            </text>
          </view>
        </view>
        <view class="dock-setting-row dock-setting-row--mode" @click="toggleCompactMode">
          <view class="min-w-0 flex-1">
            <text class="jn-text-primary block text-[26rpx]">
              {{ t('howtolivebetter.minePage.readingMode') }}
            </text>
            <text class="jn-text-tertiary mt-[4rpx] block text-[21rpx]">
              {{ prefs.compactMode ? t('howtolivebetter.minePage.currentCompact') : t('howtolivebetter.minePage.currentFull') }}
            </text>
          </view>
          <text class="option-text is-active shrink-0">
            {{ prefs.compactMode ? t('howtolivebetter.fullToggle') : t('howtolivebetter.compactToggle') }}
          </text>
        </view>
      </view>

      <!-- 主按钮行：目录 / 筛选 / 设置 / 分享 -->
      <view class="dock-bar">
        <view class="dock-item" @click="openTocDrawer">
          <view class="i-carbon-list h-[34rpx] w-[34rpx]" />
          <text class="text-[21rpx]">
            {{ t('howtolivebetter.tocBtn') }}
          </text>
        </view>
        <view
          class="dock-item"
          :class="{ 'is-active': activeDockPanel === 'filter' || evidenceFilter !== 'all' }"
          @click="toggleDockPanel('filter')"
        >
          <view class="i-carbon-filter h-[34rpx] w-[34rpx]" />
          <text class="text-[21rpx]">
            {{ evidenceFilter === 'all' ? t('common.all') : getEvidenceFilterLabel(evidenceFilter) }}
          </text>
        </view>
        <view
          class="dock-item"
          :class="{ 'is-active': activeDockPanel === 'settings' }"
          @click="toggleDockPanel('settings')"
        >
          <view class="i-carbon-text-font h-[34rpx] w-[34rpx]" />
          <text class="text-[21rpx]">
            {{ t('howtolivebetter.minePage.fontSize') }}
          </text>
        </view>
        <view class="dock-item" @click="menuVisible = false; activeDockPanel = 'none'; openChapterShare()">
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

    <!-- 快速目录抽屉（本章条目 + 全书 35 章） -->
    <JnDrawer
      v-model="tocOpen"
      position="bottom"
      :title="t('howtolivebetter.tocTitle')"
      height="72vh"
      :z-index="2006"
    >
      <view class="toc-tabs">
        <view
          class="toc-tab"
          :class="{ 'is-active': tocTab === 'entries' }"
          @click="tocTab = 'entries'"
        >
          <text>{{ t('howtolivebetter.tocEntriesTab', { count: chapter?.entries.length || 0 }) }}</text>
        </view>
        <view
          class="toc-tab"
          :class="{ 'is-active': tocTab === 'chapters' }"
          @click="tocTab = 'chapters'"
        >
          <text>{{ t('howtolivebetter.tocChaptersTab', { count: allChapters.length }) }}</text>
        </view>
      </view>

      <view v-if="tocTab === 'entries' && chapter" class="toc-list">
        <view
          v-for="item in chapter.entries"
          :key="item.id"
          class="toc-row"
          :class="{ 'is-current': focusEntryNum === item.entryNum }"
          @click="jumpToEntry(item.entryNum)"
        >
          <text class="toc-row__num">
            {{ String(item.entryNum).padStart(2, '0') }}
          </text>
          <text class="toc-row__title jn-text-primary">
            {{ item.title }}
          </text>
          <view class="toc-row__badges">
            <text class="toc-grade" :class="`toc-grade--${item.evidence.toLowerCase()}`">
              {{ item.evidence }}
            </text>
            <text v-if="notesByEntry.get(item.entryNum)?.length" class="toc-note-badge">
              {{ notesByEntry.get(item.entryNum)?.length }}
            </text>
          </view>
        </view>
      </view>

      <view v-else class="toc-list">
        <view
          v-for="ch in allChapters"
          :key="ch.id"
          class="toc-row"
          :class="{ 'is-current': ch.num === chapterNum }"
          @click="tocOpen = false; fetchChapter(ch.num)"
        >
          <text class="toc-row__num">
            {{ String(ch.num).padStart(2, '0') }}
          </text>
          <text class="toc-row__title jn-text-primary">
            {{ ch.shortTitle }}
          </text>
          <text class="jn-text-tertiary text-[20rpx]">
            {{ ch.entryCount }}
          </text>
        </view>
      </view>
    </JnDrawer>

    <!-- 证据等级 A/B/C 说明弹窗 -->
    <JnDialog
      v-model="evidenceHelpOpen"
      :title="t('howtolivebetter.evidenceHelpTitle')"
      :show-cancel="false"
      :confirm-text="t('common.confirm')"
    >
      <view class="flex flex-col gap-[14rpx]">
        <text class="jn-text-secondary text-[24rpx] leading-[1.65]">
          {{ t('howtolivebetter.evidenceHelpA') }}
        </text>
        <text class="jn-text-secondary text-[24rpx] leading-[1.65]">
          {{ t('howtolivebetter.evidenceHelpB') }}
        </text>
        <text class="jn-text-secondary text-[24rpx] leading-[1.65]">
          {{ t('howtolivebetter.evidenceHelpC') }}
        </text>
      </view>
    </JnDialog>

    <AnnotationDrawer
      v-model="annoOpen"
      :initial-quote="annoQuote"
      :context-label="annoContextLabel"
      :notes="activeDrawerNotes"
      @save-note="handleSaveNote"
      @remove-note="handleRemoveNote"
      @share-quote="q => handleShareQuote({ quote: q, entryNum: annoEntryNum })"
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

.active-filter-banner {
  display: inline-flex;
  align-items: center;
  margin-top: 14rpx;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: var(--jn-color-primary-soft);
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

.dock-subpanel {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 20rpx 28rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.dock-subpanel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dock-setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.dock-setting-row--mode {
  padding-top: 16rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.option-text {
  padding: 10rpx 14rpx 6rpx;
  font-size: 25rpx;
  color: var(--jn-color-text-tertiary);
  border-bottom: 2rpx solid transparent;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-primary);
    border-bottom-color: var(--jn-color-primary);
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

  &.is-active {
    color: var(--jn-color-primary);
    font-weight: 600;
  }
}

.htlb-sheet {
  padding: 28rpx 28rpx 32rpx;
  background: var(--jn-color-surface);
  border: 1rpx solid var(--jn-color-divider);
  border-radius: var(--jn-radius-card);
  backdrop-filter: var(--jn-card-backdrop-filter, none);
}

.chapter-head {
  padding-bottom: 24rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &.is-pulsing {
    border-radius: 12rpx;
    animation: chapter-note-pulse 1.5s ease-out;
  }
}

.chapter-kicker {
  font-size: 21rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  letter-spacing: 1rpx;
}

.chapter-title {
  display: block;
  margin-top: 12rpx;
  font-size: 40rpx;
  font-weight: 700;
  line-height: 1.3;
}

.chapter-intro {
  display: block;
  margin-top: 16rpx;
  font-size: 26rpx;
  line-height: 1.75;
}

.chapter-guide {
  margin-top: 18rpx;
}

.chapter-guide__toggle {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  color: var(--jn-color-text-secondary);

  &:active {
    color: var(--jn-color-primary);
  }
}

.chapter-guide__list {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-top: 14rpx;
  padding-left: 18rpx;
  border-left: 2rpx solid var(--jn-color-divider);
}

.chapter-guide__item {
  line-height: 1.65;
  padding-bottom: 10rpx;
}

.chapter-guide__label {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 8rpx;
}

.chapter-guide__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.guide-chip {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  padding: 8rpx 14rpx;
  border-radius: 10rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);

  &:active {
    background: var(--jn-color-primary-soft);
    border-color: var(--jn-color-primary);
  }
}

.guide-chip__num {
  font-size: 19rpx;
  font-weight: 700;
  color: var(--jn-color-primary);
}

.guide-chip__text {
  font-size: 21rpx;
  color: var(--jn-color-text-secondary);
}

.reader-bar {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  padding: 18rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.reader-bar__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.reader-bar__pills {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  flex: 1;
}

.filter-pill {
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  font-size: 21rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
    border-color: var(--jn-color-primary);
  }
}

.help-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  flex-shrink: 0;
  border-radius: 999rpx;
  color: var(--jn-color-text-tertiary);
}

.font-control-group {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.ctrl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  min-width: 64rpx;
  height: 56rpx;
  padding: 0 16rpx;
  border-radius: 12rpx;
  font-size: 22rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
    border-color: var(--jn-color-primary);
  }
}

.ctrl-btn--wide {
  padding: 0 20rpx;
}

.toc-tabs {
  display: flex;
  gap: 12rpx;
  margin-bottom: 18rpx;
}

.toc-tab {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  border-radius: 12rpx;
  font-size: 23rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);

  &.is-active {
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
    font-weight: 700;
  }
}

.toc-list {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  padding-bottom: 32rpx;
}

.toc-row {
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding: 18rpx 16rpx;
  border-radius: 12rpx;
  background: var(--jn-color-surface-muted);

  &.is-current {
    background: var(--jn-color-primary-soft);
    border: 1rpx solid var(--jn-color-primary);
  }
}

.toc-row__num {
  flex-shrink: 0;
  width: 44rpx;
  font-size: 22rpx;
  font-weight: 700;
  color: var(--jn-color-primary);
}

.toc-row__title {
  flex: 1;
  min-width: 0;
  font-size: 24rpx;
  line-height: 1.45;
}

.toc-row__badges {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex-shrink: 0;
}

.toc-grade {
  padding: 2rpx 10rpx;
  border-radius: 6rpx;
  font-size: 19rpx;
  font-weight: 700;
  color: var(--jn-color-primary);
  background: var(--jn-color-surface);
}

.toc-note-badge {
  padding: 2rpx 10rpx;
  border-radius: 999rpx;
  font-size: 19rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.entry-stream {
  display: flex;
  flex-direction: column;
}

.chapter-notes {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  padding: 24rpx 0;
  border-top: 1rpx solid var(--jn-color-divider);
}

.chapter-anno-item {
  padding: 14rpx 18rpx;
  background: var(--jn-color-surface-muted);
  border-left: 4rpx solid var(--jn-color-primary);
  border-radius: 0 10rpx 10rpx 0;
}

.chapter-anno-item--note {
  border-left-color: var(--jn-color-accent);
}

.chapter-anno-item.is-note-focused {
  animation: chapter-note-pulse 1.8s ease-out;
}

@keyframes chapter-note-pulse {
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

.chapter-pager {
  display: flex;
  gap: 24rpx;
  padding-top: 28rpx;
  margin-top: 8rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.pager-link {
  flex: 1;
  min-width: 0;

  &:active {
    opacity: 0.72;
  }
}

.pager-link--next {
  text-align: right;
}
</style>
