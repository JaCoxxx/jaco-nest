<script setup lang="ts">
import type { PregnancyBasis, PregnancyProfile } from './utils/calc'
import type { StageTodoOverrides } from './utils/storage'
import { useI18n } from 'vue-i18n'
import PregnancyShareCard from './components/PregnancyShareCard.vue'
import PregnancyTabBar from './components/PregnancyTabBar.vue'
import { addDays, formatDate, getGestationInfo, parseDate } from './utils/calc'
import { getDailyTodos } from './utils/calendar'
import { syncToCloud } from './utils/cloud'
import { addToPhoneCalendar } from './utils/phone-calendar'
import { buildStageReminder, shouldShowReminder } from './utils/reminder'
import { findStageByWeek, getEffectiveStageTodos, localizeStage } from './utils/stages'
import {
  addCustomStageTodo,
  cycleStageTodoStatus,
  getDoneTodoIds,
  getInProgressTodoIds,
  getProfile,
  getStageTodoOverrides,
  getStageTodoStatus,
  removeStageTodo,
  saveProfile,
} from './utils/storage'
import { dismissReminder, getDismissedKey, getSubscribeState } from './utils/subscribe'
import { getWeeklyGuide, localizeWeeklyGuide } from './utils/weekly'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const profile = ref<PregnancyProfile | null>(null)
const doneIds = ref<string[]>([])
const inProgressIds = ref<string[]>([])
const todoOverrides = ref<StageTodoOverrides>({ customTodos: [], hiddenTodoIds: [] })
const newStageTodo = ref('')
const todayDailyPendingCount = ref(0)
const editDrawerOpen = ref(false)
const draftBasis = ref<PregnancyBasis>('lmp')
const draftDate = ref('')
const dismissedKey = ref('')
const subscribed = ref(false)
const shareOpen = ref(false)

const today = () => new Date()
const info = computed(() => (profile.value ? getGestationInfo(profile.value, today()) : null))
const stage = computed(() => (info.value ? localizeStage(findStageByWeek(info.value.weeks), currentLocale.value) : null))
const weeklyGuide = computed(() => (info.value ? localizeWeeklyGuide(getWeeklyGuide(info.value.weeks), currentLocale.value) : null))
const effectiveStageTodos = computed(() => (stage.value ? getEffectiveStageTodos(stage.value, todoOverrides.value) : []))
const stageDoneCount = computed(() => effectiveStageTodos.value.filter(i => doneIds.value.includes(i.id)).length)
const stageInProgressCount = computed(() => effectiveStageTodos.value.filter(i => getStageTodoStatus(i.id, doneIds.value, inProgressIds.value) === 'in_progress').length)
const stageTotalCount = computed(() => effectiveStageTodos.value.length)
const stagePercent = computed(() => (stageTotalCount.value > 0 ? Math.round((stageDoneCount.value / stageTotalCount.value) * 100) : 0))
const percent = computed(() => Math.round((info.value?.progress ?? 0) * 100))
const trimesterText = computed(() => (info.value ? t(`pregnancy.trimester.t${info.value.trimester}`) : ''))

const dueText = computed(() => {
  const n = info.value?.daysToDue ?? 0
  if (n > 0)
    return t('pregnancy.home.daysToDue', { n })
  if (n < 0)
    return t('pregnancy.home.overdue', { n: -n })
  return t('pregnancy.home.today')
})

// 允许预产期向前回溯 14 天，覆盖至 42 周过期妊娠
const pickerStart = computed(() => formatDate(addDays(today(), draftBasis.value === 'lmp' ? -294 : -14)))
const pickerEnd = computed(() => formatDate(addDays(today(), draftBasis.value === 'lmp' ? 0 : 294)))

const draftPreview = computed(() => {
  if (!draftDate.value || !parseDate(draftDate.value))
    return null
  const preview = getGestationInfo({ basis: draftBasis.value, date: draftDate.value }, today())
  if (!preview || preview.weeks > 42)
    return null
  return preview
})

