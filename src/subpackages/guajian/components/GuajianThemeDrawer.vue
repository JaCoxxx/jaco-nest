<script setup lang="ts">
import type { AppLocale } from '@/i18n'
import type { ThemeName } from '@/stores/theme'
import { useI18n } from 'vue-i18n'
import JnThemeImage from '@/components/JnThemeImage.vue'
import { copy } from '../copy'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
}>()

type FilterKey = 'all' | 'light' | 'classic' | 'heavy' | 'tech'

const { t } = useI18n()
const themeStore = useThemeStore()
const localeStore = useLocaleStore()
const { currentTheme } = storeToRefs(themeStore)
const { currentLocale } = storeToRefs(localeStore)

const activeFilter = ref<FilterKey>('all')

const visible = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit('update:modelValue', val),
})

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
    key: 'classic' as const,
    title: t('themePage.groups.classicTitle'),
    themes: themeList.filter(theme => theme.kind === 'classic' || theme.kind === 'taoist'),
  },
  {
    key: 'light' as const,
    title: t('themePage.groups.lightTitle'),
    themes: themeList.filter(theme => theme.kind === 'light'),
  },
  {
    key: 'heavy' as const,
    title: t('themePage.groups.heavyTitle'),
    themes: themeList.filter(theme => theme.kind === 'heavy'),
  },
  {
    key: 'tech' as const,
    title: t('themePage.groups.techTitle'),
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

function pickTheme(name: ThemeName) {
  themeStore.setTheme(name)
  uni.showToast({
    icon: 'none',
    title: t('themePage.switchedToast', { name: getThemeLabel(name) }),
  })
}

function pickLocale(code: AppLocale) {
  if (currentLocale.value === code)
    return
  localeStore.setLocale(code)
  uni.showToast({
    icon: 'none',
    title: code === 'en-US' ? t('common.switchedToEn') : t('common.switchedToZh'),
  })
}
</script>

<template>
  <JnDrawer
    v-model="visible"
    position="bottom"
    height="78vh"
    mask-style="blur"
    :title="copy.settings.title"
  >
    <view class="gj-theme-drawer">
      <!-- 语言切换栏 -->
      <view class="gj-pref-row">
        <view class="gj-pref-label">
          <view class="i-carbon-translate h-[28rpx] w-[28rpx]" />
          <text>{{ t('common.language') }}</text>
        </view>
        <view class="gj-locale-switch">
          <view
            v-for="item in localeStore.supportedLocales"
            :key="item.code"
            class="gj-locale-chip"
            :class="{ 'is-active': currentLocale === item.code }"
            @click="pickLocale(item.code)"
          >
            <text>{{ item.label }}</text>
          </view>
        </view>
      </view>

      <!-- 当前皮肤概览 -->
      <view class="gj-current-bar">
        <view class="min-w-0 flex-1">
          <text class="gj-current-label">
            {{ t('themePage.currentLabel') }}
          </text>
          <text class="gj-current-name">
            {{ getThemeLabel(currentTheme) }}
          </text>
        </view>
        <view class="gj-swatch-dots">
          <view class="gj-swatch-dot gj-swatch-dot--primary" />
          <view class="gj-swatch-dot gj-swatch-dot--secondary" />
          <view class="gj-swatch-dot gj-swatch-dot--accent" />
        </view>
      </view>

      <!-- 风格筛选胶囊 -->
      <scroll-view scroll-x class="gj-tab-scroll" :show-scrollbar="false">
        <view class="gj-tab-row">
          <view
            v-for="tab in filterTabs"
            :key="tab.key"
            class="gj-tab-chip"
            :class="{ 'is-active': activeFilter === tab.key }"
            @click="activeFilter = tab.key"
          >
            <text>{{ tab.label }}</text>
          </view>
        </view>
      </scroll-view>

      <!-- 分组 3 列预览网格 -->
      <view v-for="group in visibleGroups" :key="group.key" class="gj-theme-group">
        <view class="gj-theme-group__head">
          <text class="gj-theme-group__title">
            {{ group.title }}
          </text>
        </view>

        <view class="gj-theme-grid">
          <view
            v-for="theme in group.themes"
            :key="theme.name"
            class="gj-theme-tile"
            :class="[`jn-theme-${theme.name}`, { 'is-active': currentTheme === theme.name }]"
            @click="pickTheme(theme.name)"
          >
            <JnThemeImage v-if="hasBackdropImage(theme.name)" :theme="theme.name" preview />

            <view v-else class="gj-mini-preview">
              <view class="gj-mini-preview__card">
                <view class="gj-mini-preview__line" />
                <view class="gj-mini-preview__line gj-mini-preview__line--short" />
                <view class="gj-mini-preview__dots">
                  <view class="gj-mini-dot gj-mini-dot--primary" />
                  <view class="gj-mini-dot gj-mini-dot--accent" />
                </view>
              </view>
            </view>

            <view v-if="currentTheme === theme.name" class="gj-theme-tile__check">
              <view class="i-carbon-checkmark h-[22rpx] w-[22rpx]" />
            </view>

            <view class="gj-theme-tile__footer">
              <text class="gj-theme-tile__label">
                {{ getThemeLabel(theme.name) }}
              </text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.gj-theme-drawer {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  padding-bottom: calc(28rpx + env(safe-area-inset-bottom));
}

.gj-pref-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  padding: 16rpx 20rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.gj-pref-label {
  display: flex;
  align-items: center;
  gap: 10rpx;
  color: var(--jn-color-text-primary);
  font-size: 24rpx;
  font-weight: 600;
}

.gj-locale-switch {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.gj-locale-chip {
  padding: 8rpx 18rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-solid);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;

  &.is-active {
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
    border-color: var(--jn-color-primary);
  }
}

.gj-current-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  padding: 16rpx 20rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.gj-current-label {
  margin-right: 12rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;
}

.gj-current-name {
  color: var(--jn-color-text-primary);
  font-size: 26rpx;
  font-weight: 700;
}

.gj-swatch-dots {
  display: flex;
  flex-shrink: 0;
  gap: 8rpx;
  align-items: center;
}

.gj-swatch-dot {
  width: 22rpx;
  height: 22rpx;
  border: 2rpx solid var(--jn-color-border);
  border-radius: 999rpx;
}

.gj-swatch-dot--primary { background: var(--jn-color-primary); }
.gj-swatch-dot--secondary { background: var(--jn-color-secondary); }
.gj-swatch-dot--accent { background: var(--jn-color-accent); }

.gj-tab-scroll {
  width: 100%;
  white-space: nowrap;
}

.gj-tab-row {
  display: inline-flex;
  gap: 10rpx;
  padding: 2rpx 0;
}

.gj-tab-chip {
  flex-shrink: 0;
  padding: 8rpx 20rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;

  &.is-active {
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
    border-color: var(--jn-color-primary);
  }
}

.gj-theme-group {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.gj-theme-group__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12rpx;
  padding: 0 4rpx;
}

.gj-theme-group__title {
  color: var(--jn-color-text-primary);
  font-size: 26rpx;
  font-weight: 700;
  flex-shrink: 0;
}

.gj-theme-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14rpx;
}

