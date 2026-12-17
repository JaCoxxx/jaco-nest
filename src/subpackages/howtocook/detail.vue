<script setup lang="ts">
import type { TourStepItem } from './components/OnboardingTour.vue'
import type { StepDurationMatch } from './types'
import { useI18n } from 'vue-i18n'
import CookingFocusOverlay from './components/CookingFocusOverlay.vue'
import CookingTimerWidget from './components/CookingTimerWidget.vue'
import DietarySheet from './components/DietarySheet.vue'
import InlineRichText from './components/InlineRichText.vue'
import MarkdownBlocks from './components/MarkdownBlocks.vue'
import OnboardingTour from './components/OnboardingTour.vue'
import RecipeCoverImage from './components/RecipeCoverImage.vue'
import ShareSheet from './components/ShareSheet.vue'
import { getRecipeById } from './utils/catalog'
import { matchRecipeDietary } from './utils/dietary'
import { stripInlineLinks } from './utils/richtext'
import { buildAppSharePayload, buildRecipeSharePayload } from './utils/share'
import {
  addShoppingItems,
  decrementRecipeCooked,
  getCheckedSteps,
  getCookedRecord,
  getShoppingList,
  hasCompletedTour,
  isFavoriteRecipe,
  markRecipeCooked,
  markTourCompleted,
  resetRecipeSteps,
  toggleFavoriteRecipe,
  toggleRecipeStep,
} from './utils/storage'
import { extractStepDurations, formatTimerClock } from './utils/timer'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale, isEnglish } = storeToRefs(useLocaleStore())
const timerStore = useCookingTimerStore()
const { profile: dietaryProfile } = storeToRefs(useDietaryStore())

const recipeId = ref('')
const favorited = ref(false)
const cookedCount = ref(0)
const checkedSteps = ref<number[]>([])
const focusModeOpen = ref(false)
const shoppingNameSet = ref<Set<string>>(new Set())
const safeBottom = ref(0)
const shareOpen = ref(false)
const dietaryOpen = ref(false)
const tourOpen = ref(false)

const recipe = computed(() => getRecipeById(recipeId.value, currentLocale.value))

function startDetailTour() {
  if (!recipe.value)
    return
  tourOpen.value = true
}

function handleDetailTourFinish() {
  markTourCompleted('detail')
}

const detailTourSteps = computed<TourStepItem[]>(() => {
  const steps: TourStepItem[] = []
  if (recipe.value?.displayIngredients.length) {
    steps.push({
      selector: '#tour-detail-ingredients',
      title: t('howtocook.tour.detailSteps.ingredientsTitle'),
      desc: t('howtocook.tour.detailSteps.ingredientsDesc'),
    })
  }
  if (recipe.value?.displaySteps.length) {
    steps.push({
      selector: '#tour-detail-steps',
      title: t('howtocook.tour.detailSteps.stepsTitle'),
      desc: t('howtocook.tour.detailSteps.stepsDesc'),
    })
  }
  steps.push({
    selector: '#tour-detail-bottom',
    title: t('howtocook.tour.detailSteps.bottomTitle'),
    desc: t('howtocook.tour.detailSteps.bottomDesc'),
  })
  return steps
})

const dietaryConflict = computed(() => {
  if (!recipe.value)
    return null
  const result = matchRecipeDietary(recipe.value, dietaryProfile.value)
  return result.hasConflict ? result : null
})
const dietaryConflictLabels = computed(() => {
  if (!dietaryConflict.value)
    return ''
  const labels = [
    ...dietaryConflict.value.allergenIds.map(id => t(`howtocook.dietary.allergens.${id}`)),
    ...dietaryConflict.value.dislikeIds.map(id => t(`howtocook.dietary.dislikes.${id}`)),
    ...dietaryConflict.value.customMatches,
  ]
  return labels.join(' / ')
})
const sharePayload = computed(() => {
  if (!recipe.value)
    return buildAppSharePayload(t('howtocook.share.appShareTitle'), t('howtocook.appSubtitle'))
  return buildRecipeSharePayload(
    recipe.value,
    isEnglish.value,
    (name, stars) => t('howtocook.share.recipeShareTitle', { name, stars }),
  )
})
const checkedStepSet = computed(() => new Set(checkedSteps.value))
const stepDurationsMap = computed<StepDurationMatch[][]>(() => {
  if (!recipe.value)
    return []
  return recipe.value.displaySteps.map(step => extractStepDurations(step, isEnglish.value))
})

