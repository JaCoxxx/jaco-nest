<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { formatDate, getGestationInfo } from '../utils/calc'
import { getDailyTodos } from '../utils/calendar'
import { findStageByWeek, getEffectiveStageTodos, localizeStage } from '../utils/stages'
import { getDoneTodoIds, getProfile, getStageTodoOverrides } from '../utils/storage'

export type PregnancyTabKey = 'home' | 'stages' | 'journal' | 'mine'

const props = defineProps<{
  active: PregnancyTabKey
  pendingCount?: number
}>()

const { t } = useI18n()
const safeBottom = ref(0)
const internalPendingCount = ref(0)

function refreshPendingCount() {
  let count = 0
  const today = new Date()
  const profile = getProfile()
  if (profile) {
    const info = getGestationInfo(profile, today)
    if (info) {
      const stage = localizeStage(findStageByWeek(info.weeks), 'zh-CN')
      const doneIds = getDoneTodoIds()
      count += getEffectiveStageTodos(stage, getStageTodoOverrides()).filter(item => !doneIds.includes(item.id)).length
    }
  }
  const todayStr = formatDate(today)
  count += getDailyTodos().filter(item => item.date === todayStr && !item.done).length
  internalPendingCount.value = count
}

const badgeCount = computed(() =>
  typeof props.pendingCount === 'number' ? props.pendingCount : internalPendingCount.value,
)

onMounted(() => {
  try {
    safeBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
  refreshPendingCount()
})

const tabs = computed<Array<{ key: PregnancyTabKey, label: string, icon: string, url: string }>>(() => [
  {
    key: 'home',
    label: t('pregnancy.tabs.home'),
    icon: 'i-carbon-favorite',
    url: '/subpackages/pregnancy/index',
  },
  {
    key: 'stages',
    label: t('pregnancy.tabs.stages'),
    icon: 'i-carbon-calendar',
    url: '/subpackages/pregnancy/stages',
  },
  {
    key: 'journal',
    label: t('pregnancy.tabs.journal'),
    icon: 'i-carbon-notebook',
    url: '/subpackages/pregnancy/journal',
  },
  {
    key: 'mine',
    label: t('pregnancy.tabs.mine'),
    icon: 'i-carbon-user',
    url: '/subpackages/pregnancy/mine',
  },
])

function switchTab(tabKey: PregnancyTabKey, url: string) {
  if (tabKey === props.active)
    return
  uni.redirectTo({ url })
}
</script>

<template>
  <view class="preg-tabbar-spacer" :style="{ paddingBottom: `${safeBottom}px` }" />
  <view class="preg-tabbar jn-bg-solid jn-border" :style="{ paddingBottom: `${safeBottom}px` }">
    <view class="preg-tabbar__inner">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="preg-tabbar__item"
        :class="{ 'is-active': active === tab.key }"
        @click="switchTab(tab.key, tab.url)"
      >
        <view class="relative flex items-center justify-center">
          <view class="preg-tabbar__icon-wrap" :class="{ 'is-active': active === tab.key }">
            <view class="preg-tabbar__icon" :class="tab.icon" />
          </view>
          <view
            v-if="tab.key === 'home' && badgeCount > 0"
            class="preg-tabbar__badge"
          >
            <text class="text-[18rpx] leading-none">
              {{ badgeCount > 99 ? '99+' : badgeCount }}
            </text>
          </view>
        </view>
        <text class="preg-tabbar__label">
          {{ tab.label }}
        </text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.preg-tabbar-spacer {
  height: 124rpx;
}

.preg-tabbar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 80;
  border-top-width: 1rpx;
  border-top-style: solid;
  box-shadow: 0 -8rpx 28rpx var(--jn-color-overlay-subtle);
}

.preg-tabbar__inner {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  height: 112rpx;
}

.preg-tabbar__item {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-tertiary);
  transition: color 180ms ease, transform 160ms ease;

  &.is-active {
    color: var(--jn-color-primary);
  }

  &:active {
    transform: scale(0.94);
  }
}

.preg-tabbar__icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 68rpx;
  height: 44rpx;
  border-radius: 999rpx;
  transition: background-color 180ms ease;

  &.is-active {
    background: var(--jn-color-primary-soft);
  }
}

.preg-tabbar__icon {
  width: 36rpx;
  height: 36rpx;
}

.preg-tabbar__label {
  font-size: 20rpx;
  font-weight: 600;
  line-height: 1.2;
}

.preg-tabbar__badge {
  position: absolute;
  top: -6rpx;
  right: -10rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 28rpx;
  height: 28rpx;
  padding: 0 7rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}
</style>
