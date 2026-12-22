<script setup lang="ts">
import type { PregnancyProfile } from './utils/calc'
import type { DailyTodo } from './utils/calendar'
import type { CheckupRecord } from './utils/checkups'
import type { JournalEntry, StageTodoOverrides } from './utils/storage'
import { useI18n } from 'vue-i18n'
import { formatDate } from './utils/calc'
import {
  addDailyTodo,
  buildMonthGrid,
  cycleDailyTodoStatus,
  getDailyTodos,
  getDailyTodoStatus,
  getDaySummary,
  removeDailyTodo,
  toggleDailyTodoRemind,
} from './utils/calendar'
import { getCheckupRecords, localizeCheckup } from './utils/checkups'
import { callCloud, collectAllCloudReminders, syncCalendarTodos } from './utils/cloud'
import { addToPhoneCalendar } from './utils/phone-calendar'
import { getEffectiveStageTodos, localizeStage } from './utils/stages'
import {
  cycleStageTodoStatus,
  getDoneTodoIds,
  getInProgressTodoIds,
  getJournal,
  getProfile,
  getStageTodoOverrides,
  getStageTodoStatus,
} from './utils/storage'
import { getSubscribeState, requestPregnancySubscribe, saveSubscribeResult } from './utils/subscribe'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const now = new Date()
const todayStr = formatDate(now)
const viewYear = ref(now.getFullYear())
const viewMonth = ref(now.getMonth() + 1)
const selectedDate = ref(todayStr)
const newTodoText = ref('')
const newTodoRemind = ref(false)
const newTodoTime = ref('09:00')
const newTodoDaily = ref(false)
const timeDrawerOpen = ref(false)
const draftHour = ref('09')
const draftMinute = ref('00')
const subscribed = ref(false)

const QUICK_TIMES = ['08:00', '09:00', '12:00', '18:00', '20:00', '21:30'] as const
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = ['00', '15', '30', '45'] as const

const profile = ref<PregnancyProfile | null>(null)
const checkupRecords = ref<Record<string, CheckupRecord>>({})
const journalEntries = ref<JournalEntry[]>([])
const dailyTodos = ref<DailyTodo[]>([])
const doneStageTodoIds = ref<string[]>([])
const inProgressStageTodoIds = ref<string[]>([])
const todoOverrides = ref<StageTodoOverrides>({ customTodos: [], hiddenTodoIds: [] })

const isPastSelectedDate = computed(() => selectedDate.value < todayStr)

const weekdays = computed(() =>
  currentLocale.value === 'en-US'
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : ['一', '二', '三', '四', '五', '六', '日'],
)

const monthCells = computed(() => {
  const ctx = {
    profile: profile.value,
    checkupRecords: checkupRecords.value,
    journalEntries: journalEntries.value,
    dailyTodos: dailyTodos.value,
  }
  return buildMonthGrid(viewYear.value, viewMonth.value).map((cell) => {
    const summary = getDaySummary(cell.dateStr, ctx)
    return {
      ...cell,
      isToday: cell.dateStr === todayStr,
      isSelected: cell.dateStr === selectedDate.value,
      markers: summary.markers,
    }
  })
})

const selectedSummary = computed(() => getDaySummary(selectedDate.value, {
  profile: profile.value,
  checkupRecords: checkupRecords.value,
  journalEntries: journalEntries.value,
  dailyTodos: dailyTodos.value,
}))

const localizedStage = computed(() =>
  selectedSummary.value.stage
    ? localizeStage(selectedSummary.value.stage, currentLocale.value)
    : null,
)
const effectiveStageTodos = computed(() =>
  localizedStage.value ? getEffectiveStageTodos(localizedStage.value, todoOverrides.value) : [],
)

const localizedCheckups = computed(() =>
  selectedSummary.value.matchedCheckups.map(entry => ({
    ...entry,
    item: localizeCheckup(entry.checkup, currentLocale.value),
  })),
)

function shiftMonth(delta: number) {
  let m = viewMonth.value + delta
  let y = viewYear.value
  if (m < 1) {
    m = 12
    y -= 1
  }
  else if (m > 12) {
    m = 1
    y += 1
  }
  viewYear.value = y
  viewMonth.value = m
}

