<script setup lang="ts">
import type { DivinationRecord } from './utils/divination'
import type { HexagramCatalogItem } from './utils/hexagram-catalog'
import GuajianNav from './components/GuajianNav.vue'
import { copy, formatCopy } from './copy'
import { getCatalogItem, getFavoriteHexagrams, getRelatedRecords, markHexagramViewed, openHexagramCatalog, toggleFavoriteHexagram } from './utils/hexagram-catalog'
import { setStorage } from './utils/storage'
import { useGuajianTheme } from './utils/useGuajianTheme'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
const item = ref<HexagramCatalogItem | null>(null)
const relatedRecords = ref<DivinationRecord[]>([])
const isFavorite = ref(false)
const showLines = ref(false)
const showProfessional = ref(false)

onLoad((query) => {
  const number = Number(query?.number)
  item.value = getCatalogItem(number)
  if (!item.value) {
    uni.redirectTo({ url: '/subpackages/guajian/hexagrams' })
    return
  }
  markHexagramViewed(number)
  relatedRecords.value = getRelatedRecords(number)
  isFavorite.value = getFavoriteHexagrams().includes(number)
})

function toggleFavorite() {
  if (!item.value)
    return
  isFavorite.value = toggleFavoriteHexagram(item.value.number).includes(item.value.number)
}
function viewRecord(record: DivinationRecord) {
  setStorage('guajian-current', record)
  uni.navigateTo({ url: `/subpackages/guajian/result?id=${encodeURIComponent(record.id)}` })
}
function recordSummary(record: DivinationRecord) {
  return record.guidedQuestion?.scenarioTitle || record.question
}

onShareAppMessage(() => ({
  title: item.value ? `${copy.brand} · ${item.value.fullName}` : copy.catalog.detailTitle,
  path: item.value ? `/subpackages/guajian/hexagram-detail?number=${item.value.number}` : '/subpackages/guajian/hexagrams',
}))

