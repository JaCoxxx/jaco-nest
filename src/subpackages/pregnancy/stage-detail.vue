<script setup lang="ts">
import type { StageTodoOverrides } from './utils/storage'
import { useI18n } from 'vue-i18n'
import { formatDate, getWeekStartDate } from './utils/calc'
import { addToPhoneCalendar } from './utils/phone-calendar'
import { getEffectiveStageTodos, getStageById, localizeStage } from './utils/stages'
import {
  addCustomStageTodo,
  cycleStageTodoStatus,
  getDoneTodoIds,
  getInProgressTodoIds,
  getProfile,
  getStageTodoOverrides,
  getStageTodoStatus,
  removeStageTodo,
} from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const stageId = ref('')
const doneIds = ref<string[]>([])
const inProgressIds = ref<string[]>([])
const todoOverrides = ref<StageTodoOverrides>({ customTodos: [], hiddenTodoIds: [] })
const newTodoText = ref('')

const stage = computed(() => {
  const raw = getStageById(stageId.value)
  return raw ? localizeStage(raw, currentLocale.value) : null
})
const effectiveTodos = computed(() =>
  stage.value ? getEffectiveStageTodos(stage.value, todoOverrides.value) : [],
)
const doneCount = computed(() => effectiveTodos.value.filter(i => doneIds.value.includes(i.id)).length)
const inProgressCount = computed(() => effectiveTodos.value.filter(i => getStageTodoStatus(i.id, doneIds.value, inProgressIds.value) === 'in_progress').length)
const totalCount = computed(() => effectiveTodos.value.length)

function syncState() {
  doneIds.value = getDoneTodoIds()
  inProgressIds.value = getInProgressTodoIds()
  todoOverrides.value = getStageTodoOverrides()
}

onLoad((query) => {
  stageId.value = typeof query?.id === 'string' ? decodeURIComponent(query.id) : ''
  syncState()
})

onShow(syncState)

function onToggle(id: string) {
  const next = cycleStageTodoStatus(id)
  doneIds.value = next.doneIds
  inProgressIds.value = next.inProgressIds
}

function onAddTodo() {
  const text = newTodoText.value.trim()
  if (!text) {
    uni.showToast({ icon: 'none', title: t('pregnancy.detail.needTodoText') })
    return
  }
  if (!stageId.value)
    return
  todoOverrides.value = addCustomStageTodo(stageId.value, text)
  newTodoText.value = ''
}

const pendingRemoveTodoId = ref<string | null>(null)
const deleteTodoDialogOpen = ref(false)

function onRemoveTodo(id: string) {
  pendingRemoveTodoId.value = id
  deleteTodoDialogOpen.value = true
}

function confirmRemoveTodo() {
  if (!pendingRemoveTodoId.value)
    return
  todoOverrides.value = removeStageTodo(pendingRemoveTodoId.value)
  doneIds.value = getDoneTodoIds()
  inProgressIds.value = getInProgressTodoIds()
  pendingRemoveTodoId.value = null
}

