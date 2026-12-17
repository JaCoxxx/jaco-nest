<script setup lang="ts">
import type { Occasion, OutfitRecommendation, PreferenceProfile, RecommendationContext, SavedOutfitItem, WeatherFeel, WeatherState } from './utils/recommendation'
import { useI18n } from 'vue-i18n'
import DailyColorNav from './components/DailyColorNav.vue'
import OutfitMannequinPreview from './components/OutfitMannequinPreview.vue'
import { applyFeedback, colorOptions, generateRecommendations, getLastContext, getProfile, getSavedOutfits, saveLastContext, toggleSavedOutfit } from './utils/recommendation'

definePage({ layout: 'blank' })

const { t } = useI18n()
const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)
const profile = ref<PreferenceProfile | null>(null)
const occasion = ref<Occasion>('work')
const weatherFeel = ref<WeatherFeel>('mild')
const weatherState = ref<WeatherState>('cloudy')
const recommendations = ref<OutfitRecommendation[]>([])
const savedOutfits = ref<SavedOutfitItem[]>([])
const activeResult = ref(0)
const generationRound = ref(0)
const occasionData = computed(() => [
  { value: 'work', text: t('dailyColor.occasions.work') },
  { value: 'meeting', text: t('dailyColor.occasions.meeting') },
  { value: 'leisure', text: t('dailyColor.occasions.leisure') },
  { value: 'date', text: t('dailyColor.occasions.date') },
  { value: 'sport', text: t('dailyColor.occasions.sport') },
])
const feelData = computed(() => [
  { value: 'cold', text: t('dailyColor.feels.cold') },
  { value: 'cool', text: t('dailyColor.feels.cool') },
  { value: 'mild', text: t('dailyColor.feels.mild') },
  { value: 'warm', text: t('dailyColor.feels.warm') },
  { value: 'hot', text: t('dailyColor.feels.hot') },
])
const stateData = computed(() => [
  { value: 'sunny', text: t('dailyColor.states.sunny') },
  { value: 'cloudy', text: t('dailyColor.states.cloudy') },
  { value: 'rainy', text: t('dailyColor.states.rainy') },
])
const result = computed(() => recommendations.value[activeResult.value])
const isResultSaved = computed(() => Boolean(result.value && savedOutfits.value.some(item => item.id === result.value?.id)))
const preferenceSummary = computed(() => {
  if (!profile.value)
    return ''
  const liked = profile.value.likedColors.slice(0, 2).map(id => colorOptions.find(item => item.id === id)?.name).filter(Boolean).join('、')
  const excluded = profile.value.excludedColors.slice(0, 1).map(id => colorOptions.find(item => item.id === id)?.name).filter(Boolean).join('、')
  const tone = t(`dailyColor.tones.${profile.value.tone}`)
  return t('dailyColor.summaryFormat', {
    tone,
    liked: liked || t('dailyColor.summaryBasicColor'),
    excluded: excluded ? t('dailyColor.summaryExcluded', { name: excluded }) : '',
  })
})

onMounted(() => {
  themeStore.syncNativeChrome()
})

onShow(() => {
  themeStore.syncNativeChrome()
  profile.value = getProfile()
  if (!profile.value) {
    uni.redirectTo({ url: '/subpackages/daily-color/setup' })
    return
  }
  const lastCtx = getLastContext()
  if (lastCtx) {
    occasion.value = lastCtx.occasion
    weatherFeel.value = lastCtx.weatherFeel
    weatherState.value = lastCtx.weatherState
  }
  else {
    occasion.value = profile.value.occasions[0] || 'work'
  }
  savedOutfits.value = getSavedOutfits()
})

