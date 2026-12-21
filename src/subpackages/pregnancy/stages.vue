<script setup lang="ts">
import type { CheckupRecord } from './utils/checkups'
import { useI18n } from 'vue-i18n'
import PregnancyTabBar from './components/PregnancyTabBar.vue'
import { getGestationInfo, getWeekStartDate } from './utils/calc'
import {
  CHECKUP_SCHEDULE,
  clearCheckupRecord,
  getCheckupRecords,
  getDoneCheckupIds,
  localizeCheckup,
  saveCheckupRecord,
  toggleCheckup,
} from './utils/checkups'
import { findStageByWeek, getAllTodoIds, localizeStage, PREGNANCY_STAGES } from './utils/stages'
import { getDoneTodoIds, getProfile } from './utils/storage'
import { localizeWeeklyGuide, WEEKLY_GUIDES } from './utils/weekly'

definePage({
  layout: false,
})

type ActiveTab = 'stages' | 'checkups' | 'weekly'
type CheckupFilter = 'all' | 'fasting' | 'key'
type WeeklyFilter = 'all' | 1 | 2 | 3

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const activeTab = ref<ActiveTab>('stages')
const checkupFilter = ref<CheckupFilter>('all')
const weeklyFilter = ref<WeeklyFilter>('all')

const doneIds = ref<string[]>([])
const doneCheckupIds = ref<string[]>([])
const checkupRecords = ref<Record<string, CheckupRecord>>({})
const profile = ref(getProfile())

const recordDrawerOpen = ref(false)
const editingCheckupId = ref('')
const editingCheckupTitle = ref('')
const draftVisitDate = ref('')
const draftBp = ref('')
const draftSugar = ref('')
const draftHeart = ref('')
const draftNote = ref('')

const allTodoIds = getAllTodoIds()
const totalDoneCount = computed(() => allTodoIds.filter(id => doneIds.value.includes(id)).length)
const totalPercent = computed(() => (allTodoIds.length > 0 ? Math.round((totalDoneCount.value / allTodoIds.length) * 100) : 0))

const checkupDoneCount = computed(() => CHECKUP_SCHEDULE.filter(c => doneCheckupIds.value.includes(c.id)).length)
const checkupPercent = computed(() => Math.round((checkupDoneCount.value / CHECKUP_SCHEDULE.length) * 100))

const currentWeek = computed(() => (profile.value ? getGestationInfo(profile.value)?.weeks ?? null : null))
const currentStageId = computed(() => (currentWeek.value === null ? '' : findStageByWeek(currentWeek.value).id))

const items = computed(() => PREGNANCY_STAGES.map((raw) => {
  const stage = localizeStage(raw, currentLocale.value)
  const done = stage.todos.filter(i => doneIds.value.includes(i.id)).length
  const total = stage.todos.length
  const percent = total > 0 ? Math.round((done / total) * 100) : 0
  let status: 'current' | 'done' | 'upcoming' | '' = ''
  if (currentWeek.value !== null)
    status = stage.id === currentStageId.value ? 'current' : currentWeek.value > stage.endWeek ? 'done' : 'upcoming'
  const start = profile.value ? getWeekStartDate(profile.value, stage.startWeek) : null
  return { stage, done, total, percent, status, start }
}))

const checkupItems = computed(() => {
  return CHECKUP_SCHEDULE
    .filter((item) => {
      if (checkupFilter.value === 'fasting')
        return item.fasting
      if (checkupFilter.value === 'key')
        return item.keyCheckup
      return true
    })
    .map((raw) => {
      const item = localizeCheckup(raw, currentLocale.value)
      const weekText = item.startWeek === item.endWeek
        ? t('pregnancy.checkups.weekSingle', { w: item.startWeek })
        : t('pregnancy.checkups.weekSpan', { start: item.startWeek, end: item.endWeek })
      const estDate = profile.value ? getWeekStartDate(profile.value, item.startWeek) : null
      const record = checkupRecords.value[item.id] ?? null
      return { item, weekText, estDate, done: doneCheckupIds.value.includes(item.id), record }
    })
})

