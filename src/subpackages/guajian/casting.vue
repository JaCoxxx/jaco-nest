<script setup lang="ts">
import type { CoinFaceType } from './utils/coin-toss-three'
import type { LineValue, QuestionCategory } from './utils/divination'
import type { GuidedQuestion } from './utils/guided-question'
import CoinTossStage3D from './components/CoinTossStage3D.vue'
import GuajianNav from './components/GuajianNav.vue'
import { copy, formatCopy } from './copy'
import { createRecord, lineLabel, normalizeCategory } from './utils/divination'
import { isYangLine as isYang } from './utils/hexagram-lines'
import { saveHistory } from './utils/history'
import { taijiIcon } from './utils/iconfont'
import { createInterpretation, createInterpretationSnapshot } from './utils/interpretation'
import { getStorage, removeStorage, setStorage } from './utils/storage'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
const question = ref('')
const category = ref<QuestionCategory>('其他')
const guidedQuestion = ref<GuidedQuestion | undefined>()
const lines = ref<LineValue[]>([])
const isCasting = ref(false)
const isRevealing = ref(false)
const leaveDialogOpen = ref(false)
const coinStageRef = ref<InstanceType<typeof CoinTossStage3D>>()
type CoinFace = '正' | '反'

// 未投掷时以正面朝上展示。
const coinFaces = ref<CoinFace[]>(['正', '正', '正'])
const hasCast = ref(false)
const lastLine = computed(() => lines.value.at(-1))
const progressText = computed(() => formatCopy(copy.casting.progress, { count: Math.min(lines.value.length + 1, 6) }))
const lineNames: Record<number, string> = Object.fromEntries(copy.common.lineNames.map((name, index) => [index + 1, name]))
let settleFallbackTimer: ReturnType<typeof setTimeout> | undefined
let revealTimer: ReturnType<typeof setTimeout> | undefined

onLoad((query) => {
  question.value = decodeQuestion(query?.question)
  category.value = normalizeCategory(query?.category)
  const pending = getStorage<GuidedQuestion | null>('guajian-pending-question', null)
  if (pending?.text === question.value && pending.category === category.value)
    guidedQuestion.value = pending
})

function decodeQuestion(value: unknown) {
  if (typeof value !== 'string')
    return ''
  try {
    return decodeURIComponent(value)
  }
  catch {
    return value
  }
}

function clearCastingTimers() {
  if (settleFallbackTimer)
    clearTimeout(settleFallbackTimer)
  if (revealTimer)
    clearTimeout(revealTimer)
  settleFallbackTimer = undefined
  revealTimer = undefined
}

onUnload(clearCastingTimers)

function toss() {
  if (isCasting.value || lines.value.length >= 6)
    return

  // 正面为 3、反面为 2，三枚铜钱相加必定得到 6/7/8/9。
  const nextFaces = Array.from({ length: 3 }, () => Math.random() < 0.5 ? '正' : '反') as [CoinFace, CoinFace, CoinFace]
  coinFaces.value = nextFaces
  isCasting.value = true
  hasCast.value = false
  uni.vibrateShort?.({ type: 'light' })

  let settled = false
  const finishToss = () => {
    if (settled)
      return
    settled = true
    if (settleFallbackTimer) {
      clearTimeout(settleFallbackTimer)
      settleFallbackTimer = undefined
    }
    hasCast.value = true
    const value = nextFaces.reduce<number>((total, face) => total + (face === '正' ? 3 : 2), 0) as LineValue
    lines.value.push(value)
    isCasting.value = false
    if (lines.value.length === 6) {
      finalizeCasting()
    }
  }

  const mappedFaces = nextFaces.map(face => face === '反' ? 'back' : 'front') as [CoinFaceType, CoinFaceType, CoinFaceType]
  if (coinStageRef.value) {
    coinStageRef.value.toss(mappedFaces, finishToss)
  }
  // 兜底计时器，确保极端情况下 WebGL 不可用也不会卡死掷钱状态
  settleFallbackTimer = setTimeout(finishToss, 2600)
}

function finalizeCasting() {
  const record = createRecord(question.value, category.value, lines.value, guidedQuestion.value)
  record.interpretationSnapshot = createInterpretationSnapshot(createInterpretation(record))
  saveHistory(record)
  setStorage('guajian-current', record)
  removeStorage('guajian-pending-question')
  isRevealing.value = true
  revealTimer = setTimeout(() => uni.redirectTo({ url: `/subpackages/guajian/result?id=${encodeURIComponent(record.id)}` }), 1200)
}

