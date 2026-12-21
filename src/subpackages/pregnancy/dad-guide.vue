<script setup lang="ts">
import type { DadPhase } from './utils/dad-guide'
import { useI18n } from 'vue-i18n'
import { getGestationInfo } from './utils/calc'
import {
  DAD_DO_ITEMS,
  DAD_DONT_ITEMS,
  DAD_PHASES,
  getDoneDadTodoIds,
  localizeDadDo,
  localizeDadDont,
  toggleDadTodo,
} from './utils/dad-guide'
import { getProfile } from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const activeTab = ref<'do' | 'dont'>('do')
const activePhase = ref<'all' | DadPhase>('all')
const doneIds = ref<string[]>([])

const totalCount = DAD_DO_ITEMS.length
const doneCount = computed(() => DAD_DO_ITEMS.filter(item => doneIds.value.includes(item.id)).length)
const percent = computed(() => (totalCount > 0 ? Math.round((doneCount.value / totalCount) * 100) : 0))

const doList = computed(() =>
  DAD_DO_ITEMS
    .filter(item => activePhase.value === 'all' || item.phase === activePhase.value)
    .map(item => localizeDadDo(item, currentLocale.value)),
)

const dontList = computed(() =>
  DAD_DONT_ITEMS.map(item => localizeDadDont(item, currentLocale.value)),
)

function onToggle(id: string) {
  doneIds.value = toggleDadTodo(id)
}

onLoad(() => {
  const profile = getProfile()
  if (profile) {
    const info = getGestationInfo(profile, new Date())
    if (info)
      activePhase.value = info.trimester === 1 ? 't1' : info.trimester === 2 ? 't2' : 't3'
  }
})

onShow(() => {
  doneIds.value = getDoneDadTodoIds()
})

onShareAppMessage(() => ({
  title: t('pregnancy.dad.shareTitle'),
  path: '/subpackages/pregnancy/dad-guide',
}))

