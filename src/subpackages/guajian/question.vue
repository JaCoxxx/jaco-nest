<script setup lang="ts">
import type { QuestionCategory } from './utils/divination'
import type { GuidedScenario, QuickQuestion } from './utils/guided-question'
import GuajianNav from './components/GuajianNav.vue'
import { copy } from './copy'
import { buildGuidedQuestion, getQuickQuestions, getScenario, guidedCategories } from './utils/guided-question'
import { taijiIcon } from './utils/iconfont'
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
const isPreparingCast = ref(false)
const particleSpecs: Array<Record<string, string>> = [
  { '--particle-top': '16vh', '--particle-left': '10vw', '--particle-delay': '.1s', '--gather-top': 'calc(50vh - 62rpx)', '--gather-left': 'calc(50vw - 18rpx)' },
  { '--particle-top': '21vh', '--particle-left': '80vw', '--particle-delay': '.4s', '--gather-top': 'calc(50vh - 52rpx)', '--gather-left': 'calc(50vw + 28rpx)' },
  { '--particle-top': '31vh', '--particle-left': '5vw', '--particle-delay': '.8s', '--gather-top': 'calc(50vh - 30rpx)', '--gather-left': 'calc(50vw - 48rpx)' },
  { '--particle-top': '36vh', '--particle-left': '91vw', '--particle-delay': '1.2s', '--gather-top': 'calc(50vh - 11rpx)', '--gather-left': 'calc(50vw + 50rpx)' },
  { '--particle-top': '44vh', '--particle-left': '14vw', '--particle-delay': '1.7s', '--gather-top': 'calc(50vh + 25rpx)', '--gather-left': 'calc(50vw - 43rpx)' },
  { '--particle-top': '50vh', '--particle-left': '85vw', '--particle-delay': '.6s', '--gather-top': 'calc(50vh + 50rpx)', '--gather-left': 'calc(50vw + 23rpx)' },
  { '--particle-top': '57vh', '--particle-left': '6vw', '--particle-delay': '2s', '--gather-top': 'calc(50vh + 60rpx)', '--gather-left': 'calc(50vw - 16rpx)' },
  { '--particle-top': '63vh', '--particle-left': '91vw', '--particle-delay': '1.4s', '--gather-top': 'calc(50vh + 41rpx)', '--gather-left': 'calc(50vw + 43rpx)' },
  { '--particle-top': '70vh', '--particle-left': '20vw', '--particle-delay': '2.3s', '--gather-top': 'calc(50vh + 12rpx)', '--gather-left': 'calc(50vw - 54rpx)' },
  { '--particle-top': '76vh', '--particle-left': '73vw', '--particle-delay': '1s', '--gather-top': 'calc(50vh - 42rpx)', '--gather-left': 'calc(50vw + 42rpx)' },
  { '--particle-top': '24vh', '--particle-left': '35vw', '--particle-delay': '2.6s', '--gather-top': 'calc(50vh - 58rpx)', '--gather-left': 'calc(50vw + 5rpx)' },
  { '--particle-top': '66vh', '--particle-left': '43vw', '--particle-delay': '1.9s', '--gather-top': 'calc(50vh + 58rpx)', '--gather-left': 'calc(50vw + 4rpx)' },
  { '--particle-top': '39vh', '--particle-left': '26vw', '--particle-delay': '.3s', '--gather-top': 'calc(50vh - 2rpx)', '--gather-left': 'calc(50vw - 56rpx)' },
  { '--particle-top': '54vh', '--particle-left': '67vw', '--particle-delay': '2.2s', '--gather-top': 'calc(50vh + 1rpx)', '--gather-left': 'calc(50vw + 55rpx)' },
]
let castTransitionTimer: ReturnType<typeof setTimeout> | undefined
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
  if (isPreparingCast.value)
    return

  const customText = customQuestion.value.trim()
  const guided = guidedQuestion.value
  const finalQuestion = customText || guided?.text || `我想了解「${category.value}」方面当前最需要注意的事。`

  if (guided)
    setStorage('guajian-pending-question', guided)
  else
    removeStorage('guajian-pending-question')

  isPreparingCast.value = true
  castTransitionTimer = setTimeout(() => {
    isPreparingCast.value = false
    castTransitionTimer = undefined
    uni.navigateTo({ url: `/subpackages/guajian/casting?question=${encodeURIComponent(finalQuestion)}&category=${encodeURIComponent(category.value)}` })
  }, 1380)
}

