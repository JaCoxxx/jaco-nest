<script setup lang="ts">
import type { CheckupOverrides, CheckupRecord } from './utils/checkups'
import type { StageTodoOverrides } from './utils/storage'
import { useI18n } from 'vue-i18n'
import PregnancyTabBar from './components/PregnancyTabBar.vue'
import { formatDate, getGestationInfo, getWeekStartDate } from './utils/calc'
import {
  addCustomCheckup,
  clearCheckupRecord,
  getCheckupOverrides,
  getCheckupRecords,
  getDoneCheckupIds,
  getEffectiveCheckups,
  removeCheckup,
  saveCheckupRecord,
  toggleCheckup,
  toggleCheckupRemind,
} from './utils/checkups'
import { callCloud, collectAllCloudReminders, syncCalendarTodos } from './utils/cloud'
import { addToPhoneCalendar } from './utils/phone-calendar'
import { getEffectiveAllTodoIds, getEffectiveStageTodos, localizeStage, PREGNANCY_STAGES } from './utils/stages'
import { getDoneTodoIds, getInProgressTodoIds, getProfile, getStageTodoOverrides } from './utils/storage'
import { getSubscribeState, requestPregnancySubscribe, saveSubscribeResult } from './utils/subscribe'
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
const inProgressIds = ref<string[]>([])
const todoOverrides = ref<StageTodoOverrides>({ customTodos: [], hiddenTodoIds: [] })
const doneCheckupIds = ref<string[]>([])
const checkupOverrides = ref<CheckupOverrides>({ customItems: [], hiddenIds: [] })
const checkupRecords = ref<Record<string, CheckupRecord>>({})
const profile = ref(getProfile())
const subscribed = ref(false)

// 记录指标与附件抽屉
const recordDrawerOpen = ref(false)
const editingCheckupId = ref('')
const editingCheckupTitle = ref('')
const draftVisitDate = ref('')
const draftBp = ref('')
const draftSugar = ref('')
const draftHeart = ref('')
const draftNote = ref('')
const draftAttachments = ref<string[]>([])
const draftRemind = ref(false)

// 新增自定义产检抽屉
const addCheckupOpen = ref(false)
const newCheckupTitle = ref('')
const newCheckupWeek = ref('20')
const newCheckupDetail = ref('')
const newCheckupFasting = ref(false)
const newCheckupKey = ref(false)

const todayStr = formatDate(new Date())

const allTodoIds = computed(() => getEffectiveAllTodoIds(todoOverrides.value))
const totalDoneCount = computed(() => allTodoIds.value.filter(id => doneIds.value.includes(id)).length)
const totalPercent = computed(() => (allTodoIds.value.length > 0 ? Math.round((totalDoneCount.value / allTodoIds.value.length) * 100) : 0))

const effectiveCheckups = computed(() => getEffectiveCheckups(currentLocale.value, checkupOverrides.value))
const checkupDoneCount = computed(() => effectiveCheckups.value.filter(c => doneCheckupIds.value.includes(c.id)).length)
const checkupPercent = computed(() =>
  effectiveCheckups.value.length > 0
    ? Math.round((checkupDoneCount.value / effectiveCheckups.value.length) * 100)
    : 0,
)

const currentWeek = computed(() => (profile.value ? getGestationInfo(profile.value)?.weeks ?? null : null))
const currentStageId = computed(() => (currentWeek.value === null ? '' : (PREGNANCY_STAGES.find(s => currentWeek.value! >= s.startWeek && currentWeek.value! <= s.endWeek) ?? PREGNANCY_STAGES[PREGNANCY_STAGES.length - 1]).id))

const items = computed(() => PREGNANCY_STAGES.map((raw) => {
  const stage = localizeStage(raw, currentLocale.value)
  const todos = getEffectiveStageTodos(stage, todoOverrides.value)
  const done = todos.filter(i => doneIds.value.includes(i.id)).length
  const inProgress = todos.filter(i => inProgressIds.value.includes(i.id) && !doneIds.value.includes(i.id)).length
  const total = todos.length
  const percent = total > 0 ? Math.round((done / total) * 100) : 0
  let status: 'current' | 'done' | 'upcoming' | '' = ''
  if (currentWeek.value !== null)
    status = stage.id === currentStageId.value ? 'current' : currentWeek.value > stage.endWeek ? 'done' : 'upcoming'
  const start = profile.value ? getWeekStartDate(profile.value, stage.startWeek) : null
  return { stage, done, inProgress, total, percent, status, start }
}))

