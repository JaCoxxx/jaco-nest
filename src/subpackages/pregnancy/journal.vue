<script setup lang="ts">
import type { PregnancyProfile } from './utils/calc'
import type { JournalEntry } from './utils/storage'
import { useI18n } from 'vue-i18n'
import PregnancyTabBar from './components/PregnancyTabBar.vue'
import { formatDate, getGestationInfo, parseDate } from './utils/calc'
import { addJournalEntry, getJournal, getProfile, removeJournalEntry } from './utils/storage'
import { calcBmi, evaluateWeightGain, getBmiCategory, getBodyBaseline, getRecommendedGainRange, saveBodyBaseline } from './utils/weight'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())

const TAG_KEYS = ['nausea', 'swelling', 'backache', 'cramp', 'sleep', 'active', 'checkup'] as const

const profile = ref<PregnancyProfile | null>(null)
const entries = ref<JournalEntry[]>([])
const date = ref(formatDate(new Date()))
const weight = ref('')
const note = ref('')
const selectedTags = ref<string[]>([])
const filterTag = ref<'all' | string>('all')

const baseline = ref(getBodyBaseline())
const editingBaseline = ref(false)
const draftHeight = ref('')
const draftPreWeight = ref('')

function toggleTag(tag: string) {
  selectedTags.value = selectedTags.value.includes(tag)
    ? selectedTags.value.filter(i => i !== tag)
    : [...selectedTags.value, tag]
}

function weekOf(entryDate: string): number | null {
  if (!profile.value)
    return null
  const day = parseDate(entryDate)
  return day ? getGestationInfo(profile.value, day)?.weeks ?? null : null
}

const currentWeek = computed(() => (profile.value ? getGestationInfo(profile.value)?.weeks ?? null : null))
const list = computed(() => {
  const mapped = entries.value.map(item => ({ ...item, week: weekOf(item.date) }))
  if (filterTag.value === 'all')
    return mapped
  return mapped.filter(item => item.tags?.includes(filterTag.value))
})

const weightEntries = computed(() => entries.value.filter((item): item is JournalEntry & { weight: number } => typeof item.weight === 'number' && Number.isFinite(item.weight)))
const latestWeight = computed(() => (weightEntries.value.length ? weightEntries.value[0].weight : null))
const weightDelta = computed(() => {
  if (weightEntries.value.length < 2)
    return null
  const latest = weightEntries.value[0].weight
  const earliest = weightEntries.value[weightEntries.value.length - 1].weight
  const diff = Number((latest - earliest).toFixed(1))
  return diff > 0 ? `+${diff}` : `${diff}`
})

const bmiValue = computed(() => (baseline.value.heightCm && baseline.value.preWeightKg ? calcBmi(baseline.value.heightCm, baseline.value.preWeightKg) : null))
const bmiCategory = computed(() => (bmiValue.value !== null ? getBmiCategory(bmiValue.value) : null))
const targetRange = computed(() => (bmiValue.value !== null && currentWeek.value !== null ? getRecommendedGainRange(bmiValue.value, currentWeek.value) : null))
const totalGainKg = computed(() => (baseline.value.preWeightKg && latestWeight.value !== null ? Number((latestWeight.value - baseline.value.preWeightKg).toFixed(1)) : null))
const gainStatus = computed(() => (totalGainKg.value !== null && targetRange.value ? evaluateWeightGain(totalGainKg.value, targetRange.value) : null))

// 跨端纯 view 趋势图数据（按时间正序最多取最近 10 个点）
const chartData = computed(() => {
  const sorted = [...weightEntries.value]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10)
  if (sorted.length < 2)
    return null
  const values = sorted.map(i => i.weight)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const pad = Math.max(0.5, (rawMax - rawMin) * 0.25)
  const minVal = rawMin - pad
  const maxVal = rawMax + pad
  const span = Math.max(1, maxVal - minVal)
  const points = sorted.map((item, idx) => ({
    id: item.id,
    label: item.date.slice(5),
    weight: item.weight,
    xPct: sorted.length === 1 ? 50 : Math.round((idx / (sorted.length - 1)) * 100),
    yPct: Math.round(((item.weight - minVal) / span) * 100),
  }))
  return {
    points,
    minLabel: rawMin.toFixed(1),
    maxLabel: rawMax.toFixed(1),
  }
})

