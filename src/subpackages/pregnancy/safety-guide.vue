<script setup lang="ts">
import type { SafetyCategory, SafetyLevel } from './utils/safety-guide'
import { useI18n } from 'vue-i18n'
import { filterSafetyItems, SAFETY_CATEGORIES, SAFETY_GUIDE_ITEMS, SAFETY_LEVELS } from './utils/safety-guide'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const query = ref('')
const activeCategory = ref<'all' | SafetyCategory>('all')
const activeLevel = ref<'all' | SafetyLevel>('all')

const filtered = computed(() => filterSafetyItems(SAFETY_GUIDE_ITEMS, {
  query: query.value,
  category: activeCategory.value,
  level: activeLevel.value,
  locale: currentLocale.value,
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
      :title="t('pregnancy.safety.title')"
      back-mode="auto"
      home-path="/subpackages/pregnancy/index"
    >
      <!-- 搜索与筛选 -->
      <view class="jn-card filter-card">
        <view class="search-box">
          <view class="i-carbon-search jn-text-tertiary h-[30rpx] w-[30rpx] shrink-0" />
          <input
            v-model="query"
            class="search-input"
            :placeholder="t('pregnancy.safety.searchPlaceholder')"
            placeholder-class="jn-text-tertiary"
          >
          <view
            v-if="query"
            class="i-carbon-close jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0"
            @click="query = ''"
          />
        </view>

        <view class="chip-row mt-[16rpx]">
          <text class="chip" :class="{ 'chip--on': activeCategory === 'all' }" @click="activeCategory = 'all'">
            {{ t('pregnancy.safety.allTab') }}
          </text>
          <text
            v-for="cat in SAFETY_CATEGORIES"
            :key="cat"
            class="chip"
            :class="{ 'chip--on': activeCategory === cat }"
            @click="activeCategory = cat"
          >
            {{ t(`pregnancy.safety.categories.${cat}`) }}
          </text>
        </view>

        <view class="chip-row mt-[12rpx]">
          <text class="chip chip--sm" :class="{ 'chip--on': activeLevel === 'all' }" @click="activeLevel = 'all'">
            {{ t('pregnancy.safety.allTab') }}
          </text>
          <text
            v-for="lvl in SAFETY_LEVELS"
            :key="lvl"
            class="level-chip"
            :class="[`level-chip--${lvl}`, { 'is-active': activeLevel === lvl }]"
            @click="activeLevel = lvl"
          >
            {{ t(`pregnancy.safety.levels.${lvl}`) }}
          </text>
        </view>
      </view>

      <!-- 结果列表 -->
      <view v-if="!filtered.length" class="jn-card empty-card">
        <text class="jn-text-secondary text-[24rpx]">
          {{ t('pregnancy.safety.empty') }}
        </text>
      </view>

      <view v-for="item in filtered" :key="item.id" class="jn-card item-card">
        <view class="flex items-start justify-between gap-[12rpx]">
          <view class="min-w-0 flex-1">
            <text class="jn-text-primary block text-[27rpx] font-bold">
              {{ item.name }}
            </text>
            <text class="jn-text-tertiary mt-[4rpx] block text-[21rpx]">
              {{ t(`pregnancy.safety.categories.${item.category}`) }}
            </text>
          </view>
          <text class="level-badge" :class="`level-badge--${item.level}`">
            {{ t(`pregnancy.safety.levels.${item.level}`) }}
          </text>
        </view>
        <text class="jn-text-secondary mt-[10rpx] block text-[24rpx] leading-[1.6]">
          {{ item.reason }}
        </text>
      </view>

      <text class="jn-text-tertiary px-[8rpx] pb-[40rpx] text-[21rpx] leading-[1.6]">
        {{ t('pregnancy.safety.disclaimer') }}
      </text>
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.filter-card {
  padding: 22rpx 24rpx;
}

.search-box {
  display: flex;
  gap: 12rpx;
  align-items: center;
  height: 74rpx;
  padding: 0 20rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.search-input {
  flex: 1;
  min-width: 0;
  font-size: 25rpx;
  color: var(--jn-color-text-primary);
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.chip {
  padding: 8rpx 20rpx;
  font-size: 22rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.chip--sm {
  padding: 6rpx 16rpx;
  font-size: 21rpx;
}

.chip--on {
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.level-chip {
  padding: 6rpx 16rpx;
  font-size: 21rpx;
  font-weight: 600;
  border: 2rpx solid transparent;
  border-radius: 999rpx;
}

.level-chip--safe,
.level-badge--safe {
  color: var(--jn-color-success);
  background: var(--jn-color-success-soft);
}

.level-chip--moderate,
.level-badge--moderate {
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}

.level-chip--caution,
.level-badge--caution {
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
}

.level-chip--avoid,
.level-badge--avoid {
  color: var(--jn-color-danger);
  background: var(--jn-color-danger-soft);
}

.level-chip.is-active {
  border-color: currentColor;
}

.empty-card {
  padding: 56rpx 24rpx;
  text-align: center;
}

.item-card {
  padding: 24rpx 26rpx;
}

.level-badge {
  flex-shrink: 0;
  padding: 6rpx 16rpx;
  font-size: 21rpx;
  font-weight: 700;
  border-radius: 999rpx;
}
</style>
