<script setup lang="ts">
import type { DivinationRecord, LineValue, QuestionCategory } from './utils/divination'
import type { DivinationInterpretation } from './utils/interpretation'
import GuajianNav from './components/GuajianNav.vue'
import GuajianSharePoster from './components/GuajianSharePoster.vue'
import { copy, formatCopy } from './copy'
import { buildAiDeepPrompt } from './utils/ai-prompt'
import { formatDate, lineLabel, rehydrateRecord } from './utils/divination'
import { guidedCategories } from './utils/guided-question'
import { openHexagramCatalog } from './utils/hexagram-catalog'
import { isYangLine as isYang } from './utils/hexagram-lines'
import { getHistoryById, updateHistoryReview } from './utils/history'
import { hexagramIcon } from './utils/iconfont'
import { createInterpretation } from './utils/interpretation'
import { getStorage, setStorage } from './utils/storage'
import { useGuajianTheme } from './utils/useGuajianTheme'
import { getHexagramClassics } from './utils/zhouyi-lines'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
const record = ref<DivinationRecord | null>(null)
const showDetail = ref(false)
const showChangeDetail = ref(false)
const displayCategory = ref<QuestionCategory>('其他')
const displayQuestion = ref('')
const interpretation = ref<DivinationInterpretation | null>(null)
const lineTexts = ref<string[]>([])
const lineTextTitle = ref(copy.result.lineTextTitle)
const lineNames: Record<number, string> = Object.fromEntries(copy.common.lineNames.map((name, index) => [index + 1, name]))
const showPoster = ref(false)
const showAiDialog = ref(false)
const showAiPreview = ref(false)
const reviewNote = ref('')
const isCustomQuestion = computed(() => Boolean(record.value && !record.value.guidedQuestion && record.value.question.trim()))
const aiPromptText = computed(() => (record.value && interpretation.value ? buildAiDeepPrompt(record.value, interpretation.value) : ''))

onLoad((query) => {
  const id = typeof query?.id === 'string' ? decodeURIComponent(query.id) : ''
  const byId = id ? getHistoryById(id) : null
  const savedRecord = byId || getStorage<unknown>('guajian-current', null)
  record.value = normalizeRecord(savedRecord)
  if (record.value) {
    const freshInterpretation = createInterpretation(record.value)
    interpretation.value = record.value.interpretationSnapshot?.version === 3
      ? { ...freshInterpretation, ...record.value.interpretationSnapshot }
      : freshInterpretation
    displayCategory.value = record.value.category
    displayQuestion.value = interpretation.value.questionSummary
    const classicalLines = getHexagramClassics(record.value.hexagram.number)?.yao_ci
    lineTexts.value = classicalLines || createLineGuidance(record.value)
    lineTextTitle.value = classicalLines ? copy.result.lineTextTitle : copy.result.lineGuidanceTitle
    reviewNote.value = record.value.reviewNote || ''
  }
  if (!record.value)
    uni.redirectTo({ url: '/subpackages/guajian/index' })
})

function normalizeRecord(value: unknown): DivinationRecord | null {
  if (!value || typeof value !== 'object')
    return null
  const source = value as Partial<DivinationRecord>
  if (!Array.isArray(source.lines) || source.lines.length !== 6)
    return null
  if (!source.lines.every(line => [6, 7, 8, 9].includes(line)))
    return null
  const savedCategory = (source.category as string) === '财运' ? '财务' : source.category
  const category = guidedCategories.includes(savedCategory as QuestionCategory) ? savedCategory as QuestionCategory : '其他'
  return rehydrateRecord({
    ...source,
    category,
    question: typeof source.question === 'string' ? source.question : '',
    lines: source.lines as LineValue[],
  } as DivinationRecord)
}

function lineState(index: number) {
  return record.value?.movingLines.includes(index) ? ` · ${copy.result.movingShort}` : ''
}
function createLineGuidance(value: DivinationRecord) {
  return copy.result.lineGuidance.map((text, index) => value.movingLines.includes(index + 1) ? `${text}${copy.result.movingSuffix}` : text)
}
function restart() {
  const pages = getCurrentPages()
  const indexPos = [...pages].reverse().findIndex(page => page.route?.endsWith('subpackages/guajian/index'))
  if (indexPos > 0) {
    uni.navigateBack({ delta: indexPos })
    return
  }
  uni.redirectTo({ url: '/subpackages/guajian/index' })
}

