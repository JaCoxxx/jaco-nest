<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { getStageById, localizeStage } from './utils/stages'
import { getDoneTodoIds, toggleTodo } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const stageId = ref('')
const doneIds = ref<string[]>([])
const stage = computed(() => {
  const raw = getStageById(stageId.value)
  return raw ? localizeStage(raw, currentLocale.value) : null
})
const doneCount = computed(() => stage.value?.todos.filter(i => doneIds.value.includes(i.id)).length ?? 0)
const totalCount = computed(() => stage.value?.todos.length ?? 0)

onLoad((query) => {
  stageId.value = typeof query?.id === 'string' ? decodeURIComponent(query.id) : ''
  doneIds.value = getDoneTodoIds()
})

function onToggle(id: string) {
  doneIds.value = toggleTodo(id)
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
              {{ t('pregnancy.home.todoProgress', { done: doneCount, total: totalCount }) }}
            </text>
          </view>
          <view class="mt-[8rpx]">
            <view v-for="todo in stage.todos" :key="todo.id" class="todo" @click="onToggle(todo.id)">
              <view class="todo__box" :class="{ 'todo__box--on': doneIds.includes(todo.id) }">
                <view v-if="doneIds.includes(todo.id)" class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
              </view>
              <text class="jn-text-primary flex-1 text-[25rpx] leading-[1.55]" :class="{ 'todo__text--done': doneIds.includes(todo.id) }">
                {{ todo.text }}
              </text>
            </view>
          </view>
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

.todo__text--done {
  text-decoration: line-through;
  opacity: 0.55;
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