.gj-theme-tile {
  position: relative;
  height: 196rpx;
  overflow: hidden;
  background-color: var(--jn-color-page-bg);
  background-image: var(--jn-surface-image, none);
  background-position: center;
  background-size: cover;
  border: 3rpx solid var(--jn-color-border);
  border-radius: 18rpx;
  transition: transform 150ms ease, border-color 180ms ease;

  &.is-active {
    border-color: var(--jn-color-primary);
  }

  &:active {
    transform: scale(0.97);
  }
}

.gj-mini-preview {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 138rpx;
  padding: 16rpx;
  box-sizing: border-box;
}

.gj-mini-preview__card {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  width: 100%;
  padding: 14rpx;
  background: var(--jn-color-surface-solid);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 12rpx;
}

.gj-mini-preview__line {
  width: 78%;
  height: 8rpx;
  background: var(--jn-color-text-primary);
  border-radius: 999rpx;
  opacity: 0.75;
}

.gj-mini-preview__line--short {
  width: 48%;
  height: 7rpx;
  background: var(--jn-color-text-tertiary);
  opacity: 0.65;
}

.gj-mini-preview__dots {
  display: flex;
  gap: 6rpx;
  margin-top: 2rpx;
}

.gj-mini-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 999rpx;
}

.gj-mini-dot--primary { background: var(--jn-color-primary); }
.gj-mini-dot--accent { background: var(--jn-color-accent); }

.gj-theme-tile__check {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34rpx;
  height: 34rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.gj-theme-tile__footer {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 2;
  padding: 10rpx 10rpx;
  background: var(--jn-color-surface-solid);
  border-top: 1rpx solid var(--jn-color-divider);
  opacity: 0.94;
}

.gj-theme-tile__label {
  display: block;
  overflow: hidden;
  font-size: 20rpx;
  font-weight: 700;
  color: var(--jn-color-text-primary);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
