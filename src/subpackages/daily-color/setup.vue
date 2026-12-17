<script setup lang="ts">
import type { ColorId, ColorTone, Occasion, OutfitStyle, PreferenceProfile, TraditionalInfluence } from './utils/recommendation'
import { useI18n } from 'vue-i18n'
import DailyColorNav from './components/DailyColorNav.vue'
import DailyColorPickerSheet from './components/DailyColorPickerSheet.vue'
import { colorOptions, getProfile, removeBirthData, saveProfile } from './utils/recommendation'

definePage({ layout: 'blank' })

const { t } = useI18n()
const themeStore = useThemeStore()
const { themeClass, currentThemeMeta } = storeToRefs(themeStore)
const existing = getProfile()
const likedColors = ref<ColorId[]>(existing?.likedColors || ['mistBlue', 'navy', 'ivory'])
const excludedColors = ref<ColorId[]>(existing?.excludedColors || [])
const tone = ref<ColorTone>(existing?.tone || 'soft')
const styles = ref<OutfitStyle[]>(existing?.styles || ['minimal'])
const occasions = ref<Occasion[]>(existing?.occasions || ['work', 'leisure'])
const silhouette = ref<PreferenceProfile['silhouette']>(existing?.silhouette || 'neutral')
const itemPreferences = ref<string[]>(existing?.itemPreferences || ['pants', 'knit'])
const zodiac = ref(existing?.zodiac || '')
const birthDate = ref(existing?.birthDate || '')
const birthTime = ref(existing?.birthTime || '')
const traditionalInfluence = ref<TraditionalInfluence>(existing?.traditionalInfluence || 'none')
const pickerType = ref<'zodiac' | 'time' | null>(null)

const zodiacOptions = ['不填写', '鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']
const timeOptions = ['不填写', '子时', '丑时', '寅时', '卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时']

function toggleColor(kind: 'liked' | 'excluded', id: ColorId) {
  const target = kind === 'liked' ? likedColors : excludedColors
  if (target.value.includes(id))
    target.value = target.value.filter(item => item !== id)
  else
    target.value = [...target.value, id]
}
const toneData = computed(() => [
  { value: 'low', text: t('dailyColor.tones.low') },
  { value: 'soft', text: t('dailyColor.tones.soft') },
  { value: 'bright', text: t('dailyColor.tones.bright') },
  { value: 'contrast', text: t('dailyColor.tones.contrast') },
])
const styleData = computed(() => [
  { value: 'minimal', text: t('dailyColor.styles.minimal') },
  { value: 'commute', text: t('dailyColor.styles.commute') },
  { value: 'casual', text: t('dailyColor.styles.casual') },
  { value: 'retro', text: t('dailyColor.styles.retro') },
  { value: 'neutral', text: t('dailyColor.styles.neutral') },
  { value: 'refined', text: t('dailyColor.styles.refined') },
])
const occasionData = computed(() => [
  { value: 'work', text: t('dailyColor.occasions.workSetup') },
  { value: 'meeting', text: t('dailyColor.occasions.meeting') },
  { value: 'date', text: t('dailyColor.occasions.date') },
  { value: 'sport', text: t('dailyColor.occasions.sport') },
  { value: 'leisure', text: t('dailyColor.occasions.leisure') },
])
const silhouetteData = computed(() => [
  { value: 'sharp', text: t('dailyColor.silhouettes.sharp') },
  { value: 'soft', text: t('dailyColor.silhouettes.soft') },
  { value: 'neutral', text: t('dailyColor.silhouettes.neutral') },
  { value: 'loose', text: t('dailyColor.silhouettes.loose') },
])
const itemData = computed(() => [
  { value: 'pants', text: t('dailyColor.items.pants') },
  { value: 'skirt', text: t('dailyColor.items.skirt') },
  { value: 'suit', text: t('dailyColor.items.suit') },
  { value: 'knit', text: t('dailyColor.items.knit') },
  { value: 'sport', text: t('dailyColor.items.sport') },
])
const influenceData = computed(() => [
  { value: 'none', text: t('dailyColor.influences.none') },
  { value: 'light', text: t('dailyColor.influences.light') },
  { value: 'visible', text: t('dailyColor.influences.visible') },
])
const zodiacPickerOptions = computed(() => zodiacOptions.map(item => ({ value: item === '不填写' ? '' : item, label: item === '不填写' ? t('dailyColor.setup.notSet') : item })))
const timePickerOptions = computed(() => timeOptions.map(item => ({ value: item === '不填写' ? '' : item, label: item === '不填写' ? t('dailyColor.setup.notSet') : item })))
const pickerOptions = computed(() => pickerType.value === 'zodiac' ? zodiacPickerOptions.value : timePickerOptions.value)
const pickerTitle = computed(() => pickerType.value === 'zodiac' ? t('dailyColor.setup.pickZodiac') : t('dailyColor.setup.pickTime'))
const pickerSelected = computed(() => pickerType.value === 'zodiac' ? zodiac.value : birthTime.value)