function goToday() {
  const cur = new Date()
  viewYear.value = cur.getFullYear()
  viewMonth.value = cur.getMonth() + 1
  selectedDate.value = formatDate(cur)
}

function selectCell(dateStr: string, inMonth: boolean) {
  selectedDate.value = dateStr
  if (!inMonth) {
    const parts = dateStr.split('-').map(Number)
    if (parts.length === 3) {
      viewYear.value = parts[0]
      viewMonth.value = parts[1]
    }
  }
}

async function syncRemindersWithAuth(requestAuth: boolean) {
  const todos = collectAllCloudReminders(todayStr, profile.value, currentLocale.value)
  if (!subscribed.value && requestAuth) {
    const auth = await requestPregnancySubscribe()
    if (auth !== 'accepted') {
      uni.showToast({ icon: 'none', title: t(`pregnancy.reminder.result.${auth}`) })
      return
    }
    const res = await callCloud('subscribe', profile.value, todos)
    if (res.status === 'ok') {
      saveSubscribeResult('accepted')
      subscribed.value = true
      uni.showToast({ icon: 'none', title: t('pregnancy.calendar.remindSynced') })
    }
    else {
      uni.showToast({ icon: 'none', title: t(`pregnancy.reminder.cloud.${res.status === 'full' ? 'error' : res.status}`) })
    }
    return
  }
  if (subscribed.value)
    void syncCalendarTodos('update', profile.value, todos)
}

function openTimeDrawer() {
  const [h = '09', m = '00'] = newTodoTime.value.split(':')
  draftHour.value = h
  draftMinute.value = m
  timeDrawerOpen.value = true
}

function pickQuickTime(value: string) {
  newTodoTime.value = value
  timeDrawerOpen.value = false
}

function confirmDraftTime() {
  newTodoTime.value = `${draftHour.value}:${draftMinute.value}`
  timeDrawerOpen.value = false
}

function toggleNewTodoRemind() {
  if (isPastSelectedDate.value && !newTodoDaily.value) {
    uni.showToast({ icon: 'none', title: t('pregnancy.calendar.pastDateHint') })
    return
  }
  newTodoRemind.value = !newTodoRemind.value
}

function onAddTodo() {
  const text = newTodoText.value.trim()
  if (!text) {
    uni.showToast({ icon: 'none', title: t('pregnancy.calendar.needText') })
    return
  }
  const wantRemind = newTodoRemind.value && (!isPastSelectedDate.value || newTodoDaily.value)
  dailyTodos.value = addDailyTodo(selectedDate.value, text, {
    remind: wantRemind,
    remindTime: newTodoTime.value,
    repeatDaily: newTodoDaily.value,
  })
  newTodoText.value = ''
  newTodoRemind.value = false
  newTodoDaily.value = false
  if (wantRemind)
    void syncRemindersWithAuth(true)
}

async function onAddDailyToPhoneCal(todo: DailyTodo) {
  const res = await addToPhoneCalendar({
    title: todo.text,
    date: todo.repeatDaily ? (todo.date >= todayStr ? todo.date : todayStr) : todo.date,
    time: todo.remindTime || '09:00',
    description: t('pregnancy.appName'),
    daily: Boolean(todo.repeatDaily),
  })
  const toastMap = {
    ok: 'pregnancy.calendar.phoneCalAdded',
    ics: 'pregnancy.calendar.phoneCalIcs',
    denied: 'pregnancy.calendar.phoneCalDenied',
    error: 'pregnancy.calendar.phoneCalFailed',
  } as const
  uni.showToast({ icon: 'none', title: t(toastMap[res]) })
}

async function onAddStageTodoToPhoneCal(text: string) {
  const res = await addToPhoneCalendar({
    title: text,
    date: selectedDate.value,
    time: '09:00',
    description: localizedStage.value?.title || t('pregnancy.appName'),
  })
  const toastMap = {
    ok: 'pregnancy.calendar.phoneCalAdded',
    ics: 'pregnancy.calendar.phoneCalIcs',
    denied: 'pregnancy.calendar.phoneCalDenied',
    error: 'pregnancy.calendar.phoneCalFailed',
  } as const
  uni.showToast({ icon: 'none', title: t(toastMap[res]) })
}

