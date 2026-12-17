<script setup lang="ts">
import type { TourStepItem } from './components/OnboardingTour.vue'
import type { LocalizedRecipe, RecipeCategory } from './types'
import { useI18n } from 'vue-i18n'
import CookingTimerWidget from './components/CookingTimerWidget.vue'
import DietarySheet from './components/DietarySheet.vue'
import FridgeSearchSheet from './components/FridgeSearchSheet.vue'
import HowToCookTabBar from './components/HowToCookTabBar.vue'
import OnboardingTour from './components/OnboardingTour.vue'
import RecipeCard from './components/RecipeCard.vue'
import RecipeCoverImage from './components/RecipeCoverImage.vue'
import {
  DIFFICULTY_LEVELS,
  filterRecipes,
  getAllRecipes,
  getAvailableCategories,
  getMealTimeContext,
  pickSmartRandomRecipe,
} from './utils/catalog'
import { matchRecipeDietary } from './utils/dietary'
import {
  getCookedCountMap,
  getFavoriteIds,
  getShoppingList,
  hasCompletedTour,
  markTourCompleted,
  toggleFavoriteRecipe,
} from './utils/storage'

definePage({
  layout: false,
})

const PAGE_SIZE = 24

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())
const dietaryStore = useDietaryStore()
const { profile: dietaryProfile, totalRulesCount: dietaryRulesCount, isFilteringActive } = storeToRefs(dietaryStore)

const keyword = ref('')
const activeCategory = ref<RecipeCategory | 'all'>('all')
const activeDifficulty = ref<number>(0)
const visibleCount = ref(PAGE_SIZE)
const favoriteIds = ref<string[]>([])
const fridgeOpen = ref(false)
const cookedCountMap = ref<Record<string, number>>({})
const shoppingPendingCount = ref(0)
const randomDishId = ref<string>('')
const dietaryOpen = ref(false)
const tourOpen = ref(false)

function startTour() {
  keyword.value = ''
  uni.pageScrollTo({ scrollTop: 0, duration: 150 })
  setTimeout(() => {
    tourOpen.value = true
  }, 180)
}

function handleTourFinish() {
  markTourCompleted('home')
}

const tourSteps = computed<TourStepItem[]>(() => [
  {
    selector: '#tour-search-bar',
    title: t('howtocook.tour.steps.searchTitle'),
    desc: t('howtocook.tour.steps.searchDesc'),
  },
  {
    selector: '#tour-random',
    title: t('howtocook.tour.steps.randomTitle'),
    desc: t('howtocook.tour.steps.randomDesc'),
  },
  {
    selector: '#tour-bottom-dock',
    title: t('howtocook.tour.steps.toolsTitle'),
    desc: t('howtocook.tour.steps.toolsDesc'),
  },
])

const availableCategories = getAvailableCategories()
const isSearching = computed(() => keyword.value.trim().length > 0)
const allRecipes = computed(() => getAllRecipes(currentLocale.value))
const safeRecipes = computed(() => {
  if (!isFilteringActive.value)
    return allRecipes.value
  return allRecipes.value.filter(recipe => !matchRecipeDietary(recipe, dietaryProfile.value).hasConflict)
})
const filteredRecipes = computed(() => {
  return filterRecipes(safeRecipes.value, {
    keyword: keyword.value,
    category: isSearching.value ? 'all' : activeCategory.value,
    difficulty: activeDifficulty.value,
  })
})
const visibleRecipes = computed(() => filteredRecipes.value.slice(0, visibleCount.value))
const remainingCount = computed(() => Math.max(0, filteredRecipes.value.length - visibleRecipes.value.length))
const favoriteSet = computed(() => new Set(favoriteIds.value))

const randomDish = computed<LocalizedRecipe | undefined>(() => {
  const pool = safeRecipes.value
  if (!pool.length)
    return undefined
  if (randomDishId.value) {
    const matched = pool.find(item => item.id === randomDishId.value)
    if (matched)
      return matched
  }
  return pool[0]
})

function syncLocalState() {
  favoriteIds.value = getFavoriteIds()
  cookedCountMap.value = getCookedCountMap()
  shoppingPendingCount.value = getShoppingList().filter(item => !item.checked).length
}

const mealContext = ref(getMealTimeContext())
const smartModeLabel = computed(() => {
  const dayLabel = mealContext.value.isWeekend
    ? t('howtocook.smartMode.weekend')
    : t('howtocook.smartMode.weekday')
  const slotLabel = t(`howtocook.smartMode.${mealContext.value.mealSlot}`)
  return `${dayLabel} · ${slotLabel}`
})

