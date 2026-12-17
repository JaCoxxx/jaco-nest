<script setup lang="ts">
import type { ThemeName } from '@/stores/theme'
import { useI18n } from 'vue-i18n'
import JnThemeImage from '@/components/JnThemeImage.vue'

definePage({
  layout: 'blank',
})

type FilterKey = 'all' | 'light' | 'classic' | 'heavy' | 'tech'

const { t } = useI18n()
const themeStore = useThemeStore()
const { currentTheme, themeClass, currentThemeMeta } = storeToRefs(themeStore)
const { setTheme } = themeStore

onMounted(() => {
  themeStore.syncNativeChrome()
})
onShow(() => {
  themeStore.syncNativeChrome()
})

const activeFilter = ref<FilterKey>('all')

const IMAGE_THEMES = new Set<ThemeName>([
  'morning-mist',
  'deep-ocean',
  'amber-night',
  'dusk-blush',
  'obsidian-gold',
  'ink-landscape',
  'vermilion-palace',
  'jade-scroll',
  'bagua-taoist',
  'neon-matrix',
  'quantum-violet',
  'arctic-circuit',
  'sapphire-orbit',
])

const filterTabs = computed<Array<{ key: FilterKey, label: string }>>(() => [
  { key: 'all', label: t('themePage.allTab') },
  { key: 'light', label: t('themePage.groups.lightTitle') },
  { key: 'classic', label: t('themePage.groups.classicTitle') },
  { key: 'heavy', label: t('themePage.groups.heavyTitle') },
  { key: 'tech', label: t('themePage.groups.techTitle') },
])

const allGroups = computed(() => [
  {
    key: 'light' as const,
    title: t('themePage.groups.lightTitle'),
    description: t('themePage.groups.lightDesc'),
    themes: themeList.filter(theme => theme.kind === 'light'),
  },
  {
    key: 'classic' as const,
    title: t('themePage.groups.classicTitle'),
    description: t('themePage.groups.classicDesc'),
    themes: themeList.filter(theme => theme.kind === 'classic' || theme.kind === 'taoist'),
  },
  {
    key: 'heavy' as const,
    title: t('themePage.groups.heavyTitle'),
    description: t('themePage.groups.heavyDesc'),
    themes: themeList.filter(theme => theme.kind === 'heavy'),
  },
  {
    key: 'tech' as const,
    title: t('themePage.groups.techTitle'),
    description: t('themePage.groups.techDesc'),
    themes: themeList.filter(theme => theme.kind === 'tech'),
  },
])

const visibleGroups = computed(() => {
  if (activeFilter.value === 'all')
    return allGroups.value
  return allGroups.value.filter(group => group.key === activeFilter.value)
})

function hasBackdropImage(name: ThemeName): boolean {
  return IMAGE_THEMES.has(name)
}

function getThemeLabel(name: ThemeName): string {
  return t(`themePage.names.${name}`)
}