function generate() {
  if (!profile.value)
    return
  const context: RecommendationContext = { occasion: occasion.value, weatherFeel: weatherFeel.value, weatherState: weatherState.value }
  saveLastContext(context)
  recommendations.value = generateRecommendations(profile.value, context, generationRound.value * 3)
  activeResult.value = 0
}
function handleToggleSaveOutfit() {
  if (!result.value)
    return
  const { saved, list } = toggleSavedOutfit(result.value)
  savedOutfits.value = list
  uni.showToast({ icon: 'none', title: saved ? t('dailyColor.savedToast') : t('dailyColor.unsavedToast') })
}
function handleCopyOutfit() {
  if (!result.value)
    return
  const colorStr = result.value.colors.map(c => `${c.name}(${c.ratio}%)`).join(' + ')
  const text = `${t('dailyColor.title')} · ${result.value.label}\n${colorStr}\n${t('dailyColor.top')}：${result.value.top}\n${t('dailyColor.bottom')}：${result.value.bottom}\n${t('dailyColor.accessories')}：${result.value.accessories}`
  uni.setClipboardData({
    data: text,
    success: () => {
      uni.showToast({ icon: 'none', title: t('dailyColor.copiedOutfit') })
    },
  })
}
function removeSavedOutfit(item: SavedOutfitItem) {
  const { list } = toggleSavedOutfit({
    id: item.id,
    label: '稳妥',
    colors: item.colors,
    top: item.top,
    bottom: item.bottom,
    accessories: item.accessories,
    substitute: '',
    basics: '',
    reason: '',
    score: 0,
  })
  savedOutfits.value = list
}
function regenerate() {
  generationRound.value += 1
  generate()
}
function feedback(value: 'like' | 'bright' | 'dark' | 'exclude' | 'missing') {
  if (!profile.value || !result.value)
    return
  profile.value = applyFeedback(profile.value, result.value, value)
  const messages = {
    like: t('dailyColor.feedback.likeToast'),
    bright: t('dailyColor.feedback.brightToast'),
    dark: t('dailyColor.feedback.darkToast'),
    exclude: t('dailyColor.feedback.excludeToast', { name: result.value.colors[0].name }),
    missing: t('dailyColor.feedback.missingToast'),
  }
  uni.showToast({ title: messages[value], icon: 'none' })
}
function editProfile() {
  uni.navigateTo({ url: '/subpackages/daily-color/setup' })
}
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
  <view class="jn-page daily-color-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <DailyColorNav :title="t('dailyColor.title')" />
    <view v-if="profile" class="daily-color-content">
      <view class="context-card">
        <view class="input-section first">
          <view class="section-label">
            <text>{{ t('dailyColor.occasionLabel') }}</text><text>{{ t('dailyColor.occasionHint') }}</text>
          </view><uni-data-checkbox v-model="occasion" class="option-grid option-grid-five" mode="tag" :localdata="occasionData" />
        </view>
        <view class="input-section">
          <view class="section-label">
            <text>{{ t('dailyColor.weatherLabel') }}</text><text>{{ t('dailyColor.weatherHint') }}</text>
          </view><uni-data-checkbox v-model="weatherFeel" class="option-grid option-grid-five" mode="tag" :localdata="feelData" /><view class="weather-state-row">
            <uni-data-checkbox v-model="weatherState" class="option-grid option-grid-three" mode="tag" :localdata="stateData" />
          </view>
        </view>
      </view>
      <view class="preference-shell" @click="editProfile">
        <view class="preference-card">
          <view><text>{{ t('dailyColor.preferenceLabel') }}</text><text>{{ preferenceSummary }}</text></view><text>
            {{ t('dailyColor.adjustAction') }}
          </text>
        </view>
      </view>
      <view class="generate" @click="generate">
        {{ t('dailyColor.generateBtn') }}
      </view>

      <template v-if="recommendations.length && result">
        <view class="result-tabs">
          <text v-for="(item, index) in recommendations" :key="item.id" :class="{ active: activeResult === index }" @click="activeResult = index">
            {{ item.label }}
          </text>
        </view>
        <view class="result-card">
          <view class="result-head">
            <text>{{ t('dailyColor.primaryPalette') }}</text>
            <view class="result-head-actions">
              <text class="result-head-btn" @click="handleCopyOutfit">
                {{ t('dailyColor.copyOutfit') }}
              </text>
              <text class="result-head-btn" :class="{ active: isResultSaved }" @click="handleToggleSaveOutfit">
                {{ isResultSaved ? t('dailyColor.savedOutfit') : t('dailyColor.saveOutfit') }}
              </text>
            </view>
          </view>
          <view class="palette">
            <view v-for="color in result.colors" :key="color.id">
              <text :style="{ backgroundColor: color.hex }" /><text>{{ color.name }}</text><text>{{ color.ratio }}%</text>
            </view>
          </view>
          <OutfitMannequinPreview
            v-if="result.colors.length >= 3"
            :main-color="result.colors[0]"
            :support-color="result.colors[1]"
            :accent-color="result.colors[2]"
            :default-skirt="result.bottom.includes('裙')"
          />
          <view class="outfit-grid">
            <view><text>{{ t('dailyColor.top') }}</text><text>{{ result.top }}</text></view><view><text>{{ t('dailyColor.bottom') }}</text><text>{{ result.bottom }}</text></view><view><text>{{ t('dailyColor.accessories') }}</text><text>{{ result.accessories }}</text></view>
          </view>
          <view class="reason">
            <text>{{ t('dailyColor.reason') }}</text><text>{{ result.reason }}</text>
          </view>
          <view v-if="result.traditional" class="traditional">
            <text>{{ t('dailyColor.traditional') }}</text><text>{{ result.traditional }}</text>
          </view>
          <view class="alternatives">
            <view><text>{{ t('dailyColor.substitute') }}</text><text>{{ result.substitute }}</text></view><view><text>{{ t('dailyColor.basics') }}</text><text>{{ result.basics }}</text></view><text>{{ t('dailyColor.ratioHint') }}</text>
          </view>
        </view>
        <view class="feedback">
          <text @click="feedback('like')">
            {{ t('dailyColor.feedback.like') }}
          </text><text @click="feedback('bright')">
            {{ t('dailyColor.feedback.bright') }}
          </text><text @click="feedback('dark')">
            {{ t('dailyColor.feedback.dark') }}
          </text><text @click="feedback('exclude')">
            {{ t('dailyColor.feedback.exclude') }}
          </text><text @click="feedback('missing')">
            {{ t('dailyColor.feedback.missing') }}
          </text><text @click="regenerate">
            {{ t('dailyColor.regenerateBtn') }}
          </text>
        </view>
      </template>
      <view v-if="savedOutfits.length" class="saved-section">
        <text class="saved-section-title">
          {{ t('dailyColor.savedOutfitsTitle', { count: savedOutfits.length }) }}
        </text>
        <view class="saved-list">
          <view v-for="item in savedOutfits" :key="item.id" class="saved-item">
            <view class="saved-swatches">
              <view v-for="color in item.colors" :key="color.id" class="saved-swatch-dot" :style="{ backgroundColor: color.hex }" />
            </view>
            <view class="saved-info">
              <text>{{ item.colors.map(c => c.name).join(' · ') }}</text>
              <text>{{ item.top }} / {{ item.bottom }}</text>
            </view>
            <view class="saved-del" @click="removeSavedOutfit(item)">
              <view class="i-carbon-trash-can h-[28rpx] w-[28rpx]" />
            </view>
          </view>
        </view>
      </view>
      <text class="local-only">
        {{ t('dailyColor.setup.localOnly') }}
      </text>
    </view>
  </view>