function saveReviewNote() {
  if (!record.value)
    return
  const prev = record.value.reviewNote || ''
  const next = reviewNote.value.trim()
  if (next === prev)
    return
  record.value = {
    ...record.value,
    reviewNote: next || undefined,
    reviewUpdatedAt: next ? new Date().toISOString() : undefined,
  }
  setStorage('guajian-current', record.value)
  updateHistoryReview(record.value.id, next)
  uni.showToast({ icon: 'none', title: copy.result.reviewSaved })
}
function copyAiPrompt(fromDialog = false) {
  if (!aiPromptText.value)
    return
  uni.setClipboardData({
    data: aiPromptText.value,
    showToast: false,
    success: () => {
      if (fromDialog) {
        uni.showToast({ icon: 'none', title: copy.result.aiCopiedToast })
      }
      else {
        showAiPreview.value = false
        showAiDialog.value = true
      }
    },
    fail: () => {
      showAiPreview.value = true
      showAiDialog.value = true
      uni.showToast({ icon: 'none', title: copy.result.aiCopyFailed })
    },
  })
}

const posterSummary = computed(() => interpretation.value?.conclusion.detail || '')

onShareAppMessage(() => ({
  title: record.value ? `${copy.brand} · ${record.value.hexagram.name}` : copy.brand,
  path: '/subpackages/guajian/index',
}))