function onToggleDailyTodo(id: string) {
  const prev = dailyTodos.value.find(item => item.id === id)
  const prevDone = Boolean(prev?.done)
  dailyTodos.value = cycleDailyTodoStatus(id)
  const updated = dailyTodos.value.find(item => item.id === id)
  if (prev?.remind && prevDone !== Boolean(updated?.done))
    void syncRemindersWithAuth(false)
}

function onToggleDailyTodoRemind(todo: DailyTodo) {
  if (!todo.remind && todo.date < todayStr) {
    uni.showToast({ icon: 'none', title: t('pregnancy.calendar.pastDateHint') })
    return
  }
  const willEnable = !todo.remind
  dailyTodos.value = toggleDailyTodoRemind(todo.id)
  if (willEnable) {
    void syncRemindersWithAuth(true)
  }
  else {
    uni.showToast({ icon: 'none', title: t('pregnancy.calendar.remindOff') })
    void syncRemindersWithAuth(false)
  }
}

function onRemoveDailyTodo(id: string) {
  const prev = dailyTodos.value.find(item => item.id === id)
  dailyTodos.value = removeDailyTodo(id)
  if (prev?.remind)
    void syncRemindersWithAuth(false)
}

function onToggleStageTodo(id: string) {
  const next = cycleStageTodoStatus(id)
  doneStageTodoIds.value = next.doneIds
  inProgressStageTodoIds.value = next.inProgressIds
}

function openPushSettings() {
  uni.navigateTo({ url: '/subpackages/pregnancy/push-settings' })
}

function openCheckups() {
  uni.redirectTo({ url: '/subpackages/pregnancy/stages?tab=checkups' as '/subpackages/pregnancy/stages' })
}

function openJournal() {
  uni.redirectTo({ url: '/subpackages/pregnancy/journal' })
}