onShareTimeline(() => ({
  title: t('pregnancy.dad.shareTitle'),
}))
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
      :title="t('pregnancy.dad.title')"
      back-mode="auto"
      home-path="/subpackages/pregnancy/index"
    >
      <!-- 顶部双段切换 -->
      <view class="jn-card seg-card">
        <view class="seg">
          <view class="seg__item" :class="{ 'seg__item--on': activeTab === 'do' }" @click="activeTab = 'do'">
            {{ t('pregnancy.dad.tabDo') }}
          </view>
          <view class="seg__item" :class="{ 'seg__item--on': activeTab === 'dont' }" @click="activeTab = 'dont'">
            {{ t('pregnancy.dad.tabDont') }}
          </view>
        </view>
      </view>

      <!-- 应该做什么 -->
      <template v-if="activeTab === 'do'">
        <view class="jn-card summary-card">
          <view class="flex items-center justify-between gap-[12rpx]">
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[28rpx] font-bold">
                {{ t('pregnancy.dad.progressTitle') }}
              </text>
              <text class="jn-text-secondary mt-[4rpx] block text-[22rpx]">
                {{ doneCount }} / {{ totalCount }}
              </text>
            </view>
            <text class="summary-pct">
              {{ percent }}%
            </text>
          </view>

          <view class="bar mt-[14rpx]">
            <view class="bar__fill" :style="{ width: `${percent}%` }" />
          </view>

          <view class="chip-row mt-[16rpx]">
            <text class="chip" :class="{ 'chip--on': activePhase === 'all' }" @click="activePhase = 'all'">
              {{ t('pregnancy.dad.filterAll') }}
            </text>
            <text
              v-for="phase in DAD_PHASES"
              :key="phase"
              class="chip"
              :class="{ 'chip--on': activePhase === phase }"
              @click="activePhase = phase"
            >
              {{ t(`pregnancy.dad.phases.${phase}`) }}
            </text>
          </view>

          <!-- #ifdef MP-WEIXIN -->
          <button class="share-btn mt-[16rpx]" open-type="share">
            {{ t('pregnancy.dad.shareBtn') }}
          </button>
          <!-- #endif -->
        </view>

        <view class="jn-card list-card">
          <view
            v-for="item in doList"
            :key="item.id"
            class="do-row"
            @click="onToggle(item.id)"
          >
            <view class="todo__box" :class="{ 'todo__box--on': doneIds.includes(item.id) }">
              <view v-if="doneIds.includes(item.id)" class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="flex items-start gap-[10rpx]">
                <text class="jn-text-primary flex-1 text-[26rpx] leading-[1.5]" :class="{ 'todo__text--done': doneIds.includes(item.id) }">
                  {{ item.text }}
                </text>
                <text class="phase-tag">
                  {{ t(`pregnancy.dad.phases.${item.phase}`) }}
                </text>
              </view>
              <text v-if="item.tip" class="jn-text-tertiary mt-[4rpx] block text-[21rpx] leading-[1.45]">
                {{ item.tip }}
              </text>
            </view>
          </view>
        </view>
      </template>

      <!-- 不能做什么 -->
      <template v-else>
        <view class="jn-card danger-banner">
          <view class="i-carbon-misuse-outline danger-icon h-[32rpx] w-[32rpx] shrink-0" />
          <text class="jn-text-primary text-[25rpx] font-bold">
            {{ t('pregnancy.dad.dontBanner') }}
          </text>
        </view>

        <view v-for="item in dontList" :key="item.id" class="jn-card dont-card">
          <view class="flex items-start gap-[12rpx]">
            <view class="dont-badge">
              <view class="i-carbon-close h-[26rpx] w-[26rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[27rpx] font-bold leading-[1.45]">
              {{ item.title }}
            </text>
          </view>
          <text class="jn-text-secondary mt-[10rpx] block text-[23rpx] leading-[1.6]">
            {{ item.reason }}
          </text>
          <view class="better-box mt-[12rpx]">
            <text class="jn-primary text-[22rpx] font-semibold">
              {{ t('pregnancy.dad.betterPrefix') }}：
            </text>
            <text class="jn-text-primary text-[22rpx] leading-[1.5]">
              {{ item.better }}
            </text>
          </view>
        </view>

        <view class="pb-[24rpx]" />
      </template>
    </JnPageLayout>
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
  font-size: 25rpx;
  color: var(--jn-color-text-secondary);
  text-align: center;
  border-radius: 16rpx;
}

.seg__item--on {
  font-weight: 700;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.summary-card {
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
  padding: 8rpx 18rpx;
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

.share-btn {
  height: 74rpx;
  margin-right: 0;
  margin-left: 0;
  font-size: 24rpx;
  font-weight: 600;
  line-height: 74rpx;
  color: var(--jn-color-primary);
  text-align: center;
  background: var(--jn-color-primary-soft);
  border: 0;
  border-radius: 999rpx;

  &::after {
    border: 0;
  }
}

.list-card {
  padding: 6rpx 24rpx;
  margin-bottom: 24rpx;
}

.do-row {
  display: flex;
  gap: 14rpx;
  align-items: flex-start;
  padding: 20rpx 0;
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
}

.todo__box--on {
  background: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
}

.todo__text--done {
  text-decoration: line-through;
  opacity: 0.55;
}

.phase-tag {
  flex-shrink: 0;
  padding: 4rpx 12rpx;
  font-size: 19rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.danger-banner {
  display: flex;
  gap: 12rpx;
  align-items: center;
  padding: 20rpx 24rpx;
  background: var(--jn-color-danger-soft);
  border-color: var(--jn-color-danger);
}

.danger-icon {
  color: var(--jn-color-danger);
}

.dont-card {
  padding: 24rpx 24rpx;
}

.dont-badge {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 42rpx;
  height: 42rpx;
  margin-top: 2rpx;
  color: var(--jn-color-danger);
  background: var(--jn-color-danger-soft);
  border-radius: 14rpx;
}

.better-box {
  padding: 14rpx 18rpx;
  background: var(--jn-color-primary-soft);
  border-radius: 16rpx;
}
</style>
