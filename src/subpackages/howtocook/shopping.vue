<script setup lang="ts">
import type { ShoppingItem } from './types'
import { useI18n } from 'vue-i18n'
import CookingTimerWidget from './components/CookingTimerWidget.vue'
import HowToCookTabBar from './components/HowToCookTabBar.vue'
import {
  addShoppingItems,
  clearAllShoppingItems,
  clearCheckedShoppingItems,
  getShoppingList,
  removeShoppingItem,
  toggleShoppingItem,
} from './utils/storage'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())

const shoppingItems = ref<ShoppingItem[]>([])
const customItemText = ref('')
const clearAllDialogOpen = ref(false)

const checkedShoppingCount = computed(() => shoppingItems.value.filter(item => item.checked).length)
const pendingShoppingCount = computed(() => shoppingItems.value.length - checkedShoppingCount.value)

function syncState() {
  shoppingItems.value = getShoppingList()
}

function handleAddCustomItem() {
  const candidates = customItemText.value
    .split(/[,，、;；/\n]+/)
    .map(item => item.trim())
    .filter(Boolean)
  if (!candidates.length)
    return
  const { items } = addShoppingItems(candidates)
  shoppingItems.value = items
  customItemText.value = ''
}

function handleToggleShopping(itemId: string) {
  shoppingItems.value = toggleShoppingItem(itemId)
}

function handleRemoveShopping(itemId: string) {
  shoppingItems.value = removeShoppingItem(itemId)
}

function handleClearChecked() {
  shoppingItems.value = clearCheckedShoppingItems()
}

function handleClearAll() {
  clearAllDialogOpen.value = true
}

function confirmClearAll() {
  shoppingItems.value = clearAllShoppingItems()
}

function handleCopyShoppingList() {
  if (!shoppingItems.value.length)
    return
  const lines = shoppingItems.value.map(item => `${item.checked ? '[x]' : '[ ]'} ${item.name}`)
  uni.setClipboardData({
    data: lines.join('\n'),
    success: () => {
      uni.showToast({ icon: 'none', title: t('common.copied') })
    },
  })
}

function openSourceRecipe(recipeId?: string) {
  if (!recipeId)
    return
  uni.navigateTo({
    url: `/subpackages/howtocook/detail?id=${encodeURIComponent(recipeId)}` as '/subpackages/howtocook/detail',
  })
}

function goExplore() {
  uni.redirectTo({ url: '/subpackages/howtocook/index' })
}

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
      :title="t('howtocook.favoritesPage.tabShopping')"
      back-mode="none"
      :is-list-page="true"
    >
      <!-- 手动添加食材 -->
      <view class="jn-card add-row">
        <input
          v-model="customItemText"
          class="add-row__input jn-text-primary"
          :placeholder="t('howtocook.favoritesPage.customInputPlaceholder')"
          placeholder-class="jn-text-tertiary"
          confirm-type="done"
          @confirm="handleAddCustomItem"
        >
        <view class="jn-btn--primary add-row__btn" @click="handleAddCustomItem">
          <text>{{ t('howtocook.favoritesPage.addButton') }}</text>
        </view>
      </view>

      <!-- 待买清单列表 -->
      <view v-if="shoppingItems.length" class="jn-card shopping-card">
        <view class="flex flex-wrap items-center justify-between gap-[12rpx] pb-[18rpx]">
          <text class="jn-text-tertiary text-[22rpx]">
            {{ t('howtocook.favoritesPage.checkedProgress', { done: checkedShoppingCount, total: shoppingItems.length }) }}
          </text>
          <view class="flex items-center gap-[20rpx]">
            <text class="jn-primary text-[22rpx] font-semibold" @click="handleCopyShoppingList">
              {{ t('howtocook.favoritesPage.copyList') }}
            </text>
            <text
              v-if="checkedShoppingCount > 0"
              class="jn-text-secondary text-[22rpx]"
              @click="handleClearChecked"
            >
              {{ t('howtocook.favoritesPage.clearChecked') }}
            </text>
            <text class="shopping-danger-text text-[22rpx]" @click="handleClearAll">
              {{ t('howtocook.favoritesPage.clearAll') }}
            </text>
          </view>
        </view>

        <view class="flex flex-col gap-[12rpx]">
          <view
            v-for="item in shoppingItems"
            :key="item.id"
            class="shopping-row"
            :class="{ 'is-checked': item.checked }"
            @click="handleToggleShopping(item.id)"
          >
            <view class="shopping-check">
              <view v-if="item.checked" class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
            </view>
            <view class="min-w-0 flex-1">
              <text class="shopping-name block text-[26rpx]">
                {{ item.name }}
              </text>
              <text
                v-if="item.recipeName"
                class="jn-text-tertiary mt-[4rpx] block text-[20rpx]"
                @click.stop="openSourceRecipe(item.recipeId)"
              >
                {{ t('howtocook.favoritesPage.fromRecipe', { name: item.recipeName }) }}
              </text>
            </view>
            <view class="shopping-del" @click.stop="handleRemoveShopping(item.id)">
              <view class="i-carbon-trash-can jn-text-tertiary h-[30rpx] w-[30rpx]" />
            </view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-else class="jn-card empty-card">
        <view class="i-carbon-shopping-cart jn-text-tertiary h-[56rpx] w-[56rpx]" />
        <text class="jn-text-secondary mt-[14rpx] text-center text-[24rpx]">
          {{ t('howtocook.favoritesPage.emptyShopping') }}
        </text>
        <view class="jn-btn--primary mt-[24rpx] px-[36rpx] py-[14rpx] text-[24rpx]" @click="goExplore">
          <text>{{ t('howtocook.favoritesPage.goExplore') }}</text>
        </view>
      </view>

      <JnDialog
        v-model="clearAllDialogOpen"
        :title="t('howtocook.favoritesPage.clearAll')"
        :cancel-text="t('common.cancel')"
        :confirm-text="t('common.confirm')"
        @confirm="confirmClearAll"
      >
        <text class="jn-text-secondary text-[26rpx] leading-[1.6]">
          {{ t('howtocook.favoritesPage.clearAllConfirm') }}
        </text>
      </JnDialog>

      <CookingTimerWidget :bottom-offset="132" />
      <HowToCookTabBar active="shopping" :badge-count="pendingShoppingCount" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.add-row {
  display: flex;
  gap: 14rpx;
  align-items: center;
  padding: 14rpx 16rpx 14rpx 24rpx;
}

.add-row__input {
  flex: 1;
  min-width: 0;
  height: 68rpx;
  font-size: 25rpx;
}

.add-row__btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 68rpx;
  padding: 0 28rpx;
  font-size: 24rpx;
  font-weight: 600;
}

.shopping-card {
  padding: 24rpx;
}

.shopping-danger-text {
  color: var(--jn-color-danger);
}

.shopping-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  padding: 16rpx 18rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;

  &.is-checked {
    opacity: 0.6;

    .shopping-check {
      color: var(--jn-color-text-inverse);
      background: var(--jn-color-success);
      border-color: var(--jn-color-success);
    }

    .shopping-name {
      text-decoration: line-through;
    }
  }
}

.shopping-check {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 38rpx;
  height: 38rpx;
  border: 2rpx solid var(--jn-color-border);
  border-radius: 999rpx;
}

.shopping-name {
  color: var(--jn-color-text-primary);
}

.shopping-del {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64rpx 32rpx;
}
</style>