function load() {
  profile.value = getProfile()
  checkupRecords.value = getCheckupRecords()
  journalEntries.value = getJournal()
  dailyTodos.value = getDailyTodos()
  doneStageTodoIds.value = getDoneTodoIds()
  inProgressStageTodoIds.value = getInProgressTodoIds()
  todoOverrides.value = getStageTodoOverrides()
  subscribed.value = getSubscribeState()?.lastResult === 'accepted'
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
      :title="t('pregnancy.calendar.title')"
      back-mode="auto"
      home-path="/subpackages/pregnancy/index"
    >
      <!-- 月历卡片 -->
      <view class="jn-card cal-card">
        <view class="cal-header">
          <view class="nav-btn" @click="shiftMonth(-1)">
            <view class="i-carbon-chevron-left h-[32rpx] w-[32rpx]" />
          </view>
          <text class="jn-text-primary text-[30rpx] font-bold">
            {{ t('pregnancy.calendar.monthLabel', { year: viewYear, month: viewMonth }) }}
          </text>
          <view class="flex items-center gap-[10rpx]">
            <text class="today-btn" @click="goToday">
              {{ t('pregnancy.calendar.todayBtn') }}
            </text>
            <view class="nav-btn" @click="shiftMonth(1)">
              <view class="i-carbon-chevron-right h-[32rpx] w-[32rpx]" />
            </view>
          </view>
        </view>

        <view class="weekday-row mt-[18rpx]">
          <text v-for="(wd, idx) in weekdays" :key="idx" class="weekday-cell">
            {{ wd }}
          </text>
        </view>

        <view class="cal-grid mt-[8rpx]">
          <view
            v-for="cell in monthCells"
            :key="cell.dateStr"
            class="day-cell"
            :class="{
              'is-muted': !cell.inMonth,
              'is-today': cell.isToday && !cell.isSelected,
              'is-selected': cell.isSelected,
            }"
            @click="selectCell(cell.dateStr, cell.inMonth)"
          >
            <text class="day-num">
              {{ cell.day }}
            </text>
            <view class="dot-row">
              <view v-if="cell.markers.hasTodo" class="dot dot--todo" />
              <view v-if="cell.markers.hasCheckup || cell.markers.hasMilestone" class="dot dot--checkup" />
              <view v-if="cell.markers.hasJournal" class="dot dot--journal" />
            </view>
          </view>
        </view>

        <view class="legend-row mt-[16rpx]">
          <view class="legend-item">
            <view class="dot dot--todo" />
            <text>{{ t('pregnancy.calendar.legendTodo') }}</text>
          </view>
          <view class="legend-item">
            <view class="dot dot--checkup" />
            <text>{{ t('pregnancy.calendar.legendCheckup') }}</text>
          </view>
          <view class="legend-item">
            <view class="dot dot--journal" />
            <text>{{ t('pregnancy.calendar.legendJournal') }}</text>
          </view>
        </view>
      </view>

      <!-- 选中日概览 -->
      <view class="jn-card summary-bar">
        <view class="min-w-0 flex-1">
          <text class="jn-text-primary text-[30rpx] font-bold">
            {{ selectedDate }}
          </text>
          <text v-if="selectedSummary.gestation" class="jn-text-secondary mt-[4rpx] block text-[23rpx]">
            {{ t('pregnancy.weekLabel', { week: selectedSummary.gestation.weeks, days: selectedSummary.gestation.days }) }}
          </text>
          <text v-else-if="!profile" class="jn-text-tertiary mt-[4rpx] block text-[21rpx]">
            {{ t('pregnancy.calendar.noProfileHint') }}
          </text>
        </view>
        <view class="flex flex-wrap justify-end gap-[8rpx]">
          <text v-if="selectedSummary.isDueDate" class="badge badge--danger">
            {{ t('pregnancy.calendar.badgeDue') }}
          </text>
          <text v-if="selectedSummary.isLmp" class="badge badge--primary">
            {{ t('pregnancy.calendar.badgeLmp') }}
          </text>
          <text v-if="selectedSummary.isStageStart" class="badge badge--warning">
            {{ t('pregnancy.calendar.badgeStageStart') }}
          </text>
        </view>
      </view>

      <!-- 当天自定义待办 -->
      <view class="jn-card section">
        <view class="flex items-center justify-between gap-[12rpx]">
          <text class="jn-text-primary text-[28rpx] font-bold">
            {{ t('pregnancy.calendar.dayTodosTitle') }}
          </text>
          <view class="push-link" @click="openPushSettings">
            <view class="i-carbon-notification h-[22rpx] w-[22rpx]" />
            <text>{{ t('pregnancy.calendar.pushEntry') }}</text>
          </view>
        </view>
        <view class="mt-[14rpx] flex items-center gap-[12rpx]">
          <view class="min-w-0 flex-1">
            <uni-easyinput
              v-model="newTodoText"
              :placeholder="t('pregnancy.calendar.addPlaceholder')"
              :clearable="false"
              @confirm="onAddTodo"
            />
          </view>
          <view class="add-btn" @click="onAddTodo">
            {{ t('pregnancy.calendar.addBtn') }}
          </view>
        </view>
        <view class="mt-[12rpx] flex flex-wrap items-center gap-[10rpx]">
          <view
            class="remind-chip"
            :class="{ 'is-active': newTodoRemind && (!isPastSelectedDate || newTodoDaily), 'is-disabled': isPastSelectedDate && !newTodoDaily }"
            @click="toggleNewTodoRemind"
          >
            <view class="i-carbon-notification h-[22rpx] w-[22rpx]" />
            <text>{{ t('pregnancy.calendar.remindToggle') }}</text>
          </view>
          <view class="remind-chip" @click="openTimeDrawer">
            <view class="i-carbon-time h-[22rpx] w-[22rpx]" />
            <text>{{ newTodoTime }}</text>
          </view>
          <view
            class="remind-chip"
            :class="{ 'is-active': newTodoDaily }"
            @click="newTodoDaily = !newTodoDaily"
          >
            <view class="i-carbon-repeat h-[22rpx] w-[22rpx]" />
            <text>{{ t('pregnancy.calendar.repeatDaily') }}</text>
          </view>
        </view>

        <view v-if="!selectedSummary.dayTodos.length" class="empty-line">
          <text class="jn-text-tertiary text-[23rpx]">
            {{ t('pregnancy.calendar.emptyDayTodos') }}
          </text>
        </view>
        <view v-else class="mt-[10rpx]">
          <view
            v-for="todo in selectedSummary.dayTodos"
            :key="todo.id"
            class="todo-row"
            @click="onToggleDailyTodo(todo.id)"
          >
            <view
              class="todo__box"
              :class="{
                'todo__box--on': getDailyTodoStatus(todo) === 'done',
                'todo__box--progress': getDailyTodoStatus(todo) === 'in_progress',
              }"
            >
              <view v-if="getDailyTodoStatus(todo) === 'done'" class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
              <view v-else-if="getDailyTodoStatus(todo) === 'in_progress'" class="todo__dot" />
            </view>
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[25rpx] leading-[1.5]" :class="{ 'todo__text--done': getDailyTodoStatus(todo) === 'done' }">
                {{ todo.text }}
              </text>
              <view v-if="getDailyTodoStatus(todo) === 'in_progress' || todo.remindTime || todo.repeatDaily" class="mt-[4rpx] flex flex-wrap gap-[8rpx]">
                <text v-if="getDailyTodoStatus(todo) === 'in_progress'" class="meta-pill meta-pill--progress">
                  {{ t('pregnancy.todoStatus.inProgress') }}
                </text>
                <text v-if="todo.remindTime" class="meta-pill">
                  {{ todo.remindTime }}
                </text>
                <text v-if="todo.repeatDaily" class="meta-pill">
                  {{ t('pregnancy.calendar.dailyBadge') }}
                </text>
              </view>
            </view>
            <view class="del-btn" @click.stop="onAddDailyToPhoneCal(todo)">
              <view class="i-carbon-calendar-add h-[24rpx] w-[24rpx]" />
            </view>
            <view
              class="bell-btn"
              :class="{ 'is-on': todo.remind && !todo.done }"
              @click.stop="onToggleDailyTodoRemind(todo)"
            >
              <view class="i-carbon-notification h-[24rpx] w-[24rpx]" />
            </view>
            <view class="del-btn" @click.stop="onRemoveDailyTodo(todo.id)">
              <view class="i-carbon-trash-can h-[24rpx] w-[24rpx]" />
            </view>
          </view>
        </view>
      </view>

      <!-- 当天产检安排 -->
      <view v-if="localizedCheckups.length" class="jn-card section">
        <text class="jn-text-primary block text-[28rpx] font-bold">
          {{ t('pregnancy.calendar.checkupsTitle') }}
        </text>
        <view
          v-for="entry in localizedCheckups"
          :key="entry.item.id"
          class="checkup-item mt-[12rpx]"
          @click="openCheckups"
        >
          <view class="flex items-center justify-between gap-[10rpx]">
            <text class="jn-text-primary text-[26rpx] font-bold">
              {{ t('pregnancy.checkups.orderLabel', { n: entry.item.order }) }} · {{ entry.item.title }}
            </text>
            <text class="badge" :class="entry.booked ? 'badge--primary' : 'badge--warning'">
              {{ entry.booked ? t('pregnancy.calendar.badgeBooked') : t('pregnancy.calendar.badgeEstimated') }}
            </text>
          </view>
          <text class="jn-text-secondary mt-[4rpx] block text-[23rpx]">
            {{ entry.item.detail }}
          </text>
          <text v-if="entry.item.fasting" class="badge badge--danger mt-[8rpx] inline-block">
            {{ t('pregnancy.checkups.fasting') }}
          </text>
        </view>
      </view>

      <!-- 当期阶段待办 -->
      <view v-if="localizedStage" class="jn-card section">
        <view class="flex items-center justify-between gap-[10rpx]">
          <text class="jn-text-primary text-[28rpx] font-bold">
            {{ t('pregnancy.calendar.stageTodosTitle') }}
          </text>
          <text class="badge badge--primary">
            {{ t('pregnancy.weekRange', { start: localizedStage.startWeek, end: localizedStage.endWeek }) }}
          </text>
        </view>
        <text class="jn-text-tertiary mt-[4rpx] block text-[22rpx]">
          {{ localizedStage.title }}
        </text>
        <view class="mt-[8rpx]">
          <view
            v-for="todo in effectiveStageTodos"
            :key="todo.id"
            class="todo-row"
            @click="onToggleStageTodo(todo.id)"
          >
            <view
              class="todo__box"
              :class="{
                'todo__box--on': getStageTodoStatus(todo.id, doneStageTodoIds, inProgressStageTodoIds) === 'done',
                'todo__box--progress': getStageTodoStatus(todo.id, doneStageTodoIds, inProgressStageTodoIds) === 'in_progress',
              }"
            >
              <view v-if="getStageTodoStatus(todo.id, doneStageTodoIds, inProgressStageTodoIds) === 'done'" class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
              <view v-else-if="getStageTodoStatus(todo.id, doneStageTodoIds, inProgressStageTodoIds) === 'in_progress'" class="todo__dot" />
            </view>
            <view class="min-w-0 flex-1">
              <text
                class="jn-text-primary text-[25rpx] leading-[1.5]"
                :class="{ 'todo__text--done': getStageTodoStatus(todo.id, doneStageTodoIds, inProgressStageTodoIds) === 'done' }"
              >
                {{ todo.text }}
              </text>
              <text v-if="getStageTodoStatus(todo.id, doneStageTodoIds, inProgressStageTodoIds) === 'in_progress'" class="meta-pill meta-pill--progress ml-[8rpx]">
                {{ t('pregnancy.todoStatus.inProgress') }}
              </text>
            </view>
            <view class="del-btn" @click.stop="onAddStageTodoToPhoneCal(todo.text)">
              <view class="i-carbon-calendar-add h-[24rpx] w-[24rpx]" />
            </view>
          </view>
        </view>
      </view>

      <!-- 当天记录摘要 -->
      <view v-if="selectedSummary.dayJournals.length" class="jn-card section mb-[24rpx]">
        <view class="flex items-center justify-between">
          <text class="jn-text-primary text-[28rpx] font-bold">
            {{ t('pregnancy.calendar.journalTitle') }}
          </text>
          <text class="link-sm" @click="openJournal">
            {{ t('pregnancy.calendar.goJournal') }} ›
          </text>
        </view>
        <view
          v-for="entry in selectedSummary.dayJournals"
          :key="entry.id"
          class="journal-item mt-[12rpx]"
          @click="openJournal"
        >
          <view class="flex flex-wrap items-center gap-[8rpx]">
            <text v-if="entry.weight" class="badge badge--primary">
              {{ entry.weight }} kg
            </text>
            <text v-for="tagKey in entry.tags || []" :key="tagKey" class="badge badge--muted">
              {{ t(`pregnancy.journal.tags.${tagKey}`) }}
            </text>
          </view>
          <text v-if="entry.note" class="jn-text-secondary mt-[6rpx] block text-[23rpx] leading-[1.55]">
            {{ entry.note }}
          </text>
        </view>
      </view>
    </JnPageLayout>

    <JnDrawer
      v-model="timeDrawerOpen"
      position="bottom"
      height="66vh"
      :title="t('pregnancy.calendar.pickTimeTitle')"
      :z-index="2005"
    >
      <view class="time-sheet">
        <text class="jn-text-tertiary mb-[10rpx] block text-[21rpx]">
          {{ t('pregnancy.calendar.quickTimes') }}
        </text>
        <view class="flex flex-wrap gap-[10rpx]">
          <text
            v-for="qt in QUICK_TIMES"
            :key="qt"
            class="remind-chip"
            :class="{ 'is-active': newTodoTime === qt }"
            @click="pickQuickTime(qt)"
          >
            {{ qt }}
          </text>
        </view>

        <text class="jn-text-tertiary mb-[10rpx] mt-[20rpx] block text-[21rpx]">
          {{ t('pregnancy.calendar.hourLabel') }}
        </text>
        <view class="hour-grid">
          <text
            v-for="h in HOURS"
            :key="h"
            class="time-cell"
            :class="{ 'is-active': draftHour === h }"
            @click="draftHour = h"
          >
            {{ h }}
          </text>
        </view>

        <text class="jn-text-tertiary mb-[10rpx] mt-[20rpx] block text-[21rpx]">
          {{ t('pregnancy.calendar.minuteLabel') }}
        </text>
        <view class="min-grid">
          <text
            v-for="m in MINUTES"
            :key="m"
            class="time-cell"
            :class="{ 'is-active': draftMinute === m }"
            @click="draftMinute = m"
          >
            {{ m }}
          </text>
        </view>

        <view class="confirm-time-btn mt-[24rpx]" @click="confirmDraftTime">
          {{ t('common.confirm') }} · {{ draftHour }}:{{ draftMinute }}
        </view>
      </view>
    </JnDrawer>
  </view>