onMounted(() => {
  themeStore.syncNativeChrome()
})

onShow(() => {
  themeStore.syncNativeChrome()
})

function save() {
  if (!likedColors.value.length || !occasions.value.length) {
    uni.showToast({ title: t('dailyColor.setup.missingToast'), icon: 'none' })
    return
  }
  saveProfile({
    likedColors: likedColors.value,
    excludedColors: excludedColors.value,
    tone: tone.value,
    styles: styles.value,
    occasions: occasions.value,
    silhouette: silhouette.value,
    itemPreferences: itemPreferences.value,
    zodiac: zodiac.value || undefined,
    birthDate: birthDate.value || undefined,
    birthTime: birthTime.value || undefined,
    traditionalInfluence: traditionalInfluence.value,
    brightnessOffset: existing?.brightnessOffset || 0,
    colorLikes: existing?.colorLikes || {},
    missingItems: existing?.missingItems || [],
    updatedAt: new Date().toISOString(),
  })
  uni.redirectTo({ url: '/subpackages/daily-color/index' })
}
function clearBirthData() {
  zodiac.value = ''
  birthDate.value = ''
  birthTime.value = ''
  removeBirthData()
}
function openPicker(type: 'zodiac' | 'time') {
  pickerType.value = type
}
function selectPicker(value: string) {
  if (pickerType.value === 'zodiac')
    zodiac.value = value
  else
    birthTime.value = value
}
function openTimeGuide() {
  uni.navigateTo({ url: '/subpackages/daily-color/birth-time-guide' })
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
  <view class="jn-page setup-page" :class="themeClass" :style="{ backgroundColor: currentThemeMeta.bgColor }">
    <JnThemeImage />
    <DailyColorNav :title="t('dailyColor.setupTitle')" />
    <view class="setup-content">
      <view class="essential-card">
        <view class="setup-section first">
          <view class="section-title">
            <text>{{ t('dailyColor.setup.likedColors') }}</text><text>{{ t('dailyColor.setup.multiSelect') }}</text>
          </view>
          <view class="color-swatch-grid">
            <view
              v-for="item in colorOptions"
              :key="`like-${item.id}`"
              class="color-swatch-chip"
              :class="{ active: likedColors.includes(item.id) }"
              @click="toggleColor('liked', item.id)"
            >
              <view class="color-swatch-dot" :style="{ backgroundColor: item.hex }" />
              <text class="color-swatch-name">
                {{ item.name }}
              </text>
            </view>
          </view>
        </view>
        <view class="setup-section">
          <view class="section-title">
            <text>{{ t('dailyColor.setup.tone') }}</text><text>{{ t('dailyColor.setup.singleSelect') }}</text>
          </view><uni-data-checkbox v-model="tone" class="option-grid option-grid-four" mode="tag" :localdata="toneData" />
        </view>
        <view class="setup-section">
          <view class="section-title">
            <text>{{ t('dailyColor.setup.commonOccasions') }}</text><text>{{ t('dailyColor.setup.multiSelect') }}</text>
          </view><uni-data-checkbox v-model="occasions" class="option-grid option-grid-five" multiple mode="tag" :localdata="occasionData" />
        </view>
      </view>

      <uni-collapse class="advanced-settings">
        <uni-collapse-item :title="t('dailyColor.setup.advancedTitle')">
          <view class="advanced-content">
            <view class="setup-section">
              <view class="section-title">
                <text>{{ t('dailyColor.setup.excludedColors') }}</text>
              </view>
              <view class="color-swatch-grid">
                <view
                  v-for="item in colorOptions"
                  :key="`exclude-${item.id}`"
                  class="color-swatch-chip"
                  :class="{ active: excludedColors.includes(item.id) }"
                  @click="toggleColor('excluded', item.id)"
                >
                  <view class="color-swatch-dot" :style="{ backgroundColor: item.hex }" />
                  <text class="color-swatch-name">
                    {{ item.name }}
                  </text>
                </view>
              </view>
            </view>
            <view class="setup-section">
              <view class="section-title">
                <text>{{ t('dailyColor.setup.stylePref') }}</text>
              </view><uni-data-checkbox v-model="styles" class="option-grid option-grid-three" multiple mode="tag" :localdata="styleData" />
            </view>
            <view class="setup-section">
              <view class="section-title">
                <text>{{ t('dailyColor.setup.silhouettePref') }}</text>
              </view><uni-data-checkbox v-model="silhouette" class="option-grid option-grid-four" mode="tag" :localdata="silhouetteData" />
            </view>
            <view class="setup-section">
              <view class="section-title">
                <text>{{ t('dailyColor.setup.itemPref') }}</text>
              </view><uni-data-checkbox v-model="itemPreferences" class="option-grid option-grid-five" multiple mode="tag" :localdata="itemData" />
            </view>
            <view class="setup-section optional">
              <view class="section-title">
                <text>{{ t('dailyColor.traditional') }}</text><text>{{ t('dailyColor.setup.optionalTag') }}</text>
              </view>
              <text class="privacy">
                {{ t('dailyColor.setup.privacyNote') }}
              </text>
              <view class="birth-field" @click="openPicker('zodiac')">
                <text>{{ t('dailyColor.setup.zodiac') }}</text>
                <view>
                  <text :class="{ placeholder: !zodiac }">
                    {{ zodiac || t('dailyColor.setup.notSet') }}
                  </text>
                  <view class="i-carbon-chevron-right field-arrow h-[26rpx] w-[26rpx]" />
                </view>
              </view>
              <view class="birth-date">
                <text>{{ t('dailyColor.setup.birthDate') }}</text>
                <uni-datetime-picker v-model="birthDate" type="date" return-type="string" :border="false">
                  <view class="birth-date-value">
                    <text :class="{ placeholder: !birthDate }">
                      {{ birthDate || t('dailyColor.setup.notSet') }}
                    </text>
                    <view class="i-carbon-chevron-right field-arrow h-[26rpx] w-[26rpx]" />
                  </view>
                </uni-datetime-picker>
              </view>
              <view class="birth-field" @click="openPicker('time')">
                <text>{{ t('dailyColor.setup.birthTime') }}</text>
                <view>
                  <text :class="{ placeholder: !birthTime }">
                    {{ birthTime || t('dailyColor.setup.notSet') }}
                  </text>
                  <view class="i-carbon-chevron-right field-arrow h-[26rpx] w-[26rpx]" />
                </view>
              </view>
              <view class="time-guide" @click="openTimeGuide">
                <text>{{ t('dailyColor.setup.timeGuidePrompt') }}</text><text>{{ t('dailyColor.setup.viewTimeGuide') }}</text>
              </view>
              <view class="influence">
                <text>{{ t('dailyColor.setup.influenceLevel') }}</text><uni-data-checkbox v-model="traditionalInfluence" class="option-grid option-grid-three" mode="tag" :localdata="influenceData" />
              </view>
              <text v-if="zodiac || birthDate || birthTime" class="clear-birth" @click="clearBirthData">
                {{ t('dailyColor.setup.clearBirth') }}
              </text>
            </view>
          </view>
        </uni-collapse-item>
      </uni-collapse>
    </view>
    <view class="setup-footer">
      <view class="save-button" @click="save">
        <text>{{ t('dailyColor.setup.saveBtn') }}</text>
      </view>
    </view>
    <DailyColorPickerSheet
      :model-value="pickerType !== null"
      :title="pickerTitle"
      :options="pickerOptions"
      :selected="pickerSelected"
      @update:model-value="value => { if (!value) pickerType = null }"
      @select="selectPicker"
    />
  </view>
</template>

<style scoped>
.setup-page {
  position: relative;
  min-height: 100vh;
  padding-bottom: calc(196rpx + env(safe-area-inset-bottom));
  color: var(--jn-color-text-primary);
  background: var(--jn-color-page-bg);
  box-sizing: border-box;
}

.setup-content {
  position: relative;
  z-index: 1;
  padding: 30rpx 32rpx 54rpx;
}

.essential-card {
  padding: 4rpx 24rpx 30rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
  box-shadow: var(--jn-shadow-card);
}

.setup-section { margin-top: 38rpx; }
.setup-section.first { margin-top: 24rpx; }

.essential-card .setup-section + .setup-section {
  padding-top: 30rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.section-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.section-title text:first-child {
  color: var(--jn-color-text-primary);
  font-size: 25rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.section-title text:last-child {
  color: var(--jn-color-text-tertiary);
  font-size: 18rpx;
  font-weight: 400;
}

.setup-content :deep(.checklist-group) { gap: 12rpx; }

.setup-content :deep(.checklist-box.is--tag) {
  min-height: 62rpx;
  margin: 0;
  padding: 0 23rpx;
  border: 1rpx solid var(--jn-color-border);
  border-radius: 0;
  background: var(--jn-color-surface-muted);
  box-sizing: border-box;
}

.setup-content :deep(.checklist-box.is--tag .checklist-text) {
  color: var(--jn-color-text-secondary);
}

.setup-content :deep(.checklist-box.is--tag.is-checked) {
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}

.setup-content :deep(.checklist-box.is--tag.is-checked .checklist-text) {
  color: var(--jn-color-primary);
  font-weight: 600;
}

.option-grid :deep(.checklist-group) { display: grid; gap: 12rpx; width: 100%; }
.option-grid-three :deep(.checklist-group) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.option-grid-four :deep(.checklist-group) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.option-grid-five :deep(.checklist-group) { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.option-grid :deep(.checklist-box.is--tag) { justify-content: center; width: 100%; min-width: 0; padding: 0 4rpx; overflow: hidden; }
.option-grid :deep(.checklist-content) { flex: 1; justify-content: center; width: 100%; min-width: 0; overflow: hidden; }
.option-grid :deep(.checklist-text) { display: block; width: 100%; min-width: 0; overflow: hidden; font-size: 21rpx; line-height: 1.2; white-space: nowrap; text-align: center; text-overflow: clip; }
.option-grid-four :deep(.checklist-text),
.option-grid-five :deep(.checklist-text) { font-size: 20rpx; letter-spacing: 0; }

.color-swatch-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12rpx;
}

.color-swatch-chip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  min-height: 62rpx;
  padding: 0 12rpx;
  color: var(--jn-color-text-secondary);
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface-muted);
  box-sizing: border-box;
}

.color-swatch-chip.active {
  color: var(--jn-color-primary);
  border-color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  font-weight: 600;
}

.color-swatch-dot {
  width: 22rpx;
  height: 22rpx;
  flex-shrink: 0;
  border-radius: 50%;
  border: 1rpx solid var(--jn-color-overlay-light);
}

.color-swatch-name {
  font-size: 21rpx;
  white-space: nowrap;
}

.advanced-settings {
  margin-top: 26rpx;
  border: 1rpx solid var(--jn-color-border);
  background: var(--jn-color-surface);
  backdrop-filter: var(--jn-card-backdrop-filter);
}

.advanced-settings :deep(.uni-collapse-item__title-box) {
  padding: 0 22rpx;
  background: transparent;
}

.advanced-settings :deep(.uni-collapse-item__title-text) {
  color: var(--jn-color-text-secondary);
  font-size: 23rpx;
  letter-spacing: 1rpx;
}

.advanced-settings :deep(.uni-collapse-item__wrap) {
  background: transparent;
}

.advanced-content { padding: 0 22rpx 30rpx; }

.optional {
  margin-top: 36rpx;
  padding: 24rpx 20rpx;
  border: 1rpx solid var(--jn-color-divider);
  background: var(--jn-color-surface-muted);
}

.privacy {
  display: block;
  margin-bottom: 18rpx;
  color: var(--jn-color-text-tertiary);
  font-size: 20rpx;
  line-height: 1.65;
}

.optional :deep(.uni-stat__select),
.optional :deep(.uni-date) {
  border-color: var(--jn-color-border);
  background: var(--jn-color-surface-solid);
}

.birth-field,
.birth-date {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 84rpx;
  padding: 0 4rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);
  box-sizing: border-box;
}