const weeklyItems = computed(() => {
  return WEEKLY_GUIDES
    .filter((item) => {
      if (weeklyFilter.value === 1)
        return item.week <= 13
      if (weeklyFilter.value === 2)
        return item.week >= 14 && item.week <= 27
      if (weeklyFilter.value === 3)
        return item.week >= 28
      return true
    })
    .map(raw => localizeWeeklyGuide(raw, currentLocale.value))
})

function open(id: string) {
  uni.navigateTo({ url: `/subpackages/pregnancy/stage-detail?id=${id}` as '/subpackages/pregnancy/stage-detail' })
}

function onToggleCheckup(id: string) {
  doneCheckupIds.value = toggleCheckup(id)
}

function openRecordDrawer(id: string, title: string) {
  const existing = checkupRecords.value[id] || {}
  editingCheckupId.value = id
  editingCheckupTitle.value = title
  draftVisitDate.value = existing.visitDate || ''
  draftBp.value = existing.bloodPressure || ''
  draftSugar.value = existing.bloodSugar || ''
  draftHeart.value = existing.fetalHeart || ''
  draftNote.value = existing.note || ''
  recordDrawerOpen.value = true
}

function onVisitDateChange(e: any) {
  draftVisitDate.value = e.detail.value
}

function submitRecord() {
  if (!editingCheckupId.value)
    return
  checkupRecords.value = saveCheckupRecord(editingCheckupId.value, {
    visitDate: draftVisitDate.value,
    bloodPressure: draftBp.value,
    bloodSugar: draftSugar.value,
    fetalHeart: draftHeart.value,
    note: draftNote.value,
  })
  recordDrawerOpen.value = false
  uni.showToast({ icon: 'none', title: t('pregnancy.checkups.savedRecordToast') })
}

function onClearRecord() {
  if (!editingCheckupId.value)
    return
  checkupRecords.value = clearCheckupRecord(editingCheckupId.value)
  recordDrawerOpen.value = false
}

function syncData() {
  profile.value = getProfile()
  doneIds.value = getDoneTodoIds()
  doneCheckupIds.value = getDoneCheckupIds()
  checkupRecords.value = getCheckupRecords()
}

onLoad((query) => {
  if (query?.tab === 'checkups' || query?.tab === 'weekly' || query?.tab === 'stages')
    activeTab.value = query.tab
})

