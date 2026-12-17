<script setup lang="ts">
import type { LocalizedRecipe } from '../types'
import { useI18n } from 'vue-i18n'
import { stripInlineLinks } from '../utils/richtext'
import RecipeCoverImage from './RecipeCoverImage.vue'

const props = defineProps<{
  recipe: LocalizedRecipe
  favorited?: boolean
  cookedCount?: number
}>()

const emit = defineEmits<{
  select: [recipe: LocalizedRecipe]
  toggleFavorite: [recipe: LocalizedRecipe]
}>()

const { t } = useI18n()

const starsText = computed(() => {
  const level = Math.max(1, Math.min(5, props.recipe.difficulty || 1))
  return `${'★'.repeat(level)}${'☆'.repeat(5 - level)}`
})

const cleanSummary = computed(() => stripInlineLinks(props.recipe.displaySummary))
const previewIngredients = computed(() => props.recipe.displayIngredients.slice(0, 4).map(item => stripInlineLinks(item)))
</script>

<template>
  <view class="jn-card recipe-card" @click="emit('select', recipe)">
    <view class="flex items-start gap-[20rpx]">
      <view class="recipe-thumb">
        <RecipeCoverImage
          :src="recipe.imageUrl"
          :category="recipe.category"
          radius="18rpx"
          :compact="true"
        />
      </view>

      <view class="min-w-0 flex-1">
        <view class="flex items-start justify-between gap-[12rpx]">
          <view class="min-w-0 flex-1">
            <text class="jn-text-primary block truncate text-[30rpx] font-bold">
              {{ recipe.displayName }}
            </text>
            <view class="mt-[10rpx] flex flex-wrap items-center gap-[10rpx]">
              <text class="recipe-chip recipe-chip--category">
                {{ t(`howtocook.categories.${recipe.category}`) }}
              </text>
              <text class="recipe-stars">
                {{ starsText }}
              </text>
              <text v-if="cookedCount && cookedCount > 0" class="recipe-chip recipe-chip--cooked">
                {{ t('howtocook.detail.cookedBadge', { count: cookedCount }) }}
              </text>
            </view>
          </view>

          <view
            class="recipe-fav-btn"
            :class="{ 'is-active': favorited }"
            @click.stop="emit('toggleFavorite', recipe)"
          >
            <view :class="favorited ? 'i-carbon-bookmark-filled' : 'i-carbon-bookmark'" class="h-[32rpx] w-[32rpx]" />
          </view>
        </view>

        <text v-if="cleanSummary" class="jn-text-secondary recipe-summary mt-[12rpx] block text-[23rpx] leading-[1.45]">
          {{ cleanSummary }}
        </text>
      </view>
    </view>

    <view v-if="previewIngredients.length" class="mt-[16rpx] flex flex-wrap gap-[10rpx]">
      <text
        v-for="(item, index) in previewIngredients"
        :key="`${recipe.id}-ing-${index}`"
        class="recipe-ingredient-tag"
      >
        {{ item }}
      </text>
      <text
        v-if="recipe.displayIngredients.length > 4"
        class="jn-text-tertiary self-center text-[20rpx]"
      >
        +{{ recipe.displayIngredients.length - 4 }}
      </text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.recipe-card {
  padding: 22rpx;
  transition: transform 150ms ease, opacity 150ms ease;

  &:active {
    opacity: 0.92;
    transform: scale(0.99);
  }
}

.recipe-thumb {
  flex-shrink: 0;
  width: 148rpx;
  height: 148rpx;
}

.recipe-chip {
  padding: 4rpx 14rpx;
  font-size: 20rpx;
  font-weight: 600;
  border-radius: 999rpx;
}

.recipe-chip--category {
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}

.recipe-chip--cooked {
  color: var(--jn-color-success);
  background: var(--jn-color-success-soft);
}

.recipe-stars {
  font-size: 22rpx;
  letter-spacing: 2rpx;
  color: var(--jn-color-warning);
}

.recipe-fav-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
  color: var(--jn-color-text-tertiary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;

  &.is-active {
    color: var(--jn-color-primary);
    background: var(--jn-color-primary-soft);
  }
}

.recipe-summary {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.recipe-ingredient-tag {
  max-width: 220rpx;
  padding: 4rpx 14rpx;
  overflow: hidden;
  font-size: 20rpx;
  color: var(--jn-color-text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
  background: var(--jn-color-surface-muted);
  border-radius: 12rpx;
}
</style>