function load() {
  profile.value = getProfile()
  entries.value = getJournal()
  baseline.value = getBodyBaseline()
  draftHeight.value = baseline.value.heightCm ? String(baseline.value.heightCm) : ''
  draftPreWeight.value = baseline.value.preWeightKg ? String(baseline.value.preWeightKg) : ''
}

function submitBaseline() {
  const h = Number(draftHeight.value.trim())
  const w = Number(draftPreWeight.value.trim())
  if (!Number.isFinite(h) || h < 100 || h > 230 || !Number.isFinite(w) || w < 25 || w > 250) {
    uni.showToast({ title: t('pregnancy.weight.invalidBaseline'), icon: 'none' })
    return
  }
  const next = { heightCm: Math.round(h), preWeightKg: Math.round(w * 10) / 10 }
  saveBodyBaseline(next)
  baseline.value = next
  editingBaseline.value = false
}

function onDateChange(e: any) {
  date.value = e.detail.value
}

function save() {
  const text = note.value.trim()
  const raw = weight.value.trim()
  if (!text && !raw && !selectedTags.value.length) {
    uni.showToast({ title: t('pregnancy.journal.needContent'), icon: 'none' })
    return
  }
  let kg: number | undefined
  if (raw) {
    kg = Number(raw)
    if (!Number.isFinite(kg) || kg <= 0 || kg > 300) {
      uni.showToast({ title: t('pregnancy.journal.invalidWeight'), icon: 'none' })
      return
    }
  }
  entries.value = addJournalEntry({
    date: date.value,
    weight: kg,
    tags: selectedTags.value.length ? [...selectedTags.value] : undefined,
    note: text,
  })
  weight.value = ''
  note.value = ''
  selectedTags.value = []
}

function remove(id: string) {
  uni.showModal({
    content: t('pregnancy.journal.deleteConfirm'),
    success: (res) => {
      if (res.confirm)
        entries.value = removeJournalEntry(id)
    },
  })
}

