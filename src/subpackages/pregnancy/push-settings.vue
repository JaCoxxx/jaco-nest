<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { formatDate } from './utils/calc'
import { callCloud, collectAllCloudReminders, isCloudConfigured, MAX_QUOTA } from './utils/cloud'
import { getProfile } from './utils/storage'
import { clearSubscribeState, requestPregnancySubscribe, saveSubscribeResult } from './utils/subscribe'

definePage({
  layout: false,
})

const { t } = useI18n()
const { themeClass, currentThemeMeta } = storeToRefs(useThemeStore())
const { currentLocale } = storeToRefs(useLocaleStore())

const hasProfile = ref(false)
const quota = ref<number | null>(null)
const busy = ref(false)
const cloudReady = isCloudConfigured()
const quotaText = computed(() => (quota.value === null ? t('pregnancy.push.unknown') : String(quota.value)))

function toast(title: string) {
  uni.showToast({ title, icon: 'none' })
}

async function refresh() {
  hasProfile.value = !!getProfile()
  const res = await callCloud('status')
  if (res.status === 'ok')
    quota.value = res.quota ?? 0
}

async function addQuota() {
  if (busy.value)
    return
  const profile = getProfile()
  const calendarTodos = collectAllCloudReminders(formatDate(new Date()), profile, currentLocale.value)
  if (!profile && !calendarTodos.length) {
    toast(t('pregnancy.push.needProfile'))
    return
  }
  busy.value = true
  try {
    // 授权弹窗必须由用户点击直接触发
    const auth = await requestPregnancySubscribe()
    if (auth !== 'accepted') {
      toast(t(`pregnancy.reminder.result.${auth}`))
      return
    }
    const res = await callCloud('subscribe', profile, calendarTodos)
    if (res.status === 'ok') {
      quota.value = res.quota ?? quota.value
      saveSubscribeResult('accepted')
      toast(t('pregnancy.push.addOk', { n: res.quota ?? 0 }))
    }
    else if (res.status === 'full') {
      quota.value = res.quota ?? quota.value
      toast(t('pregnancy.push.addFull', { max: MAX_QUOTA }))
    }
    else {
      toast(t(`pregnancy.reminder.cloud.${res.status}`))
    }
  }
  finally {
    busy.value = false
  }
}

const closeDialogOpen = ref(false)

function turnOff() {
  closeDialogOpen.value = true
}

async function confirmTurnOff() {
  const res = await callCloud('unsubscribe')
  if (res.status === 'ok') {
    quota.value = 0
    clearSubscribeState()
    toast(t('pregnancy.push.closed'))
  }
  else {
    toast(t(`pregnancy.reminder.cloud.${res.status === 'full' ? 'error' : res.status}`))
  }
}