onShow(syncData)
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
    <JnPageLayout :title="t('pregnancy.stages.title')" back-mode="none" :is-list-page="true">
      <!-- 顶部 3 段式视图切换 -->
      <view class="jn-card seg-card">
        <view class="seg">
          <view class="seg__item" :class="{ 'seg__item--on': activeTab === 'stages' }" @click="activeTab = 'stages'">
            {{ t('pregnancy.stages.title') }}
          </view>
          <view class="seg__item" :class="{ 'seg__item--on': activeTab === 'checkups' }" @click="activeTab = 'checkups'">
            {{ t('pregnancy.checkups.tabLabel') }}
          </view>
          <view class="seg__item" :class="{ 'seg__item--on': activeTab === 'weekly' }" @click="activeTab = 'weekly'">
            {{ t('pregnancy.weekly.tabLabel') }}
          </view>
        </view>
      </view>

      <!-- Tab 1：阶段时间线 -->
      <template v-if="activeTab === 'stages'">
        <view class="jn-card summary-card">
          <view class="flex items-center justify-between">
            <view>
              <text class="jn-text-primary block text-[28rpx] font-bold">
                {{ t('pregnancy.stages.summaryTitle') }}
              </text>
              <text class="jn-text-secondary mt-[4rpx] block text-[22rpx]">
                {{ t('pregnancy.stages.totalDone', { done: totalDoneCount, total: allTodoIds.length }) }}
              </text>
            </view>
            <text class="summary-pct">
              {{ totalPercent }}%
            </text>
          </view>
          <view class="bar mt-[16rpx]">
            <view class="bar__fill" :style="{ width: `${totalPercent}%` }" />
          </view>
        </view>

        <view class="timeline">
          <view
            v-for="(item, index) in items"
            :key="item.stage.id"
            class="timeline__row"
            @click="open(item.stage.id)"
          >
            <view class="timeline__rail">
              <view
                class="timeline__dot"
                :class="{
                  'timeline__dot--done': item.status === 'done',
                  'timeline__dot--current': item.status === 'current',
                }"
              >
                <view v-if="item.status === 'done'" class="i-carbon-checkmark h-[20rpx] w-[20rpx]" />
              </view>
              <view v-if="index < items.length - 1" class="timeline__line" :class="{ 'timeline__line--done': item.status === 'done' }" />
            </view>

            <view class="jn-card stage-card" :class="{ 'stage-card--current': item.status === 'current' }">
              <view class="min-w-0 flex-1">
                <view class="flex flex-wrap items-center gap-[10rpx]">
                  <text class="tag">
                    {{ t('pregnancy.weekRange', { start: item.stage.startWeek, end: item.stage.endWeek }) }}
                  </text>
                  <text v-if="item.status" class="status-tag" :class="`status-tag--${item.status}`">
                    {{ t(`pregnancy.stages.${item.status}`) }}
                  </text>
                </view>
                <text class="jn-text-primary mt-[10rpx] block text-[28rpx] font-bold">
                  {{ item.stage.title }}
                </text>
                <view class="mt-[10rpx] flex items-center gap-[12rpx]">
                  <view class="micro-bar">
                    <view class="micro-bar__fill" :style="{ width: `${item.percent}%` }" />
                  </view>
                  <text class="jn-text-tertiary shrink-0 text-[21rpx]">
                    {{ item.done }}/{{ item.total }}
                  </text>
                </view>
                <text v-if="item.start" class="jn-text-tertiary mt-[6rpx] block text-[21rpx]">
                  {{ t('pregnancy.stages.startsOn', { date: item.start }) }}
                </text>
              </view>
              <view class="i-carbon-chevron-right jn-text-tertiary h-[30rpx] w-[30rpx] shrink-0" />
            </view>
          </view>
        </view>
      </template>

      <!-- Tab 2：超全 17 次产检时间表 -->
      <template v-else-if="activeTab === 'checkups'">
        <view class="jn-card summary-card">
          <view class="flex items-center justify-between">
            <view>
              <text class="jn-text-primary block text-[28rpx] font-bold">
                {{ t('pregnancy.checkups.summaryTitle') }}
              </text>
              <text class="jn-text-secondary mt-[4rpx] block text-[22rpx]">
                {{ t('pregnancy.tools.checkupsDone', { done: checkupDoneCount, total: CHECKUP_SCHEDULE.length }) }}
              </text>
            </view>
            <text class="summary-pct">
              {{ checkupPercent }}%
            </text>
          </view>
          <view class="bar mt-[16rpx]">
            <view class="bar__fill" :style="{ width: `${checkupPercent}%` }" />
          </view>
          <view class="chip-row mt-[16rpx]">
            <text class="chip" :class="{ 'chip--on': checkupFilter === 'all' }" @click="checkupFilter = 'all'">
              {{ t('pregnancy.checkups.filterAll') }}
            </text>
            <text class="chip" :class="{ 'chip--on': checkupFilter === 'fasting' }" @click="checkupFilter = 'fasting'">
              {{ t('pregnancy.checkups.filterFasting') }}
            </text>
            <text class="chip" :class="{ 'chip--on': checkupFilter === 'key' }" @click="checkupFilter = 'key'">
              {{ t('pregnancy.checkups.filterKey') }}
            </text>
          </view>
        </view>

        <view
          v-for="row in checkupItems"
          :key="row.item.id"
          class="jn-card checkup-card"
          :class="{ 'checkup-card--done': row.done }"
          @click="onToggleCheckup(row.item.id)"
        >
          <view class="todo__box" :class="{ 'todo__box--on': row.done }">
            <view v-if="row.done" class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
          </view>
          <view class="min-w-0 flex-1">
            <view class="flex flex-wrap items-center gap-[8rpx]">
              <text class="order-badge">
                {{ t('pregnancy.checkups.orderLabel', { n: row.item.order }) }}
              </text>
              <text class="tag">
                {{ row.weekText }}
              </text>
              <text v-if="row.item.fasting" class="fast-tag">
                {{ t('pregnancy.checkups.fasting') }}
              </text>
              <text v-if="row.item.keyCheckup" class="key-tag">
                {{ t('pregnancy.checkups.keyTag') }}
              </text>
            </view>
            <text class="jn-text-primary mt-[10rpx] block text-[27rpx] font-bold" :class="{ 'todo__text--done': row.done }">
              {{ row.item.title }}
            </text>
            <text class="jn-text-secondary mt-[4rpx] block text-[23rpx] leading-[1.5]">
              {{ row.item.detail }}
            </text>
            <text v-if="row.estDate" class="jn-text-tertiary mt-[6rpx] block text-[21rpx]">
              {{ t('pregnancy.checkups.estDate', { date: row.estDate }) }}
            </text>
            <view v-if="row.record" class="mt-[10rpx] flex flex-wrap gap-[8rpx]">
              <text v-if="row.record.visitDate" class="rec-pill">
                {{ row.record.visitDate }}
              </text>
              <text v-if="row.record.bloodPressure" class="rec-pill">
                {{ t('pregnancy.checkups.bpShort', { v: row.record.bloodPressure }) }}
              </text>
              <text v-if="row.record.bloodSugar" class="rec-pill">
                {{ t('pregnancy.checkups.sugarShort', { v: row.record.bloodSugar }) }}
              </text>
              <text v-if="row.record.fetalHeart" class="rec-pill">
                {{ t('pregnancy.checkups.heartShort', { v: row.record.fetalHeart }) }}
              </text>
            </view>
            <text v-if="row.record?.note" class="jn-text-secondary mt-[6rpx] block text-[21rpx]">
              {{ row.record.note }}
            </text>
            <view class="mt-[12rpx]">
              <text class="record-btn" @click.stop="openRecordDrawer(row.item.id, row.item.title)">
                {{ t('pregnancy.checkups.recordBtn') }}
              </text>
            </view>
          </view>
        </view>

        <text class="jn-text-tertiary px-[8rpx] pb-[12rpx] text-[21rpx] leading-[1.6]">
          {{ t('pregnancy.checkups.note') }}
        </text>
      </template>

      <!-- Tab 3：孕 1–40 周逐周指南 -->
      <template v-else>
        <view class="jn-card filter-card">
          <view class="chip-row">
            <text class="chip" :class="{ 'chip--on': weeklyFilter === 'all' }" @click="weeklyFilter = 'all'">
              {{ t('pregnancy.weekly.filterAll') }}
            </text>
            <text class="chip" :class="{ 'chip--on': weeklyFilter === 1 }" @click="weeklyFilter = 1">
              {{ t('pregnancy.trimester.t1') }}
            </text>
            <text class="chip" :class="{ 'chip--on': weeklyFilter === 2 }" @click="weeklyFilter = 2">
              {{ t('pregnancy.trimester.t2') }}
            </text>
            <text class="chip" :class="{ 'chip--on': weeklyFilter === 3 }" @click="weeklyFilter = 3">
              {{ t('pregnancy.trimester.t3') }}
            </text>
          </view>
        </view>

        <view
          v-for="wk in weeklyItems"
          :key="wk.week"
          class="jn-card weekly-card"
          :class="{ 'stage-card--current': currentWeek === wk.week }"
        >
          <view class="flex items-center justify-between gap-[10rpx]">
            <view class="flex items-center gap-[10rpx]">
              <text class="tag">
                {{ t('pregnancy.weekShort', { n: wk.week }) }}
              </text>
              <text class="jn-text-tertiary text-[22rpx]">
                {{ wk.fruit }}
              </text>
            </view>
            <text v-if="currentWeek === wk.week" class="status-tag status-tag--current">
              {{ t('pregnancy.weekly.currentTag') }}
            </text>
          </view>
          <text class="jn-text-primary mt-[10rpx] block text-[26rpx] font-bold leading-[1.45]">
            {{ wk.milestone }}
          </text>
          <view class="mt-[10rpx] flex flex-col gap-[6rpx]">
            <text v-for="(tip, idx) in wk.tips" :key="idx" class="jn-text-secondary block text-[23rpx] leading-[1.55]">
              · {{ tip }}
            </text>
          </view>
        </view>
      </template>

      <PregnancyTabBar active="stages" />
    </JnPageLayout>

    <JnDrawer
      v-model="recordDrawerOpen"
      position="bottom"
      height="72vh"
      :title="`${t('pregnancy.checkups.recordTitle')} · ${editingCheckupTitle}`"
      :z-index="2005"
    >
      <view class="record-sheet">
        <picker mode="date" :value="draftVisitDate" @change="onVisitDateChange">
          <view class="rec-field">
            <text class="jn-text-secondary text-[24rpx]">
              {{ t('pregnancy.checkups.visitDate') }}
            </text>
            <text class="jn-text-primary text-[25rpx] font-semibold">
              {{ draftVisitDate || t('pregnancy.checkups.visitDatePlaceholder') }}
            </text>
          </view>
        </picker>

        <view class="rec-field mt-[12rpx]">
          <text class="jn-text-secondary text-[24rpx]">
            {{ t('pregnancy.checkups.bpLabel') }}
          </text>
          <input
            v-model="draftBp"
            class="rec-input"
            :placeholder="t('pregnancy.checkups.bpPlaceholder')"
            placeholder-class="jn-text-tertiary"
          >
        </view>

        <view class="rec-field mt-[12rpx]">
          <text class="jn-text-secondary text-[24rpx]">
            {{ t('pregnancy.checkups.sugarLabel') }}
          </text>
          <input
            v-model="draftSugar"
            class="rec-input"
            :placeholder="t('pregnancy.checkups.sugarPlaceholder')"
            placeholder-class="jn-text-tertiary"
          >
        </view>

        <view class="rec-field mt-[12rpx]">
          <text class="jn-text-secondary text-[24rpx]">
            {{ t('pregnancy.checkups.fetalHeartLabel') }}
          </text>
          <input
            v-model="draftHeart"
            class="rec-input"
            :placeholder="t('pregnancy.checkups.fetalHeartPlaceholder')"
            placeholder-class="jn-text-tertiary"
          >
        </view>

        <textarea
          v-model="draftNote"
          class="rec-note mt-[12rpx]"
          :maxlength="300"
          :placeholder="t('pregnancy.checkups.notePlaceholder')"
          placeholder-class="jn-text-tertiary"
        />

        <view class="mt-[20rpx] flex gap-[14rpx]">
          <view class="rec-btn rec-btn--ghost flex-1" @click="onClearRecord">
            {{ t('pregnancy.checkups.clearRecord') }}
          </view>
          <view class="rec-btn flex-1" @click="submitRecord">
            {{ t('pregnancy.checkups.saveRecord') }}
          </view>
        </view>
      </view>
    </JnDrawer>
  </view>
