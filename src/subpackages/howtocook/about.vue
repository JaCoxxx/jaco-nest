<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import ShareSheet from './components/ShareSheet.vue'
import { formatSourceUpdatedText, getAllRecipes, getAllTips } from './utils/catalog'
import { buildAppSharePayload } from './utils/share'

definePage({
  layout: false,
})

const REPO_URL = 'https://github.com/Anduin2017/HowToCook'

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())
const shareOpen = ref(false)
const sourceUpdatedText = formatSourceUpdatedText()

const sharePayload = computed(() => buildAppSharePayload(
  t('howtocook.share.appShareTitle'),
  t('howtocook.aboutPage.tagline'),
))

onShareAppMessage(() => ({
  title: sharePayload.value.title,
  path: sharePayload.value.path,
}))

onShareTimeline(() => ({
  title: sharePayload.value.title,
}))

const stats = computed(() => {
  const recipes = getAllRecipes(currentLocale.value)
  const tips = getAllTips(currentLocale.value)
  const withPhotos = recipes.filter(item => Boolean(item.imageUrl)).length
  return {
    recipes: recipes.length,
    tips: tips.length,
    withPhotos,
  }
})

function copyRepoUrl() {
  uni.setClipboardData({
    data: REPO_URL,
    success: () => {
      uni.showToast({ icon: 'none', title: t('common.copied') })
    },
  })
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
  <view :class="themeClass">
    <JnPageLayout
      :title="t('howtocook.aboutPage.title')"
      back-mode="auto"
      :is-list-page="true"
      home-path="/subpackages/howtocook/mine"
    >
      <!-- 品牌头图卡片 -->
      <view class="jn-card about-hero">
        <image class="about-logo-img" src="/static/logos/zaobian.png" mode="aspectFit" />
        <text class="jn-text-primary mt-[18rpx] block text-[36rpx] font-bold">
          {{ t('howtocook.appName') }}
        </text>
        <text class="jn-text-secondary mt-[14rpx] block text-center text-[24rpx] leading-[1.6]">
          {{ t('howtocook.aboutPage.tagline') }}
        </text>
      </view>

      <!-- 数据统计 -->
      <view class="stats-grid">
        <view class="jn-card stat-box">
          <text class="jn-primary text-[40rpx] font-bold">
            {{ stats.recipes }}
          </text>
          <text class="jn-text-tertiary mt-[6rpx] text-[22rpx]">
            {{ t('howtocook.aboutPage.statsRecipes') }}
          </text>
        </view>
        <view class="jn-card stat-box">
          <text class="jn-primary text-[40rpx] font-bold">
            {{ stats.tips }}
          </text>
          <text class="jn-text-tertiary mt-[6rpx] text-[22rpx]">
            {{ t('howtocook.aboutPage.statsTips') }}
          </text>
        </view>
        <view class="jn-card stat-box">
          <text class="jn-primary text-[40rpx] font-bold">
            {{ stats.withPhotos }}
          </text>
          <text class="jn-text-tertiary mt-[6rpx] text-[22rpx]">
            {{ t('howtocook.aboutPage.statsPhotos') }}
          </text>
        </view>
      </view>

      <!-- 开源致谢与许可 -->
      <view class="jn-card about-section">
        <text class="jn-text-primary block text-[30rpx] font-bold">
          {{ t('howtocook.aboutPage.sourceTitle') }}
        </text>
        <text class="jn-text-secondary mt-[14rpx] block text-[24rpx] leading-[1.6]">
          {{ t('howtocook.aboutPage.sourceDesc') }}
        </text>

        <view class="info-list mt-[18rpx]">
          <view class="info-row">
            <text class="jn-text-tertiary text-[24rpx]">
              {{ t('howtocook.aboutPage.licenseLabel') }}
            </text>
            <text class="jn-text-primary text-[24rpx] font-semibold">
              {{ t('howtocook.aboutPage.licenseValue') }}
            </text>
          </view>
          <view class="info-row">
            <text class="jn-text-tertiary text-[24rpx]">
              {{ t('howtocook.aboutPage.repoLabel') }}
            </text>
            <text class="jn-text-primary text-[24rpx] font-semibold">
              Anduin2017/HowToCook
            </text>
          </view>
          <view class="info-row">
            <text class="jn-text-tertiary text-[24rpx]">
              {{ t('howtocook.aboutPage.sourceUpdatedLabel') }}
            </text>
            <text class="jn-text-primary text-[24rpx] font-semibold">
              {{ sourceUpdatedText }}
            </text>
          </view>
        </view>

        <view class="mt-[20rpx] flex gap-[14rpx]">
          <view class="jn-btn--secondary copy-btn flex-1" @click="shareOpen = true">
            <view class="i-carbon-share h-[28rpx] w-[28rpx]" />
            <text>{{ t('howtocook.share.shareApp') }}</text>
          </view>
          <view class="jn-btn--primary copy-btn flex-1" @click="copyRepoUrl">
            <view class="i-carbon-copy h-[28rpx] w-[28rpx]" />
            <text>{{ t('howtocook.aboutPage.copyRepo') }}</text>
          </view>
        </view>
      </view>

      <ShareSheet v-model="shareOpen" :payload="sharePayload" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.about-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40rpx 28rpx;
}

.about-logo-img {
  width: 112rpx;
  height: 112rpx;
  border: 1rpx solid var(--jn-color-divider);
  border-radius: 28rpx;
  box-shadow: var(--jn-shadow-button);
}

.about-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 112rpx;
  height: 112rpx;
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
  border-radius: 32rpx;
  box-shadow: var(--jn-shadow-button);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
}

.stat-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx 12rpx;
}

.about-section {
  padding: 26rpx;
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  padding: 18rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;
}

.info-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
}

.copy-btn {
  display: flex;
  gap: 10rpx;
  align-items: center;
  justify-content: center;
  height: 80rpx;
  font-size: 26rpx;
  font-weight: 600;
}
</style>