onShareTimeline(() => ({
  title: item.value ? `${copy.brand} · ${item.value.fullName}` : copy.catalog.detailTitle,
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
  <view v-if="item" class="jn-page detail-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.catalog.detailTitle" :bleed="0" :content-padding="40">
      <text class="favorite-action" @click="toggleFavorite">
        {{ isFavorite ? '★' : '☆' }}
      </text>
    </GuajianNav>
    <view class="detail-content">
      <text class="detail-number">
        {{ formatCopy(copy.catalog.hexagramNo, { number: item.number }) }}
      </text>
      <view class="detail-hero">
        <text class="detail-symbol">
          {{ item.symbol }}
        </text><text class="detail-name">
          {{ item.fullName }}
        </text><text class="detail-trigrams">
          {{ formatCopy(copy.catalog.trigrams, { upper: item.upperTrigram, lower: item.lowerTrigram }) }}
        </text><view>
          <text v-for="keyword in item.keywords" :key="keyword">
            {{ keyword }}
          </text>
        </view>
      </view>

      <view class="detail-lead">
        <text>{{ copy.catalog.plain }}</text><text>{{ item.meaning }}</text>
      </view>
      <view class="detail-section">
        <text>{{ copy.catalog.structure }}</text><text>{{ item.structure }}</text>
      </view>
      <view class="detail-section">
        <text>{{ copy.catalog.judgment }}</text><text>{{ item.classics.gua_ci }}</text><text class="reality-hint">
          {{ copy.catalog.classicalHint }}
        </text>
      </view>
      <view class="detail-section">
        <text>{{ copy.catalog.image }}</text><text>{{ item.classics.da_xiang }}</text><text class="reality-hint">
          {{ item.meaning }}
        </text>
      </view>

      <view class="fold-toggle" @click="showLines = !showLines">
        <text>{{ copy.catalog.lines }}</text><text>{{ showLines ? copy.catalog.collapse : copy.catalog.expand }}</text>
      </view>
      <view v-if="showLines" class="classical-list">
        <view v-for="(line, index) in item.classics.yao_ci" :key="line">
          <text>{{ line }}</text><text v-if="item.classics.xiao_xiang[index]">
            {{ item.classics.xiao_xiang[index] }}
          </text>
        </view>
      </view>
      <view class="fold-toggle" @click="showProfessional = !showProfessional">
        <text>{{ copy.catalog.professional }}</text><text>{{ showProfessional ? copy.catalog.collapse : copy.catalog.expand }}</text>
      </view>
      <view v-if="showProfessional" class="detail-section professional">
        <text>{{ copy.catalog.commentary }}</text><text>{{ item.classics.tuan_ci }}</text>
      </view>

      <view class="related">
        <text>{{ copy.catalog.related }}</text><text>{{ copy.catalog.relatedCount.replace('{count}', String(relatedRecords.length)) }}</text><view v-for="record in relatedRecords.slice(0, 3)" :key="record.id" @click="viewRecord(record)">
          <text>{{ recordSummary(record) }}</text><text>→</text>
        </view>
      </view>
      <view class="detail-navigation">
        <text :class="{ disabled: item.number === 1 }" @click="item.number > 1 && openHexagramCatalog(item.number - 1, true)">
          ← {{ copy.catalog.previous }}
        </text><text :class="{ disabled: item.number === 64 }" @click="item.number < 64 && openHexagramCatalog(item.number + 1, true)">
          {{ copy.catalog.next }} →
        </text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.detail-page {
  position: relative;
  min-height: 100vh;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
}

.detail-content {
  position: relative;
  z-index: 1;
  padding: 32rpx 40rpx 70rpx;
}

.favorite-action {
  color: var(--jn-color-primary);
  font-size: 34rpx;
}

.detail-number {
  display: block;
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
  text-align: center;
}

.detail-hero {
  padding: 20rpx 0 36rpx;
  text-align: center;
}

.detail-symbol {
  display: block;
  color: var(--jn-color-primary);
  font-family: 'GuajianIconfont';
  font-size: 116rpx;
  line-height: 1;
}

.detail-name {
  display: block;
  margin-top: 10rpx;
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 43rpx;
  letter-spacing: 5rpx;
}

.detail-trigrams {
  display: block;
  margin-top: 10rpx;
  color: var(--jn-color-text-secondary);
  font-size: 21rpx;
}

.detail-hero view {
  display: flex;
  justify-content: center;
  gap: 12rpx;
  margin-top: 16rpx;
}

.detail-hero view text {
  padding: 6rpx 14rpx;
  color: var(--jn-color-primary);
  font-size: 20rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-primary-soft);
}

.detail-lead {
  padding: 28rpx;
  border: 1rpx solid var(--jn-color-border);
  border-left: 4rpx solid var(--jn-color-primary);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
}

.detail-lead text,
.detail-section > text {
  display: block;
}

.detail-lead text:first-child,
.detail-section > text:first-child {
  color: var(--jn-color-primary);
  font-size: 21rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
}

.detail-lead text:last-child {
  margin-top: 12rpx;
  color: var(--jn-color-text-primary);
  font-size: 27rpx;
  line-height: 1.7;
}

.detail-section {
  padding: 28rpx 2rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.detail-section > text:nth-child(2) {
  margin-top: 12rpx;
  color: var(--jn-color-text-primary);
  font-size: 25rpx;
  line-height: 1.75;
}

.detail-section .reality-hint {
  margin-top: 13rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;
  line-height: 1.65;
}

.fold-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 25rpx 2rpx;
  color: var(--jn-color-text-primary);
  font-size: 24rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.fold-toggle text:last-child {
  color: var(--jn-color-primary);
  font-size: 20rpx;
}

.classical-list > view {
  padding: 20rpx 2rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.classical-list text {
  display: block;
  color: var(--jn-color-text-primary);
  font-size: 23rpx;
  line-height: 1.7;
}

.classical-list text:last-child {
  margin-top: 7rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
}

.professional { border: 0; }

.related {
  margin-top: 32rpx;
  padding: 27rpx 26rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
}

.related > text { display: block; }

.related > text:first-child {
  color: var(--jn-color-primary);
  font-size: 22rpx;
  font-weight: 600;
}

.related > text:nth-child(2) {
  margin-top: 8rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
}

.related view {
  display: flex;
  justify-content: space-between;
  gap: 20rpx;
  padding-top: 17rpx;
  color: var(--jn-color-text-primary);
  font-size: 22rpx;
}

.related view text:first-child {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.related view text:last-child {
  color: var(--jn-color-primary);
}

.detail-navigation {
  display: flex;
  justify-content: space-between;
  margin-top: 36rpx;
}

.detail-navigation text {
  padding: 17rpx 20rpx;
  color: var(--jn-color-primary);
  font-size: 22rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
}

.detail-navigation text.disabled {
  color: var(--jn-color-text-tertiary);
  opacity: .45;
}
</style>
