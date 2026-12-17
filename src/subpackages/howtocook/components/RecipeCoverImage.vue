<script setup lang="ts">
import type { RecipeCategory } from '../types'

const props = withDefaults(defineProps<{
  src?: string
  category?: RecipeCategory
  radius?: string
  compact?: boolean
}>(), {
  src: '',
  category: 'meat_dish',
  radius: '20rpx',
  compact: false,
})

const failed = ref(false)

watch(() => props.src, () => {
  failed.value = false
})

const categoryIcon = computed(() => {
  const iconMap: Record<RecipeCategory, string> = {
    vegetable_dish: 'i-carbon-sprout',
    meat_dish: 'i-carbon-restaurant',
    aquatic: 'i-carbon-rain-drop',
    breakfast: 'i-carbon-sun',
    staple: 'i-carbon-noodle-bowl',
    semi_finished: 'i-carbon-flash',
    soup: 'i-carbon-fire',
    drink: 'i-carbon-cafe',
    condiment: 'i-carbon-chemistry',
    dessert: 'i-carbon-star',
  }
  return iconMap[props.category] || 'i-carbon-restaurant'
})

function handleError() {
  failed.value = true
}
</script>

<template>
  <view class="recipe-cover" :style="{ borderRadius: radius }">
    <image
      v-if="src && !failed"
      class="recipe-cover__img"
      :src="src"
      mode="aspectFill"
      :lazy-load="true"
      :webp="true"
      @error="handleError"
    />
    <view v-else class="recipe-cover__placeholder" :class="{ 'is-compact': compact }">
      <view class="recipe-cover__icon" :class="categoryIcon" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.recipe-cover {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
}

.recipe-cover__img {
  display: block;
  width: 100%;
  height: 100%;
}

.recipe-cover__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, var(--jn-color-primary-soft), var(--jn-color-surface-muted));
}

.recipe-cover__icon {
  width: 56rpx;
  height: 56rpx;
  color: var(--jn-color-primary);
  opacity: 0.72;
}

.recipe-cover__placeholder.is-compact .recipe-cover__icon {
  width: 44rpx;
  height: 44rpx;
}
</style>