onShareTimeline(() => ({
  title: record.value ? `${copy.brand} · ${record.value.hexagram.name}` : copy.brand,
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
  <view v-if="record && interpretation" class="jn-page result-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.nav.interpret" :bleed="32" :content-padding="32" @right-click="showPoster = true">
      <template #default>
        <view class="i-carbon-send h-[34rpx] w-[34rpx]" />
      </template>
    </GuajianNav>
    <view class="result-body">
      <view class="result-question">
        <text>{{ formatCopy(copy.result.question, { category: displayCategory }) }}</text><text>{{ displayQuestion }}</text>
      </view>

      <view class="result-symbol-area">
        <text class="result-symbol">
          {{ hexagramIcon(record.hexagram.name) }}
        </text>
        <view class="result-symbol-copy">
          <text class="result-name">
            {{ record.hexagram.name }}
          </text><view class="result-keywords">
            <text v-for="item in record.hexagram.keywords.slice(0, 2)" :key="item">
              {{ item }}
            </text>
          </view>
        </view>
        <text class="result-catalog-link" @click="openHexagramCatalog(record.hexagram.number)">
          {{ copy.catalog.learnPrimary }} →
        </text>
      </view>

      <view class="result-lead-card" :class="`tone-${interpretation.verdict.tone}`">
        <view class="result-verdict-head">
          <view class="result-verdict-badges">
            <text class="result-verdict-pill">
              {{ interpretation.verdict.toneLabel }}
            </text>
            <text class="result-archetype-pill">
              {{ interpretation.verdict.archetype }}
            </text>
          </view>
          <text class="result-score-text">
            {{ copy.result.scoreLabel }} {{ interpretation.verdict.score }}
          </text>
        </view>
        <view class="result-score-bar">
          <view class="result-score-fill" :style="{ width: `${interpretation.verdict.score}%` }" />
        </view>
        <text class="result-answer">
          {{ interpretation.conclusion.answer }}
        </text>
        <text class="result-basis">
          {{ interpretation.conclusion.basis }}
        </text>
      </view>

      <view class="result-ai-card" :class="{ 'is-custom': isCustomQuestion }" @click="copyAiPrompt(false)">
        <view class="result-ai-copy">
          <view class="result-ai-title-row">
            <view class="i-carbon-sparkles result-ai-icon h-[26rpx] w-[26rpx]" />
            <text class="result-ai-title">
              {{ copy.result.aiTitle }}
            </text>
            <text v-if="isCustomQuestion" class="result-ai-custom-badge">
              {{ copy.result.aiCustomBadge }}
            </text>
          </view>
          <text class="result-ai-subtitle">
            {{ isCustomQuestion ? copy.result.aiCustomSubtitle : copy.result.aiSubtitle }}
          </text>
        </view>
        <view class="result-ai-btn">
          <view class="i-carbon-copy h-[24rpx] w-[24rpx]" />
          <text>{{ copy.result.aiAction }}</text>
        </view>
      </view>

      <view class="result-analysis">
        <text class="result-analysis-title">
          {{ copy.result.deepAnalysis }}
        </text>
        <text class="result-analysis-summary">
          {{ interpretation.conclusion.detail }}
        </text>

        <view class="result-blindspot">
          <text class="result-card-caption">
            {{ copy.result.blindSpot }}
          </text>
          <text class="result-blindspot-text">
            {{ interpretation.blindSpot }}
          </text>
        </view>

        <view class="result-section">
          <text class="result-section-title">
            {{ copy.result.actions }}
          </text>
          <view v-for="(advice, index) in interpretation.actions" :key="advice.detail" class="result-advice">
            <text>0{{ index + 1 }}</text><view><text>{{ advice.title }}</text><text>{{ advice.detail }}</text></view>
          </view>
        </view>

        <view class="result-watch-for">
          <text class="result-section-title">
            {{ copy.result.watch }}
          </text>
          <text v-for="item in interpretation.watchFor" :key="item">
            {{ item }}
          </text>
        </view>

        <view class="result-change">
          <text class="result-card-caption">
            {{ copy.result.triadTitle }}
          </text>
          <view class="result-triad-grid">
            <view class="result-triad-node" @click="openHexagramCatalog(record.hexagram.number)">
              <text class="result-triad-role">
                {{ copy.result.triadPrimary }}
              </text>
              <text class="result-triad-name">
                {{ record.hexagram.name }}
              </text>
            </view>
            <view class="i-carbon-chevron-right result-triad-arrow h-[26rpx] w-[26rpx]" />
            <view class="result-triad-node" @click="openHexagramCatalog(interpretation.yijing.mutualHexagram.number)">
              <text class="result-triad-role">
                {{ copy.result.triadMutual }}
              </text>
              <text class="result-triad-name">
                {{ interpretation.yijing.mutualHexagram.name }}
              </text>
            </view>
            <view class="i-carbon-chevron-right result-triad-arrow h-[26rpx] w-[26rpx]" />
            <view class="result-triad-node" @click="openHexagramCatalog(record.changedHexagram.number)">
              <text class="result-triad-role">
                {{ copy.result.triadChanged }}
              </text>
              <text class="result-triad-name">
                {{ record.changedHexagram.name }}
              </text>
            </view>
          </view>
          <text class="result-change-focus">
            {{ interpretation.evidence.transitionFocus }}
          </text>
          <view class="result-change-toggle" @click="showChangeDetail = !showChangeDetail">
            <text>{{ showChangeDetail ? copy.result.hideChangeDetail : copy.result.showChangeDetail }}</text><view :class="showChangeDetail ? 'i-carbon-chevron-up' : 'i-carbon-chevron-down'" class="h-[28rpx] w-[28rpx]" />
          </view>
          <view v-if="showChangeDetail" class="result-moving-lines">
            <text class="result-card-caption">
              {{ copy.result.yijingRule }} · {{ interpretation.yijing.primaryRule.ruleTitle }}
            </text>
            <text class="result-yijing-note">
              {{ interpretation.yijing.primaryRule.ruleReason }}
            </text>
            <view v-for="focus in interpretation.yijing.primaryRule.focusTexts" :key="focus.label" class="result-moving-line">
              <text>{{ focus.label }}：{{ focus.text }}</text>
              <text v-if="focus.image">
                {{ focus.image }}
              </text>
            </view>
            <view class="result-yijing-element">
              <text class="result-card-caption">
                {{ copy.result.yijingElement }} · {{ interpretation.yijing.elementDynamics.relationLabel }}
              </text>
              <text class="result-yijing-note">
                {{ interpretation.yijing.elementDynamics.summary }}
              </text>
            </view>
          </view>
        </view>

        <view class="result-detail-toggle" @click="showDetail = !showDetail">
          <text>{{ showDetail ? copy.result.hideDetail : copy.result.showDetail }}</text><view :class="showDetail ? 'i-carbon-chevron-up' : 'i-carbon-chevron-down'" class="h-[30rpx] w-[30rpx]" />
        </view>
        <view v-if="showDetail" class="result-detail">
          <view class="result-lines-box">
            <view class="result-detail-head">
              <text>{{ formatCopy(copy.result.primary, { name: record.hexagram.name }) }}</text><text>{{ formatDate(record.createdAt) }}</text>
            </view>
            <view
              v-for="index in [6, 5, 4, 3, 2, 1]"
              :key="index"
              class="result-line-row"
              :class="{ 'result-line-row-moving': record.movingLines.includes(index) }"
            >
              <text>{{ formatCopy(copy.result.line, { name: lineNames[index] }) }}</text>
              <view class="result-hex-line" :class="{ yin: !isYang(record.lines[index - 1]) }">
                <view />
                <view v-if="!isYang(record.lines[index - 1])" />
              </view>
              <text>{{ lineLabel(record.lines[index - 1]) }}{{ lineState(index) }}</text>
            </view>
            <text class="result-origin">
              {{ copy.result.origin }}
            </text>
          </view>
          <view class="result-classics">
            <text class="result-card-caption">
              {{ copy.result.classical }}
            </text><text>{{ interpretation.evidence.judgment }}</text><text v-if="interpretation.evidence.image">
              {{ interpretation.evidence.image }}
            </text>
          </view>
        </view>
        <view v-if="showDetail" class="result-line-texts">
          <text class="result-section-title">
            {{ lineTextTitle }}
          </text>
          <view v-for="(lineText, index) in lineTexts" :key="`${index}-${lineText}`" class="result-line-text" :class="{ 'result-line-text-moving': record.movingLines.includes(index + 1) }">
            {{ lineText }}
          </view>
        </view>
      </view>

      <view class="result-review">
        <text class="result-card-caption">
          {{ copy.result.reviewTitle }}
        </text>
        <text class="result-review-hint">
          {{ copy.result.reviewHint }}
        </text>
        <textarea
          v-model="reviewNote"
          class="result-review-input"
          :placeholder="copy.result.reviewPlaceholder"
          placeholder-class="jn-text-tertiary"
          :maxlength="300"
          @blur="saveReviewNote"
        />
      </view>

      <view class="result-bottom" @click="restart">
        {{ copy.result.restart }}
      </view>
      <text class="result-disclaimer">
        {{ copy.result.disclaimer }}
      </text>
    </view>

    <GuajianSharePoster :record="record" :summary="posterSummary" :visible="showPoster" @close="showPoster = false" />

    <JnDialog
      v-model="showAiDialog"
      :title="copy.result.aiDialogTitle"
      :cancel-text="copy.result.aiCopyAgain"
      :confirm-text="copy.result.aiCopyDone"
      :close-on-cancel="false"
      @cancel="copyAiPrompt(true)"
    >
      <view class="result-ai-dialog-body">
        <text class="result-ai-dialog-guide">
          {{ copy.result.aiDialogGuide }}
        </text>
        <view class="result-ai-preview-toggle" @click="showAiPreview = !showAiPreview">
          <text>{{ showAiPreview ? copy.result.aiPreviewHide : copy.result.aiPreviewShow }}</text>
          <view :class="showAiPreview ? 'i-carbon-chevron-up' : 'i-carbon-chevron-down'" class="h-[26rpx] w-[26rpx]" />
        </view>
        <scroll-view v-if="showAiPreview" scroll-y class="result-ai-preview-box">
          <text user-select class="result-ai-preview-text">
            {{ aiPromptText }}
          </text>
        </scroll-view>
      </view>
    </JnDialog>
  </view>
</template>

<style scoped>
.result-page {
  position: relative;
  width: 100%;
  max-width: 100vw;
  min-height: 100vh;
  padding: 0 32rpx 52rpx;
  overflow-x: clip;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.result-body {
  position: relative;
  z-index: 1;
}

.result-question,
.result-keywords,
.result-change-head,
.result-detail-head {
  display: flex;
  align-items: center;
}

.result-question {
  flex-direction: column;
  align-items: flex-start;
  gap: 13rpx;
  margin-top: 24rpx;
  padding: 16rpx 0;
  border-top: 1rpx solid var(--jn-color-divider);
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.result-question text:first-child {
  color: var(--jn-color-text-tertiary);
  font-size: 18rpx;
  letter-spacing: 2rpx;
}

.result-question text:last-child {
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 25rpx;
  line-height: 1.55;
}

.result-symbol-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 26rpx 0 24rpx;
  text-align: center;
}

.result-symbol {
  display: block;
  color: var(--jn-color-primary);
  font-family: 'GuajianIconfont';
  font-size: 92rpx;
  line-height: 1;
}

.result-name {
  display: block;
  margin-top: 8rpx;
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 32rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
}

.result-keywords {
  justify-content: center;
  gap: 10rpx;
  margin-top: 10rpx;
}

.result-keywords text {
  padding: 5rpx 10rpx;
  color: var(--jn-color-primary);
  font-size: 18rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-primary-soft);
}

.result-catalog-link {
  display: block;
  margin-top: 14rpx;
  color: var(--jn-color-primary);
  font-size: 18rpx;
}

.result-lead-card,
.result-change {
  padding: 26rpx 24rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 12rpx;
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.result-verdict-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.result-verdict-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10rpx;
}

.result-verdict-pill {
  padding: 5rpx 12rpx;
  color: var(--jn-color-primary);
  font-size: 19rpx;
  font-weight: 600;
  letter-spacing: 1rpx;
  border: 1rpx solid var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}

.result-archetype-pill {
  padding: 5rpx 11rpx;
  color: var(--jn-color-text-secondary);
  font-size: 18rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-muted);
}

.result-score-text {
  color: var(--jn-color-text-tertiary);
  font-size: 18rpx;
  white-space: nowrap;
}

.result-score-bar {
  width: 100%;
  height: 6rpx;
  margin-top: 14rpx;
  overflow: hidden;
  background: var(--jn-color-divider);
}

.result-score-fill {
  height: 100%;
  background: var(--jn-color-primary);
}

.result-blindspot {
  margin-top: 20rpx;
  padding: 18rpx 20rpx;
  border: 1rpx dashed var(--jn-color-border);
  border-radius: 10rpx;
  background: var(--jn-color-surface);
}

.result-blindspot-text {
  display: block;
  margin-top: 10rpx;
  color: var(--jn-color-text-primary);
  font-size: 21rpx;
  line-height: 1.65;
}

.result-triad-grid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8rpx;
  margin: 16rpx 0 14rpx;
}

.result-triad-node {
  flex: 1;
  min-width: 0;
  padding: 16rpx 10rpx;
  text-align: center;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 10rpx;
  background: var(--jn-color-surface-muted);
}

.result-triad-role {
  display: block;
  color: var(--jn-color-text-tertiary);
  font-size: 17rpx;
}

.result-triad-name {
  display: block;
  margin-top: 6rpx;
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 23rpx;
  font-weight: 600;
}

.result-triad-arrow {
  flex-shrink: 0;
  color: var(--jn-color-text-tertiary);
}

.result-yijing-note {
  display: block;
  margin-top: 8rpx;
  color: var(--jn-color-text-secondary);
  font-size: 20rpx;
  line-height: 1.6;
}

.result-yijing-element {
  margin-top: 18rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.result-ai-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin-top: 20rpx;
  padding: 20rpx 22rpx;
  border: 1rpx solid var(--jn-color-primary);
  border-radius: 12rpx;
  background: var(--jn-color-primary-soft);
}

.result-ai-card.is-custom {
  box-shadow: var(--jn-shadow-card);
}

.result-ai-copy {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 8rpx;
}

.result-ai-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8rpx;
}