const reminder = computed(() => {
  if (!info.value || !stage.value)
    return null
  return buildStageReminder({ ...stage.value, todos: effectiveStageTodos.value }, info.value.totalDays, doneIds.value)
})
const tabPendingCount = computed(() => (reminder.value?.pending ?? 0) + todayDailyPendingCount.value)
const showReminder = computed(() => !!reminder.value && shouldShowReminder(reminder.value, dismissedKey.value))
const reminderText = computed(() => {
  const r = reminder.value
  if (!r)
    return ''
  const parts: string[] = []
  if (r.pending > 0)
    parts.push(t('pregnancy.reminder.pending', { n: r.pending }))
  if (r.daysToNextStage !== null && r.daysToNextStage <= 7)
    parts.push(t('pregnancy.reminder.nextStage', { n: Math.max(r.daysToNextStage, 0) }))
  return parts.join(' ')
})

const quickTools = computed(() => [
  { key: 'calendar', icon: 'i-carbon-calendar', label: t('pregnancy.tools.calendar'), url: '/subpackages/pregnancy/calendar' },
  { key: 'kick', icon: 'i-carbon-timer', label: t('pregnancy.tools.kick'), url: '/subpackages/pregnancy/kick-counter' },
  { key: 'contraction', icon: 'i-carbon-activity', label: t('pregnancy.tools.contraction'), url: '/subpackages/pregnancy/contraction-timer' },
  { key: 'bag', icon: 'i-carbon-shopping-bag', label: t('pregnancy.tools.bag'), url: '/subpackages/pregnancy/hospital-bag' },
])

function load() {
  profile.value = getProfile()
  doneIds.value = getDoneTodoIds()
  inProgressIds.value = getInProgressTodoIds()
  todoOverrides.value = getStageTodoOverrides()
  const todayStr = formatDate(today())
  todayDailyPendingCount.value = getDailyTodos()
    .filter(item => (item.repeatDaily ? item.date <= todayStr : item.date === todayStr) && !item.done)
    .length
  dismissedKey.value = getDismissedKey()
  subscribed.value = getSubscribeState()?.lastResult === 'accepted'
  if (profile.value) {
    draftBasis.value = profile.value.basis
    draftDate.value = profile.value.date
  }
}

function openEditDrawer() {
  if (profile.value) {
    draftBasis.value = profile.value.basis
    draftDate.value = profile.value.date
  }
  editDrawerOpen.value = true
}

function submit() {
  const candidate: PregnancyProfile = { basis: draftBasis.value, date: draftDate.value }
  const calculated = getGestationInfo(candidate, today())
  if (!parseDate(candidate.date) || !calculated || calculated.weeks > 42) {
    uni.showToast({ title: t('pregnancy.setup.invalid'), icon: 'none' })
    return
  }
  saveProfile(candidate)
  if (subscribed.value)
    void syncToCloud('update', candidate)
  editDrawerOpen.value = false
  load()
}

function onToggle(id: string) {
  const next = cycleStageTodoStatus(id)
  doneIds.value = next.doneIds
  inProgressIds.value = next.inProgressIds
}

function onAddStageTodo() {
  const text = newStageTodo.value.trim()
  if (!text) {
    uni.showToast({ icon: 'none', title: t('pregnancy.detail.needTodoText') })
    return
  }
  if (!stage.value)
    return
  todoOverrides.value = addCustomStageTodo(stage.value.id, text)
  newStageTodo.value = ''
}

const pendingRemoveTodoId = ref<string | null>(null)
const deleteTodoDialogOpen = ref(false)

function onRemoveStageTodo(id: string) {
  pendingRemoveTodoId.value = id
  deleteTodoDialogOpen.value = true
}

function confirmRemoveStageTodo() {
  if (!pendingRemoveTodoId.value)
    return
  todoOverrides.value = removeStageTodo(pendingRemoveTodoId.value)
  doneIds.value = getDoneTodoIds()
  inProgressIds.value = getInProgressTodoIds()
  pendingRemoveTodoId.value = null
}

