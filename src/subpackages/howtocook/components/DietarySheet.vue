<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ALLERGEN_OPTIONS, DISLIKE_OPTIONS } from '../utils/dietary'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
}>()

const { t } = useI18n()
const dietaryStore = useDietaryStore()
const { profile, totalRulesCount } = storeToRefs(dietaryStore)

const customInput = ref('')
const safeBottom = ref(0)

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

function handleSwitchChange(event: { detail?: { value?: boolean } }) {
  dietaryStore.setFilterEnabled(Boolean(event?.detail?.value))
}

function handleAddCustom() {
  if (dietaryStore.addCustomExclude(customInput.value) > 0)
    customInput.value = ''
}

onMounted(() => {
  try {
    safeBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
})
</script>

<template>
  <JnDrawer
    v-model="visible"
    position="bottom"
    :title="t('howtocook.dietary.title')"
    height="80vh"
    :z-index="2005"
  >
    <view class="dietary-body" :style="{ paddingBottom: `${safeBottom}px` }">
      <!-- 自动过滤开关 -->
      <view class="dietary-switch-card">
        <view class="min-w-0 flex-1 pr-[16rpx]">
          <text class="jn-text-primary block text-[26rpx] font-semibold">
            {{ t('howtocook.dietary.filterSwitchTitle') }}
          </text>
          <text class="jn-text-tertiary mt-[6rpx] block text-[22rpx] leading-[1.45]">
            {{ t('howtocook.dietary.filterSwitchDesc') }}
          </text>
        </view>
        <switch
          :checked="profile.filterEnabled"
          color="var(--jn-color-primary)"
          @change="handleSwitchChange"
        />
      </view>

      <!-- 常见过敏原 -->
      <view class="mt-[26rpx]">
        <view class="flex items-baseline justify-between gap-[12rpx]">
          <text class="jn-text-primary text-[26rpx] font-bold">
            {{ t('howtocook.dietary.allergensTitle') }}
          </text>
          <text class="jn-text-tertiary text-[20rpx]">
            {{ t('howtocook.dietary.allergensHint') }}
          </text>
        </view>
        <view class="mt-[14rpx] flex flex-wrap gap-[12rpx]">
          <view
            v-for="opt in ALLERGEN_OPTIONS"
            :key="opt.id"
            class="dietary-chip dietary-chip--allergen"
            :class="{ 'is-selected': profile.allergens.includes(opt.id) }"
            @click="dietaryStore.toggleAllergen(opt.id)"
          >
            <text>{{ t(`howtocook.dietary.allergens.${opt.id}`) }}</text>
          </view>
        </view>
      </view>

      <!-- 常见忌口 -->
      <view class="mt-[26rpx]">
        <text class="jn-text-primary block text-[26rpx] font-bold">
          {{ t('howtocook.dietary.dislikesTitle') }}
        </text>
        <view class="mt-[14rpx] flex flex-wrap gap-[12rpx]">
          <view
            v-for="opt in DISLIKE_OPTIONS"
            :key="opt.id"
            class="dietary-chip dietary-chip--dislike"
            :class="{ 'is-selected': profile.dislikes.includes(opt.id) }"
            @click="dietaryStore.toggleDislike(opt.id)"
          >
            <text>{{ t(`howtocook.dietary.dislikes.${opt.id}`) }}</text>
          </view>
        </view>
      </view>

      <!-- 自定义忌口关键词 -->
      <view class="mt-[26rpx]">
        <text class="jn-text-primary block text-[26rpx] font-bold">
          {{ t('howtocook.dietary.customTitle') }}
        </text>
        <view class="mt-[14rpx] flex items-center gap-[12rpx]">
          <input
            v-model="customInput"
            class="custom-input jn-text-primary"
            :placeholder="t('howtocook.dietary.customPlaceholder')"
            placeholder-class="jn-text-tertiary"
            confirm-type="done"
            @confirm="handleAddCustom"
          >
          <view class="jn-btn--primary custom-add-btn" @click="handleAddCustom">
            <text>{{ t('howtocook.dietary.addButton') }}</text>
          </view>
        </view>

        <view v-if="profile.customExcludes.length" class="mt-[14rpx] flex flex-wrap gap-[12rpx]">
          <view
            v-for="word in profile.customExcludes"
            :key="word"
            class="custom-tag"
            @click="dietaryStore.removeCustomExclude(word)"
          >
            <text>{{ word }}</text>
            <view class="i-carbon-close h-[24rpx] w-[24rpx]" />
          </view>
        </view>
      </view>

      <!-- 底部操作按钮 -->
      <view class="mt-[32rpx] flex gap-[16rpx]">
        <view
          v-if="totalRulesCount > 0"
          class="jn-btn--secondary footer-btn"
          @click="dietaryStore.resetAll()"
        >
          <text>{{ t('howtocook.dietary.resetButton') }}</text>
        </view>
        <view class="jn-btn--primary footer-btn" @click="visible = false">
          <text>{{ t('howtocook.dietary.doneButton') }}</text>
        </view>
      </view>
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.dietary-body {
  display: flex;
  flex-direction: column;
}

.dietary-switch-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 22rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.dietary-chip {
  padding: 12rpx 22rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 999rpx;

  &:active {
    opacity: 0.85;
  }
}

.dietary-chip--allergen.is-selected {
  color: var(--jn-color-danger);
  background: var(--jn-color-danger-soft);
  border-color: var(--jn-color-danger);
}

.dietary-chip--dislike.is-selected {
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
  border-color: var(--jn-color-warning);
}

.custom-input {
  flex: 1;
  min-width: 0;
  height: 74rpx;
  padding: 0 22rpx;
  font-size: 24rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
}

.custom-add-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 74rpx;
  padding: 0 28rpx;
  font-size: 24rpx;
  font-weight: 600;
}

.custom-tag {
  display: inline-flex;
  gap: 8rpx;
  align-items: center;
  padding: 8rpx 18rpx;
  font-size: 23rpx;
  font-weight: 600;
  color: var(--jn-color-warning);
  background: var(--jn-color-warning-soft);
  border-radius: 999rpx;
}

.footer-btn {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  height: 80rpx;
  font-size: 26rpx;
  font-weight: 600;
}
</style>