</template>

<style lang="scss" scoped>
.cal-card,
.section {
  padding: 24rpx 22rpx;
}

.summary-bar {
  display: flex;
  gap: 12rpx;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 24rpx;
}

.cal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border-radius: 50%;
}

.today-btn {
  padding: 6rpx 16rpx;
  font-size: 21rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.weekday-row,
.cal-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.weekday-cell {
  padding: 8rpx 0;
  font-size: 21rpx;
  color: var(--jn-color-text-tertiary);
  text-align: center;
}

.cal-grid {
  row-gap: 6rpx;
}

.day-cell {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  align-items: center;
  justify-content: center;
  height: 78rpx;
  border: 2rpx solid transparent;
  border-radius: 18rpx;
}

.day-num {
  font-size: 25rpx;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-text-primary);
}

.day-cell.is-muted {
  opacity: 0.35;
}

.day-cell.is-today {
  background: var(--jn-color-primary-soft);
  border-color: var(--jn-color-primary);
}

.day-cell.is-selected {
  background: var(--jn-color-primary);

  .day-num {
    color: var(--jn-color-text-inverse);
  }

  .dot--todo,
  .dot--checkup,
  .dot--journal {
    background: var(--jn-color-text-inverse);
  }
}

.dot-row {
  display: flex;
  gap: 5rpx;
  align-items: center;
  height: 10rpx;
}

