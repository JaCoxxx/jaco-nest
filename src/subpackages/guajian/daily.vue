<script setup lang="ts">
import type { DailyHexagramRecord, DailyReflectionStatus } from './utils/daily-hexagram'
import GuajianNav from './components/GuajianNav.vue'
import { copy } from './copy'
import { createDailyInterpretation, formatDailyDate, getDailyRecords, getOrCreateTodayDailyRecord, saveDailyReflection } from './utils/daily-hexagram'
import { lineLabel } from './utils/divination'
import { openHexagramCatalog } from './utils/hexagram-catalog'
import { isYangLine as isYang } from './utils/hexagram-lines'
import { hexagramIcon } from './utils/iconfont'
import { useGuajianTheme } from './utils/useGuajianTheme'
import { getHexagramClassics, getMovingLineTexts } from './utils/zhouyi-lines'

definePage({ layout: 'blank' })

const { themeClass, currentThemeMeta } = useGuajianTheme()
const record = ref<DailyHexagramRecord | null>(null)
const recentRecords = ref<DailyHexagramRecord[]>([])
const showBasis = ref(false)
const selectedStatus = ref<DailyReflectionStatus | null>(null)
const note = ref('')
const statusOptions = computed(() => [
  { value: 'done' as const, label: copy.daily.statuses.done },
  { value: 'partial' as const, label: copy.daily.statuses.partial },
  { value: 'pending' as const, label: copy.daily.statuses.pending },
])
const interpretation = computed(() => record.value ? createDailyInterpretation(record.value) : null)
const classics = computed(() => record.value ? getHexagramClassics(record.value.hexagram.number) : null)
const movingLineTexts = computed(() => record.value ? getMovingLineTexts(record.value.hexagram.number, record.value.movingLines) : [])

onLoad(() => refresh())

function refresh() {
  record.value = getOrCreateTodayDailyRecord()
  recentRecords.value = getDailyRecords().slice(0, 7)
  selectedStatus.value = record.value.reflection?.status || null
  note.value = record.value.reflection?.note || ''
}

function chooseStatus(status: DailyReflectionStatus) {
  if (!record.value)
    return
  selectedStatus.value = status
  saveDailyReflection(record.value.date, status, note.value)
  refresh()
  uni.showToast({ title: copy.daily.saved, icon: 'none' })
}

function saveNote() {
  if (!record.value)
    return
  const prevNote = record.value.reflection?.note || ''
  if (note.value.trim() === prevNote)
    return
  saveDailyReflection(record.value.date, selectedStatus.value, note.value)
  refresh()
  uni.showToast({ title: copy.daily.saved, icon: 'none' })
}

function reflectionLabel(item: DailyHexagramRecord) {
  return item.reflection?.status ? copy.daily.statuses[item.reflection.status] : ''
}

onShareAppMessage(() => ({
  title: record.value ? `${copy.daily.title} · ${record.value.hexagram.name}` : copy.daily.title,
  path: '/subpackages/guajian/daily',
}))

