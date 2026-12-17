<script setup lang="ts">
import type { LocalizedRecipe } from '../types'
import { useI18n } from 'vue-i18n'
import { findRecipesByIngredients } from '../utils/catalog'

const props = defineProps<{
  modelValue: boolean
  recipes: LocalizedRecipe[]
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  'select': [recipe: LocalizedRecipe]
}>()

const { t } = useI18n()
const { isEnglish } = storeToRefs(useLocaleStore())

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const COMMON_PRESETS = [
  { zh: '鸡蛋', en: 'Egg' },
  { zh: '番茄', en: 'Tomato' },
  { zh: '土豆', en: 'Potato' },
  { zh: '鸡胸肉', en: 'Chicken' },
  { zh: '五花肉', en: 'Pork' },
  { zh: '牛肉', en: 'Beef' },
  { zh: '豆腐', en: 'Tofu' },
  { zh: '青椒', en: 'Pepper' },
  { zh: '白菜', en: 'Cabbage' },
  { zh: '面条', en: 'Noodles' },
  { zh: '米饭', en: 'Rice' },
  { zh: '虾', en: 'Shrimp' },
]

const selectedIngredients = ref<string[]>([])
const customInput = ref('')

const matchedList = computed(() => {
  return findRecipesByIngredients(props.recipes, selectedIngredients.value, 20)
})

function toggleIngredient(term: string) {
  if (selectedIngredients.value.includes(term)) {
    selectedIngredients.value = selectedIngredients.value.filter(item => item !== term)
    return
  }
  selectedIngredients.value = [...selectedIngredients.value, term]
}

function handleAddCustom() {
  const terms = customInput.value
    .split(/[,，、;；\s]+/)
    .map(item => item.trim())
    .filter(Boolean)
  if (!terms.length)
    return
  const next = new Set(selectedIngredients.value)
  for (const term of terms)
    next.add(term)
  selectedIngredients.value = [...next]
  customInput.value = ''
}

function clearAll() {
  selectedIngredients.value = []
  customInput.value = ''
}

function handleSelectRecipe(recipe: LocalizedRecipe) {
  visible.value = false
  emit('select', recipe)
}
</script>

<template>
  <JnDrawer
    v-model="visible"
    position="bottom"
    :title="t('howtocook.fridge.title')"
    height="82vh"
    :z-index="2006"
  >
    <view class="fridge-sheet">
      <!-- 手动输入 -->
      <view class="fridge-input-row">
        <input
          v-model="customInput"
          class="fridge-input jn-text-primary"
          :placeholder="t('howtocook.fridge.inputPlaceholder')"
          placeholder-class="jn-text-tertiary"
          confirm-type="done"
          @confirm="handleAddCustom"
        >
        <view class="jn-btn--primary fridge-add-btn" @click="handleAddCustom">
          <text>{{ t('howtocook.fridge.addBtn') }}</text>
        </view>
      </view>

      <!-- 常见食材 -->
      <view class="mt-[22rpx]">
        <text class="jn-text-tertiary block text-[22rpx] font-semibold">
          {{ t('howtocook.fridge.commonTitle') }}
        </text>
        <view class="mt-[12rpx] flex flex-wrap gap-[12rpx]">
          <view
            v-for="preset in COMMON_PRESETS"
            :key="preset.zh"
            class="fridge-chip"
            :class="{ 'is-active': selectedIngredients.includes(preset.zh) }"
            @click="toggleIngredient(preset.zh)"
          >
            <text>{{ isEnglish ? preset.en : preset.zh }}</text>
          </view>
        </view>
      </view>

      <!-- 已选食材 -->
      <view v-if="selectedIngredients.length" class="mt-[22rpx]">
        <view class="flex items-center justify-between">
          <text class="jn-text-primary text-[23rpx] font-semibold">
            {{ t('howtocook.fridge.selectedTitle', { count: selectedIngredients.length }) }}
          </text>
          <text class="jn-primary text-[22rpx] font-semibold" @click="clearAll">
            {{ t('howtocook.fridge.clearBtn') }}
          </text>
        </view>
        <view class="mt-[10rpx] flex flex-wrap gap-[10rpx]">
          <view
            v-for="term in selectedIngredients"
            :key="term"
            class="fridge-selected-tag"
            @click="toggleIngredient(term)"
          >
            <text>{{ term }}</text>
            <view class="i-carbon-close h-[22rpx] w-[22rpx]" />
          </view>
        </view>
      </view>

      <!-- 匹配结果 -->
      <view class="mt-[26rpx]">
        <template v-if="selectedIngredients.length">
          <text class="jn-text-primary block text-[25rpx] font-bold">
            {{ t('howtocook.fridge.matchedTitle', { count: matchedList.length }) }}
          </text>
          <view v-if="matchedList.length" class="mt-[14rpx] flex flex-col gap-[12rpx]">
            <view
              v-for="item in matchedList"
              :key="item.recipe.id"
              class="fridge-result-row"
              @click="handleSelectRecipe(item.recipe)"
            >
              <view class="min-w-0 flex-1">
                <text class="jn-text-primary block truncate text-[27rpx] font-bold">
                  {{ item.recipe.displayName }}
                </text>
                <text class="jn-text-tertiary mt-[4rpx] block truncate text-[21rpx]">
                  {{ t('howtocook.fridge.matchedHint', { hit: item.matchedIngredients.length, total: item.totalInput }) }} · {{ item.matchedIngredients.join('、') }}
                </text>
              </view>
              <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
            </view>
          </view>
          <text v-else class="jn-text-tertiary mt-[28rpx] block text-center text-[24rpx]">
            {{ t('howtocook.fridge.noMatch') }}
          </text>
        </template>
        <text v-else class="jn-text-tertiary mt-[32rpx] block text-center text-[24rpx]">
          {{ t('howtocook.fridge.emptyHint') }}
        </text>
      </view>
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.fridge-sheet {
  display: flex;
  flex-direction: column;
  padding-bottom: 36rpx;
}

.fridge-input-row {
  display: flex;
  gap: 12rpx;
  align-items: center;
}

.fridge-input {
  flex: 1;
  min-width: 0;
  height: 70rpx;
  padding: 0 20rpx;
  font-size: 24rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.fridge-add-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 70rpx;
  padding: 0 26rpx;
  font-size: 24rpx;
  font-weight: 600;
}

.fridge-chip {
  padding: 10rpx 20rpx;
  font-size: 23rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;

  &.is-active {
    font-weight: 600;
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
    border-color: var(--jn-color-primary);
  }
}

.fridge-selected-tag {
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

.fridge-result-row {
  display: flex;
  gap: 14rpx;
  align-items: center;
  padding: 18rpx 20rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);

  &:active {
    opacity: 0.85;
  }
}
</style>