function quickCastRemaining() {
  if (isCasting.value || isRevealing.value || lines.value.length >= 6)
    return
  uni.vibrateShort?.({ type: 'light' })
  while (lines.value.length < 6) {
    const val = Array.from({ length: 3 }, () => Math.random() < 0.5 ? 3 : 2)
      .reduce<number>((sum, n) => sum + n, 0) as LineValue
    lines.value.push(val)
  }
  hasCast.value = true
  finalizeCasting()
}

function handleBack() {
  if (lines.value.length > 0 && lines.value.length < 6) {
    leaveDialogOpen.value = true
    return
  }
  confirmLeave()
}

function confirmLeave() {
  clearCastingTimers()
  if (getCurrentPages().length > 1) {
    uni.navigateBack()
    return
  }
  uni.redirectTo({ url: '/subpackages/guajian/index' })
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
  <view class="jn-page casting-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.brand" :custom-back="true" @back="handleBack" />
    <view class="casting-body">
      <view class="casting-question">
        <text class="casting-question-label">
          {{ formatCopy(copy.casting.question, { category }) }}
        </text>
        <text class="casting-question-content">
          {{ question }}
        </text>
      </view>
      <view class="casting-main">
        <text class="casting-step">
          {{ lines.length < 6 ? progressText : copy.casting.complete }}
        </text>
        <text class="casting-hint">
          {{ copy.casting.hint }}
        </text>
        <view class="casting-progress" aria-hidden="true">
          <view v-for="index in 6" :key="index" :class="{ active: index <= lines.length + 1 }" />
        </view>
        <view class="coin-stage" :class="{ tossing: isCasting }" @click="toss">
          <view class="coin-ground coin-ground-far" />
          <view class="coin-ground" />
          <CoinTossStage3D ref="coinStageRef" :is-dark="currentThemeMeta.isDark" />
        </view>
        <text v-if="!isCasting" class="coin-result">
          {{ hasCast ? copy.casting.settled : copy.casting.tap }}
        </text>
        <view v-else class="coin-result-placeholder" />
        <view class="casting-action" :class="{ disabled: isCasting }" @click="toss">
          {{ isCasting ? copy.casting.settling : copy.casting.toss }}
        </view>
        <view v-if="!isCasting && lines.length < 6" class="quick-cast-link" @click="quickCastRemaining">
          <text>{{ copy.casting.quickCastBtn }}</text>
        </view>
      </view>
      <view class="line-board">
        <view class="line-board-head">
          <view>
            <text class="line-board-title">
              {{ copy.casting.boardTitle }}
            </text><text>{{ copy.casting.boardHint }}</text>
          </view>
        </view>
        <view v-for="index in [6, 5, 4, 3, 2, 1]" :key="index" class="line-row" :class="{ pending: !lines[index - 1] }">
          <text>{{ formatCopy(copy.casting.line, { name: lineNames[index] }) }}</text>
          <view v-if="lines[index - 1]" class="hex-line" :class="{ yin: !isYang(lines[index - 1]) }">
            <view />
            <view v-if="!isYang(lines[index - 1])" />
          </view>
          <view v-else class="hex-line empty">
            <view />
          </view>
          <text class="line-value">
            {{ lines[index - 1] ? lineLabel(lines[index - 1]) : '' }}
          </text>
        </view>
      </view>
      <text v-if="lastLine" class="casting-last">
        {{ formatCopy(copy.casting.lastLine, { count: lines.length, label: lineLabel(lastLine), moving: lastLine === 6 || lastLine === 9 ? copy.casting.movingSuffix : '' }) }}
      </text>
    </view>
    <view v-if="isRevealing" class="casting-reveal">
      <view class="casting-reveal-orbit">
        <text>{{ taijiIcon }}</text>
      </view>
      <text>{{ copy.casting.complete }}</text>
      <text>{{ copy.casting.reveal }}</text>
    </view>
    <JnDialog
      v-model="leaveDialogOpen"
      :title="copy.casting.leaveTitle"
      :confirm-text="copy.casting.leaveConfirm"
      @confirm="confirmLeave"
    >
      <text class="jn-text-secondary text-[26rpx] leading-[1.6]">
        {{ formatCopy(copy.casting.leaveContent, { count: lines.length }) }}
      </text>
    </JnDialog>
  </view>
</template>

<style scoped>
.casting-page {
  position: relative;
  min-height: 100vh;
  padding: 0 40rpx 70rpx;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.casting-body {
  position: relative;
  z-index: 1;
}

.line-row {
  display: flex;
  align-items: center;
}

.casting-question {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14rpx;
  margin-top: 34rpx;
  padding: 24rpx 26rpx;
  border: 1rpx solid var(--jn-color-border);
  border-left: 4rpx solid var(--jn-color-primary);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-sizing: border-box;
}

.casting-question-label {
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
  letter-spacing: 2rpx;
}

.casting-question-content {
  display: -webkit-box;
  overflow: hidden;
  color: var(--jn-color-text-primary);
  font-size: 26rpx;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.casting-main {
  padding: 58rpx 0 52rpx;
  text-align: center;
}

.casting-step {
  display: block;
  color: var(--jn-color-primary);
  font-size: 42rpx;
  font-family: serif;
  font-weight: 600;
  letter-spacing: 6rpx;
}

.casting-hint {
  display: block;
  margin-top: 18rpx;
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  letter-spacing: 1rpx;
}

.casting-progress {
  display: flex;
  justify-content: center;
  gap: 10rpx;
  margin-top: 27rpx;
}

.casting-progress view {
  width: 34rpx;
  height: 4rpx;
  background: var(--jn-color-divider);
}

.casting-progress view.active {
  background: var(--jn-color-primary);
}

.coin-stage::before {
  position: absolute;
  top: 52rpx;
  left: 50%;
  width: 340rpx;
  height: 340rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 50%;
  content: '';
  pointer-events: none;
  transform: translateX(-50%) scaleY(.34);
}

.coin-stage {
  position: relative;
  width: 100%;
  height: 330rpx;
  margin: 26rpx 0 18rpx;
}

.coin-ground {
  position: absolute;
  z-index: 0;
  right: 20rpx;
  bottom: 18rpx;
  left: 20rpx;
  height: 104rpx;
  border-radius: 50%;
  background: radial-gradient(ellipse, var(--jn-color-overlay-medium), var(--jn-color-overlay-subtle) 46%, transparent 72%);
  opacity: .8;
  pointer-events: none;
  transform: rotateX(68deg);
}

.coin-ground-far {
  top: 72rpx;
  right: 118rpx;
  bottom: auto;
  left: 118rpx;
  height: 52rpx;
  opacity: .4;
  pointer-events: none;
  transform: rotateX(68deg) scale(.66);
}

.casting-action {
  display: inline-block;
  min-width: 300rpx;
  padding: 23rpx 34rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
  font-size: 29rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
}

.casting-action.disabled {
  opacity: .6;
}

.quick-cast-link {
  margin-top: 20rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;
  text-decoration: underline;
}

.coin-result {
  display: block;
  margin-bottom: 18rpx;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
  letter-spacing: 1rpx;
}

.coin-result-placeholder { height: 45rpx; }

.line-board {
  padding: 28rpx 28rpx 22rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.line-board-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.line-board-head > view { display: flex; flex-direction: column; gap: 7rpx; }

.line-board-title {
  display: block;
  color: var(--jn-color-text-primary);
  font-size: 23rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
}

.line-board-head > view text:last-child {
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
  letter-spacing: 1rpx;
}

.line-row {
  height: 48rpx;
  gap: 20rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.line-row>text:first-child {
  min-width: 66rpx;
  flex-shrink: 0;
  color: var(--jn-color-text-secondary);
  font-size: 21rpx;
  white-space: nowrap;
}

.hex-line {
  display: flex;
  gap: 10rpx;
  flex: 1;
  justify-content: center;
}

.hex-line view {
  width: 170rpx;
  flex-shrink: 0;
  height: 10rpx;
  background: var(--jn-color-primary);
}

.hex-line.yin view {
  width: 80rpx;
}

.hex-line.empty view {
  width: 170rpx;
  background: var(--jn-color-divider);
}

.line-row.pending {
  opacity: .55;
}

.line-value {
  min-width: 84rpx;
  flex-shrink: 0;
  color: var(--jn-color-primary);
  font-size: 20rpx;
  text-align: right;
  white-space: nowrap;
}

.casting-last {
  display: block;
  margin-top: 28rpx;
  color: var(--jn-color-text-secondary);
  text-align: center;
  font-size: 23rpx;
}

.casting-reveal {
  position: fixed;
  z-index: 20;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18rpx;
  background: var(--jn-color-page-bg);
  opacity: .96;
}

.casting-reveal-orbit {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 160rpx;
  height: 160rpx;
  margin-bottom: 18rpx;
  border: 2rpx dashed var(--jn-color-primary);
  border-radius: 50%;
  animation: reveal-orbit 2s linear infinite;
}

.casting-reveal-orbit text {
  color: var(--jn-color-primary);
  font-family: 'GuajianIconfont';
  font-size: 82rpx;
  animation: reveal-symbol 1.1s ease-in-out infinite alternate;
}

.casting-reveal > text:nth-child(2) {
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 42rpx;
  letter-spacing: 8rpx;
}

.casting-reveal > text:last-child {
  color: var(--jn-color-text-secondary);
  font-size: 24rpx;
  letter-spacing: 2rpx;
}

@keyframes reveal-orbit { to { transform: rotate(360deg); } }
@keyframes reveal-symbol { to { opacity: .55; transform: scale(.86); } }
</style>