</template>

<style scoped>
.daily-color-page {
  position: relative;
  min-height: 100vh;
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
}

.daily-color-content {
  position: relative;
  z-index: 1;
  padding: 30rpx 32rpx 76rpx;
}

.context-card {
  padding: 4rpx 24rpx 26rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.input-section { margin-top: 34rpx; }
.input-section.first { margin-top: 22rpx; }

.section-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.section-label text:first-child {
  color: var(--jn-color-text-primary);
  font-size: 25rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.section-label text:last-child {
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
}

.input-section + .input-section {
  padding-top: 28rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.weather-state-row { margin-top: 14rpx; }

.preference-shell {
  margin-top: 24rpx;
  padding: 22rpx 26rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
  box-sizing: border-box;
}

.preference-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.preference-card view {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.preference-card view text:first-child {
  color: var(--jn-color-text-primary);
  font-size: 23rpx;
  font-weight: 600;
}

.preference-card view text:last-child {
  color: var(--jn-color-text-tertiary);
  font-size: 21rpx;
}

.preference-card > text {
  flex: none;
  color: var(--jn-color-primary);
  font-size: 22rpx;
  font-weight: 600;
  letter-spacing: 1rpx;
}

.generate {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 90rpx;
  margin-top: 28rpx;
  color: var(--jn-color-text-inverse);
  font-size: 27rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
  background: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
}

.daily-color-content :deep(.checklist-group) { gap: 12rpx; }

.daily-color-content :deep(.checklist-box.is--tag) {
  min-height: 62rpx;
  margin: 0;
  padding: 0 23rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 0;
  background: var(--jn-color-surface-muted);
  box-sizing: border-box;
}

.daily-color-content :deep(.checklist-box.is--tag .checklist-text) {
  color: var(--jn-color-text-secondary);
}

.daily-color-content :deep(.checklist-box.is--tag.is-checked) {
  color: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}

.daily-color-content :deep(.checklist-box.is--tag.is-checked .checklist-text) {
  color: var(--jn-color-primary);
  font-weight: 600;
}

.option-grid :deep(.checklist-group) { display: grid; gap: 12rpx; width: 100%; }
.option-grid-five :deep(.checklist-group) { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.option-grid-three :deep(.checklist-group) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.option-grid :deep(.checklist-box.is--tag) { justify-content: center; width: 100%; min-width: 0; padding: 0 4rpx; overflow: hidden; }
.option-grid :deep(.checklist-content) { flex: 1; justify-content: center; width: 100%; min-width: 0; overflow: hidden; }
.option-grid :deep(.checklist-text) { display: block; width: 100%; min-width: 0; overflow: hidden; font-size: 20rpx; line-height: 1.2; white-space: nowrap; text-align: center; text-overflow: clip; }

.result-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 46rpx;
  border: 1rpx solid var(--jn-color-border);
  border-bottom: 0;
  background: var(--jn-color-surface-muted);
}

.result-tabs text {
  position: relative;
  padding: 20rpx 10rpx;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
  text-align: center;
}

.result-tabs text.active {
  color: var(--jn-color-primary);
  font-weight: 600;
  border-bottom: 4rpx solid var(--jn-color-primary);
  background: var(--jn-color-surface);
}

.result-card {
  padding: 30rpx 26rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.result-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.result-head > text:first-child {
  color: var(--jn-color-text-primary);
  font-family: serif;
  font-size: 30rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.result-head-actions {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.result-head-btn {
  padding: 6rpx 14rpx;
  color: var(--jn-color-text-secondary);
  font-size: 19rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-muted);
}

.result-head-btn.active {
  color: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  font-weight: 600;
}

.saved-section {
  margin-top: 34rpx;
  padding: 24rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
}

.saved-section-title {
  display: block;
  color: var(--jn-color-text-primary);
  font-size: 24rpx;
  font-weight: 600;
}

.saved-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 16rpx;
}

.saved-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx;
  background: var(--jn-color-surface-muted);
}

.saved-swatches {
  display: flex;
  flex-shrink: 0;
  gap: 6rpx;
}

.saved-swatch-dot {
  width: 26rpx;
  height: 26rpx;
  border-radius: 50%;
  border: 1rpx solid var(--jn-color-overlay-light);
}

.saved-info {
  flex: 1;
  min-width: 0;
}

.saved-info text {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.saved-info text:first-child {
  color: var(--jn-color-text-primary);
  font-size: 23rpx;
  font-weight: 600;
}

.saved-info text:last-child {
  margin-top: 4rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 20rpx;
}

.saved-del {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 48rpx;
  height: 48rpx;
  color: var(--jn-color-text-tertiary);
}

.palette {
  display: grid;
  grid-template-columns: 6fr 3fr 1fr;
  height: 126rpx;
  margin-top: 24rpx;
  overflow: hidden;
  border: 1rpx solid var(--jn-color-border);
}

.palette view { position: relative; min-width: 0; }
.palette view > text:first-child { position: absolute; inset: 0; }
.palette view > text:nth-child(2),
.palette view > text:last-child {
  position: relative;
  z-index: 1;
  display: block;
  padding: 8rpx 9rpx 0;
  color: rgba(20, 20, 20, .82);
  font-size: 18rpx;
  text-shadow: 0 1rpx 4rpx rgba(255, 255, 255, .6);
}

.outfit-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12rpx;
  margin-top: 24rpx;
}

.outfit-grid view {
  padding: 20rpx;
  background: var(--jn-color-surface-muted);
}

.outfit-grid view:last-child { grid-column: 1 / -1; }

.outfit-grid text,
.reason text,
.traditional text,
.alternatives text {
  display: block;
}

.outfit-grid text:first-child,
.reason text:first-child,
.traditional text:first-child,
.alternatives view text:first-child {
  color: var(--jn-color-primary);
  font-size: 20rpx;
  font-weight: 600;
}

.outfit-grid text:last-child,
.reason text:last-child,
.traditional text:last-child,
.alternatives view text:last-child {
  margin-top: 7rpx;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
  line-height: 1.55;
}

.reason,
.traditional {
  margin-top: 23rpx;
}

.traditional {
  padding: 18rpx;
  border-left: 4rpx solid var(--jn-color-primary);
  background: var(--jn-color-surface-muted);
}

.alternatives {
  margin-top: 22rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.alternatives view + view { margin-top: 15rpx; }

.alternatives > text {
  margin-top: 18rpx;
  color: var(--jn-color-primary);
  font-size: 20rpx;
}

.feedback {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 22rpx;
}

.feedback text {
  padding: 14rpx 18rpx;
  color: var(--jn-color-text-secondary);
  font-size: 20rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
}

.local-only {
  display: block;
  margin-top: 40rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
  text-align: center;
}
</style>