onShow(load)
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
  <view :class="themeClass">
    <JnPageLayout
      :title="t('pregnancy.journal.title')"
      back-mode="none"
      :is-list-page="true"
    >
      <!-- 顶部统计卡 -->
      <view class="jn-card stats-card">
        <view class="stat-item">
          <text class="stat-value">
            {{ entries.length }}
          </text>
          <text class="stat-label">
            {{ t('pregnancy.journal.statsCount') }}
          </text>
        </view>
        <view class="stat-sep" />
        <view class="stat-item">
          <text class="stat-value">
            {{ latestWeight !== null ? `${latestWeight}` : '—' }}
          </text>
          <text class="stat-label">
            {{ t('pregnancy.journal.latestWeight') }}
          </text>
        </view>
        <view class="stat-sep" />
        <view class="stat-item">
          <text class="stat-value">
            {{ weightDelta !== null ? `${weightDelta}` : '—' }}
          </text>
          <text class="stat-label">
            {{ t('pregnancy.journal.weightChange') }}
          </text>
        </view>
      </view>

      <!-- 体重趋势与 BMI 参考 -->
      <view class="jn-card section">
        <view class="flex items-center justify-between gap-[12rpx]">
          <text class="jn-text-primary text-[27rpx] font-bold">
            {{ t('pregnancy.weight.title') }}
          </text>
          <text class="link-sm" @click="editingBaseline = !editingBaseline">
            {{ editingBaseline ? t('pregnancy.weight.hideBaseline') : t('pregnancy.weight.editBaseline') }}
          </text>
        </view>

        <view v-if="editingBaseline" class="baseline-form mt-[14rpx]">
          <view class="flex gap-[12rpx]">
            <input
              v-model="draftHeight"
              class="baseline-input flex-1"
              type="digit"
              :placeholder="t('pregnancy.weight.heightLabel')"
              placeholder-class="jn-text-tertiary"
            >
            <input
              v-model="draftPreWeight"
              class="baseline-input flex-1"
              type="digit"
              :placeholder="t('pregnancy.weight.preWeightLabel')"
              placeholder-class="jn-text-tertiary"
            >
          </view>
          <view class="btn mt-[12rpx]" @click="submitBaseline">
            {{ t('pregnancy.weight.saveBaseline') }}
          </view>
        </view>

        <view v-if="bmiValue !== null && bmiCategory" class="bmi-row mt-[14rpx]">
          <view class="bmi-cell">
            <text class="bmi-cell__val">
              {{ bmiValue }}
            </text>
            <text class="bmi-cell__lbl">
              {{ t('pregnancy.weight.bmiLabel') }} · {{ t(`pregnancy.weight.categories.${bmiCategory}`) }}
            </text>
          </view>
          <view class="stat-sep" />
          <view class="bmi-cell">
            <view class="flex items-center gap-[6rpx]">
              <text class="bmi-cell__val">
                {{ totalGainKg !== null ? `${totalGainKg > 0 ? '+' : ''}${totalGainKg}` : '—' }}
              </text>
              <text v-if="gainStatus" class="gain-pill" :class="`gain-pill--${gainStatus}`">
                {{ t(`pregnancy.weight.status.${gainStatus}`) }}
              </text>
            </view>
            <text class="bmi-cell__lbl">
              {{ t('pregnancy.weight.gainLabel') }}
            </text>
          </view>
          <view class="stat-sep" />
          <view class="bmi-cell">
            <text class="bmi-cell__val">
              {{ targetRange ? `${targetRange.min}–${targetRange.max}` : '—' }}
            </text>
            <text class="bmi-cell__lbl">
              {{ t('pregnancy.weight.rangeLabel') }}
            </text>
          </view>
        </view>
        <text v-else-if="!editingBaseline" class="jn-text-tertiary mt-[10rpx] block text-[22rpx]">
          {{ t('pregnancy.weight.baselineHint') }}
        </text>

        <view v-if="chartData" class="chart-wrap mt-[18rpx]">
          <view class="mb-[8rpx] flex items-center justify-between">
            <text class="jn-text-secondary text-[21rpx] font-semibold">
              {{ t('pregnancy.weight.chartTitle') }}
            </text>
            <text class="jn-text-tertiary text-[20rpx]">
              {{ chartData.minLabel }}–{{ chartData.maxLabel }} kg
            </text>
          </view>
          <view class="chart-bars">
            <view v-for="pt in chartData.points" :key="pt.id" class="chart-col">
              <text class="chart-col__val">
                {{ pt.weight }}
              </text>
              <view class="chart-col__track">
                <view class="chart-col__bar" :style="{ height: `${Math.max(14, pt.yPct)}%` }" />
              </view>
              <text class="chart-col__lbl">
                {{ pt.label }}
              </text>
            </view>
          </view>
        </view>
        <text v-else class="jn-text-tertiary mt-[12rpx] block text-[21rpx]">
          {{ t('pregnancy.weight.chartEmpty') }}
        </text>
      </view>

      <!-- 添加记录 -->
      <view class="jn-card section">
        <view class="flex items-center gap-[12rpx]">
          <view class="card-icon">
            <view class="i-carbon-add-alt h-[30rpx] w-[30rpx]" />
          </view>
          <text class="jn-text-primary text-[28rpx] font-bold">
            {{ t('pregnancy.journal.add') }}
          </text>
        </view>

        <picker mode="date" :value="date" @change="onDateChange">
          <view class="field mt-[18rpx]">
            <view class="flex items-center gap-[10rpx]">
              <view class="i-carbon-calendar jn-text-tertiary h-[26rpx] w-[26rpx]" />
              <text class="jn-text-secondary text-[25rpx]">
                {{ t('pregnancy.journal.date') }}
              </text>
            </view>
            <text class="jn-text-primary text-[27rpx] font-semibold">
              {{ date }}
            </text>
          </view>
        </picker>

        <view class="field mt-[12rpx]">
          <view class="flex items-center gap-[10rpx]">
            <view class="i-carbon-meter jn-text-tertiary h-[26rpx] w-[26rpx]" />
            <text class="jn-text-secondary text-[25rpx]">
              {{ t('pregnancy.journal.weight') }}
            </text>
          </view>
          <input
            v-model="weight"
            class="jn-text-primary weight-input"
            type="digit"
            :placeholder="t('pregnancy.journal.weightPlaceholder')"
            placeholder-class="jn-text-tertiary"
          >
        </view>

        <text class="jn-text-tertiary mt-[14rpx] block px-[4rpx] text-[22rpx]">
          {{ t('pregnancy.journal.tagsLabel') }}
        </text>
        <view class="tag-picker mt-[8rpx]">
          <text
            v-for="tagKey in TAG_KEYS"
            :key="tagKey"
            class="tag-chip"
            :class="{ 'tag-chip--on': selectedTags.includes(tagKey) }"
            @click="toggleTag(tagKey)"
          >
            {{ t(`pregnancy.journal.tags.${tagKey}`) }}
          </text>
        </view>

        <text class="jn-text-tertiary mt-[14rpx] block px-[4rpx] text-[22rpx]">
          {{ t('pregnancy.journal.noteLabel') }}
        </text>
        <textarea
          v-model="note"
          class="note-input jn-text-primary mt-[8rpx]"
          :maxlength="500"
          :placeholder="t('pregnancy.journal.notePlaceholder')"
          placeholder-class="jn-text-tertiary"
        />

        <view class="btn mt-[18rpx]" @click="save">
          {{ t('pregnancy.journal.save') }}
        </view>
      </view>

      <!-- 记录筛选 -->
      <view v-if="entries.length" class="tag-picker px-[4rpx]">
        <text class="tag-chip" :class="{ 'tag-chip--on': filterTag === 'all' }" @click="filterTag = 'all'">
          {{ t('pregnancy.journal.filterAll') }}
        </text>
        <text
          v-for="tagKey in TAG_KEYS"
          :key="tagKey"
          class="tag-chip"
          :class="{ 'tag-chip--on': filterTag === tagKey }"
          @click="filterTag = tagKey"
        >
          {{ t(`pregnancy.journal.tags.${tagKey}`) }}
        </text>
      </view>

      <!-- 记录列表 -->
      <view v-if="!list.length" class="jn-card empty">
        <view class="empty-icon">
          <view class="i-carbon-notebook h-[40rpx] w-[40rpx]" />
        </view>
        <text class="jn-text-secondary mt-[14rpx] text-[24rpx]">
          {{ t('pregnancy.journal.empty') }}
        </text>
      </view>

      <view v-for="item in list" :key="item.id" class="jn-card entry-card">
        <view class="flex items-center justify-between gap-[12rpx]">
          <view class="flex flex-wrap items-center gap-[10rpx]">
            <text class="jn-text-primary text-[26rpx] font-bold">
              {{ item.date }}
            </text>
            <text v-if="item.week !== null" class="tag">
              {{ t('pregnancy.journal.weekTag', { week: item.week }) }}
            </text>
            <text v-if="item.weight" class="weight-pill">
              {{ item.weight }} kg
            </text>
          </view>
          <view class="del-btn" @click="remove(item.id)">
            <view class="i-carbon-trash-can h-[24rpx] w-[24rpx]" />
            <text>{{ t('pregnancy.journal.delete') }}</text>
          </view>
        </view>
        <view v-if="item.tags?.length" class="mt-[10rpx] flex flex-wrap gap-[8rpx]">
          <text v-for="tagKey in item.tags" :key="tagKey" class="entry-tag">
            {{ t(`pregnancy.journal.tags.${tagKey}`) }}
          </text>
        </view>
        <text v-if="item.note" class="jn-text-secondary mt-[12rpx] block text-[25rpx] leading-[1.65]">
          {{ item.note }}
        </text>
      </view>

      <PregnancyTabBar active="journal" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.stats-card {
  display: flex;
  align-items: center;
  padding: 24rpx 12rpx;
}