</template>

<style lang="scss" scoped>
.seg-card {
  padding: 10rpx;
}

.seg {
  display: flex;
  gap: 6rpx;
}

.seg__item {
  flex: 1;
  padding: 14rpx 0;
  font-size: 24rpx;
  color: var(--jn-color-text-secondary);
  text-align: center;
  border-radius: 16rpx;
  transition: all 180ms ease;
}

.seg__item--on {
  font-weight: 700;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.summary-card,
.filter-card {
  padding: 24rpx 26rpx;
}

.summary-pct {
  font-size: 40rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-primary);
}

.bar {
  height: 12rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.bar__fill {
  height: 100%;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
  transition: width 240ms ease;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.chip {
  padding: 8rpx 20rpx;
  font-size: 22rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.chip--on {
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.timeline {
  display: flex;
  flex-direction: column;
}

.timeline__row {
  display: flex;
  gap: 16rpx;
  align-items: stretch;
  padding-bottom: 16rpx;
}

.timeline__rail {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  width: 34rpx;
  padding-top: 28rpx;
}

.timeline__dot {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 24rpx;
  height: 24rpx;
  background: var(--jn-color-surface-solid);
  border: 4rpx solid var(--jn-color-border);
  border-radius: 50%;
}

.timeline__dot--done {
  width: 30rpx;
  height: 30rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
}

.timeline__dot--current {
  width: 32rpx;
  height: 32rpx;
  background: var(--jn-color-primary);
  border: 6rpx solid var(--jn-color-primary-soft);
}

.timeline__line {
  flex: 1;
  width: 3rpx;
  min-height: 24rpx;
  margin-top: 8rpx;
  margin-bottom: -36rpx;
  background: var(--jn-color-border);
}

.timeline__line--done {
  background: var(--jn-color-primary);
  opacity: 0.45;
}

.stage-card {
  display: flex;
  flex: 1;
  gap: 14rpx;
  align-items: center;
  min-width: 0;
  padding: 24rpx 22rpx;

  &:active {
    opacity: 0.9;
  }
}

.stage-card--current {
  border-color: var(--jn-color-primary);
}

.checkup-card {
  display: flex;
  gap: 16rpx;
  align-items: flex-start;
  padding: 22rpx;

  &:active {
    opacity: 0.88;
  }
}

.checkup-card--done {
  opacity: 0.78;
}

.weekly-card {
  padding: 22rpx 24rpx;
}

.order-badge {
  padding: 4rpx 12rpx;
  font-size: 20rpx;
  font-weight: 700;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.tag {
  flex-shrink: 0;
  padding: 4rpx 14rpx;
  font-size: 20rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.fast-tag {
  padding: 4rpx 12rpx;
  font-size: 19rpx;
  font-weight: 700;
  color: var(--jn-color-danger);
  background: var(--jn-color-danger-soft);
  border-radius: 999rpx;
}

.key-tag {
  padding: 4rpx 12rpx;
  font-size: 19rpx;
  font-weight: 700;
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
  border-radius: 999rpx;
}

.status-tag {
  padding: 4rpx 12rpx;
  font-size: 19rpx;
  font-weight: 600;
  color: var(--jn-color-text-tertiary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.status-tag--current {
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.status-tag--done {
  color: var(--jn-color-success);
  background: var(--jn-color-success-soft);
}

.micro-bar {
  flex: 1;
  height: 8rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.micro-bar__fill {
  height: 100%;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.todo__box {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 40rpx;
  height: 40rpx;
  margin-top: 4rpx;
  color: var(--jn-color-text-inverse);
  border: 2rpx solid var(--jn-color-border);
  border-radius: 12rpx;
}

.todo__box--on {
  background: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
}

.todo__text--done {
  text-decoration: line-through;
  opacity: 0.6;
}

.rec-pill {
  padding: 4rpx 12rpx;
  font-size: 20rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.record-btn {
  display: inline-block;
  padding: 6rpx 16rpx;
  font-size: 21rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.record-sheet {
  padding-bottom: 32rpx;
}

.rec-field {
  display: flex;
  gap: 12rpx;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 22rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 18rpx;
}

.rec-input {
  flex: 1;
  min-width: 0;
  font-size: 25rpx;
  color: var(--jn-color-text-primary);
  text-align: right;
}

.rec-note {
  box-sizing: border-box;
  width: 100%;
  height: 150rpx;
  padding: 18rpx 22rpx;
  font-size: 24rpx;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border-radius: 18rpx;
}

.rec-btn {
  padding: 20rpx 0;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  text-align: center;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.rec-btn--ghost {
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
}
</style>