.result-ai-custom-badge {
  padding: 2rpx 10rpx;
  color: var(--jn-color-text-inverse);
  font-size: 16rpx;
  font-weight: 600;
  border-radius: 6rpx;
  background: var(--jn-color-primary);
}

.result-ai-icon {
  color: var(--jn-color-primary);
}

.result-ai-title {
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 24rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.result-ai-subtitle {
  color: var(--jn-color-text-secondary);
  font-size: 19rpx;
  line-height: 1.5;
}

.result-ai-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6rpx;
  padding: 12rpx 18rpx;
  color: var(--jn-color-primary);
  font-size: 20rpx;
  font-weight: 600;
  border: 1rpx solid var(--jn-color-primary);
  border-radius: 8rpx;
  background: var(--jn-color-surface);
}

.result-ai-dialog-body {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.result-ai-dialog-guide {
  color: var(--jn-color-text-primary);
  font-size: 22rpx;
  line-height: 1.65;
}

.result-ai-preview-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12rpx 0;
  color: var(--jn-color-primary);
  font-size: 20rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.result-ai-preview-box {
  max-height: 360rpx;
  padding: 16rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-muted);
  box-sizing: border-box;
}

.result-ai-preview-text {
  color: var(--jn-color-text-secondary);
  font-size: 19rpx;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}