.stat-item {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6rpx;
  align-items: center;
}

.stat-value {
  font-size: 36rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-primary);
}

.stat-label {
  font-size: 21rpx;
  color: var(--jn-color-text-tertiary);
}

.stat-sep {
  width: 1rpx;
  height: 44rpx;
  background: var(--jn-color-divider);
}

.section {
  padding: 26rpx;
}

.card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48rpx;
  height: 48rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 14rpx;
}

.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 24rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 20rpx;
}

.weight-input {
  flex: 1;
  min-width: 0;
  font-size: 27rpx;
  font-weight: 600;
  text-align: right;
}

.note-input {
  box-sizing: border-box;
  width: 100%;
  height: 170rpx;
  padding: 20rpx 24rpx;
  font-size: 26rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 20rpx;
}

.btn {
  padding: 22rpx 0;
  font-size: 27rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  text-align: center;
  background: var(--jn-color-primary);
  border-radius: 999rpx;

  &:active {
    opacity: 0.85;
  }
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 56rpx 26rpx;
}

.empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 24rpx;
}

.entry-card {
  padding: 24rpx 26rpx;
}

.tag {
  padding: 4rpx 14rpx;
  font-size: 20rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.weight-pill {
  padding: 4rpx 14rpx;
  font-size: 20rpx;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.del-btn {
  display: flex;
  flex-shrink: 0;
  gap: 4rpx;
  align-items: center;
  padding: 6rpx 10rpx;
  font-size: 21rpx;
  color: var(--jn-color-text-tertiary);
}

.tag-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.tag-chip {
  padding: 8rpx 18rpx;
  font-size: 22rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.tag-chip--on {
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.entry-tag {
  padding: 4rpx 14rpx;
  font-size: 20rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.link-sm {
  flex-shrink: 0;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
}

.baseline-input {
  height: 70rpx;
  padding: 0 20rpx;
  font-size: 24rpx;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;
}

.bmi-row {
  display: flex;
  align-items: center;
  padding: 18rpx 8rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 18rpx;
}

.bmi-cell {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4rpx;
  align-items: center;
}

.bmi-cell__val {
  font-size: 28rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-text-primary);
}

.bmi-cell__lbl {
  font-size: 19rpx;
  color: var(--jn-color-text-tertiary);
}

.gain-pill {
  padding: 2rpx 8rpx;
  font-size: 18rpx;
  font-weight: 700;
  border-radius: 999rpx;
}

.gain-pill--normal {
  color: var(--jn-color-success);
  background: var(--jn-color-success-soft);
}

.gain-pill--low {
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
}

.gain-pill--high {
  color: var(--jn-color-danger);
  background: var(--jn-color-danger-soft);
}

.chart-wrap {
  padding: 18rpx 16rpx 14rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 18rpx;
}

.chart-bars {
  display: flex;
  gap: 10rpx;
  align-items: flex-end;
  justify-content: space-between;
  height: 180rpx;
}

.chart-col {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6rpx;
  align-items: center;
  height: 100%;
  min-width: 0;
}

.chart-col__val {
  font-size: 18rpx;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-text-secondary);
}

.chart-col__track {
  display: flex;
  flex: 1;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
}

.chart-col__bar {
  width: 18rpx;
  max-width: 70%;
  background: var(--jn-color-primary);
  border-radius: 999rpx 999rpx 4rpx 4rpx;
}

.chart-col__lbl {
  font-size: 17rpx;
  color: var(--jn-color-text-tertiary);
}
</style>