onShareTimeline(() => ({
  title: record.value ? `${copy.daily.title} · ${record.value.hexagram.name}` : copy.daily.title,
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
  <view v-if="record && interpretation" class="jn-page daily-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <GuajianNav :title="copy.daily.title" />

    <view class="daily-body">
      <view class="daily-date">
        {{ formatDailyDate(record.date) }}
      </view>
      <view class="daily-hexagram">
        <text class="daily-caption">
          {{ copy.daily.hexagram }}
        </text>
        <text class="daily-symbol">
          {{ hexagramIcon(record.hexagram.name) }}
        </text>
        <text class="daily-name">
          {{ record.hexagram.name }}
        </text>
        <view class="daily-keywords">
          <text v-for="keyword in record.hexagram.keywords.slice(0, 2)" :key="keyword">
            {{ keyword }}
          </text>
        </view>
      </view>

      <view class="daily-theme">
        <text>{{ copy.daily.theme }}</text><text>{{ interpretation.theme }}</text>
      </view>

      <view class="daily-guidance">
        <view><text>{{ copy.daily.action }}</text><text>{{ interpretation.action }}</text></view>
        <view><text>{{ copy.daily.watch }}</text><text>{{ interpretation.watch }}</text></view>
      </view>
      <view class="catalog-link" @click="openHexagramCatalog(record.hexagram.number)">
        {{ copy.catalog.viewHexagram.replace('{name}', record.hexagram.name) }} →
      </view>

      <view class="daily-reflection">
        <text class="daily-section-title">
          {{ copy.daily.reflection }}
        </text>
        <text class="daily-section-hint">
          {{ copy.daily.reflectionHint }}
        </text>
        <view class="reflection-options">
          <text v-for="item in statusOptions" :key="item.value" :class="{ active: selectedStatus === item.value }" @click="chooseStatus(item.value)">
            {{ item.label }}
          </text>
        </view>
        <textarea v-model="note" class="reflection-note" :placeholder="copy.daily.notePlaceholder" placeholder-class="jn-text-tertiary" :maxlength="120" @blur="saveNote" />
      </view>

      <view class="basis-toggle" @click="showBasis = !showBasis">
        <text>{{ copy.daily.basis }}</text><view :class="showBasis ? 'i-carbon-chevron-up' : 'i-carbon-chevron-down'" class="basis-arrow h-[30rpx] w-[30rpx]" />
      </view>
      <view v-if="showBasis" class="basis-content">
        <view><text>{{ copy.daily.judgment }}</text><text>{{ classics?.gua_ci || record.hexagram.summary }}</text></view>
        <view>
          <text>{{ copy.daily.moving }}</text><template v-if="movingLineTexts.length">
            <text v-for="item in movingLineTexts" :key="item.line">
              {{ item.line }}爻 · {{ item.text }}
            </text>
          </template><text v-else>
            {{ copy.daily.emptyMoving }}
          </text>
        </view>
        <view v-if="record.movingLines.length">
          <text>{{ copy.daily.changed }}</text><text>{{ record.hexagram.name }} → {{ record.changedHexagram.name }}</text>
        </view>
        <view class="basis-lines">
          <view v-for="index in [6, 5, 4, 3, 2, 1]" :key="index">
            <text>{{ lineLabel(record.lines[index - 1]) }}</text><view class="hex-line" :class="{ yin: !isYang(record.lines[index - 1]) }">
              <view /><view v-if="!isYang(record.lines[index - 1])" />
            </view>
          </view>
        </view>
      </view>

      <view class="daily-recent">
        <text class="daily-section-title">
          {{ copy.daily.recent }}
        </text>
        <view v-for="item in recentRecords" :key="item.date" class="recent-item">
          <text>{{ formatDailyDate(item.date) }}</text><text>{{ hexagramIcon(item.hexagram.name) }} {{ item.hexagram.name }}</text><text>{{ reflectionLabel(item) }}</text>
        </view>
      </view>
      <text class="daily-disclaimer">
        {{ copy.daily.disclaimer }}
      </text>
    </view>
  </view>
</template>

<style scoped>
.daily-page {
  position: relative;
  min-height: 100vh;
  padding: 0 40rpx 64rpx;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.daily-body {
  position: relative;
  z-index: 1;
}

.daily-date {
  margin-top: 34rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;
  text-align: center;
}

.daily-hexagram {
  padding: 20rpx 0 30rpx;
  text-align: center;
}

.daily-caption,
.daily-section-title {
  display: block;
  color: var(--jn-color-primary);
  font-size: 22rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
}

.daily-symbol {
  display: block;
  margin-top: 14rpx;
  color: var(--jn-color-primary);
  font-family: 'GuajianIconfont';
  font-size: 112rpx;
  line-height: 1;
}

.daily-name {
  display: block;
  margin-top: 10rpx;
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 42rpx;
  letter-spacing: 5rpx;
}

.daily-keywords {
  display: flex;
  justify-content: center;
  gap: 14rpx;
  margin-top: 16rpx;
}

.daily-keywords text {
  padding: 6rpx 15rpx;
  color: var(--jn-color-primary);
  font-size: 21rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-primary-soft);
}

.daily-theme {
  padding: 27rpx 30rpx;
  border: 1rpx solid var(--jn-color-border);
  border-left: 4rpx solid var(--jn-color-primary);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
}

.daily-theme text { display: block; }

.daily-theme text:first-child {
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
}

.daily-theme text:last-child {
  margin-top: 10rpx;
  color: var(--jn-color-primary);
  font-family: serif;
  font-size: 32rpx;
  font-weight: 600;
}

.daily-guidance {
  padding: 12rpx 0 10rpx;
}

.daily-guidance > view {
  padding: 27rpx 2rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.daily-guidance text { display: block; }

.daily-guidance text:first-child {
  color: var(--jn-color-primary);
  font-size: 22rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
}

.daily-guidance text:last-child {
  margin-top: 13rpx;
  color: var(--jn-color-text-primary);
  font-size: 27rpx;
  line-height: 1.75;
}

.catalog-link {
  padding: 20rpx 2rpx;
  color: var(--jn-color-primary);
  font-size: 22rpx;
  text-align: right;
}

.daily-reflection,
.daily-recent {
  margin-top: 34rpx;
  padding: 29rpx 28rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.daily-section-hint {
  display: block;
  margin-top: 10rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 22rpx;
}

.reflection-options {
  display: flex;
  gap: 12rpx;
  margin-top: 22rpx;
}

.reflection-options text {
  flex: 1;
  padding: 15rpx 4rpx;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
  text-align: center;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-muted);
}

.reflection-options text.active {
  color: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  font-weight: 600;
}

.reflection-note {
  width: 100%;
  height: 104rpx;
  margin-top: 18rpx;
  padding: 16rpx;
  color: var(--jn-color-text-primary);
  font-size: 23rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-muted);
  box-sizing: border-box;
}

.basis-toggle {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 28rpx;
  padding: 22rpx 3rpx;
  color: var(--jn-color-text-secondary);
  font-size: 24rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.basis-arrow {
  color: var(--jn-color-primary);
}

.basis-content {
  padding: 8rpx 2rpx 16rpx;
}

.basis-content > view { margin-top: 22rpx; }
.basis-content > view > text { display: block; }

.basis-content > view > text:first-child {
  color: var(--jn-color-primary);
  font-size: 21rpx;
}

.basis-content > view > text:not(:first-child) {
  margin-top: 8rpx;
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  line-height: 1.65;
}

.basis-lines > view {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-top: 10rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
}

.hex-line {
  width: 150rpx;
  display: flex;
  gap: 12rpx;
}

.hex-line > view {
  width: 100%;
  height: 8rpx;
  background: var(--jn-color-primary);
}

.hex-line.yin > view {
  width: calc(50% - 6rpx);
}

.recent-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 16rpx;
  align-items: center;
  padding: 18rpx 0;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
}

.recent-item text:nth-child(2) {
  color: var(--jn-color-text-primary);
  font-family: 'GuajianIconfont', serif;
}

.recent-item text:last-child {
  color: var(--jn-color-primary);
  text-align: right;
}

.daily-disclaimer {
  display: block;
  margin-top: 36rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 20rpx;
  line-height: 1.6;
  text-align: center;
}
</style>
