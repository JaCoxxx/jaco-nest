<script setup lang="ts">
import type { BagCategory, BagState } from './utils/hospital-bag'
import { useI18n } from 'vue-i18n'
import {
  addCustomBagItem,
  BAG_CATEGORIES,
  getBagState,
  PRESET_BAG_ITEMS,
  removeCustomBagItem,
  toggleBagItem,
} from './utils/hospital-bag'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const activeCategory = ref<'all' | BagCategory>('all')
const bagState = ref<BagState>({ checkedIds: [], customItems: [] })
const newName = ref('')
const newQty = ref('')

const allItems = computed(() => {
  const key = currentLocale.value === 'en-US' ? 'en' : 'zh'
  const presets = PRESET_BAG_ITEMS.map(item => ({
    id: item.id,
    category: item.category,
    name: item.name[key],
    qty: item.qty,
    custom: false,
  }))
  const customs = bagState.value.customItems.map(item => ({
    id: item.id,
    category: item.category,
    name: item.name,
    qty: item.qty || '',
    custom: true,
  }))
  return [...customs, ...presets]
})

const filteredItems = computed(() => {
  if (activeCategory.value === 'all')
    return allItems.value
  return allItems.value.filter(item => item.category === activeCategory.value)
})

const totalCount = computed(() => allItems.value.length)
const doneCount = computed(() => allItems.value.filter(item => bagState.value.checkedIds.includes(item.id)).length)
const percent = computed(() => (totalCount.value > 0 ? Math.round((doneCount.value / totalCount.value) * 100) : 0))

function onToggle(id: string) {
  bagState.value = toggleBagItem(id)
}

function onAdd() {
  const name = newName.value.trim()
  if (!name) {
    uni.showToast({ title: t('pregnancy.bag.needName'), icon: 'none' })
    return
  }
  const targetCategory: BagCategory = activeCategory.value === 'all' ? 'mom' : activeCategory.value
  bagState.value = addCustomBagItem(targetCategory, name, newQty.value)
  newName.value = ''
  newQty.value = ''
}

function onRemoveCustom(id: string) {
  bagState.value = removeCustomBagItem(id)
}

onShow(() => {
  bagState.value = getBagState()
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
      :title="t('pregnancy.bag.title')"
      back-mode="auto"
      home-path="/subpackages/pregnancy/index"
    >
      <!-- 总进度卡 -->
      <view class="jn-card summary-card">
        <view class="flex items-center justify-between">
          <view>
            <text class="jn-text-primary block text-[28rpx] font-bold">
              {{ t('pregnancy.bag.summaryTitle') }}
            </text>
            <text class="jn-text-secondary mt-[4rpx] block text-[22rpx]">
              {{ doneCount }} / {{ totalCount }}
            </text>
          </view>
          <text class="summary-pct">
            {{ percent }}%
          </text>
        </view>
        <view class="bar mt-[16rpx]">
          <view class="bar__fill" :style="{ width: `${percent}%` }" />
        </view>
        <view class="chip-row mt-[16rpx]">
          <text class="chip" :class="{ 'chip--on': activeCategory === 'all' }" @click="activeCategory = 'all'">
            {{ t('pregnancy.bag.allTab') }}
          </text>
          <text
            v-for="cat in BAG_CATEGORIES"
            :key="cat"
            class="chip"
            :class="{ 'chip--on': activeCategory === cat }"
            @click="activeCategory = cat"
          >
            {{ t(`pregnancy.bag.categories.${cat}`) }}
          </text>
        </view>
      </view>

      <!-- 快速添加自定义物品 -->
      <view class="jn-card add-card">
        <view class="flex gap-[12rpx]">
          <input
            v-model="newName"
            class="add-input flex-1"
            :placeholder="t('pregnancy.bag.addPlaceholder')"
            placeholder-class="jn-text-tertiary"
          >
          <input
            v-model="newQty"
            class="add-input qty-input"
            :placeholder="t('pregnancy.bag.qtyPlaceholder')"
            placeholder-class="jn-text-tertiary"
          >
          <view class="add-btn" @click="onAdd">
            {{ t('pregnancy.bag.addBtn') }}
          </view>
        </view>
      </view>

      <!-- 清单列表 -->
      <view class="jn-card list-card">
        <view
          v-for="item in filteredItems"
          :key="item.id"
          class="bag-row"
          @click="onToggle(item.id)"
        >
          <view class="todo__box" :class="{ 'todo__box--on': bagState.checkedIds.includes(item.id) }">
            <view v-if="bagState.checkedIds.includes(item.id)" class="i-carbon-checkmark h-[24rpx] w-[24rpx]" />
          </view>
          <view class="min-w-0 flex-1">
            <view class="flex flex-wrap items-center gap-[8rpx]">
              <text class="jn-text-primary text-[26rpx]" :class="{ 'todo__text--done': bagState.checkedIds.includes(item.id) }">
                {{ item.name }}
              </text>
              <text v-if="item.custom" class="custom-tag">
                {{ t('pregnancy.bag.customTag') }}
              </text>
            </view>
            <text class="jn-text-tertiary mt-[2rpx] block text-[21rpx]">
              {{ t(`pregnancy.bag.categories.${item.category}`) }}
              <template v-if="item.qty">
                · {{ item.qty }}
              </template>
            </text>
          </view>
          <view v-if="item.custom" class="del-btn" @click.stop="onRemoveCustom(item.id)">
            <view class="i-carbon-trash-can h-[24rpx] w-[24rpx]" />
          </view>
        </view>
      </view>
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.summary-card,
.add-card {
  padding: 24rpx 26rpx;
}

.list-card {
  padding: 6rpx 24rpx;
}

.summary-pct {
  font-size: 40rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-primary);
}

.bar {
  height: 12rpx;
  overflow: hidden;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.bar__fill {
  height: 100%;
  background: var(--jn-color-primary);
  border-radius: 999rpx;
  transition: width 240ms ease;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.chip {
  padding: 8rpx 18rpx;
  font-size: 22rpx;
  color: var(--jn-color-text-secondary);
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;
}

.chip--on {
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.add-input {
  height: 70rpx;
  padding: 0 20rpx;
  font-size: 24rpx;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;
}

.qty-input {
  width: 140rpx;
}

.add-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 0 24rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 16rpx;
}

.bag-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }
}

.todo__box {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 40rpx;
  height: 40rpx;
  color: var(--jn-color-text-inverse);
  border: 2rpx solid var(--jn-color-border);
  border-radius: 12rpx;
}

.todo__box--on {
  background: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
}

.todo__text--done {
  text-decoration: line-through;
  opacity: 0.55;
}

.custom-tag {
  padding: 2rpx 10rpx;
  font-size: 19rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.del-btn {
  flex-shrink: 0;
  padding: 8rpx;
  color: var(--jn-color-text-tertiary);
}
</style>
