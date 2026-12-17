<script setup lang="ts">
import ArtifactList from './components/ArtifactList.vue'
import GuajianNav from './components/GuajianNav.vue'
import GuajianTabBar from './components/GuajianTabBar.vue'
import HexagramCard from './components/HexagramCard.vue'
import { copy } from './copy'
import { getFavoriteHexagrams, getViewedHexagrams, openHexagramCatalog, searchCatalog, toggleFavoriteHexagram } from './utils/hexagram-catalog'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

type CatalogTab = 'hexagrams' | 'artifacts'
type CatalogFilter = 'sequence' | 'favorites'
const { themeClass, currentThemeMeta } = useGuajianTheme()
const activeTab = ref<CatalogTab>('hexagrams')
const activeFilter = ref<CatalogFilter>('sequence')
const query = ref('')
const favorites = ref<number[]>([])
const viewed = ref<number[]>([])
const visibleItems = computed(() => {
  const searched = searchCatalog(query.value)
  return activeFilter.value === 'favorites' ? searched.filter(item => favorites.value.includes(item.number)) : searched
})

onShow(() => {
  favorites.value = getFavoriteHexagrams()
  viewed.value = getViewedHexagrams()
})

function toggleFavorite(number: number) {
  favorites.value = toggleFavoriteHexagram(number)
}

onShareAppMessage(() => ({
  title: `${copy.brand} · ${copy.catalog.title}`,
  path: '/subpackages/guajian/hexagrams',
}))

onShareTimeline(() => ({
  title: `${copy.brand} · ${copy.catalog.title}`,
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
  <view class="jn-page catalog-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.catalog.title" :show-back="false" :bleed="0" :content-padding="40" />
    <view class="catalog-content">
      <view class="catalog-tabs">
        <text :class="{ active: activeTab === 'hexagrams' }" @click="activeTab = 'hexagrams'">
          {{ copy.catalog.hexagrams }}
        </text><text :class="{ active: activeTab === 'artifacts' }" @click="activeTab = 'artifacts'">
          {{ copy.catalog.artifacts }}
        </text>
      </view>

      <template v-if="activeTab === 'hexagrams'">
        <view class="catalog-search">
          <view class="i-carbon-search catalog-search-icon h-[30rpx] w-[30rpx]" /><input v-model="query" :placeholder="copy.catalog.search" placeholder-class="jn-text-tertiary">
        </view>
        <view class="catalog-filter-row">
          <view class="catalog-filters">
            <text :class="{ active: activeFilter === 'sequence' }" @click="activeFilter = 'sequence'">
              {{ copy.catalog.sequence }}
            </text><text :class="{ active: activeFilter === 'favorites' }" @click="activeFilter = 'favorites'">
              {{ copy.catalog.favorites }}
            </text>
          </view><text class="catalog-progress">
            {{ copy.catalog.viewed }} {{ viewed.length }} / 64
          </text>
        </view>
        <view v-if="visibleItems.length" class="catalog-grid">
          <HexagramCard v-for="item in visibleItems" :key="item.number" :item="item" :favorite="favorites.includes(item.number)" @select="openHexagramCatalog(item.number)" @favorite="toggleFavorite(item.number)" />
        </view>
        <view v-else class="catalog-empty">
          {{ activeFilter === 'favorites' && !query ? copy.catalog.emptyFavorites : copy.catalog.emptySearch }}
        </view>
      </template>

      <template v-else>
        <ArtifactList />
      </template>
    </view>
    <GuajianTabBar active="catalog" />
  </view>
</template>

<style scoped>
.catalog-page {
  position: relative;
  min-height: 100vh;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
}

.catalog-content {
  position: relative;
  z-index: 1;
  padding: 28rpx 28rpx 70rpx;
}

.catalog-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 5rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
}

.catalog-tabs text {
  padding: 18rpx 8rpx;
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  text-align: center;
}

.catalog-tabs text.active {
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  font-weight: 600;
}

.catalog-search {
  display: flex;
  align-items: center;
  gap: 12rpx;
  height: 76rpx;
  margin-top: 28rpx;
  padding: 0 20rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
}

.catalog-search-icon {
  color: var(--jn-color-text-tertiary);
}

.catalog-search input {
  flex: 1;
  color: var(--jn-color-text-primary);
  font-size: 23rpx;
}

.catalog-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin: 20rpx 0;
}

.catalog-filters {
  display: flex;
  gap: 12rpx;
}

.catalog-filters text {
  padding: 11rpx 21rpx;
  color: var(--jn-color-text-secondary);
  font-size: 21rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
}

.catalog-filters text.active {
  color: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  font-weight: 600;
}

.catalog-progress {
  flex: none;
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
}

.catalog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12rpx;
}

.catalog-empty {
  padding: 120rpx 20rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 23rpx;
  text-align: center;
}
</style>