function pick(name: ThemeName) {
  setTheme(name)
  uni.showToast({ icon: 'none', title: t('themePage.switchedToast', { name: getThemeLabel(name) }) })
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
  <view class="jn-page relative" :class="[themeClass]" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <JnAppHeader :title="t('themePage.title')" back-mode="auto" />

    <view class="relative z-[1] flex flex-col gap-[22rpx] px-[24rpx] pb-[64rpx] pt-[24rpx]">
      <!-- 顶部当前皮肤简洁栏 -->
      <view class="jn-card current-bar">
        <view class="min-w-0 flex-1">
          <view class="flex items-center gap-[12rpx]">
            <text class="jn-text-tertiary text-[22rpx]">
              {{ t('themePage.currentLabel') }}
            </text>
            <text class="jn-text-primary truncate text-[28rpx] font-bold">
              {{ getThemeLabel(currentTheme) }}
            </text>
          </view>
        </view>
        <view class="swatch-dots">
          <view class="swatch-dot swatch-dot--primary" />
          <view class="swatch-dot swatch-dot--secondary" />
          <view class="swatch-dot swatch-dot--accent" />
        </view>
      </view>

      <!-- 横向风格筛选胶囊 -->
      <scroll-view scroll-x class="tab-scroll" :show-scrollbar="false">
        <view class="tab-row">
          <view
            v-for="tab in filterTabs"
            :key="tab.key"
            class="tab-chip"
            :class="{ 'is-active': activeFilter === tab.key }"
            @click="activeFilter = tab.key"
          >
            <text>{{ tab.label }}</text>
          </view>
        </view>
      </scroll-view>

      <!-- 分组 3 列预览网格 -->
      <view v-for="group in visibleGroups" :key="group.key" class="flex flex-col gap-[14rpx]">
        <view class="flex items-baseline justify-between gap-[12rpx] px-[4rpx]">
          <text class="jn-text-primary text-[28rpx] font-bold">
            {{ group.title }}
          </text>
        </view>

        <view class="grid grid-cols-3 gap-[16rpx]">
          <view
            v-for="theme in group.themes"
            :key="theme.name"
            class="theme-tile"
            :class="[`jn-theme-${theme.name}`, { 'is-active': currentTheme === theme.name }]"
            @click="pick(theme.name)"
          >
            <!-- 有背景图的重主题：使用 webp=true 稳定加载 -->
            <JnThemeImage v-if="hasBackdropImage(theme.name)" :theme="theme.name" preview />

            <!-- 无图的轻主题/渐变主题：展示迷你色卡与卡片缩略预览，不再空白 -->
            <view v-else class="mini-preview">
              <view class="mini-preview__card">
                <view class="mini-preview__line" />
                <view class="mini-preview__line mini-preview__line--short" />
                <view class="mini-preview__dots">
                  <view class="mini-dot mini-dot--primary" />
                  <view class="mini-dot mini-dot--accent" />
                </view>
              </view>
            </view>

            <!-- 选中标记 -->
            <view v-if="currentTheme === theme.name" class="theme-tile__check">
              <view class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
            </view>

            <!-- 底部名称条（高对比实色底，确保每套皮肤下文字清晰） -->
            <view class="theme-tile__footer">
              <text class="theme-tile__label">
                {{ getThemeLabel(theme.name) }}
              </text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.current-bar {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 24rpx;
}

.swatch-dots {
  display: flex;
  flex-shrink: 0;
  gap: 8rpx;
  align-items: center;
}

.swatch-dot {
  width: 24rpx;
  height: 24rpx;
  border: 2rpx solid var(--jn-color-border);
  border-radius: 999rpx;
}

.swatch-dot--primary {
  background: var(--jn-color-primary);
}

.swatch-dot--secondary {
  background: var(--jn-color-secondary);
}

.swatch-dot--accent {
  background: var(--jn-color-accent);
}

.tab-scroll {
  width: 100%;
  white-space: nowrap;
}

.tab-row {
  display: inline-flex;
  gap: 12rpx;
  padding: 2rpx 0;
}

.tab-chip {
  flex-shrink: 0;
  padding: 10rpx 22rpx;
  font-size: 23rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;

  &.is-active {
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
    border-color: var(--jn-color-primary);
  }
}

.theme-tile {
  position: relative;
  height: 224rpx;
  overflow: hidden;
  background-color: var(--jn-color-page-bg);
  background-image: var(--jn-surface-image, none);
  background-position: center;
  background-size: cover;
  border: 3rpx solid var(--jn-color-border);
  border-radius: 22rpx;
  box-shadow: var(--jn-shadow-card);
  transition: transform 150ms ease, border-color 180ms ease;

  &.is-active {
    border-color: var(--jn-color-primary);
  }

  &:active {
    transform: scale(0.97);
  }
}

.mini-preview {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 158rpx;
  padding: 18rpx;
  box-sizing: border-box;
}

.mini-preview__card {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  width: 100%;
  padding: 16rpx;
  background: var(--jn-color-surface-solid);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 14rpx;
  box-shadow: 0 6rpx 16rpx var(--jn-color-overlay-subtle);
}

.mini-preview__line {
  width: 78%;
  height: 10rpx;
  background: var(--jn-color-text-primary);
  border-radius: 999rpx;
  opacity: 0.75;
}

.mini-preview__line--short {
  width: 48%;
  height: 8rpx;
  background: var(--jn-color-text-tertiary);
  opacity: 0.65;
}

.mini-preview__dots {
  display: flex;
  gap: 8rpx;
  margin-top: 4rpx;
}

.mini-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 999rpx;
}

.mini-dot--primary {
  background: var(--jn-color-primary);
}

.mini-dot--accent {
  background: var(--jn-color-accent);
}

.theme-tile__check {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38rpx;
  height: 38rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 999rpx;
  box-shadow: var(--jn-shadow-button);
}

.theme-tile__footer {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 2;
  padding: 12rpx 14rpx;
  background: var(--jn-color-surface-solid);
  border-top: 1rpx solid var(--jn-color-divider);
  opacity: 0.94;
}

.theme-tile__label {
  display: block;
  overflow: hidden;
  font-size: 22rpx;
  font-weight: 700;
  color: var(--jn-color-text-primary);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