.dot {
  width: 8rpx;
  height: 8rpx;
  border-radius: 50%;
}

.dot--todo {
  background: var(--jn-color-primary);
}

.dot--checkup {
  background: var(--jn-color-danger);
}

.dot--journal {
  background: var(--jn-color-success);
}

.legend-row {
  display: flex;
  gap: 24rpx;
  justify-content: center;
  padding-top: 12rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.legend-item {
  display: flex;
  gap: 8rpx;
  align-items: center;
  font-size: 20rpx;
  color: var(--jn-color-text-tertiary);
}

.badge {
  padding: 4rpx 12rpx;
  font-size: 19rpx;
  font-weight: 600;
  border-radius: 999rpx;
}

.badge--primary {
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}

.badge--danger {
  color: var(--jn-color-danger);
  background: var(--jn-color-danger-soft);
}

.badge--warning {
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
}

.badge--muted {
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
}

.add-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 70rpx;
  padding: 0 26rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 16rpx;
}

.empty-line {
  padding: 24rpx 0 8rpx;
  text-align: center;
}

.todo-row {
  display: flex;
  gap: 14rpx;
  align-items: flex-start;
  padding: 16rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }
}

.todo__box {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 38rpx;
  height: 38rpx;
  margin-top: 2rpx;
  color: var(--jn-color-text-inverse);
  border: 2rpx solid var(--jn-color-border);
  border-radius: 12rpx;
}