async function onAddToPhoneCal(text: string) {
  const profile = getProfile()
  const targetDate = (profile && stage.value ? getWeekStartDate(profile, stage.value.startWeek) : null) || formatDate(new Date())
  const res = await addToPhoneCalendar({
    title: text,
    date: targetDate,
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
      :title="t('pregnancy.detail.title')"
      back-mode="auto"
      home-path="/subpackages/pregnancy/index"
    >
      <template v-if="stage">
        <view class="jn-card section">
          <text class="tag">
            {{ t('pregnancy.weekRange', { start: stage.startWeek, end: stage.endWeek }) }}
          </text>
          <text class="jn-text-primary mt-[12rpx] block text-[36rpx] font-bold">
            {{ stage.title }}
          </text>
          <view class="mt-[20rpx] flex flex-col gap-[12rpx]">
            <view class="info-tile">
              <view class="info-tile__icon">
                <view class="i-carbon-sprout h-[28rpx] w-[28rpx]" />
              </view>
              <view class="min-w-0 flex-1">
                <text class="jn-text-primary block text-[23rpx] font-semibold">
                  {{ t('pregnancy.home.baby') }}
                </text>
                <text class="jn-text-secondary mt-[4rpx] block text-[24rpx] leading-[1.6]">
                  {{ stage.baby }}
                </text>
              </view>
            </view>
            <view class="info-tile">
              <view class="info-tile__icon">
                <view class="i-carbon-favorite h-[28rpx] w-[28rpx]" />
              </view>
              <view class="min-w-0 flex-1">
                <text class="jn-text-primary block text-[23rpx] font-semibold">
                  {{ t('pregnancy.home.mom') }}
                </text>
                <text class="jn-text-secondary mt-[4rpx] block text-[24rpx] leading-[1.6]">
                  {{ stage.mom }}
                </text>
              </view>
            </view>
          </view>
        </view>

        <view class="jn-card section">
          <view class="flex items-center justify-between">
            <text class="jn-text-primary text-[28rpx] font-bold">
              {{ t('pregnancy.detail.todos') }}
            </text>
            <text class="tag">
              {{ t('pregnancy.home.todoProgress', { done: doneCount, total: totalCount }) }}<template v-if="inProgressCount > 0">
                · {{ t('pregnancy.todoStatus.inProgressCount', { n: inProgressCount }) }}
              </template>
            </text>
          </view>

          <view class="mt-[14rpx] flex items-center gap-[12rpx]">
            <view class="min-w-0 flex-1">
              <uni-easyinput
                v-model="newTodoText"
                :placeholder="t('pregnancy.detail.addTodoPlaceholder')"
                :clearable="false"
                @confirm="onAddTodo"
              />
            </view>
            <view class="add-btn" @click="onAddTodo">
              {{ t('pregnancy.detail.addTodoBtn') }}
            </view>
          </view>

          <view class="mt-[8rpx]">
            <view v-for="todo in effectiveTodos" :key="todo.id" class="todo" @click="onToggle(todo.id)">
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
                <text v-if="todo.custom" class="custom-tag ml-[8rpx]">
                  {{ t('pregnancy.detail.customTag') }}
                </text>
              </view>
              <view class="del-btn" @click.stop="onAddToPhoneCal(todo.text)">
                <view class="i-carbon-calendar-add h-[24rpx] w-[24rpx]" />
              </view>
              <view class="del-btn" @click.stop="onRemoveTodo(todo.id)">
                <view class="i-carbon-trash-can h-[24rpx] w-[24rpx]" />
              </view>
            </view>
          </view>
          <text class="jn-text-tertiary mt-[6rpx] block text-[20rpx]">
            {{ t('pregnancy.todoStatus.tapHint') }}
          </text>
        </view>

        <view class="jn-card warning-card">
          <view class="flex items-center gap-[10rpx]">
            <view class="warning-icon">
              <view class="i-carbon-warning-alt h-[28rpx] w-[28rpx]" />
            </view>
            <text class="jn-text-primary text-[28rpx] font-bold">
              {{ t('pregnancy.detail.warnings') }}
            </text>
          </view>
          <view class="mt-[14rpx] flex flex-col gap-[10rpx]">
            <text
              v-for="(warning, index) in stage.warnings"
              :key="index"
              class="jn-text-secondary block text-[24rpx] leading-[1.6]"
            >
              · {{ warning }}
            </text>
          </view>
        </view>

        <text class="jn-text-tertiary px-[8rpx] pb-[40rpx] text-[21rpx] leading-[1.6]">
          {{ t('pregnancy.disclaimer') }}
        </text>
      </template>
      <view v-else class="jn-card section">
        <text class="jn-text-secondary text-[24rpx]">
          {{ t('pregnancy.detail.notFound') }}
        </text>
      </view>
    </JnPageLayout>

    <JnDialog
      v-model="deleteTodoDialogOpen"
      :title="t('common.confirm')"
      :cancel-text="t('common.cancel')"
      :confirm-text="t('common.confirm')"
      @confirm="confirmRemoveTodo"
    >
      <text class="jn-text-secondary text-[25rpx] leading-[1.6]">
        {{ t('pregnancy.detail.deleteTodoConfirm') }}
      </text>
    </JnDialog>
  </view>
</template>

<style lang="scss" scoped>
.section {
  padding: 28rpx 26rpx;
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

.custom-tag {
  display: inline-block;
  padding: 2rpx 10rpx;
  font-size: 18rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.info-tile {
  display: flex;
  gap: 14rpx;
  align-items: flex-start;
  padding: 18rpx 20rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 18rpx;
}

.info-tile__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 50rpx;
  height: 50rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 14rpx;
}

.add-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 70rpx;
  padding: 0 24rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 16rpx;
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

.del-btn {
  flex-shrink: 0;
  padding: 6rpx;
  color: var(--jn-color-text-tertiary);
}

.warning-card {
  padding: 26rpx;
  background: var(--jn-color-warning-soft);
  border-color: var(--jn-color-warning);
}

.warning-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46rpx;
  height: 46rpx;
  color: var(--jn-color-warning);
  background: var(--jn-color-surface-solid);
  border-radius: 14rpx;
}
</style>