const checkupItems = computed(() => {
  return effectiveCheckups.value
    .filter((item) => {
      if (checkupFilter.value === 'fasting')
        return item.fasting
      if (checkupFilter.value === 'key')
        return item.keyCheckup
      return true
    })
    .map((item) => {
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

async function syncCloudReminders(requestAuth: boolean) {
  const reminders = collectAllCloudReminders(todayStr, profile.value, currentLocale.value)
  if (!subscribed.value && requestAuth) {
    const auth = await requestPregnancySubscribe()
    if (auth !== 'accepted') {
      uni.showToast({ icon: 'none', title: t(`pregnancy.reminder.result.${auth}`) })
      return
    }
    const res = await callCloud('subscribe', profile.value, reminders)
    if (res.status === 'ok') {
      saveSubscribeResult('accepted')
      subscribed.value = true
      uni.showToast({ icon: 'none', title: t('pregnancy.checkups.remindSynced') })
    }
    else {
      uni.showToast({ icon: 'none', title: t(`pregnancy.reminder.cloud.${res.status === 'full' ? 'error' : res.status}`) })
    }
    return
  }
  if (subscribed.value)
    void syncCalendarTodos('update', profile.value, reminders)
}

function onToggleCheckup(id: string) {
  const hadRemind = Boolean(checkupRecords.value[id]?.remind)
  doneCheckupIds.value = toggleCheckup(id)
  if (hadRemind)
    void syncCloudReminders(false)
}

function onToggleCheckupRemind(id: string, estDate: string | null) {
  const current = checkupRecords.value[id] || {}
  const willEnable = !current.remind
  if (willEnable && !current.visitDate && !estDate) {
    uni.showToast({ icon: 'none', title: t('pregnancy.checkups.remindNeedDate') })
    return
  }
  checkupRecords.value = toggleCheckupRemind(id)
  if (willEnable) {
    void syncCloudReminders(true)
  }
  else {
    uni.showToast({ icon: 'none', title: t('pregnancy.checkups.remindOff') })
    void syncCloudReminders(false)
  }
}

async function onAddCheckupToPhoneCal(row: { item: { id: string, title: string, detail: string, fasting: boolean }, estDate: string | null, record: CheckupRecord | null }) {
  const targetDate = row.record?.visitDate || row.estDate || todayStr
  const fastingNote = row.item.fasting ? ` [${t('pregnancy.checkups.fasting')}]` : ''
  const res = await addToPhoneCalendar({
    title: `${row.item.title}${fastingNote}`,
    date: targetDate,
    time: '09:00',
    description: row.item.detail || t('pregnancy.checkups.tabLabel'),
  })
  const toastMap = {
    ok: 'pregnancy.calendar.phoneCalAdded',
    ics: 'pregnancy.calendar.phoneCalIcs',
    denied: 'pregnancy.calendar.phoneCalDenied',
    error: 'pregnancy.calendar.phoneCalFailed',
  } as const
  uni.showToast({ icon: 'none', title: t(toastMap[res]) })
}

const pendingRemoveCheckupId = ref<string | null>(null)
const deleteCheckupDialogOpen = ref(false)

function onRemoveCheckup(id: string) {
  pendingRemoveCheckupId.value = id
  deleteCheckupDialogOpen.value = true
}

function confirmRemoveCheckup() {
  const id = pendingRemoveCheckupId.value
  if (!id)
    return
  const hadRemind = Boolean(checkupRecords.value[id]?.remind)
  checkupOverrides.value = removeCheckup(id)
  doneCheckupIds.value = getDoneCheckupIds()
  checkupRecords.value = getCheckupRecords()
  pendingRemoveCheckupId.value = null
  if (hadRemind)
    void syncCloudReminders(false)
}

function openAddCheckupDrawer() {
  newCheckupTitle.value = ''
  newCheckupWeek.value = String(currentWeek.value ?? 20)
  newCheckupDetail.value = ''
  newCheckupFasting.value = false
  newCheckupKey.value = false
  addCheckupOpen.value = true
}

function submitNewCheckup() {
  const title = newCheckupTitle.value.trim()
  if (!title) {
    uni.showToast({ icon: 'none', title: t('pregnancy.checkups.needName') })
    return
  }
  const weekNum = Math.max(0, Math.min(42, Number.parseInt(newCheckupWeek.value, 10) || 20))
  checkupOverrides.value = addCustomCheckup({
    startWeek: weekNum,
    endWeek: weekNum,
    title,
    detail: newCheckupDetail.value.trim(),
    fasting: newCheckupFasting.value,
    keyCheckup: newCheckupKey.value,
  })
  addCheckupOpen.value = false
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
  draftAttachments.value = Array.isArray(existing.attachments) ? [...existing.attachments] : []
  draftRemind.value = Boolean(existing.remind)
  recordDrawerOpen.value = true
}

function persistFileIfSupported(tempPath: string): Promise<string> {
  return new Promise((resolve) => {
    // #ifdef MP-WEIXIN
    const saveFile = (uni as any).saveFile
    if (typeof saveFile === 'function') {
      saveFile({
        tempFilePath: tempPath,
        success: (res: any) => resolve(res?.savedFilePath || tempPath),
        fail: () => resolve(tempPath),
      })
      return
    }
    // #endif
    resolve(tempPath)
  })
}

function chooseAttachments() {
  const remaining = 9 - draftAttachments.value.length
  if (remaining <= 0) {
    uni.showToast({ icon: 'none', title: t('pregnancy.checkups.photoLimit') })
    return
  }
  uni.chooseImage({
    count: remaining,
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const paths = Array.isArray(res.tempFilePaths) ? res.tempFilePaths : [res.tempFilePaths]
      for (const path of paths) {
        if (typeof path === 'string' && draftAttachments.value.length < 9) {
          const saved = await persistFileIfSupported(path)
          draftAttachments.value.push(saved)
        }
      }
    },
  })
}

function previewAttachments(urls: string[], current?: string) {
  if (!urls.length)
    return
  uni.previewImage({
    urls,
    current: current || urls[0],
  })
}

function removeDraftAttachment(index: number) {
  draftAttachments.value.splice(index, 1)
}

function submitRecord() {
  if (!editingCheckupId.value)
    return
  const item = effectiveCheckups.value.find(c => c.id === editingCheckupId.value)
  const estDate = item && profile.value ? getWeekStartDate(profile.value, item.startWeek) : null
  if (draftRemind.value && !draftVisitDate.value && !estDate) {
    uni.showToast({ icon: 'none', title: t('pregnancy.checkups.remindNeedDate') })
    return
  }
  const hadRemind = Boolean(checkupRecords.value[editingCheckupId.value]?.remind)
  checkupRecords.value = saveCheckupRecord(editingCheckupId.value, {
    visitDate: draftVisitDate.value,
    bloodPressure: draftBp.value,
    bloodSugar: draftSugar.value,
    fetalHeart: draftHeart.value,
    note: draftNote.value,
    attachments: draftAttachments.value,
    remind: draftRemind.value,
  })
  recordDrawerOpen.value = false
  uni.showToast({ icon: 'none', title: t('pregnancy.checkups.savedRecordToast') })
  if (draftRemind.value)
    void syncCloudReminders(true)
  else if (hadRemind)
    void syncCloudReminders(false)
}

function onClearRecord() {
  if (!editingCheckupId.value)
    return
  const hadRemind = Boolean(checkupRecords.value[editingCheckupId.value]?.remind)
  checkupRecords.value = clearCheckupRecord(editingCheckupId.value)
  recordDrawerOpen.value = false
  if (hadRemind)
    void syncCloudReminders(false)
}

function syncData() {
  profile.value = getProfile()
  doneIds.value = getDoneTodoIds()
  inProgressIds.value = getInProgressTodoIds()
  todoOverrides.value = getStageTodoOverrides()
  doneCheckupIds.value = getDoneCheckupIds()
  checkupOverrides.value = getCheckupOverrides()
  checkupRecords.value = getCheckupRecords()
  subscribed.value = getSubscribeState()?.lastResult === 'accepted'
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
                    {{ item.done }}/{{ item.total }}<template v-if="item.inProgress > 0">
                      · {{ t('pregnancy.todoStatus.inProgressCount', { n: item.inProgress }) }}
                    </template>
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

      <!-- Tab 2：产检时间表 -->
      <template v-else-if="activeTab === 'checkups'">
        <view class="jn-card summary-card">
          <view class="flex items-center justify-between gap-[12rpx]">
            <view>
              <text class="jn-text-primary block text-[28rpx] font-bold">
                {{ t('pregnancy.checkups.summaryTitle') }}
              </text>
              <text class="jn-text-secondary mt-[4rpx] block text-[22rpx]">
                {{ t('pregnancy.tools.checkupsDone', { done: checkupDoneCount, total: effectiveCheckups.length }) }}
              </text>
            </view>
            <view class="flex items-center gap-[14rpx]">
              <text class="summary-pct">
                {{ checkupPercent }}%
              </text>
              <view class="add-checkup-btn" @click="openAddCheckupDrawer">
                <view class="i-carbon-add h-[24rpx] w-[24rpx]" />
                <text>{{ t('pregnancy.checkups.addBtn') }}</text>
              </view>
            </view>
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
              <text v-if="row.item.custom" class="custom-tag">
                {{ t('pregnancy.checkups.customTag') }}
              </text>
            </view>
            <text class="jn-text-primary mt-[10rpx] block text-[27rpx] font-bold" :class="{ 'todo__text--done': row.done }">
              {{ row.item.title }}
            </text>
            <text v-if="row.item.detail" class="jn-text-secondary mt-[4rpx] block text-[23rpx] leading-[1.5]">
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
              <text
                v-if="row.record.attachments?.length"
                class="rec-pill"
                @click.stop="previewAttachments(row.record.attachments)"
              >
                {{ t('pregnancy.checkups.attachmentsCount', { n: row.record.attachments.length }) }}
              </text>
            </view>
            <text v-if="row.record?.note" class="jn-text-secondary mt-[6rpx] block text-[21rpx]">
              {{ row.record.note }}
            </text>
            <view class="mt-[12rpx] flex items-center justify-between">
              <text class="record-btn" @click.stop="openRecordDrawer(row.item.id, row.item.title)">
                {{ t('pregnancy.checkups.recordBtn') }}
              </text>
              <view class="flex items-center gap-[10rpx]">
                <view class="icon-action" @click.stop="onAddCheckupToPhoneCal(row)">
                  <view class="i-carbon-calendar-add h-[26rpx] w-[26rpx]" />
                </view>
                <view
                  class="icon-action"
                  :class="{ 'is-on': row.record?.remind && !row.done }"
                  @click.stop="onToggleCheckupRemind(row.item.id, row.estDate)"
                >
                  <view class="i-carbon-notification h-[26rpx] w-[26rpx]" />
                </view>
                <view class="icon-action" @click.stop="onRemoveCheckup(row.item.id)">
                  <view class="i-carbon-trash-can h-[26rpx] w-[26rpx]" />
                </view>
              </view>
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

    <!-- 产检指标与附件抽屉 -->
    <JnDrawer
      v-model="recordDrawerOpen"
      position="bottom"
      height="82vh"
      :title="`${t('pregnancy.checkups.recordTitle')} · ${editingCheckupTitle}`"
      :z-index="2005"
    >
      <view class="record-sheet">
        <uni-datetime-picker
          v-model="draftVisitDate"
          type="date"
          :placeholder="t('pregnancy.checkups.visitDatePlaceholder')"
          :clear-icon="false"
        />

        <view class="rec-field mt-[12rpx]">
          <text class="jn-text-secondary text-[24rpx]">
            {{ t('pregnancy.checkups.remindToggle') }}
          </text>
          <view
            class="remind-toggle"
            :class="{ 'is-active': draftRemind }"
            @click="draftRemind = !draftRemind"
          >
            <view class="i-carbon-notification h-[22rpx] w-[22rpx]" />
            <text>{{ draftRemind ? t('pregnancy.stages.current') : 'OFF' }}</text>
          </view>
        </view>

        <view class="mt-[12rpx]">
          <uni-easyinput
            v-model="draftBp"
            :placeholder="`${t('pregnancy.checkups.bpLabel')} · ${t('pregnancy.checkups.bpPlaceholder')}`"
            :clearable="false"
          />
        </view>

        <view class="mt-[12rpx]">
          <uni-easyinput
            v-model="draftSugar"
            :placeholder="`${t('pregnancy.checkups.sugarLabel')} · ${t('pregnancy.checkups.sugarPlaceholder')}`"
            :clearable="false"
          />
        </view>

        <view class="mt-[12rpx]">
          <uni-easyinput
            v-model="draftHeart"
            :placeholder="`${t('pregnancy.checkups.fetalHeartLabel')} · ${t('pregnancy.checkups.fetalHeartPlaceholder')}`"
            :clearable="false"
          />
        </view>

        <view class="mt-[12rpx]">
          <uni-easyinput
            v-model="draftNote"
            type="textarea"
            :maxlength="300"
            :placeholder="t('pregnancy.checkups.notePlaceholder')"
            :clearable="false"
          />
        </view>

        <!-- 附件上传 -->
        <view class="mt-[16rpx]">
          <text class="jn-text-secondary mb-[10rpx] block text-[23rpx] font-semibold">
            {{ t('pregnancy.checkups.attachmentsLabel') }} ({{ draftAttachments.length }}/9)
          </text>
          <view class="attach-grid">
            <view
              v-for="(url, idx) in draftAttachments"
              :key="`${url}-${idx}`"
              class="attach-item"
              @click="previewAttachments(draftAttachments, url)"
            >
              <image class="attach-img" :src="url" mode="aspectFill" />
              <view class="attach-del" @click.stop="removeDraftAttachment(idx)">
                <view class="i-carbon-close h-[20rpx] w-[20rpx]" />
              </view>
            </view>
            <view
              v-if="draftAttachments.length < 9"
              class="attach-add"
              @click="chooseAttachments"
            >
              <view class="i-carbon-camera h-[36rpx] w-[36rpx]" />
              <text class="mt-[6rpx] text-[19rpx]">
                {{ t('pregnancy.checkups.addPhoto') }}
              </text>
            </view>
          </view>
        </view>

        <view class="mt-[22rpx] flex gap-[14rpx]">
          <view class="rec-btn rec-btn--ghost flex-1" @click="onClearRecord">
            {{ t('pregnancy.checkups.clearRecord') }}
          </view>
          <view class="rec-btn flex-1" @click="submitRecord">
            {{ t('pregnancy.checkups.saveRecord') }}
          </view>
        </view>
      </view>
    </JnDrawer>

    <!-- 新增自定义产检抽屉 -->
    <JnDrawer
      v-model="addCheckupOpen"
      position="bottom"
      height="66vh"
      :title="t('pregnancy.checkups.addTitle')"
      :z-index="2005"
    >
      <view class="record-sheet">
        <view>
          <uni-easyinput
            v-model="newCheckupTitle"
            :placeholder="`${t('pregnancy.checkups.nameLabel')} · ${t('pregnancy.checkups.namePlaceholder')}`"
            :clearable="false"
          />
        </view>

        <view class="mt-[12rpx]">
          <uni-easyinput
            v-model="newCheckupWeek"
            type="number"
            :placeholder="t('pregnancy.checkups.weekLabel')"
            :clearable="false"
          />
        </view>

        <view class="mt-[12rpx]">
          <uni-easyinput
            v-model="newCheckupDetail"
            type="textarea"
            :maxlength="200"
            :placeholder="t('pregnancy.checkups.detailPlaceholder')"
            :clearable="false"
          />
        </view>

        <view class="mt-[14rpx] flex gap-[12rpx]">
          <text
            class="chip"
            :class="{ 'chip--on': newCheckupFasting }"
            @click="newCheckupFasting = !newCheckupFasting"
          >
            {{ t('pregnancy.checkups.fastingLabel') }}
          </text>
          <text
            class="chip"
            :class="{ 'chip--on': newCheckupKey }"
            @click="newCheckupKey = !newCheckupKey"
          >
            {{ t('pregnancy.checkups.keyLabel') }}
          </text>
        </view>

        <view class="mt-[24rpx] flex gap-[14rpx]">
          <view class="rec-btn rec-btn--ghost flex-1" @click="addCheckupOpen = false">
            {{ t('pregnancy.setup.cancel') }}
          </view>
          <view class="rec-btn flex-1" @click="submitNewCheckup">
            {{ t('pregnancy.setup.save') }}
          </view>
        </view>
      </view>
    </JnDrawer>

    <JnDialog
      v-model="deleteCheckupDialogOpen"
      :title="t('common.confirm')"
      :cancel-text="t('common.cancel')"
      :confirm-text="t('common.confirm')"
      @confirm="confirmRemoveCheckup"
    >
      <text class="jn-text-secondary text-[25rpx] leading-[1.6]">
        {{ t('pregnancy.checkups.deleteConfirm') }}
      </text>
    </JnDialog>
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

.add-checkup-btn {
  display: inline-flex;
  gap: 4rpx;
  align-items: center;
  padding: 8rpx 16rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 999rpx;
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
}

.checkup-card--done {
  opacity: 0.8;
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

.custom-tag {
  padding: 4rpx 12rpx;
  font-size: 19rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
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

.icon-action {
  padding: 6rpx;
  color: var(--jn-color-text-tertiary);
  opacity: 0.6;

  &.is-on {
    color: var(--jn-color-primary);
    opacity: 1;
  }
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

.remind-toggle {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  padding: 6rpx 16rpx;
  font-size: 21rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-solid);
  border-radius: 999rpx;

  &.is-active {
    font-weight: 600;
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
  }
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
  height: 140rpx;
  padding: 18rpx 22rpx;
  font-size: 24rpx;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border-radius: 18rpx;
}

.attach-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12rpx;
}

.attach-item {
  position: relative;
  height: 168rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;
}

.attach-img {
  width: 100%;
  height: 100%;
}

.attach-del {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36rpx;
  height: 36rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-overlay);
  border-radius: 50%;
}

.attach-add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 168rpx;
  color: var(--jn-color-text-tertiary);
  background: var(--jn-color-surface-muted);
  border: 2rpx dashed var(--jn-color-border);
  border-radius: 16rpx;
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
