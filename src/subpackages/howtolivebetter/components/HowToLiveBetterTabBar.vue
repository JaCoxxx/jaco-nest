<script setup lang="ts">
import { useI18n } from 'vue-i18n'

export type HowToLiveBetterTabKey = 'catalog' | 'docs' | 'bookmarks' | 'mine'

const props = defineProps<{
  active: HowToLiveBetterTabKey
  bookmarkCount?: number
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

const tabs = computed<Array<{ key: HowToLiveBetterTabKey, label: string, icon: string, url: string }>>(() => [
  {
    key: 'catalog',
    label: t('howtolivebetter.tabs.catalog'),
    icon: 'i-carbon-book',
    url: '/subpackages/howtolivebetter/index',
  },
  {
    key: 'docs',
    label: t('howtolivebetter.tabs.docs'),
    icon: 'i-carbon-document',
    url: '/subpackages/howtolivebetter/docs',
  },
  {
    key: 'bookmarks',
    label: t('howtolivebetter.tabs.bookmarks'),
    icon: 'i-carbon-bookmark',
    url: '/subpackages/howtolivebetter/bookmarks',
  },
  {
    key: 'mine',
    label: t('howtolivebetter.tabs.mine'),
    icon: 'i-carbon-user',
    url: '/subpackages/howtolivebetter/mine',
  },
])

function switchTab(tabKey: HowToLiveBetterTabKey, url: string) {
  if (tabKey === props.active)
    return
  uni.redirectTo({ url })
}
</script>

<template>
  <view class="htlb-tabbar-spacer" :style="{ paddingBottom: `${safeBottom}px` }" />
  <view class="htlb-tabbar jn-bg-solid jn-border" :style="{ paddingBottom: `${safeBottom}px` }">
    <view class="htlb-tabbar__inner">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="htlb-tabbar__item"
        :class="{ 'is-active': active === tab.key }"
        @click="switchTab(tab.key, tab.url)"
      >
        <view class="relative flex items-center justify-center">
          <view class="htlb-tabbar__icon" :class="tab.icon" />
          <view
            v-if="tab.key === 'bookmarks' && bookmarkCount && bookmarkCount > 0"
            class="htlb-tabbar__badge"
          >
            <text class="text-[18rpx] leading-none">
              {{ bookmarkCount > 99 ? '99+' : bookmarkCount }}
            </text>
          </view>
        </view>
        <text class="htlb-tabbar__label">
          {{ tab.label }}
        </text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.htlb-tabbar-spacer {
  height: 120rpx;
}

.htlb-tabbar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 80;
  border-top-width: 1rpx;
  border-top-style: solid;
  box-shadow: 0 -8rpx 28rpx var(--jn-color-overlay-subtle);
}

.htlb-tabbar__inner {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  height: 108rpx;
}

.htlb-tabbar__item {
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
    transform: scale(0.94);
  }
}

.htlb-tabbar__icon {
  width: 40rpx;
  height: 40rpx;
}

.htlb-tabbar__label {
  font-size: 20rpx;
  font-weight: 600;
  line-height: 1.2;
}

.htlb-tabbar__badge {
  position: absolute;
  top: -8rpx;
  right: -22rpx;
  min-width: 30rpx;
  height: 30rpx;
  padding: 0 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}
</style>
