<script setup lang="ts">
import type { QuestionCategory } from './utils/divination'
import type { GuidedScenario, QuickQuestion } from './utils/guided-question'
import GuajianNav from './components/GuajianNav.vue'
import { copy } from './copy'
import { buildGuidedQuestion, getQuickQuestions, getScenario, guidedCategories } from './utils/guided-question'
import { removeStorage, setStorage } from './utils/storage'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
const category = ref<QuestionCategory>(guidedCategories[1])
const selectedQuickQuestion = ref<QuickQuestion>()
const customQuestion = ref('')
const displayedQuestionIds = ref(getQuickQuestions(guidedCategories[1]).slice(0, 3).map(item => item.id))

function categoryLabel(value: QuestionCategory) {
  const idx = guidedCategories.indexOf(value)
  return idx >= 0 && copy.common.categories[idx] ? copy.common.categories[idx] : value
}
const conditionValues = ref<Record<string, string>>({})
const conditionsOpen = ref(false)
const quickQuestionPool = computed(() => getQuickQuestions(category.value))
const hasPresets = computed(() => quickQuestionPool.value.length > 0)
const displayedQuickQuestions = computed(() => {
  const pool = quickQuestionPool.value
  const visible = displayedQuestionIds.value.map(id => pool.find(item => item.id === id)).filter((item): item is QuickQuestion => Boolean(item))
  return visible.length ? visible : pool.slice(0, 3)
})
const currentScenario = computed<GuidedScenario | undefined>(() => selectedQuickQuestion.value ? getScenario(selectedQuickQuestion.value.scenarioId) : undefined)
const guidedQuestion = computed(() => currentScenario.value && selectedQuickQuestion.value
  ? buildGuidedQuestion(currentScenario.value, conditionValues.value, selectedQuickQuestion.value.title)
  : null)

function selectCategory(value: QuestionCategory) {
  category.value = value
  selectedQuickQuestion.value = undefined
  displayedQuestionIds.value = pickQuickQuestions([])
  conditionValues.value = {}
  conditionsOpen.value = false
}

function selectQuickQuestion(value: QuickQuestion) {
  selectedQuickQuestion.value = value
  customQuestion.value = ''
  conditionValues.value = {}
  conditionsOpen.value = false
}

function onCustomInput() {
  if (customQuestion.value.trim())
    selectedQuickQuestion.value = undefined
}

function refreshQuickQuestions() {
  displayedQuestionIds.value = pickQuickQuestions(displayedQuestionIds.value)
  selectedQuickQuestion.value = undefined
  conditionValues.value = {}
  conditionsOpen.value = false
}

function pickQuickQuestions(excludedIds: string[]) {
  const pool = quickQuestionPool.value
  const count = Math.min(3, pool.length)
  const candidates = pool.filter(item => !excludedIds.includes(item.id))
  const source = candidates.length >= count ? candidates : pool
  return [...source].sort(() => Math.random() - 0.5).slice(0, count).map(item => item.id)
}

function selectCondition(groupId: string, value: string) {
  conditionValues.value = { ...conditionValues.value, [groupId]: value }
}

