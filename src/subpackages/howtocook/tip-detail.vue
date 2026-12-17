<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import InlineRichText from './components/InlineRichText.vue'
import MarkdownBlocks from './components/MarkdownBlocks.vue'
import ShareSheet from './components/ShareSheet.vue'
import { getTipById } from './utils/catalog'
import { buildAppSharePayload, buildTipSharePayload } from './utils/share'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale, isEnglish } = storeToRefs(useLocaleStore())

const tipId = ref('')
const shareOpen = ref(false)
const tip = computed(() => getTipById(tipId.value, currentLocale.value))
const sharePayload = computed(() => {
  if (!tip.value)
    return buildAppSharePayload(t('howtocook.share.appShareTitle'), t('howtocook.appSubtitle'))
  return buildTipSharePayload(
    tip.value,
    title => t('howtocook.share.tipShareTitle', { title }),
  )
})

onLoad((query) => {
  const rawId = typeof query?.id === 'string' ? query.id : ''
  tipId.value = decodeURIComponent(rawId)
})

onShareAppMessage(() => ({
  title: sharePayload.value.title,
  path: sharePayload.value.path,
}))

onShareTimeline(() => ({
  title: sharePayload.value.title,
  query: sharePayload.value.query,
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
      :title="tip ? tip.displayTitle : t('howtocook.tipsPage.detailTitle')"
      back-mode="auto"
      home-path="/subpackages/howtocook/tips"
    >
      <template v-if="tip">
        <view class="jn-card tip-section">
          <text class="group-chip">
            {{ tip.group === 'learn' ? t('howtocook.tipsPage.learnGroup') : t('howtocook.tipsPage.advancedGroup') }}
          </text>
          <view v-if="tip.displaySummary" class="jn-text-secondary mt-[14rpx] block text-[26rpx] leading-[1.6]">
            <InlineRichText :text="tip.displaySummary" />
          </view>
          <view v-if="isEnglish && !tip.hasEnglishTranslation" class="fallback-notice mt-[16rpx]">
            <text class="jn-text-secondary text-[22rpx]">
              {{ t('howtocook.detail.bilingualFallback') }}
            </text>
          </view>
        </view>

        <view
          v-for="(section, sIndex) in tip.displaySections"
          :key="`sec-${sIndex}`"
          class="jn-card tip-section"
        >
          <text v-if="section.heading" class="jn-text-primary block text-[30rpx] font-bold">
            {{ section.heading }}
          </text>
          <view class="mt-[16rpx]">
            <MarkdownBlocks :lines="section.items" />
          </view>
        </view>

        <view class="jn-btn--secondary tip-share-btn" @click="shareOpen = true">
          <view class="i-carbon-share h-[28rpx] w-[28rpx]" />
          <text>{{ t('howtocook.share.shareTip') }}</text>
        </view>
      </template>

      <view v-else class="jn-card empty-card">
        <text class="jn-text-secondary text-[26rpx]">
          {{ t('howtocook.tipsPage.notFound') }}
        </text>
      </view>

      <ShareSheet v-model="shareOpen" :payload="sharePayload" />
    </JnPageLayout>
  </view>
</template>

<style lang="scss" scoped>
.tip-section {
  padding: 26rpx;
}

.group-chip {
  display: inline-block;
  padding: 6rpx 16rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.fallback-notice {
  padding: 14rpx 18rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 16rpx;
}

.empty-card {
  display: flex;
  justify-content: center;
  padding: 80rpx 32rpx;
}

.tip-share-btn {
  display: flex;
  gap: 10rpx;
  align-items: center;
  justify-content: center;
  height: 82rpx;
  margin-bottom: 24rpx;
  font-size: 26rpx;
  font-weight: 600;
}
</style>
