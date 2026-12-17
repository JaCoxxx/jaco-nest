<script setup lang="ts">
import type { InlineTextSegment } from '../utils/richtext'
import { useI18n } from 'vue-i18n'
import { getRecipeById, getTipById } from '../utils/catalog'
import { parseInlineLinks } from '../utils/richtext'

const props = defineProps<{
  text: string
}>()

const { t } = useI18n()
const { currentLocale } = storeToRefs(useLocaleStore())

const segments = computed(() => parseInlineLinks(props.text))

function handleLinkClick(seg: InlineTextSegment) {
  if (!seg.href || !seg.kind)
    return

  if (seg.kind === 'recipe') {
    const exists = getRecipeById(seg.href, currentLocale.value)
    if (!exists) {
      uni.showToast({ icon: 'none', title: t('howtocook.detail.internalLinkMissing') })
      return
    }
    uni.navigateTo({
      url: `/subpackages/howtocook/detail?id=${encodeURIComponent(seg.href)}` as '/subpackages/howtocook/detail',
    })
    return
  }

  if (seg.kind === 'tip') {
    const exists = getTipById(seg.href, currentLocale.value)
    if (!exists) {
      uni.showToast({ icon: 'none', title: t('howtocook.detail.internalLinkMissing') })
      return
    }
    uni.navigateTo({
      url: `/subpackages/howtocook/tip-detail?id=${encodeURIComponent(seg.href)}` as '/subpackages/howtocook/tip-detail',
    })
    return
  }

  // 外部链接：H5 直接打开，微信小程序按平台规范复制链接并提示在浏览器打开。
  // #ifdef H5
  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(seg.href, '_blank', 'noopener')
    return
  }
  // #endif

  uni.setClipboardData({
    data: seg.href,
    success: () => {
      uni.showToast({
        icon: 'none',
        title: t('howtocook.detail.externalLinkCopied'),
        duration: 2400,
      })
    },
  })
}
</script>

<template>
  <text class="inline-rich-text">
    <template v-for="(seg, idx) in segments" :key="idx">
      <text
        v-if="seg.href"
        class="inline-rich-text__link"
        @click.stop="handleLinkClick(seg)"
      >
        {{ seg.text }}
      </text>
      <text v-else-if="seg.bold" class="inline-rich-text__bold">
        {{ seg.text }}
      </text>
      <text v-else-if="seg.code" class="inline-rich-text__code">
        {{ seg.text }}
      </text>
      <text v-else>
        {{ seg.text }}
      </text>
    </template>
  </text>
</template>

<style lang="scss" scoped>
.inline-rich-text {
  word-break: break-word;
}

.inline-rich-text__link {
  font-weight: 600;
  color: var(--jn-color-primary);
  text-decoration: underline;
  text-underline-offset: 4rpx;
}

.inline-rich-text__bold {
  font-weight: 700;
  color: var(--jn-color-text-primary);
}

.inline-rich-text__code {
  padding: 2rpx 10rpx;
  margin: 0 4rpx;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 22rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 8rpx;
}
</style>