const starsText = computed(() => {
  const level = Math.max(1, Math.min(5, recipe.value?.difficulty || 1))
  return `${'★'.repeat(level)}${'☆'.repeat(5 - level)}`
})

function syncRecipeState() {
  if (!recipeId.value)
    return
  favorited.value = isFavoriteRecipe(recipeId.value)
  cookedCount.value = getCookedRecord(recipeId.value)?.count || 0
  checkedSteps.value = getCheckedSteps(recipeId.value)
  shoppingNameSet.value = new Set(getShoppingList().map(item => item.name.trim().toLowerCase()))
}

function handleMarkCooked() {
  if (!recipe.value)
    return
  const { record } = markRecipeCooked(recipe.value.id)
  cookedCount.value = record.count
  uni.showToast({
    icon: 'none',
    title: t('howtocook.detail.markedCookedToast', { count: record.count }),
  })
}

function handleUndoCooked() {
  if (!recipe.value || cookedCount.value <= 0)
    return
  const { count } = decrementRecipeCooked(recipe.value.id)
  cookedCount.value = count
  uni.showToast({
    icon: 'none',
    title: t('howtocook.detail.undoneCookedToast'),
  })
}

function handleToggleFavorite() {
  if (!recipe.value)
    return
  const result = toggleFavoriteRecipe(recipe.value.id)
  favorited.value = result.favorited
  uni.showToast({
    icon: 'none',
    title: result.favorited ? t('howtocook.detail.addedFavorite') : t('howtocook.detail.removedFavorite'),
  })
}

function addSingleIngredient(name: string) {
  if (!recipe.value)
    return
  const cleanName = stripInlineLinks(name)
  const { addedCount } = addShoppingItems([cleanName], {
    recipeId: recipe.value.id,
    recipeName: recipe.value.displayName,
  })
  syncRecipeState()
  if (addedCount > 0) {
    uni.showToast({
      icon: 'none',
      title: t('howtocook.detail.addedToShopping', { count: addedCount }),
    })
  }
}

function addAllIngredients() {
  if (!recipe.value || !recipe.value.displayIngredients.length)
    return
  const { addedCount } = addShoppingItems(
    recipe.value.displayIngredients.map(item => stripInlineLinks(item)),
    {
      recipeId: recipe.value.id,
      recipeName: recipe.value.displayName,
    },
  )
  syncRecipeState()
  uni.showToast({
    icon: 'none',
    title: t('howtocook.detail.addedToShopping', { count: addedCount }),
  })
}

function copyIngredients() {
  if (!recipe.value)
    return
  const lines = [
    recipe.value.displayName,
    ...recipe.value.displayIngredients.map(item => `- ${stripInlineLinks(item)}`),
  ]
  uni.setClipboardData({
    data: lines.join('\n'),
    success: () => {
      uni.showToast({ icon: 'none', title: t('common.copied') })
    },
  })
}

function handleToggleStep(index: number) {
  if (!recipe.value)
    return
  checkedSteps.value = toggleRecipeStep(recipe.value.id, index)
}

function handleResetSteps() {
  if (!recipe.value)
    return
  checkedSteps.value = resetRecipeSteps(recipe.value.id)
}

function startStepTimer(stepIndex: number, match: StepDurationMatch) {
  if (!recipe.value)
    return
  const label = `${recipe.value.displayName} · ${t('howtocook.timer.stepLabel', { step: stepIndex + 1 })}`
  timerStore.startTimer({
    label,
    seconds: match.seconds,
    recipeId: recipe.value.id,
  })
  uni.showToast({
    icon: 'none',
    title: t('howtocook.timer.startedToast', { label, duration: formatTimerClock(match.seconds) }),
  })
}

function previewRecipeImage(currentUrl?: string) {
  if (!recipe.value?.imageUrls.length)
    return
  uni.previewImage({
    current: currentUrl || recipe.value.imageUrls[0],
    urls: recipe.value.imageUrls,
  })
}