async function onAddStageTodoToPhoneCal(text: string) {
  const res = await addToPhoneCalendar({
    title: text,
    date: formatDate(today()),
    time: '09:00',
    description: stage.value?.title || t('pregnancy.appName'),
  })
  const toastMap = {
    ok: 'pregnancy.calendar.phoneCalAdded',
    ics: 'pregnancy.calendar.phoneCalIcs',
    denied: 'pregnancy.calendar.phoneCalDenied',
    error: 'pregnancy.calendar.phoneCalFailed',
  } as const
  uni.showToast({ icon: 'none', title: t(toastMap[res]) })
}

function onDismissReminder() {
  if (!reminder.value)
    return
  dismissReminder(reminder.value.weekKey)
  dismissedKey.value = reminder.value.weekKey
}

function openStageDetail(id: string) {
  uni.navigateTo({ url: `/subpackages/pregnancy/stage-detail?id=${id}` as '/subpackages/pregnancy/stage-detail' })
}

function goPage(url: string) {
  uni.navigateTo({ url: url as '/subpackages/pregnancy/kick-counter' })
}

onLoad((query) => {
  load()
  if (query?.edit === '1' && profile.value)
    editDrawerOpen.value = true
})

onShow(load)

onShareAppMessage(() => ({
  title: t('pregnancy.appName'),
  path: '/subpackages/pregnancy/index',
}))
onShareTimeline(() => ({ title: t('pregnancy.appName') }))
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
    <JnPageLayout :title="t('pregnancy.appName')" back-mode="none" :is-list-page="true">
      <!-- 未建档：仅展示干净的建档卡片 -->
      <view v-if="!profile" class="jn-card section setup-card">
        <view class="flex items-center gap-[16rpx]">
          <view class="setup-badge">
            <view class="i-carbon-calendar h-[36rpx] w-[36rpx]" />
          </view>
          <view class="min-w-0 flex-1">
            <text class="jn-text-primary block text-[30rpx] font-bold">
              {{ t('pregnancy.setup.title') }}
            </text>
            <text class="jn-text-secondary mt-[4rpx] block text-[23rpx] leading-[1.5]">
              {{ t('pregnancy.setup.desc') }}
            </text>
          </view>
        </view>

        <view class="seg mt-[24rpx]">
          <view class="seg__item" :class="{ 'seg__item--on': draftBasis === 'lmp' }" @click="draftBasis = 'lmp'">
            {{ t('pregnancy.setup.basisLmp') }}
          </view>
          <view class="seg__item" :class="{ 'seg__item--on': draftBasis === 'due' }" @click="draftBasis = 'due'">
            {{ t('pregnancy.setup.basisDue') }}
          </view>
        </view>

        <view class="mt-[16rpx]">
          <uni-datetime-picker
            v-model="draftDate"
            type="date"
            :start="pickerStart"
            :end="pickerEnd"
            :placeholder="t('pregnancy.setup.pickDate')"
            :clear-icon="false"
          />
        </view>

        <view v-if="draftPreview" class="preview-pill mt-[14rpx]">
          <view class="i-carbon-checkmark-outline h-[26rpx] w-[26rpx] shrink-0" />
          <text class="text-[22rpx] leading-[1.4]">
            {{ t('pregnancy.setup.previewDue', { due: draftPreview.dueDate, week: draftPreview.weeks, days: draftPreview.days }) }}
          </text>
        </view>

        <view class="btn mt-[24rpx]" @click="submit">
          {{ t('pregnancy.setup.save') }}
        </view>
      </view>

      <!-- 已建档：精简概览 -->
      <template v-else-if="info && stage">
        <view v-if="showReminder" class="jn-card reminder">
          <view class="reminder__icon">
            <view class="i-carbon-notification h-[26rpx] w-[26rpx]" />
          </view>
          <text class="jn-text-primary flex-1 text-[23rpx] leading-[1.5]">
            {{ reminderText }}
          </text>
          <text class="reminder__dismiss" @click="onDismissReminder">
            {{ t('pregnancy.reminder.dismiss') }}
          </text>
        </view>

        <!-- Hero 孕周主卡 -->
        <view class="jn-card hero-card">
          <view class="flex items-center justify-between gap-[20rpx]">
            <view class="min-w-0 flex-1">
              <text class="tag">
                {{ trimesterText }}
              </text>
              <text class="hero-week mt-[14rpx] block">
                {{ t('pregnancy.weekLabel', { week: info.weeks, days: info.days }) }}
              </text>
              <text class="jn-text-secondary mt-[10rpx] block text-[23rpx]">
                {{ t('pregnancy.home.dueDate') }} {{ info.dueDate }} · {{ dueText }}
              </text>
            </view>

            <JnRingProgress
              :progress="percent"
              :size="136"
              :stroke-width="10"
              :label="t('pregnancy.home.progressRingLabel')"
            />
          </view>

          <view v-if="weeklyGuide" class="baby-banner mt-[20rpx]">
            <view class="i-carbon-sprout jn-primary h-[28rpx] w-[28rpx] shrink-0" />
            <text class="jn-text-secondary flex-1 truncate text-[22rpx]">
              <text class="jn-primary font-semibold">
                {{ weeklyGuide.fruit }}
              </text> · {{ weeklyGuide.milestone }}
            </text>
          </view>

          <view class="hero-actions mt-[18rpx]">
            <view class="hero-action" @click="openEditDrawer">
              <view class="i-carbon-edit h-[24rpx] w-[24rpx]" />
              <text>{{ t('pregnancy.setup.edit') }}</text>
            </view>
            <view class="hero-action__sep" />
            <view class="hero-action" @click="shareOpen = true">
              <view class="i-carbon-share h-[24rpx] w-[24rpx]" />
              <text>{{ t('pregnancy.share.entryBtn') }}</text>
            </view>
          </view>
        </view>

        <!-- 4 列紧凑实用工具条 -->
        <view class="jn-card quick-tools">
          <view
            v-for="tool in quickTools"
            :key="tool.key"
            class="quick-tool"
            @click="goPage(tool.url)"
          >
            <view class="quick-tool__icon">
              <view class="h-[34rpx] w-[34rpx]" :class="tool.icon" />
            </view>
            <text class="jn-text-primary mt-[10rpx] text-[22rpx] font-medium">
              {{ tool.label }}
            </text>
          </view>
        </view>

        <!-- 本阶段待办卡片 -->
        <view class="jn-card section">
          <view class="flex items-center justify-between gap-[12rpx]">
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[28rpx] font-bold">
                {{ stage.title }}
              </text>
              <text class="jn-text-tertiary mt-[4rpx] block text-[21rpx]">
                {{ t('pregnancy.home.todoProgress', { done: stageDoneCount, total: stageTotalCount }) }}<template v-if="stageInProgressCount > 0">
                  · {{ t('pregnancy.todoStatus.inProgressCount', { n: stageInProgressCount }) }}
                </template>
              </text>
            </view>
            <text class="tag">
              {{ t('pregnancy.weekRange', { start: stage.startWeek, end: stage.endWeek }) }}
            </text>
          </view>
          <view class="mini-bar mt-[14rpx]">
            <view class="mini-bar__fill" :style="{ width: `${stagePercent}%` }" />
          </view>

          <view class="mt-[14rpx] flex items-center gap-[12rpx]">
            <view class="min-w-0 flex-1">
              <uni-easyinput
                v-model="newStageTodo"
                :placeholder="t('pregnancy.detail.addTodoPlaceholder')"
                :clearable="false"
                @confirm="onAddStageTodo"
              />
            </view>
            <view class="todo-add-btn" @click="onAddStageTodo">
              {{ t('pregnancy.detail.addTodoBtn') }}
            </view>
          </view>

          <view class="mt-[8rpx]">
            <view
              v-for="todo in effectiveStageTodos"
              :key="todo.id"
              class="todo"
              @click="onToggle(todo.id)"
            >
              <view
                class="todo__box"
                :class="{
                  'todo__box--on': getStageTodoStatus(todo.id, doneIds, inProgressIds) === 'done',
                  'todo__box--progress': getStageTodoStatus(todo.id, doneIds, inProgressIds) === 'in_progress',
                }"
              >
                <view v-if="getStageTodoStatus(todo.id, doneIds, inProgressIds) === 'done'" class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
                <view v-else-if="getStageTodoStatus(todo.id, doneIds, inProgressIds) === 'in_progress'" class="todo__dot" />
              </view>
              <view class="min-w-0 flex-1">
                <text class="jn-text-primary text-[25rpx] leading-[1.55]" :class="{ 'todo__text--done': getStageTodoStatus(todo.id, doneIds, inProgressIds) === 'done' }">
                  {{ todo.text }}
                </text>
                <text v-if="getStageTodoStatus(todo.id, doneIds, inProgressIds) === 'in_progress'" class="status-pill ml-[8rpx]">
                  {{ t('pregnancy.todoStatus.inProgress') }}
                </text>
              </view>
              <view class="todo-del" @click.stop="onAddStageTodoToPhoneCal(todo.text)">
                <view class="i-carbon-calendar-add h-[24rpx] w-[24rpx]" />
              </view>
              <view class="todo-del" @click.stop="onRemoveStageTodo(todo.id)">
                <view class="i-carbon-trash-can h-[24rpx] w-[24rpx]" />
              </view>
            </view>
          </view>
          <text class="jn-text-tertiary mt-[6rpx] block text-[20rpx]">
            {{ t('pregnancy.todoStatus.tapHint') }}
          </text>

          <view class="stage-detail-link mt-[18rpx]" @click="openStageDetail(stage.id)">
            <text class="link">
              {{ t('pregnancy.home.viewStage') }}
            </text>
            <view class="i-carbon-chevron-right jn-primary h-[26rpx] w-[26rpx]" />
          </view>
        </view>
      </template>

      <text class="jn-text-tertiary px-[8rpx] pb-[12rpx] text-[21rpx] leading-[1.6]">
        {{ t('pregnancy.disclaimer') }}
      </text>

      <PregnancyTabBar active="home" :pending-count="tabPendingCount" />
    </JnPageLayout>

    <!-- 修改孕期时间弹窗 -->
    <JnDrawer
      v-model="editDrawerOpen"
      position="bottom"
      height="58vh"
      :title="t('pregnancy.setup.edit')"
      :z-index="2005"
    >
      <view class="edit-sheet">
        <view class="seg">
          <view class="seg__item" :class="{ 'seg__item--on': draftBasis === 'lmp' }" @click="draftBasis = 'lmp'">
            {{ t('pregnancy.setup.basisLmp') }}
          </view>
          <view class="seg__item" :class="{ 'seg__item--on': draftBasis === 'due' }" @click="draftBasis = 'due'">
            {{ t('pregnancy.setup.basisDue') }}
          </view>
        </view>

        <view class="mt-[18rpx]">
          <uni-datetime-picker
            v-model="draftDate"
            type="date"
            :start="pickerStart"
            :end="pickerEnd"
            :placeholder="t('pregnancy.setup.pickDate')"
            :clear-icon="false"
          />
        </view>

        <view v-if="draftPreview" class="preview-pill mt-[16rpx]">
          <view class="i-carbon-checkmark-outline h-[26rpx] w-[26rpx] shrink-0" />
          <text class="text-[22rpx] leading-[1.4]">
            {{ t('pregnancy.setup.previewDue', { due: draftPreview.dueDate, week: draftPreview.weeks, days: draftPreview.days }) }}
          </text>
        </view>

        <view class="mt-[28rpx] flex gap-[14rpx]">
          <view class="btn btn--ghost flex-1" @click="editDrawerOpen = false">
            {{ t('pregnancy.setup.cancel') }}
          </view>
          <view class="btn flex-1" @click="submit">
            {{ t('pregnancy.setup.save') }}
          </view>
        </view>
      </view>
    </JnDrawer>

    <PregnancyShareCard
      v-if="info && weeklyGuide"
      v-model="shareOpen"
      :info="info"
      :weekly="weeklyGuide"
    />

    <JnDialog
      v-model="deleteTodoDialogOpen"
      :title="t('common.confirm')"
      :cancel-text="t('common.cancel')"
      :confirm-text="t('common.confirm')"
      @confirm="confirmRemoveStageTodo"
    >
      <text class="jn-text-secondary text-[25rpx] leading-[1.6]">
        {{ t('pregnancy.detail.deleteTodoConfirm') }}
      </text>
    </JnDialog>
  </view>
