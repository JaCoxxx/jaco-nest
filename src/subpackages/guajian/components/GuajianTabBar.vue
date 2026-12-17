<script setup lang="ts">
import { copy } from '../copy'

export type GuajianTabKey = 'home' | 'catalog' | 'history' | 'mine'

const props = defineProps<{
  active: GuajianTabKey
}>()

const safeBottom = ref(0)

onMounted(() => {
  try {
    safeBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
})

const tabs = computed<Array<{ key: GuajianTabKey, label: string, icon: string, url: string }>>(() => [
  {
    key: 'home',
    label: copy.tabs.home,
    icon: 'i-carbon-compass',
    url: '/subpackages/guajian/index',
  },
  {
    key: 'catalog',
    label: copy.tabs.catalog,
    icon: 'i-carbon-book',
    url: '/subpackages/guajian/hexagrams',
  },
  {
    key: 'history',
    label: copy.tabs.history,
    icon: 'i-carbon-time',
    url: '/subpackages/guajian/history',
  },
  {
    key: 'mine',
    label: copy.tabs.mine,
    icon: 'i-carbon-user',
    url: '/subpackages/guajian/mine',
  },
])

function switchTab(tabKey: GuajianTabKey, url: string) {
  if (tabKey === props.active)
    return
  // 小程序页面栈上限为 10 层，底部同级 Tab 切换统一采用 redirectTo。
  uni.redirectTo({ url })
}
</script>

<template>
  <view class="guajian-tabbar-spacer" :style="{ paddingBottom: `${safeBottom}px` }" />
  <view class="guajian-tabbar jn-bg-solid jn-border" :style="{ paddingBottom: `${safeBottom}px` }">
    <view class="guajian-tabbar__inner">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="guajian-tabbar__item"
        :class="{ 'is-active': active === tab.key }"
        @click="switchTab(tab.key, tab.url)"
      >
        <view v-if="active === tab.key" class="guajian-tabbar__indicator" />
        <view class="guajian-tabbar__pill">
          <view class="guajian-tabbar__icon" :class="tab.icon" />
          <text class="guajian-tabbar__label">
            {{ tab.label }}
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.guajian-tabbar-spacer {
  height: 120rpx;
}

.guajian-tabbar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 80;
  border-top-width: 1rpx;
  border-top-style: solid;
  box-shadow: 0 -8rpx 28rpx var(--jn-color-overlay-subtle);
}

.guajian-tabbar__inner {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  height: 108rpx;
}

.guajian-tabbar__item {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-tertiary);
  opacity: 0.56;
  transition: color 180ms ease, opacity 180ms ease, transform 160ms ease;

  &.is-active {
    color: var(--jn-color-primary);
    opacity: 1;
  }

  &:active {
    transform: scale(0.95);
  }
}

.guajian-tabbar__indicator {
  position: absolute;
  top: 0;
  left: 50%;
  width: 36rpx;
  height: 5rpx;
  border-radius: 0 0 6rpx 6rpx;
  background: var(--jn-color-primary);
  transform: translateX(-50%);
}

.guajian-tabbar__pill {
  display: flex;
  flex-direction: column;
  gap: 5rpx;
  align-items: center;
  justify-content: center;
  min-width: 112rpx;
  padding: 10rpx 18rpx;
  border-radius: 18rpx;
  transition: background-color 180ms ease;
}

.guajian-tabbar__item.is-active .guajian-tabbar__pill {
  background: var(--jn-color-primary-soft);
}

.guajian-tabbar__icon {
  width: 38rpx;
  height: 38rpx;
  transition: transform 180ms ease;
}

.guajian-tabbar__item.is-active .guajian-tabbar__icon {
  transform: scale(1.08);
}

.guajian-tabbar__label {
  font-size: 21rpx;
  font-weight: 400;
  line-height: 1.2;
}

.guajian-tabbar__item.is-active .guajian-tabbar__label {
  font-weight: 700;
}
</style>