function begin() {
  const customText = customQuestion.value.trim()
  const guided = guidedQuestion.value
  const finalQuestion = customText || guided?.text || `我想梳理「${category.value}」方面当前最需要注意的事。`

  if (guided)
    setStorage('guajian-pending-question', guided)
  else
    removeStorage('guajian-pending-question')

  uni.navigateTo({ url: `/subpackages/guajian/casting?question=${encodeURIComponent(finalQuestion)}&category=${encodeURIComponent(category.value)}` })
}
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
  <view class="jn-page question-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.nav.ask" :bleed="0" :content-padding="40" />
    <view class="question-content">
      <view class="question-notice">
        <view class="i-carbon-information question-notice-icon h-[28rpx] w-[28rpx]" />
        <text class="question-notice-text">
          {{ copy.question.notice }}
        </text>
      </view>

      <view class="question-section">
        <text class="section-label">
          {{ copy.question.direction }}
        </text>
        <view class="category-list">
          <view v-for="item in guidedCategories" :key="item" class="category" :class="{ active: category === item }" @click="selectCategory(item)">
            {{ categoryLabel(item) }}
          </view>
        </view>
      </view>

      <view class="question-section">
        <view class="section-head">
          <text class="section-label">
            {{ copy.question.prompt }}
          </text><view v-if="hasPresets" class="refresh" @click="refreshQuickQuestions">
            <view class="i-carbon-renew h-[26rpx] w-[26rpx]" /><text>{{ copy.question.refresh }}</text>
          </view>
        </view>
        <text class="section-hint">
          {{ copy.question.promptHint }}
        </text>
        <view v-if="hasPresets" class="scenario-list">
          <view v-for="item in displayedQuickQuestions" :key="item.id" class="scenario" :class="{ active: selectedQuickQuestion?.id === item.id }" @click="selectQuickQuestion(item)">
            <text>{{ item.title }}</text><view class="scenario-radio">
              <view v-if="selectedQuickQuestion?.id === item.id" />
            </view>
          </view>
        </view>
        <text v-else class="no-presets">
          {{ copy.question.noPresets }}
        </text>
      </view>

      <view class="question-section">
        <text class="section-label">
          {{ copy.question.customLabel }}
        </text>
        <textarea v-model="customQuestion" class="custom-input" :placeholder="copy.question.customPlaceholder" placeholder-class="jn-text-tertiary" :maxlength="80" @input="onCustomInput" />
        <text class="section-hint">
          {{ copy.question.customHint }}
        </text>
      </view>

      <view v-if="currentScenario" class="conditions">
        <view class="condition-toggle" @click="conditionsOpen = !conditionsOpen">
          <text class="section-label">
            {{ copy.question.conditions }}
          </text><view :class="conditionsOpen ? 'i-carbon-chevron-up' : 'i-carbon-chevron-down'" class="condition-arrow h-[32rpx] w-[32rpx]" />
        </view>
        <view v-if="conditionsOpen" class="condition-content">
          <view v-for="group in currentScenario.conditions" :key="group.id" class="condition-group">
            <text>{{ group.title }}</text>
            <view class="condition-options">
              <view v-for="option in group.options" :key="option.value" class="condition-option" :class="{ active: conditionValues[group.id] === option.value }" @click="selectCondition(group.id, option.value)">
                {{ option.label }}
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
    <view class="start-bar">
      <view class="start" @click="begin">
        <text>{{ copy.question.start }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.question-page {
  position: relative;
  width: 100%;
  max-width: 100vw;
  min-height: 100vh;
  padding-bottom: calc(132rpx + env(safe-area-inset-bottom));
  overflow-x: clip;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.question-notice {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  margin-bottom: 34rpx;
  padding: 18rpx 20rpx;
  border: 1rpx solid var(--jn-color-border);
  border-left: 4rpx solid var(--jn-color-primary);
  border-radius: 10rpx;
  background: var(--jn-color-surface-muted);
}

.question-notice-icon {
  flex-shrink: 0;
  margin-top: 4rpx;
  color: var(--jn-color-primary);
}

.question-notice-text {
  color: var(--jn-color-text-secondary);
  font-size: 21rpx;
  line-height: 1.6;
}

.question-content {
  position: relative;
  z-index: 1;
  padding: 28rpx 40rpx 64rpx;
  box-sizing: border-box;
}

.question-section + .question-section,
.conditions {
  margin-top: 52rpx;
}

.section-label {
  color: var(--jn-color-text-primary);
  font-size: 26rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.category-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 22rpx;
}

.category {
  min-height: 70rpx;
  padding: 0 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 10rpx;
  background: var(--jn-color-surface);
  box-sizing: border-box;
}

.category.active {
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-color: var(--jn-color-primary);
  font-weight: 600;
}

.section-head,
.condition-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.refresh {
  display: flex;
  align-items: center;
  gap: 7rpx;
  color: var(--jn-color-primary);
  font-size: 20rpx;
  letter-spacing: 2rpx;
}

.section-hint {
  display: block;
  margin-top: 10rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
}

.no-presets {
  display: block;
  margin-top: 20rpx;
  padding: 26rpx 20rpx;
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  line-height: 1.6;
  border: 1rpx dashed var(--jn-color-border);
  background: var(--jn-color-surface-muted);
}

.custom-input {
  width: 100%;
  min-height: 116rpx;
  margin-top: 18rpx;
  padding: 18rpx;
  color: var(--jn-color-text-primary);
  font-size: 24rpx;
  line-height: 1.6;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 10rpx;
  background: var(--jn-color-surface);
  box-sizing: border-box;
}

.scenario-list {
  margin-top: 20rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.scenario {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 90rpx;
  padding: 0 15rpx 0 18rpx;
  color: var(--jn-color-text-primary);
  font-size: 27rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
  box-sizing: border-box;
}

.scenario.active {
  color: var(--jn-color-primary);
  border-left: 4rpx solid var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}

.scenario-radio {
  width: 28rpx;
  height: 28rpx;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 20rpx;
  border: 2rpx solid var(--jn-color-border);
  border-radius: 50%;
  box-sizing: border-box;
}

.scenario.active .scenario-radio {
  border-color: var(--jn-color-primary);
}

.scenario-radio view {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background: var(--jn-color-primary);
}

.condition-arrow {
  color: var(--jn-color-primary);
}

.condition-content {
  padding-top: 1rpx;
}

.condition-group {
  margin-top: 27rpx;
}

.condition-group > text {
  display: block;
  margin-bottom: 14rpx;
  color: var(--jn-color-text-primary);
  font-size: 24rpx;
}

.condition-options {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.condition-option {
  padding: 12rpx 18rpx;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 8rpx;
  background: var(--jn-color-surface);
}

.condition-option.active {
  color: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  font-weight: 600;
}

.start-bar {
  position: fixed;
  z-index: 25;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 18rpx 40rpx calc(18rpx + env(safe-area-inset-bottom));
  background: var(--jn-color-page-bg);
  border-top: 1rpx solid var(--jn-color-divider);
}

.start {
  min-height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-inverse);
  border-radius: 12rpx;
  background: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
  font-size: 28rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
  box-sizing: border-box;
}
</style>
