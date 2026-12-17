<script setup lang="ts">
import { useI18n } from 'vue-i18n'

export type HowToCookTabKey = 'recipes' | 'tips' | 'shopping' | 'mine'

const props = defineProps<{
  active: HowToCookTabKey
  badgeCount?: number
}>()

const { t } = useI18n()
const safeBottom = ref(0)

onMounted(() => {
  try {
    safeBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
})

const tabs = computed<Array<{ key: HowToCookTabKey, label: string, icon: string, url: string }>>(() => [
  {
    key: 'recipes',
    label: t('howtocook.quickNav.recipes'),
    icon: 'i-carbon-restaurant',
    url: '/subpackages/howtocook/index',
  },
  {
    key: 'tips',
    label: t('howtocook.quickNav.tips'),
    icon: 'i-carbon-book',
    url: '/subpackages/howtocook/tips',
  },
  {
    key: 'shopping',
    label: t('howtocook.quickNav.shopping'),
    icon: 'i-carbon-shopping-cart',
    url: '/subpackages/howtocook/shopping',
  },
  {
    key: 'mine',
    label: t('howtocook.quickNav.mine'),
    icon: 'i-carbon-user',
    url: '/subpackages/howtocook/mine',
  },
])

function switchTab(tabKey: HowToCookTabKey, url: string) {
  if (tabKey === props.active)
    return
  // 小程序页面栈上限为 10 层，底部同级 Tab 切换采用 redirectTo 防止栈溢出。
  uni.redirectTo({ url: url as '/subpackages/howtocook/index' | '/subpackages/howtocook/tips' | '/subpackages/howtocook/shopping' | '/subpackages/howtocook/mine' })
}
</script>

<template>
  <view class="howtocook-tabbar-spacer" :style="{ paddingBottom: `${safeBottom}px` }" />
  <view class="howtocook-tabbar jn-bg-solid jn-border" :style="{ paddingBottom: `${safeBottom}px` }">
    <view class="howtocook-tabbar__inner">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="howtocook-tabbar__item"
        :class="{ 'is-active': active === tab.key }"
        @click="switchTab(tab.key, tab.url)"
      >
        <view class="relative flex items-center justify-center">
          <view class="howtocook-tabbar__icon" :class="tab.icon" />
          <view
            v-if="tab.key === 'shopping' && badgeCount && badgeCount > 0"
            class="howtocook-tabbar__badge"
          >
            <text class="text-[18rpx] leading-none">
              {{ badgeCount > 99 ? '99+' : badgeCount }}
            </text>
          </view>
        </view>
        <text class="howtocook-tabbar__label">
          {{ tab.label }}
        </text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.howtocook-tabbar-spacer {
  height: 120rpx;
}

.howtocook-tabbar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 80;
  border-top-width: 1rpx;
  border-top-style: solid;
  box-shadow: 0 -8rpx 28rpx var(--jn-color-overlay-subtle);
}

.howtocook-tabbar__inner {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  height: 108rpx;
}

.howtocook-tabbar__item {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-tertiary);
  transition: color 180ms ease, transform 160ms ease;

  &.is-active {
    color: var(--jn-color-primary);
  }

  &:active {
    transform: scale(0.95);
  }
}

.howtocook-tabbar__icon {
  width: 40rpx;
  height: 40rpx;
}

.howtocook-tabbar__label {
  font-size: 22rpx;
  font-weight: 600;
}

.howtocook-tabbar__badge {
  position: absolute;
  top: -8rpx;
  right: -24rpx;
  min-width: 28rpx;
  height: 28rpx;
  padding: 0 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}
</style>