.todo__box--on {
  background: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
}

.todo__box--progress {
  background: var(--jn-color-warning-soft);
  border-color: var(--jn-color-warning);
}

.todo__dot {
  width: 14rpx;
  height: 14rpx;
  background: var(--jn-color-warning);
  border-radius: 50%;
}

.todo__text--done {
  text-decoration: line-through;
  opacity: 0.55;
}

.del-btn {
  flex-shrink: 0;
  padding: 6rpx;
  color: var(--jn-color-text-tertiary);
}

.bell-btn {
  flex-shrink: 0;
  padding: 6rpx;
  color: var(--jn-color-text-tertiary);
  opacity: 0.5;

  &.is-on {
    color: var(--jn-color-primary);
    opacity: 1;
  }
}

.push-link {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
}

.remind-chip {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  padding: 6rpx 16rpx;
  font-size: 21rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;

  &.is-active {
    font-weight: 600;
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
  }

  &.is-disabled {
    opacity: 0.45;
  }
}

.meta-pill {
  padding: 2rpx 10rpx;
  font-size: 19rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.meta-pill--progress {
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
}

.time-sheet {
  padding-bottom: 32rpx;
}

.hour-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10rpx;
}

.min-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10rpx;
}

.time-cell {
  padding: 12rpx 0;
  font-size: 23rpx;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-text-primary);
  text-align: center;
  background: var(--jn-color-surface-muted);
  border-radius: 14rpx;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
  }
}

.confirm-time-btn {
  padding: 20rpx 0;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  text-align: center;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.checkup-item,
.journal-item {
  padding: 16rpx 18rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;
}

.link-sm {
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
}
</style>