onHide(() => {
  if (castTransitionTimer)
    clearTimeout(castTransitionTimer)
  castTransitionTimer = undefined
  isPreparingCast.value = false
})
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
    <view class="gj-particles" :class="{ 'gj-particles-gathering': isPreparingCast }" aria-hidden="true">
      <view v-for="(particle, index) in particleSpecs" :key="index" class="gj-particle" :style="particle" />
    </view>
    <GuajianNav :title="copy.nav.ask" :bleed="0" :content-padding="40" />
    <view class="question-content">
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
      <view class="start" :class="{ disabled: isPreparingCast }" @click="begin">
        <text>{{ copy.question.start }}</text>
      </view>
    </view>
    <view v-if="isPreparingCast" class="cast-gathering">
      <view><text>{{ taijiIcon }}</text></view>
    </view>
  </view>
</template>

<style scoped>
.question-page {
  position: relative;
  min-height: 100vh;
  padding-bottom: calc(132rpx + env(safe-area-inset-bottom));
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.gj-particles {
  position: fixed;
  z-index: 20;
  inset: 0;
  pointer-events: none;
}

.gj-particle {
  position: absolute;
  top: var(--particle-top);
  left: var(--particle-left);
  width: 5rpx;
  height: 5rpx;
  border-radius: 50%;
  background: var(--jn-color-primary);
  box-shadow: 0 0 9rpx var(--jn-color-primary-soft);
  opacity: 0;
  animation: particle-float 9s ease-in-out var(--particle-delay) infinite alternate both;
}

.gj-particle:nth-child(3n) { width: 4rpx; height: 4rpx; }
.gj-particle:nth-child(4n) { width: 6rpx; height: 6rpx; }

@keyframes particle-float {
  0% { transform: translate3d(-7rpx, 12rpx, 0) scale(.45); opacity: 0; }
  17% { opacity: .2; }
  55% { opacity: .32; }
  100% { transform: translate3d(12rpx, -16rpx, 0) scale(1.1); opacity: .14; }
}

.gj-particles-gathering .gj-particle {
  z-index: 32;
  animation: particle-gather .95s cubic-bezier(.2, .76, .2, 1) both;
}

@keyframes particle-gather {
  from { transform: scale(.45); opacity: .14; }
  65% { opacity: 1; }
  to { top: var(--gather-top); left: var(--gather-left); transform: scale(1.85); opacity: 1; }
}

.question-content {
  position: relative;
  z-index: 1;
  padding: 44rpx 40rpx 64rpx;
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
  min-height: 76rpx;
  padding: 0 27rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  border: 1rpx solid var(--jn-color-border);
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
  padding: 12rpx 16rpx;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
  border: 1rpx solid var(--jn-color-border);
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
  background: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
  font-size: 29rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
  box-sizing: border-box;
}

.start.disabled {
  opacity: .55;
}

.cast-gathering {
  position: fixed;
  z-index: 31;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--jn-color-overlay-strong);
  animation: gathering-fade .25s ease-out both;
}

.cast-gathering > view {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 160rpx;
  height: 160rpx;
  border: 2rpx solid var(--jn-color-primary);
  border-radius: 50%;
  background: var(--jn-color-surface-solid);
  box-shadow: var(--jn-shadow-button);
  animation: gather-orbit .9s .46s ease-out both;
}

.cast-gathering text {
  color: var(--jn-color-primary);
  font-family: 'GuajianIconfont';
  font-size: 94rpx;
}

@keyframes gathering-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes gather-orbit { from { transform: scale(.45) rotate(-90deg); opacity: 0; } to { transform: scale(1) rotate(0); opacity: 1; } }
</style>
