<script setup lang="ts">
import type { CookedRecord, LocalizedRecipe } from './types'
import { useI18n } from 'vue-i18n'
import CookingTimerWidget from './components/CookingTimerWidget.vue'
import RecipeCard from './components/RecipeCard.vue'
import { filterRecipes, getAllRecipes } from './utils/catalog'
import {
  getCookedRecords,
  getFavoriteIds,
  toggleFavoriteRecipe,
} from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const activeTab = ref<'favorites' | 'cooked'>('favorites')
const favoriteIds = ref<string[]>([])
const cookedRecords = ref<CookedRecord[]>([])

const allRecipes = computed(() => getAllRecipes(currentLocale.value))
const favoriteSet = computed(() => new Set(favoriteIds.value))
const cookedCountMap = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {}
  for (const item of cookedRecords.value)
    map[item.recipeId] = item.count
  return map
})

const favoriteRecipes = computed(() => {
  return filterRecipes(allRecipes.value, { onlyIds: favoriteIds.value })
})

const cookedRecipes = computed<LocalizedRecipe[]>(() => {
  const map = new Map(allRecipes.value.map(item => [item.id, item]))
  return cookedRecords.value
    .map(rec => map.get(rec.recipeId))
    .filter((item): item is LocalizedRecipe => Boolean(item))
})

const totalCookedTimes = computed(() => cookedRecords.value.reduce((sum, item) => sum + item.count, 0))

function syncState() {
  favoriteIds.value = getFavoriteIds()
  cookedRecords.value = getCookedRecords()
}

function openRecipe(recipe: LocalizedRecipe) {
  uni.navigateTo({
    url: `/subpackages/howtocook/detail?id=${encodeURIComponent(recipe.id)}` as '/subpackages/howtocook/detail',
  })
}

function handleToggleFavorite(recipe: LocalizedRecipe) {
  const { favorited, ids } = toggleFavoriteRecipe(recipe.id)
  favoriteIds.value = ids
  uni.showToast({
    icon: 'none',
    title: favorited ? t('howtocook.detail.addedFavorite') : t('howtocook.detail.removedFavorite'),
  })
}

function goExplore() {
  uni.redirectTo({ url: '/subpackages/howtocook/index' })
}

onLoad((query) => {
  if (query?.tab === 'cooked' || query?.tab === 'favorites')
    activeTab.value = query.tab
})

onShow(() => {
  syncState()
})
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
      :title="t('howtocook.favoritesPage.title')"
      back-mode="auto"
      :is-list-page="true"
      home-path="/subpackages/howtocook/mine"
    >
      <!-- 顶部 Segmented 切换：收藏 / 做过 -->
      <view class="jn-card segment-bar">
        <view
          class="segment-item"
          :class="{ 'is-active': activeTab === 'favorites' }"
          @click="activeTab = 'favorites'"
        >
          <text>{{ t('howtocook.favoritesPage.tabFavorites') }} ({{ favoriteRecipes.length }})</text>
        </view>
        <view
          class="segment-item"
          :class="{ 'is-active': activeTab === 'cooked' }"
          @click="activeTab = 'cooked'"
        >
          <text>{{ t('howtocook.favoritesPage.tabCooked') }} ({{ cookedRecipes.length }})</text>
        </view>
      </view>

      <!-- 我的收藏 -->
      <template v-if="activeTab === 'favorites'">
        <view v-if="favoriteRecipes.length" class="flex flex-col gap-[18rpx]">
          <RecipeCard
            v-for="recipe in favoriteRecipes"
            :key="recipe.id"
            :recipe="recipe"
            :favorited="true"
            :cooked-count="cookedCountMap[recipe.id] || 0"
            @select="openRecipe"
            @toggle-favorite="handleToggleFavorite"
          />
        </view>
        <view v-else class="jn-card empty-card">
          <view class="i-carbon-bookmark jn-text-tertiary h-[56rpx] w-[56rpx]" />
          <text class="jn-text-secondary mt-[14rpx] text-center text-[24rpx]">
            {{ t('howtocook.favoritesPage.emptyFavorites') }}
          </text>
          <view class="jn-btn--primary mt-[24rpx] px-[36rpx] py-[14rpx] text-[24rpx]" @click="goExplore">
            <text>{{ t('howtocook.favoritesPage.goExplore') }}</text>
          </view>
        </view>
      </template>

      <!-- 做过足迹 -->
      <template v-else>
        <view v-if="cookedRecipes.length" class="flex flex-col gap-[18rpx]">
          <view class="cooked-banner">
            <view class="i-carbon-checkmark-filled h-[28rpx] w-[28rpx] shrink-0" />
            <text class="text-[23rpx] font-semibold">
              {{ t('howtocook.favoritesPage.cookedStatsBanner', { dishes: cookedRecipes.length, times: totalCookedTimes }) }}
            </text>
          </view>
          <RecipeCard
            v-for="recipe in cookedRecipes"
            :key="recipe.id"
            :recipe="recipe"
            :favorited="favoriteSet.has(recipe.id)"
            :cooked-count="cookedCountMap[recipe.id] || 0"
            @select="openRecipe"
            @toggle-favorite="handleToggleFavorite"
          />
        </view>
        <view v-else class="jn-card empty-card">
          <view class="i-carbon-checkmark-outline jn-text-tertiary h-[56rpx] w-[56rpx]" />
          <text class="jn-text-secondary mt-[14rpx] text-center text-[24rpx]">
            {{ t('howtocook.favoritesPage.emptyCooked') }}
          </text>
          <view class="jn-btn--primary mt-[24rpx] px-[36rpx] py-[14rpx] text-[24rpx]" @click="goExplore">
            <text>{{ t('howtocook.favoritesPage.goExplore') }}</text>
          </view>
        </view>
      </template>

      <CookingTimerWidget :bottom-offset="48" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.segment-bar {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8rpx;
  padding: 10rpx;
}

.cooked-banner {
  display: flex;
  gap: 10rpx;
  align-items: center;
  padding: 16rpx 22rpx;
  color: var(--jn-color-success);
  background: var(--jn-color-success-soft);
  border-radius: var(--jn-radius-control);
}

.segment-item {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 72rpx;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  border-radius: var(--jn-radius-control);

  &.is-active {
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
  }
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64rpx 32rpx;
}
</style>
