<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import PregnancyShareCard from './components/PregnancyShareCard.vue'
import PregnancyTabBar from './components/PregnancyTabBar.vue'
import { getGestationInfo } from './utils/calc'
import { syncToCloud } from './utils/cloud'
import { getEffectiveAllTodoIds } from './utils/stages'
import { clearProfile, getDoneTodoIds, getJournal, getProfile, getStageTodoOverrides } from './utils/storage'
import { clearSubscribeState, getSubscribeState } from './utils/subscribe'
import { getWeeklyGuide, localizeWeeklyGuide } from './utils/weekly'

definePage({
  layout: false,
})

const { t } = useI18n()
const themeStore = useThemeStore()
const localeStore = useLocaleStore()
const { currentTheme, themeClass, currentThemeMeta } = storeToRefs(themeStore)
const { isEnglish, currentLocale } = storeToRefs(localeStore)

const profile = ref(getProfile())
const doneIds = ref<string[]>([])
const allTodoIds = ref<string[]>(getEffectiveAllTodoIds())
const journalCount = ref(0)
const subscribed = ref(false)
const backupOpen = ref(false)
const shareOpen = ref(false)

const info = computed(() => (profile.value ? getGestationInfo(profile.value, new Date()) : null))
const weeklyGuide = computed(() => (info.value ? localizeWeeklyGuide(getWeeklyGuide(info.value.weeks), currentLocale.value) : null))
const totalDoneCount = computed(() => allTodoIds.value.filter(id => doneIds.value.includes(id)).length)
const progressPercent = computed(() => Math.round((info.value?.progress ?? 0) * 100))
const currentThemeLabel = computed(() => t(`themePage.names.${currentTheme.value}`))

function load() {
  profile.value = getProfile()
  doneIds.value = getDoneTodoIds()
  allTodoIds.value = getEffectiveAllTodoIds(getStageTodoOverrides())
  journalCount.value = getJournal().length
  subscribed.value = getSubscribeState()?.lastResult === 'accepted'
}

function goHome(edit = false) {
  const url = edit ? '/subpackages/pregnancy/index?edit=1' : '/subpackages/pregnancy/index'
  uni.redirectTo({ url: url as '/subpackages/pregnancy/index' })
}

function openPushSettings() {
  uni.navigateTo({ url: '/subpackages/pregnancy/push-settings' })
}

function openSafetyGuide() {
  uni.navigateTo({ url: '/subpackages/pregnancy/safety-guide' })
}

function openDadGuide() {
  uni.navigateTo({ url: '/subpackages/pregnancy/dad-guide' })
}

function openThemes() {
  uni.navigateTo({ url: '/pages/theme' })
}

function toggleLanguage() {
  const next = localeStore.toggleLocale()
  uni.showToast({
    icon: 'none',
    title: next === 'en-US' ? t('common.switchedToEn') : t('common.switchedToZh'),
  })
}

const resetDialogOpen = ref(false)

function resetProfile() {
  resetDialogOpen.value = true
}

function confirmResetProfile() {
  const wasSubscribed = subscribed.value
  clearProfile()
  clearSubscribeState()
  if (wasSubscribed)
    void syncToCloud('unsubscribe', null)
  load()
  uni.showToast({ title: t('pregnancy.mine.clearedToast'), icon: 'none' })
}

onShow(() => {
  load()
  themeStore.syncNativeChrome()
})