.result-analysis {
  margin-top: 34rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.result-analysis-title {
  display: block;
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 25rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
}

.result-analysis-summary {
  display: block;
  margin-top: 14rpx;
  padding: 18rpx 20rpx;
  color: var(--jn-color-text-primary);
  font-size: 21rpx;
  line-height: 1.72;
  border-left: 4rpx solid var(--jn-color-primary);
  border-radius: 0 10rpx 10rpx 0;
  background: var(--jn-color-surface-muted);
}

.result-card-caption {
  display: block;
  color: var(--jn-color-primary);
  font-size: 18rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
}

.result-answer {
  display: block;
  margin-top: 12rpx;
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 29rpx;
  font-weight: 600;
  line-height: 1.55;
}

.result-basis {
  display: block;
  margin-top: 16rpx;
  padding: 11rpx 13rpx;
  color: var(--jn-color-text-secondary);
  font-size: 18rpx;
  line-height: 1.55;
  border-left: 3rpx solid var(--jn-color-primary);
  background: var(--jn-color-surface-muted);
}

.result-section {
  margin-top: 24rpx;
}

.result-section-title {
  display: block;
  margin-bottom: 12rpx;
  color: var(--jn-color-text-primary);
  font-size: 21rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.result-advice {
  display: flex;
  gap: 16rpx;
  align-items: baseline;
  padding: 17rpx 2rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.result-advice > text:first-child {
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 22rpx;
  font-weight: 600;
}

.result-advice > view {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5rpx;
}

.result-advice > view text:first-child {
  color: var(--jn-color-text-secondary);
  font-size: 18rpx;
  letter-spacing: 2rpx;
}

.result-advice > view text:last-child {
  color: var(--jn-color-text-primary);
  font-size: 22rpx;
  line-height: 1.6;
}

.result-watch-for {
  margin-top: 28rpx;
  padding: 18rpx 20rpx;
  border-left: 4rpx solid var(--jn-color-primary);
  border-radius: 0 10rpx 10rpx 0;
  background: var(--jn-color-surface-muted);
}

.result-watch-for > text:not(:first-child) {
  display: block;
  margin-top: 8rpx;
  color: var(--jn-color-text-secondary);
  font-size: 20rpx;
  line-height: 1.6;
}

.result-change {
  margin-top: 32rpx;
}

.result-change-head {
  gap: 12rpx;
  margin: 13rpx 0 10rpx;
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 25rpx;
  font-weight: 600;
}

.result-change-head + text {
  display: block;
  color: var(--jn-color-text-secondary);
  font-size: 20rpx;
  line-height: 1.6;
}

.result-change-focus {
  display: block;
  margin-top: 10rpx;
  color: var(--jn-color-text-primary);
  font-size: 19rpx;
  line-height: 1.55;
}

.result-change-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16rpx;
  padding-top: 14rpx;
  color: var(--jn-color-primary);
  font-size: 19rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.result-moving-lines {
  margin-top: 24rpx;
  padding-top: 22rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.result-moving-line {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-top: 12rpx;
  padding-top: 15rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.result-moving-line text:first-child {
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 26rpx;
  line-height: 1.65;
}

.result-moving-line text:nth-child(2) {
  color: var(--jn-color-text-tertiary);
  font-family: serif;
  font-size: 22rpx;
  line-height: 1.55;
}

.result-moving-line text:last-child {
  color: var(--jn-color-text-secondary);
  font-size: 24rpx;
  line-height: 1.65;
}

.result-classics {
  display: flex;
  flex-direction: column;
  gap: 13rpx;
  margin-top: 24rpx;
  padding: 24rpx 26rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 12rpx;
  background: var(--jn-color-surface);
}

.result-classics > text:not(:first-child) {
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 24rpx;
  line-height: 1.7;
}

.result-detail-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 34rpx;
  padding: 18rpx 2rpx;
  color: var(--jn-color-text-secondary);
  font-size: 21rpx;
  border-top: 1rpx solid var(--jn-color-divider);
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.result-detail {
  padding: 24rpx 0 4rpx;
}

.result-lines-box {
  padding: 22rpx 22rpx 20rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 12rpx;
  background: var(--jn-color-surface);
}

.result-line-texts {
  margin-top: 26rpx;
  padding: 24rpx 0 8rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.result-line-text {
  display: block;
  margin-top: 13rpx;
  color: var(--jn-color-text-secondary);
  font-family: serif;
  font-size: 25rpx;
  line-height: 1.6;
}

.result-line-text-moving {
  color: var(--jn-color-primary);
  font-weight: 600;
}

.result-detail-head {
  justify-content: space-between;
  margin-bottom: 18rpx;
  color: var(--jn-color-text-secondary);
  font-size: 21rpx;
}

.result-line-row {
  display: grid;
  grid-template-columns: 140rpx 1fr 140rpx;
  align-items: center;
  height: 46rpx;
  padding: 0 8rpx;
  border-radius: 6rpx;
}

.result-line-row-moving {
  background: var(--jn-color-primary-soft);
}

.result-line-row > text:first-child {
  color: var(--jn-color-text-tertiary);
  font-size: 20rpx;
  white-space: nowrap;
}

.result-line-row-moving > text:first-child {
  color: var(--jn-color-primary);
  font-weight: 600;
}

.result-line-row > text:last-child {
  color: var(--jn-color-text-secondary);
  font-size: 20rpx;
  text-align: right;
  white-space: nowrap;
}

.result-line-row-moving > text:last-child {
  color: var(--jn-color-primary);
  font-weight: 600;
}

.result-hex-line {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10rpx;
}

.result-hex-line view {
  width: 162rpx;
  flex-shrink: 0;
  height: 9rpx;
  border-radius: 2rpx;
  background: var(--jn-color-primary);
}

.result-hex-line.yin view {
  width: 76rpx;
}

.result-origin {
  display: block;
  margin-top: 16rpx;
  padding-top: 14rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.result-review {
  margin-top: 28rpx;
  padding: 24rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 12rpx;
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
}

.result-review-hint {
  display: block;
  margin-top: 8rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 20rpx;
  line-height: 1.5;
}

.result-review-input {
  width: 100%;
  min-height: 120rpx;
  margin-top: 14rpx;
  padding: 16rpx;
  color: var(--jn-color-text-primary);
  font-size: 23rpx;
  line-height: 1.6;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-muted);
  box-sizing: border-box;
}

.result-bottom {
  margin-top: 36rpx;
  padding: 22rpx;
  color: var(--jn-color-text-inverse);
  text-align: center;
  font-size: 24rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
  border-radius: 12rpx;
  background: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
}

.result-disclaimer {
  display: block;
  margin-top: 28rpx;
  color: var(--jn-color-text-tertiary);
  text-align: center;
  font-size: 19rpx;
  line-height: 1.7;
}
</style>