.birth-field > text,
.birth-date > text {
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
}

.birth-field > view {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.birth-field > view text {
  color: var(--jn-color-primary);
  font-size: 22rpx;
}

.birth-field > view text.placeholder {
  color: var(--jn-color-text-tertiary);
}

.field-arrow {
  color: var(--jn-color-text-tertiary);
}

.birth-date :deep(.uni-date) {
  flex: 1;
  width: auto;
  margin-top: 0;
  border: 0;
  background: transparent;
}

.birth-date :deep(.uni-date-editor) { width: 100%; }

.birth-date-value {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8rpx;
  min-height: 84rpx;
}

.birth-date-value text {
  color: var(--jn-color-primary);
  font-size: 22rpx;
}

.birth-date-value text.placeholder {
  color: var(--jn-color-text-tertiary);
}

.time-guide {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 16rpx;
}

.time-guide text:first-child {
  color: var(--jn-color-text-tertiary);
  font-size: 19rpx;
}

.time-guide text:last-child {
  color: var(--jn-color-primary);
  font-size: 19rpx;
}

.influence {
  margin-top: 26rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid var(--jn-color-divider);
}

.influence > text {
  display: block;
  margin-bottom: 16rpx;
  color: var(--jn-color-text-secondary);
  font-size: 22rpx;
}

.clear-birth {
  display: block;
  margin-top: 24rpx;
  color: var(--jn-color-danger);
  font-size: 19rpx;
  text-align: right;
}

.setup-footer {
  position: fixed;
  z-index: 25;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 20rpx 32rpx calc(18rpx + env(safe-area-inset-bottom));
  background: var(--jn-color-page-bg);
  border-top: 1rpx solid var(--jn-color-divider);
  box-sizing: border-box;
}

.save-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 90rpx;
  color: var(--jn-color-text-inverse);
  font-size: 27rpx;
  font-weight: 600;
  letter-spacing: 3rpx;
  background: var(--jn-color-primary);
  box-shadow: var(--jn-shadow-button);
  box-sizing: border-box;
}

.save-button text {
  color: inherit;
  font-size: inherit;
  letter-spacing: inherit;
}
</style>