onShow(() => {
  hasProfile.value = !!getProfile()
  void refresh()
})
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
      :title="t('pregnancy.push.title')"
      back-mode="auto"
      home-path="/subpackages/pregnancy/index"
    >
      <!-- 剩余额度主卡 -->
      <view class="jn-card hero-card">
        <view class="flex items-center justify-between">
          <view class="flex items-center gap-[10rpx]">
            <view class="card-icon">
              <view class="i-carbon-notification h-[28rpx] w-[28rpx]" />
            </view>
            <text class="jn-text-primary text-[28rpx] font-bold">
              {{ t('pregnancy.push.statusTitle') }}
            </text>
          </view>
          <view class="refresh-btn" @click="refresh">
            <view class="i-carbon-renew h-[24rpx] w-[24rpx]" />
            <text>{{ t('pregnancy.push.refresh') }}</text>
          </view>
        </view>

        <view class="quota-display mt-[20rpx]">
          <text class="quota-num">
            {{ quotaText }}
          </text>
          <text class="jn-text-secondary mt-[6rpx] block text-[23rpx]">
            {{ t('pregnancy.push.remaining') }}
          </text>
        </view>

        <view class="row mt-[18rpx]">
          <text class="jn-text-secondary text-[24rpx]">
            {{ t('pregnancy.push.cloud') }}
          </text>
          <text class="cloud-pill" :class="cloudReady ? 'cloud-pill--ok' : 'cloud-pill--off'">
            {{ cloudReady ? t('pregnancy.push.cloudReady') : t('pregnancy.push.cloudMissing') }}
          </text>
        </view>
      </view>

      <!-- 增加次数 -->
      <view class="jn-card section">
        <view class="flex items-center gap-[12rpx]">
          <view class="card-icon">
            <view class="i-carbon-add-alt h-[28rpx] w-[28rpx]" />
          </view>
          <text class="jn-text-primary text-[28rpx] font-bold">
            {{ t('pregnancy.push.addTitle') }}
          </text>
        </view>
        <text class="jn-text-secondary mt-[14rpx] block text-[24rpx] leading-[1.65]">
          {{ t('pregnancy.push.addDesc', { max: MAX_QUOTA }) }}
        </text>
        <text v-if="!hasProfile" class="warn mt-[12rpx] block text-[23rpx]">
          {{ t('pregnancy.push.needProfile') }}
        </text>
        <view class="btn mt-[20rpx]" :class="{ 'btn--off': busy || !hasProfile }" @click="addQuota">
          {{ t('pregnancy.push.addBtn') }}
        </view>
      </view>

      <!-- 规则说明 -->
      <view class="jn-card section">
        <view class="flex items-center gap-[12rpx]">
          <view class="card-icon">
            <view class="i-carbon-information h-[28rpx] w-[28rpx]" />
          </view>
          <text class="jn-text-primary text-[28rpx] font-bold">
            {{ t('pregnancy.push.ruleTitle') }}
          </text>
        </view>
        <text class="jn-text-secondary mt-[14rpx] block text-[24rpx] leading-[1.65]">
          {{ t('pregnancy.push.ruleDesc') }}
        </text>
      </view>

      <text class="danger pb-[40rpx] text-center text-[24rpx]" @click="turnOff">
        {{ t('pregnancy.push.closeBtn') }}
      </text>
    </JnPageLayout>

    <JnDialog
      v-model="closeDialogOpen"
      :title="t('common.confirm')"
      :cancel-text="t('common.cancel')"
      :confirm-text="t('common.confirm')"
      @confirm="confirmTurnOff"
    >
      <text class="jn-text-secondary text-[25rpx] leading-[1.6]">
        {{ t('pregnancy.push.closeConfirm') }}
      </text>
    </JnDialog>
  </view>
</template>

<style lang="scss" scoped>
.hero-card {
  padding: 28rpx 26rpx;
}

.section {
  padding: 28rpx 26rpx;
}

.card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48rpx;
  height: 48rpx;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 14rpx;
}

.refresh-btn {
  display: flex;
  gap: 6rpx;
  align-items: center;
  padding: 8rpx 16rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: var(--jn-color-primary);
  background: var(--jn-color-primary-soft);
  border-radius: 999rpx;
}

.quota-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 28rpx 0;
  background: var(--jn-color-surface-muted);
  border-radius: 20rpx;
}

.quota-num {
  font-size: 64rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1.05;
  color: var(--jn-color-primary);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 22rpx;
  background: var(--jn-color-surface-muted);
  border-radius: 18rpx;
}

.cloud-pill {
  padding: 6rpx 16rpx;
  font-size: 21rpx;
  font-weight: 600;
  border-radius: 999rpx;
}

.cloud-pill--ok {
  color: var(--jn-color-success);
  background: var(--jn-color-success-soft);
}

.cloud-pill--off {
  color: var(--jn-color-text-tertiary);
  background: var(--jn-color-surface-solid);
}

.warn {
  color: var(--jn-color-warning);
}

.danger {
  display: block;
  color: var(--jn-color-text-tertiary);
}

.btn {
  padding: 22rpx 0;
  font-size: 27rpx;
  font-weight: 600;
  color: var(--jn-color-text-inverse);
  text-align: center;
  background: var(--jn-color-primary);
  border-radius: 999rpx;

  &:active {
    opacity: 0.85;
  }
}

.btn--off {
  opacity: 0.5;
}
</style>
