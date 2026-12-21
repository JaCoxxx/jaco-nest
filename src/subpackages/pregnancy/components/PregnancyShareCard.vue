<script setup lang="ts">
import type { GestationInfo } from '../utils/calc'
import type { LocalizedWeeklyGuide } from '../utils/weekly'
import { useI18n } from 'vue-i18n'

type CardStyleKey = 'blush' | 'mist' | 'night'

const props = defineProps<{
  modelValue: boolean
  info: GestationInfo
  weekly: LocalizedWeeklyGuide
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
}>()

const { t } = useI18n()
const styleKey = ref<CardStyleKey>('blush')

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const percent = computed(() => Math.round(props.info.progress * 100))
const weekLabel = computed(() => t('pregnancy.weekLabel', { week: props.info.weeks, days: props.info.days }))
const trimesterText = computed(() => t(`pregnancy.trimester.t${props.info.trimester}`))
const dueText = computed(() => {
  const n = props.info.daysToDue
  if (n > 0)
    return t('pregnancy.home.daysToDue', { n })
  if (n < 0)
    return t('pregnancy.home.overdue', { n: -n })
  return t('pregnancy.home.today')
})

const shareText = computed(() =>
  t('pregnancy.share.copyTemplate', {
    weekLabel: weekLabel.value,
    dueDate: props.info.dueDate,
    dueText: dueText.value,
    percent: percent.value,
    fruit: props.weekly.fruit,
    milestone: props.weekly.milestone,
  }),
)

function copyText() {
  uni.setClipboardData({
    data: shareText.value,
    success: () => {
      uni.showToast({ icon: 'none', title: t('pregnancy.share.copiedToast') })
    },
  })
}
</script>

<template>
  <JnDrawer
    v-model="visible"
    position="bottom"
    height="74vh"
    :title="t('pregnancy.share.title')"
    :z-index="2005"
  >
    <view class="share-sheet">
      <view class="style-row">
        <text
          v-for="key in (['blush', 'mist', 'night'] as const)"
          :key="key"
          class="style-chip"
          :class="{ 'is-active': styleKey === key }"
          @click="styleKey = key"
        >
          {{ t(`pregnancy.share.styles.${key}`) }}
        </text>
      </view>

      <!-- 打卡纪念卡片预览 -->
      <view class="checkin-card" :class="`checkin-card--${styleKey}`">
        <view class="flex items-center justify-between">
          <text class="card-brand">
            {{ t('pregnancy.appName') }}
          </text>
          <text class="card-pill">
            {{ trimesterText }}
          </text>
        </view>

        <text class="card-week mt-[24rpx] block">
          {{ weekLabel }}
        </text>
        <text class="card-sub mt-[8rpx] block">
          {{ t('pregnancy.home.dueDate') }} {{ info.dueDate }} · {{ dueText }}
        </text>

        <view class="card-bar mt-[24rpx]">
          <view class="card-bar__fill" :style="{ width: `${percent}%` }" />
        </view>
        <view class="mt-[8rpx] flex items-center justify-between">
          <text class="card-meta">
            {{ t('pregnancy.home.progress', { percent }) }}
          </text>
          <text class="card-meta">
            {{ t('pregnancy.home.daysPassed', { n: info.totalDays }) }}
          </text>
        </view>

        <view class="card-baby mt-[26rpx]">
          <text class="card-baby__title">
            {{ t('pregnancy.weekly.babySize') }} · {{ weekly.fruit }}
          </text>
          <text class="card-baby__desc mt-[6rpx] block">
            {{ weekly.milestone }}
          </text>
        </view>
      </view>

      <view class="action-row mt-[24rpx]">
        <!-- #ifdef MP-WEIXIN -->
        <button class="action-btn action-btn--primary" open-type="share">
          {{ t('pregnancy.share.wechatBtn') }}
        </button>
        <!-- #endif -->
        <view class="action-btn action-btn--secondary" @click="copyText">
          {{ t('pregnancy.share.copyBtn') }}
        </view>
      </view>
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.share-sheet {
  padding-bottom: 32rpx;
}

.style-row {
  display: flex;
  gap: 12rpx;
  margin-bottom: 20rpx;
}

.style-chip {
  flex: 1;
  padding: 12rpx 0;
  font-size: 23rpx;
  color: var(--jn-color-text-secondary);
  text-align: center;
  background: var(--jn-color-surface-muted);
  border-radius: 999rpx;

  &.is-active {
    font-weight: 700;
    color: var(--jn-color-text-inverse);
    background: var(--jn-color-primary);
  }
}

.checkin-card {
  padding: 36rpx 32rpx;
  border-radius: 28rpx;
  box-shadow: var(--jn-shadow-card);
}

.checkin-card--blush {
  color: #3a232b;
  background: linear-gradient(155deg, #fff5f8 0%, #ffe6ee 100%);
  border: 1rpx solid rgba(190, 110, 136, 0.22);

  .card-pill,
  .card-baby {
    background: rgba(255, 255, 255, 0.72);
  }

  .card-bar__fill {
    background: #d26486;
  }

  .card-brand,
  .card-baby__title {
    color: #b44a6b;
  }
}

.checkin-card--mist {
  color: #1f332c;
  background: linear-gradient(155deg, #f3faf5 0%, #dff0e5 100%);
  border: 1rpx solid rgba(72, 130, 102, 0.22);

  .card-pill,
  .card-baby {
    background: rgba(255, 255, 255, 0.75);
  }

  .card-bar__fill {
    background: #3d8361;
  }

  .card-brand,
  .card-baby__title {
    color: #2f6c4f;
  }
}

.checkin-card--night {
  color: #f3ede2;
  background: linear-gradient(155deg, #1b1d24 0%, #0f1116 100%);
  border: 1rpx solid rgba(212, 175, 99, 0.35);

  .card-pill,
  .card-baby {
    background: rgba(255, 255, 255, 0.08);
  }

  .card-bar {
    background: rgba(255, 255, 255, 0.14);
  }

  .card-bar__fill {
    background: #d4af63;
  }

  .card-brand,
  .card-baby__title {
    color: #e4c37b;
  }
}

.card-brand {
  font-size: 24rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
}

.card-pill {
  padding: 6rpx 16rpx;
  font-size: 20rpx;
  font-weight: 600;
  border-radius: 999rpx;
}

.card-week {
  font-size: 52rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}

.card-sub,
.card-meta {
  font-size: 22rpx;
  opacity: 0.78;
}

.card-bar {
  height: 12rpx;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.08);
  border-radius: 999rpx;
}

.card-bar__fill {
  height: 100%;
  border-radius: 999rpx;
}

.card-baby {
  padding: 20rpx 22rpx;
  border-radius: 18rpx;
}

.card-baby__title {
  font-size: 23rpx;
  font-weight: 700;
}

.card-baby__desc {
  font-size: 23rpx;
  line-height: 1.5;
  opacity: 0.86;
}

.action-row {
  display: flex;
  gap: 14rpx;
}

.action-btn {
  flex: 1;
  height: 82rpx;
  margin: 0;
  font-size: 26rpx;
  font-weight: 600;
  line-height: 82rpx;
  text-align: center;
  border: 0;
  border-radius: 999rpx;

  &::after {
    border: 0;
  }
}

.action-btn--primary {
  color: var(--jn-color-text-inverse);
  background: var(--jn-color-primary);
}

.action-btn--secondary {
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
}
</style>