</template>

<style lang="scss" scoped>
.section {
  padding: 26rpx 26rpx 24rpx;
}

.setup-card {
  padding: 32rpx 26rpx;
}

.setup-badge {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 72rpx;
  height: 72rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 22rpx;
}

.seg {
  display: flex;
  padding: 6rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.seg__item {
  flex: 1;
  padding: 14rpx 0;
  font-size: 25rpx;
  color: var(--jn-color-text-secondary);
  text-align: center;
  border-radius: 999rpx;
  transition: all 180ms ease;
}

.seg__item--on {
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 24rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 20rpx;
}

.preview-pill {
  display: flex;
  gap: 10rpx;
  align-items: center;
  padding: 14rpx 18rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 16rpx;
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

.btn--ghost {
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
}

.reminder {
  display: flex;
  gap: 14rpx;
  align-items: center;
  padding: 16rpx 22rpx;
  border-color: var(--jn-color-primary);
}

.reminder__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 14rpx;
}

.reminder__dismiss {
  flex-shrink: 0;
  padding: 6rpx 10rpx;
  font-size: 21rpx;
  color: var(--jn-color-text-tertiary);
}

.hero-card {
  padding: 30rpx 26rpx 18rpx;
}

.hero-week {
  font-size: 46rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
  color: var(--jn-color-text-primary);
}

.baby-banner {
  display: flex;
  gap: 10rpx;
  align-items: center;
  padding: 14rpx 18rpx;
  background: var(--jn-color-primary-soft);
  border-radius: 16rpx;
}

.hero-actions {
  display: flex;
  align-items: center;
  padding-top: 14rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.hero-action {
  display: flex;
  flex: 1;
  gap: 8rpx;
  align-items: center;
  justify-content: center;
  padding: 8rpx 0;
  font-size: 23rpx;
  font-weight: 600;
  color: var(--jn-color-primary);

  &:active {
    opacity: 0.72;
  }
}

.hero-action__sep {
  width: 1rpx;
  height: 28rpx;
  background: var(--jn-color-divider);
}

.quick-tools {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 22rpx 10rpx;
}

.quick-tool {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  &:active {
    opacity: 0.78;
  }
}

.quick-tool__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 68rpx;
  height: 68rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 22rpx;
}

.mini-bar {
  height: 10rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.mini-bar__fill {
  height: 100%;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
  transition: width 240ms ease;
}

.link {
  font-size: 23rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
}

.tag {
  display: inline-block;
  flex-shrink: 0;
  padding: 6rpx 16rpx;
  font-size: 20rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.todo {
  display: flex;
  gap: 16rpx;
  align-items: flex-start;
  padding: 16rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }

  &:active {
    opacity: 0.78;
  }
}

.todo__box {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 40rpx;
  height: 40rpx;
  margin-top: 2rpx;
  color: var(--jn-color-text-inverse);
  border: 2rpx solid var(--jn-color-border);
  border-radius: 12rpx;
  transition: all 160ms ease;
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

.status-pill {
  display: inline-block;
  padding: 2rpx 10rpx;
  font-size: 18rpx;
  font-weight: 600;
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
  border-radius: 999rpx;
}

.todo__text--done {
  text-decoration: line-through;
  opacity: 0.55;
}

.stage-detail-link {
  display: flex;
  gap: 6rpx;
  align-items: center;
  justify-content: center;
  padding: 14rpx 0;
  background: var(--jn-color-primary-soft);
  border-radius: 16rpx;
}

.edit-sheet {
  padding-top: 8rpx;
  padding-bottom: 32rpx;
}

.todo-add-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 70rpx;
  padding: 0 22rpx;
  font-size: 23rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 14rpx;
}

.todo-del {
  flex-shrink: 0;
  padding: 6rpx;
  color: var(--jn-color-text-tertiary);
}
</style>