onShareAppMessage(() => ({
  title: t('pregnancy.appName'),
  path: '/subpackages/pregnancy/index',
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
  <view :class="themeClass">
    <JnPageLayout
      :title="t('pregnancy.mine.title')"
      back-mode="none"
      :is-list-page="true"
    >
      <!-- 档案概览卡片 -->
      <view class="jn-card profile-card">
        <view class="flex items-center gap-[20rpx]">
          <image class="profile-logo" src="/static/logos/pregnancy.png" mode="aspectFit" />
          <view class="min-w-0 flex-1">
            <view class="flex items-center gap-[12rpx]">
              <text class="jn-text-primary text-[32rpx] font-bold">
                {{ t('pregnancy.appName') }}
              </text>
              <text class="status-pill" :class="{ 'status-pill--off': !profile }">
                {{ profile ? t('pregnancy.mine.profileSet') : t('pregnancy.mine.profileUnset') }}
              </text>
            </view>
            <text v-if="info" class="jn-text-secondary mt-[6rpx] block text-[24rpx]">
              {{ t('pregnancy.weekLabel', { week: info.weeks, days: info.days }) }} · {{ t('pregnancy.home.dueDate') }} {{ info.dueDate }}
            </text>
            <text v-else class="jn-text-secondary mt-[6rpx] block text-[24rpx]">
              {{ t('pregnancy.mine.goSetup') }}
            </text>
          </view>
          <view v-if="!profile" class="setup-btn" @click="goHome(false)">
            {{ t('pregnancy.mine.goSetupBtn') }}
          </view>
        </view>

        <view class="stats-grid mt-[24rpx]">
          <view class="stat-item">
            <text class="stat-value">
              {{ profile ? `${progressPercent}%` : '—' }}
            </text>
            <text class="stat-label">
              {{ t('pregnancy.mine.statProgress') }}
            </text>
          </view>
          <view class="stat-divider" />
          <view class="stat-item">
            <text class="stat-value">
              {{ totalDoneCount }}/{{ allTodoIds.length }}
            </text>
            <text class="stat-label">
              {{ t('pregnancy.mine.statTodos') }}
            </text>
          </view>
          <view class="stat-divider" />
          <view class="stat-item">
            <text class="stat-value">
              {{ journalCount }}
            </text>
            <text class="stat-label">
              {{ t('pregnancy.mine.statJournal') }}
            </text>
          </view>
        </view>
      </view>

      <!-- 孕期管理 -->
      <view class="flex flex-col gap-[10rpx]">
        <text class="group-kicker">
          {{ t('pregnancy.mine.groupManage') }}
        </text>
        <view class="jn-card menu-group">
          <view class="menu-row" @click="openPushSettings">
            <view class="menu-icon">
              <view class="i-carbon-notification h-[32rpx] w-[32rpx]" />
            </view>
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[27rpx] font-medium">
                {{ t('pregnancy.push.entryTitle') }}
              </text>
              <text class="jn-text-tertiary mt-[2rpx] block text-[21rpx]">
                {{ subscribed ? t('pregnancy.push.entryOn') : t('pregnancy.push.entryOff') }}
              </text>
            </view>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>

          <view class="menu-row" @click="goHome(true)">
            <view class="menu-icon">
              <view class="i-carbon-calendar h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[27rpx] font-medium">
              {{ t('pregnancy.setup.edit') }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>

          <view class="menu-row" @click="openSafetyGuide">
            <view class="menu-icon">
              <view class="i-carbon-search h-[32rpx] w-[32rpx]" />
            </view>
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[27rpx] font-medium">
                {{ t('pregnancy.tools.safety') }}
              </text>
              <text class="jn-text-tertiary mt-[2rpx] block text-[21rpx]">
                {{ t('pregnancy.tools.safetyDesc') }}
              </text>
            </view>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>

          <view class="menu-row" @click="openDadGuide">
            <view class="menu-icon">
              <view class="i-carbon-user-follow h-[32rpx] w-[32rpx]" />
            </view>
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[27rpx] font-medium">
                {{ t('pregnancy.dad.title') }}
              </text>
              <text class="jn-text-tertiary mt-[2rpx] block text-[21rpx]">
                {{ t('pregnancy.dad.desc') }}
              </text>
            </view>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>

          <view v-if="info" class="menu-row" @click="shareOpen = true">
            <view class="menu-icon">
              <view class="i-carbon-share h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[27rpx] font-medium">
              {{ t('pregnancy.mine.shareCard') }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>

          <view class="menu-row" @click="backupOpen = true">
            <view class="menu-icon">
              <view class="i-carbon-cloud-upload h-[32rpx] w-[32rpx]" />
            </view>
            <view class="min-w-0 flex-1">
              <text class="jn-text-primary block text-[27rpx] font-medium">
                {{ t('pregnancy.mine.backup') }}
              </text>
              <text class="jn-text-tertiary mt-[2rpx] block text-[21rpx]">
                {{ t('pregnancy.mine.backupDesc') }}
              </text>
            </view>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>

          <view v-if="profile" class="menu-row" @click="resetProfile">
            <view class="menu-icon menu-icon--danger">
              <view class="i-carbon-trash-can h-[32rpx] w-[32rpx]" />
            </view>
            <text class="menu-text--danger flex-1 text-[27rpx] font-medium">
              {{ t('pregnancy.setup.reset') }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>
        </view>
      </view>

      <!-- 外观与语言 -->
      <view class="flex flex-col gap-[10rpx]">
        <text class="group-kicker">
          {{ t('pregnancy.mine.groupAppearance') }}
        </text>
        <view class="jn-card menu-group">
          <view class="menu-row" @click="openThemes">
            <view class="menu-icon">
              <view class="i-carbon-color-palette h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[27rpx] font-medium">
              {{ t('common.theme') }}
            </text>
            <text class="jn-text-tertiary text-[23rpx]">
              {{ currentThemeLabel }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>

          <view class="menu-row" @click="toggleLanguage">
            <view class="menu-icon">
              <view class="i-carbon-translate h-[32rpx] w-[32rpx]" />
            </view>
            <text class="jn-text-primary flex-1 text-[27rpx] font-medium">
              {{ t('common.language') }}
            </text>
            <text class="jn-text-tertiary text-[23rpx]">
              {{ isEnglish ? 'English' : '简体中文' }}
            </text>
            <view class="i-carbon-chevron-right jn-text-tertiary h-[28rpx] w-[28rpx] shrink-0" />
          </view>
        </view>
      </view>

      <!-- 免责声明 -->
      <view class="jn-card disclaimer-card">
        <view class="flex items-center gap-[10rpx]">
          <view class="i-carbon-information jn-text-tertiary h-[28rpx] w-[28rpx]" />
          <text class="jn-text-primary text-[24rpx] font-bold">
            {{ t('pregnancy.mine.aboutTitle') }}
          </text>
        </view>
        <text class="jn-text-secondary mt-[10rpx] block text-[22rpx] leading-[1.65]">
          {{ t('pregnancy.disclaimer') }}
        </text>
      </view>

      <PregnancyTabBar active="mine" />
    </JnPageLayout>

    <JnBackupDrawer v-model="backupOpen" @restored="load" />

    <PregnancyShareCard
      v-if="info && weeklyGuide"
      v-model="shareOpen"
      :info="info"
      :weekly="weeklyGuide"
    />

    <JnDialog
      v-model="resetDialogOpen"
      :title="t('common.confirm')"
      :cancel-text="t('common.cancel')"
      :confirm-text="t('common.confirm')"
      @confirm="confirmResetProfile"
    >
      <text class="jn-text-secondary text-[25rpx] leading-[1.6]">
        {{ t('pregnancy.setup.resetConfirm') }}
      </text>
    </JnDialog>
  </view>
</template>

<style lang="scss" scoped>
.profile-card {
  padding: 28rpx 26rpx;
}

.profile-logo {
  flex-shrink: 0;
  width: 88rpx;
  height: 88rpx;
  border-radius: 24rpx;
  box-shadow: var(--jn-shadow-button);
}

.profile-avatar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 28rpx;
}

.status-pill {
  padding: 4rpx 12rpx;
  font-size: 20rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.status-pill--off {
  color: var(--jn-color-text-tertiary);
  background: var(--jn-color-surface-muted);
}

.setup-btn {
  flex-shrink: 0;
  padding: 12rpx 22rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 999rpx;
}

.stats-grid {
  display: flex;
  align-items: center;
  padding: 20rpx 12rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 20rpx;
}

.stat-item {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6rpx;
  align-items: center;
}

.stat-value {
  font-size: 32rpx;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--jn-color-primary);
}

.stat-label {
  font-size: 21rpx;
  color: var(--jn-color-text-tertiary);
}

.stat-divider {
  width: 1rpx;
  height: 44rpx;
  background: var(--jn-color-divider);
}

.group-kicker {
  padding: 0 8rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-text-tertiary);
}

.menu-group {
  overflow: hidden;
}

.menu-row {
  display: flex;
  gap: 18rpx;
  align-items: center;
  padding: 24rpx 24rpx;
  border-bottom: 1rpx solid var(--jn-color-divider);

  &:last-child {
    border-bottom: 0;
  }

  &:active {
    background: var(--jn-color-surface-muted);
  }
}

.menu-icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 58rpx;
  height: 58rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 18rpx;
}

.menu-icon--danger {
  color: var(--jn-color-danger);
  background: var(--jn-color-danger-soft);
}

.menu-text--danger {
  color: var(--jn-color-danger);
}

.disclaimer-card {
  padding: 24rpx 26rpx;
}
</style>