function backToList() {
  uni.redirectTo({ url: '/subpackages/howtocook/index' })
}

onLoad((query) => {
  const rawId = typeof query?.id === 'string' ? query.id : ''
  recipeId.value = decodeURIComponent(rawId)
  syncRecipeState()
  if (recipe.value && !hasCompletedTour('detail')) {
    setTimeout(() => {
      startDetailTour()
    }, 420)
  }
})

onShow(() => {
  syncRecipeState()
})

onMounted(() => {
  try {
    safeBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
})

onShareAppMessage(() => ({
  title: sharePayload.value.title,
  path: sharePayload.value.path,
  imageUrl: sharePayload.value.imageUrl,
}))

onShareTimeline(() => ({
  title: sharePayload.value.title,
  query: sharePayload.value.query,
  imageUrl: sharePayload.value.imageUrl,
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
      :title="recipe ? recipe.displayName : t('howtocook.detail.title')"
      back-mode="auto"
      home-path="/subpackages/howtocook/index"
    >
      <template v-if="recipe">
        <!-- 过敏原 / 忌口警示卡片 -->
        <view
          v-if="dietaryConflict"
          class="dietary-alert"
          :class="{ 'is-allergen': dietaryConflict.hasAllergen }"
          @click="dietaryOpen = true"
        >
          <view class="i-carbon-warning-alt mt-[4rpx] h-[34rpx] w-[34rpx] shrink-0" />
          <view class="min-w-0 flex-1">
            <text class="block text-[26rpx] font-bold">
              {{
                dietaryConflict.hasAllergen
                  ? t('howtocook.dietary.allergenWarningTitle')
                  : t('howtocook.dietary.dislikeWarningTitle')
              }}
            </text>
            <text class="mt-[6rpx] block text-[23rpx] leading-[1.5]">
              {{ t('howtocook.dietary.warningDesc', { items: dietaryConflictLabels }) }}
            </text>
          </view>
          <view class="i-carbon-chevron-right h-[28rpx] w-[28rpx] shrink-0 self-center" />
        </view>

        <!-- 封面成品图 -->
        <view
          v-if="recipe.imageUrl"
          class="jn-card detail-cover-card"
          @click="previewRecipeImage(recipe.imageUrl)"
        >
          <view class="detail-cover-box">
            <RecipeCoverImage
              :src="recipe.imageUrl"
              :category="recipe.category"
              radius="24rpx"
            />
            <view class="detail-cover-badge">
              <view class="i-carbon-zoom-in h-[24rpx] w-[24rpx]" />
              <text>{{ t('howtocook.detail.previewHint') }}</text>
            </view>
          </view>
        </view>

        <!-- 头部概览卡片 -->
        <view class="jn-card detail-section">
          <view class="flex flex-wrap items-center gap-[12rpx]">
            <text class="meta-badge">
              {{ t(`howtocook.categories.${recipe.category}`) }}
            </text>
            <text class="meta-stars">
              {{ starsText }}
            </text>
            <text v-if="cookedCount > 0" class="meta-badge meta-badge--cooked">
              {{ t('howtocook.detail.cookedBadge', { count: cookedCount }) }}
            </text>
            <text class="jn-text-tertiary text-[22rpx]">
              {{ t(`howtocook.difficultyLabels.${Math.max(1, Math.min(5, recipe.difficulty || 1))}`) }}
            </text>
          </view>

          <view v-if="recipe.displaySummary" class="jn-text-secondary mt-[14rpx] block text-[26rpx] leading-[1.6]">
            <InlineRichText :text="recipe.displaySummary" />
          </view>

          <view v-if="isEnglish && !recipe.hasEnglishTranslation" class="fallback-notice mt-[16rpx]">
            <text class="jn-text-secondary text-[22rpx] leading-[1.5]">
              {{ t('howtocook.detail.bilingualFallback') }}
            </text>
          </view>
        </view>

        <!-- 必备原料与工具 -->
        <view v-if="recipe.displayIngredients.length" id="tour-detail-ingredients" class="jn-card detail-section">
          <view class="section-head">
            <text class="jn-text-primary text-[30rpx] font-bold">
              {{ t('howtocook.detail.ingredients') }}
            </text>
            <view class="flex items-center gap-[18rpx]">
              <text class="jn-text-secondary text-[22rpx]" @click="copyIngredients">
                {{ t('howtocook.detail.copyIngredients') }}
              </text>
              <text class="jn-primary text-[24rpx] font-semibold" @click="addAllIngredients">
                {{ t('howtocook.detail.addAllToShopping') }}
              </text>
            </view>
          </view>

          <view class="mt-[16rpx] flex flex-col gap-[12rpx]">
            <view
              v-for="(item, index) in recipe.displayIngredients"
              :key="`ing-${index}`"
              class="ingredient-row"
            >
              <view class="jn-text-primary min-w-0 flex-1 text-[26rpx] leading-[1.5]">
                <InlineRichText :text="item" />
              </view>
              <view
                class="ingredient-add-btn"
                :class="{ 'is-added': shoppingNameSet.has(stripInlineLinks(item).trim().toLowerCase()) }"
                @click="addSingleIngredient(item)"
              >
                <text>
                  {{ shoppingNameSet.has(stripInlineLinks(item).trim().toLowerCase()) ? t('howtocook.detail.inShopping') : t('howtocook.detail.addToShopping') }}
                </text>
              </view>
            </view>
          </view>
        </view>

        <!-- 用量参考（计算公式） -->
        <view v-if="recipe.displayCalculations.length" class="jn-card detail-section">
          <text class="jn-text-primary block text-[30rpx] font-bold">
            {{ t('howtocook.detail.calculation') }}
          </text>
          <view class="mt-[14rpx]">
            <MarkdownBlocks :lines="recipe.displayCalculations" />
          </view>
        </view>

        <!-- 操作步骤（支持边做边勾选进度） -->
        <view v-if="recipe.displaySteps.length" id="tour-detail-steps" class="jn-card detail-section">
          <view class="section-head">
            <text class="jn-text-primary text-[30rpx] font-bold">
              {{ t('howtocook.detail.steps') }}
            </text>
            <view class="flex items-center gap-[16rpx]">
              <view class="focus-entry-chip" @click="focusModeOpen = true">
                <view class="i-carbon-maximize h-[24rpx] w-[24rpx]" />
                <text>{{ t('howtocook.focusMode.entryBtn') }}</text>
              </view>
              <text class="jn-text-tertiary text-[22rpx]">
                {{ t('howtocook.detail.stepProgress', { done: checkedSteps.length, total: recipe.displaySteps.length }) }}
              </text>
              <text
                v-if="checkedSteps.length"
                class="jn-primary text-[22rpx] font-semibold"
                @click="handleResetSteps"
              >
                {{ t('howtocook.detail.resetSteps') }}
              </text>
            </view>
          </view>

          <view class="mt-[18rpx] flex flex-col gap-[16rpx]">
            <view
              v-for="(step, index) in recipe.displaySteps"
              :key="`step-${index}`"
              class="step-item"
              :class="{ 'is-done': checkedStepSet.has(index) }"
              @click="handleToggleStep(index)"
            >
              <view class="step-index">
                <view v-if="checkedStepSet.has(index)" class="i-carbon-checkmark h-[26rpx] w-[26rpx]" />
                <text v-else>
                  {{ index + 1 }}
                </text>
              </view>
              <view class="min-w-0 flex-1">
                <view class="step-text block">
                  <InlineRichText :text="step" />
                </view>
                <view v-if="stepDurationsMap[index]?.length" class="mt-[12rpx] flex flex-wrap gap-[10rpx]">
                  <view
                    v-for="(dur, dIndex) in stepDurationsMap[index]"
                    :key="`dur-${index}-${dIndex}`"
                    class="step-timer-chip"
                    @click.stop="startStepTimer(index, dur)"
                  >
                    <view class="i-carbon-timer h-[24rpx] w-[24rpx]" />
                    <text>{{ t('howtocook.detail.startStepTimer', { duration: dur.label }) }}</text>
                  </view>
                </view>
              </view>
            </view>
          </view>
          <!-- 做过打卡区 -->
          <view class="mt-[22rpx] flex items-center gap-[14rpx]">
            <view class="cooked-action-btn" :class="{ 'is-cooked': cookedCount > 0 }" @click="handleMarkCooked">
              <view class="i-carbon-checkmark-filled h-[30rpx] w-[30rpx]" />
              <text>
                {{
                  cookedCount > 0
                    ? t('howtocook.detail.markCookedAgainBtn', { count: cookedCount })
                    : t('howtocook.detail.markCookedBtn')
                }}
              </text>
            </view>
            <view v-if="cookedCount > 0" class="cooked-undo-btn" @click="handleUndoCooked">
              <text>{{ t('howtocook.detail.undoCooked') }}</text>
            </view>
          </view>
        </view>

        <!-- 多图图集 -->
        <view v-if="recipe.imageUrls.length > 1" class="jn-card detail-section">
          <view class="section-head">
            <text class="jn-text-primary text-[30rpx] font-bold">
              {{ t('howtocook.detail.galleryTitle') }}
            </text>
            <text class="jn-text-tertiary text-[22rpx]">
              {{ t('howtocook.detail.previewHint') }}
            </text>
          </view>
          <scroll-view scroll-x class="gallery-scroll mt-[16rpx]" :show-scrollbar="false">
            <view class="gallery-row">
              <view
                v-for="(imgUrl, idx) in recipe.imageUrls"
                :key="`gallery-${idx}`"
                class="gallery-thumb"
                @click="previewRecipeImage(imgUrl)"
              >
                <RecipeCoverImage
                  :src="imgUrl"
                  :category="recipe.category"
                  radius="16rpx"
                  :compact="true"
                />
              </view>
            </view>
          </scroll-view>
        </view>

        <!-- 附加内容 -->
        <view v-if="recipe.displayTips.length" class="jn-card detail-section">
          <text class="jn-text-primary block text-[30rpx] font-bold">
            {{ t('howtocook.detail.tips') }}
          </text>
          <view class="mt-[14rpx]">
            <MarkdownBlocks :lines="recipe.displayTips" />
          </view>
        </view>

        <text class="jn-text-tertiary block py-[8rpx] text-center text-[20rpx]">
          {{ t('howtocook.detail.sourceNotice') }}
        </text>

        <!-- 底部固定操作栏 -->
        <OnboardingTour v-model="tourOpen" :steps="detailTourSteps" @finish="handleDetailTourFinish" />
        <DietarySheet v-model="dietaryOpen" />
        <ShareSheet v-model="shareOpen" :payload="sharePayload" />
        <CookingTimerWidget :bottom-offset="144" />
        <view class="bottom-bar-spacer" :style="{ paddingBottom: `${safeBottom}px` }" />
        <view id="tour-detail-bottom" class="bottom-bar jn-bg-solid jn-border" :style="{ paddingBottom: `${safeBottom}px` }">
          <view class="bottom-bar__inner">
            <view class="jn-btn--secondary bottom-icon-btn" @click="shareOpen = true">
              <view class="i-carbon-share h-[32rpx] w-[32rpx]" />
            </view>
            <view class="jn-btn--secondary bottom-btn" @click="handleToggleFavorite">
              <view :class="favorited ? 'i-carbon-bookmark-filled' : 'i-carbon-bookmark'" class="h-[30rpx] w-[30rpx]" />
              <text>{{ favorited ? t('howtocook.detail.favorited') : t('howtocook.detail.favorite') }}</text>
            </view>
            <view class="jn-btn--primary bottom-btn" @click="addAllIngredients">
              <view class="i-carbon-shopping-cart h-[30rpx] w-[30rpx]" />
              <text>{{ t('howtocook.detail.addAllToShopping') }}</text>
            </view>
          </view>
        </view>
        <CookingFocusOverlay
          v-model="focusModeOpen"
          :recipe-name="recipe.displayName"
          :steps="recipe.displaySteps"
          :step-durations="stepDurationsMap"
          @start-timer="startStepTimer"
          @finish="handleMarkCooked"
        />
      </template>

      <view v-else class="jn-card empty-card">
        <text class="jn-text-secondary text-[28rpx]">
          {{ t('howtocook.detail.notFound') }}
        </text>
        <view class="jn-btn--primary mt-[24rpx] px-[36rpx] py-[16rpx] text-[26rpx]" @click="backToList">
          <text>{{ t('howtocook.detail.backToList') }}</text>
        </view>
      </view>
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.detail-section {
  padding: 26rpx;
}

.focus-entry-chip {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  padding: 6rpx 16rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.dietary-alert {
  display: flex;
  gap: 14rpx;
  align-items: flex-start;
  padding: 22rpx 24rpx;
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
  border: 1rpx solid var(--jn-color-warning);
  border-radius: var(--jn-radius-card);

  &.is-allergen {
    color: var(--jn-color-danger);
    background: var(--jn-color-danger-soft);
    border-color: var(--jn-color-danger);
  }
}

.detail-cover-card {
  padding: 16rpx;
}

.detail-cover-box {
  position: relative;
  width: 100%;
  height: 380rpx;
  overflow: hidden;
  border-radius: 24rpx;
}

.detail-cover-badge {
  position: absolute;
  right: 16rpx;
  bottom: 16rpx;
  display: flex;
  gap: 8rpx;
  align-items: center;
  padding: 10rpx 18rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-solid);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;
  box-shadow: var(--jn-shadow-card);
  opacity: 0.94;
}

.gallery-scroll {
  width: 100%;
  white-space: nowrap;
}

.gallery-row {
  display: inline-flex;
  gap: 14rpx;
}

.gallery-thumb {
  flex-shrink: 0;
  width: 210rpx;
  height: 156rpx;
}

.step-timer-chip {
  display: inline-flex;
  gap: 6rpx;
  align-items: center;
  padding: 8rpx 18rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;

  &:active {
    opacity: 0.8;
  }
}

.section-head {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
}

.meta-badge {
  padding: 6rpx 16rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.meta-badge--cooked {
  color: var(--jn-color-success);
  background: var(--jn-color-success-soft);
}

.cooked-action-btn {
  display: flex;
  flex: 1;
  gap: 10rpx;
  align-items: center;
  justify-content: center;
  height: 78rpx;
  font-size: 25rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: var(--jn-radius-control);

  &.is-cooked {
    color: var(--jn-color-success);
    background: var(--jn-color-success-soft);
  }

  &:active {
    opacity: 0.85;
  }
}

.cooked-undo-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 78rpx;
  padding: 0 24rpx;
  font-size: 23rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.meta-stars {
  font-size: 24rpx;
  letter-spacing: 2rpx;
  color: var(--jn-color-warning);
}

.fallback-notice {
  padding: 14rpx 18rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;
}

.ingredient-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 18rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;
}

.ingredient-add-btn {
  flex-shrink: 0;
  padding: 8rpx 18rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-surface-solid);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;

  &.is-added {
    color: var(--jn-color-success);
    background: var(--jn-color-success-soft);
    border-color: transparent;
  }
}

.step-item {
  display: flex;
  gap: 16rpx;
  align-items: flex-start;
  padding: 18rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 18rpx;
  transition: opacity 180ms ease;

  &.is-done {
    opacity: 0.62;

    .step-index {
      color: var(--jn-color-text-inverse);
      background: var(--jn-color-success);
    }

    .step-text {
      text-decoration: line-through;
    }
  }
}

.step-index {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.step-text {
  flex: 1;
  min-width: 0;
  font-size: 26rpx;
  line-height: 1.6;
  color: var(--jn-color-text-primary);
}

.bottom-bar-spacer {
  height: 128rpx;
}

.bottom-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 80;
  border-top-width: 1rpx;
  border-top-style: solid;
  box-shadow: 0 -8rpx 28rpx var(--jn-color-overlay-subtle);
}

.bottom-bar__inner {
  display: flex;
  gap: 16rpx;
  padding: 16rpx 24rpx;
}

.bottom-icon-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 84rpx;
  height: 84rpx;
}

.bottom-btn {
  display: flex;
  flex: 1;
  gap: 10rpx;
  align-items: center;
  justify-content: center;
  height: 84rpx;
  font-size: 26rpx;
  font-weight: 600;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 32rpx;
}
</style>