function shuffleRandomDish() {
  mealContext.value = getMealTimeContext()
  const pool = filteredRecipes.value.length ? filteredRecipes.value : safeRecipes.value
  const picked = pickSmartRandomRecipe(pool, randomDishId.value)
  if (picked)
    randomDishId.value = picked.id
}

function selectCategory(category: RecipeCategory | 'all') {
  activeCategory.value = category
  visibleCount.value = PAGE_SIZE
}

function selectDifficulty(level: number) {
  activeDifficulty.value = activeDifficulty.value === level ? 0 : level
  visibleCount.value = PAGE_SIZE
}

function resetFilters() {
  keyword.value = ''
  activeCategory.value = 'all'
  activeDifficulty.value = 0
  visibleCount.value = PAGE_SIZE
}

function loadMore() {
  visibleCount.value += PAGE_SIZE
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

watch(keyword, () => {
  visibleCount.value = PAGE_SIZE
})

onLoad((query) => {
  syncLocalState()
  shuffleRandomDish()
  if (query?.tour === '1' || !hasCompletedTour('home')) {
    setTimeout(() => {
      startTour()
    }, 360)
  }
})

onShow(() => {
  syncLocalState()
})

onShareAppMessage(() => ({
  title: t('howtocook.share.appShareTitle'),
  path: '/subpackages/howtocook/index',
  imageUrl: randomDish.value?.imageUrl,
}))

onShareTimeline(() => ({
  title: t('howtocook.share.appShareTitle'),
  imageUrl: randomDish.value?.imageUrl,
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
      :title="t('howtocook.appName')"
      back-mode="none"
      :is-list-page="true"
    >
      <!-- 搜索栏（右侧内嵌冰箱找菜 & 忌口图标） -->
      <view id="tour-search-bar" class="jn-card search-bar">
        <view class="i-carbon-search jn-text-tertiary h-[32rpx] w-[32rpx] shrink-0" />
        <input
          v-model="keyword"
          class="search-bar__input jn-text-primary"
          :placeholder="t('howtocook.searchPlaceholder')"
          placeholder-class="jn-text-tertiary"
          confirm-type="search"
        >
        <view v-if="keyword" class="search-bar__clear" @click="keyword = ''">
          <view class="i-carbon-close jn-text-tertiary h-[26rpx] w-[26rpx]" />
        </view>
        <view class="search-bar__divider" />
        <view class="search-bar__icon-btn" @click="fridgeOpen = true">
          <view class="i-carbon-box h-[32rpx] w-[32rpx]" />
        </view>
        <view
          class="search-bar__icon-btn"
          :class="{ 'is-active': isFilteringActive }"
          @click="dietaryOpen = true"
        >
          <view class="i-carbon-filter h-[32rpx] w-[32rpx]" />
          <text v-if="dietaryRulesCount > 0" class="search-bar__badge">
            {{ dietaryRulesCount }}
          </text>
        </view>
      </view>

      <!-- 今天吃什么：紧凑单行推荐卡（点卡片看做法，点右侧换一道） -->
      <view v-if="!isSearching && randomDish" id="tour-random" class="jn-card random-card" @click="openRecipe(randomDish)">
        <view class="random-thumb">
          <RecipeCoverImage
            :src="randomDish.imageUrl"
            :category="randomDish.category"
            radius="14rpx"
            :compact="true"
          />
        </view>
        <view class="min-w-0 flex-1">
          <view class="flex items-center gap-[10rpx]">
            <text class="random-badge">
              {{ t('howtocook.randomPick') }}
            </text>
            <text class="jn-text-tertiary truncate text-[20rpx]">
              {{ smartModeLabel }}
            </text>
          </view>
          <text class="jn-text-primary mt-[8rpx] block truncate text-[30rpx] font-bold">
            {{ randomDish.displayName }}
          </text>
        </view>
        <view class="random-shuffle-btn" @click.stop="shuffleRandomDish">
          <view class="i-carbon-shuffle h-[30rpx] w-[30rpx]" />
        </view>
      </view>

      <!-- 分类横向滚动 + 轻量难度筛选 -->
      <view id="tour-filters" class="flex flex-col gap-[10rpx]">
        <scroll-view v-if="!isSearching" scroll-x class="chip-scroll" :show-scrollbar="false">
          <view class="chip-row">
            <view
              class="filter-chip"
              :class="{ 'is-active': activeCategory === 'all' }"
              @click="selectCategory('all')"
            >
              <text>{{ t('howtocook.allCategories') }}</text>
            </view>
            <view
              v-for="cat in availableCategories"
              :key="cat"
              class="filter-chip"
              :class="{ 'is-active': activeCategory === cat }"
              @click="selectCategory(cat)"
            >
              <text>{{ t(`howtocook.categories.${cat}`) }}</text>
            </view>
          </view>
        </scroll-view>

        <view class="flex items-center justify-between gap-[12rpx]">
          <view class="flex flex-wrap items-center gap-[8rpx]">
            <view
              v-for="level in DIFFICULTY_LEVELS"
              :key="level"
              class="star-chip"
              :class="{ 'is-active': activeDifficulty === level }"
              @click="selectDifficulty(level)"
            >
              <text>{{ t('howtocook.starLevel', { star: level }) }}</text>
            </view>
          </view>
          <text class="jn-text-tertiary shrink-0 text-[21rpx]">
            {{ t('howtocook.filterResult', { count: filteredRecipes.length }) }}
          </text>
        </view>
      </view>

      <!-- 菜谱列表 -->
      <view v-if="visibleRecipes.length" class="flex flex-col gap-[18rpx]">
        <RecipeCard
          v-for="recipe in visibleRecipes"
          :key="recipe.id"
          :recipe="recipe"
          :favorited="favoriteSet.has(recipe.id)"
          :cooked-count="cookedCountMap[recipe.id] || 0"
          @select="openRecipe"
          @toggle-favorite="handleToggleFavorite"
        />

        <view
          v-if="remainingCount > 0"
          class="jn-btn--secondary load-more-btn"
          @click="loadMore"
        >
          <text>{{ t('howtocook.loadMore', { count: remainingCount }) }}</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-else class="jn-card empty-card">
        <view class="i-carbon-search jn-text-tertiary h-[56rpx] w-[56rpx]" />
        <text class="jn-text-secondary mt-[14rpx] text-center text-[24rpx]">
          {{ t('howtocook.emptySearch') }}
        </text>
        <view class="jn-btn--primary mt-[24rpx] px-[36rpx] py-[14rpx] text-[24rpx]" @click="resetFilters">
          <text>{{ t('howtocook.clearFilter') }}</text>
        </view>
      </view>

      <view id="tour-bottom-dock" class="tour-bottom-anchor" />
      <OnboardingTour v-model="tourOpen" :steps="tourSteps" @finish="handleTourFinish" />
      <DietarySheet v-model="dietaryOpen" />
      <FridgeSearchSheet v-model="fridgeOpen" :recipes="safeRecipes" @select="openRecipe" />
      <CookingTimerWidget :bottom-offset="132" />
      <HowToCookTabBar active="recipes" :badge-count="shoppingPendingCount" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.search-bar {
  display: flex;
  gap: 12rpx;
  align-items: center;
  height: 82rpx;
  padding: 0 16rpx 0 22rpx;
}

.search-bar__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  font-size: 26rpx;
}

.search-bar__clear {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 42rpx;
  height: 42rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.search-bar__divider {
  width: 1rpx;
  height: 32rpx;
  flex-shrink: 0;
  background: var(--jn-color-divider);
}

.search-bar__icon-btn {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 58rpx;
  height: 58rpx;
  color: var(--jn-color-text-secondary);
  border-radius: 999rpx;

  &.is-active {
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
  }
}

.search-bar__badge {
  position: absolute;
  top: 0;
  right: -4rpx;
  min-width: 26rpx;
  height: 26rpx;
  padding: 0 6rpx;
  font-size: 18rpx;
  font-weight: 700;
  line-height: 26rpx;
  color: var(--jn-color-text-inverse);
  text-align: center;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.random-card {
  display: flex;
  gap: 18rpx;
  align-items: center;
  padding: 18rpx 20rpx;
}

.random-thumb {
  flex-shrink: 0;
  width: 92rpx;
  height: 92rpx;
}

.random-badge {
  flex-shrink: 0;
  padding: 3rpx 12rpx;
  font-size: 19rpx;
  font-weight: 700;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.random-shuffle-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 68rpx;
  height: 68rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;

  &:active {
    opacity: 0.8;
  }
}

.chip-scroll {
  width: 100%;
  white-space: nowrap;
}

.chip-row {
  display: inline-flex;
  gap: 10rpx;
  padding: 2rpx 0;
}

.filter-chip {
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

.star-chip {
  padding: 6rpx 14rpx;
  font-size: 21rpx;
  font-weight: 500;
  color: var(--jn-color-text-tertiary);
  border-radius: 999rpx;

  &.is-active {
    font-weight: 600;
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
  }
}

.load-more-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 82rpx;
  font-size: 26rpx;
  font-weight: 600;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64rpx 32rpx;
}

.tour-bottom-anchor {
  position: fixed;
  right: 8rpx;
  bottom: 8rpx;
  left: 8rpx;
  z-index: -1;
  height: 108rpx;
  pointer-events: none;
}
</style>
