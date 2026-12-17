<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { exportBackupJson, importBackupJson } from '@/utils/backup'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  'restored': []
}>()

const { t } = useI18n()
const themeStore = useThemeStore()
const localeStore = useLocaleStore()
const importText = ref('')

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

function handleExport() {
  const code = exportBackupJson()
  uni.setClipboardData({
    data: code,
    success: () => {
      uni.showToast({ icon: 'none', title: t('portal.backup.exportToast') })
    },
  })
}

function handleImport() {
  if (!importText.value.trim()) {
    uni.showToast({ icon: 'none', title: t('portal.backup.importEmpty') })
    return
  }
  const result = importBackupJson(importText.value)
  if (!result.ok) {
    uni.showToast({ icon: 'none', title: t('portal.backup.importInvalid') })
    return
  }
  themeStore.initTheme()
  localeStore.initLocale()
  importText.value = ''
  visible.value = false
  emit('restored')
  uni.showToast({
    icon: 'none',
    title: t('portal.backup.importSuccess', { count: result.count }),
  })
}
</script>

<template>
  <JnDrawer
    v-model="visible"
    position="bottom"
    :title="t('portal.backup.title')"
    height="70vh"
    :z-index="2006"
  >
    <view class="backup-sheet">
      <text class="jn-text-secondary block text-[24rpx] leading-[1.6]">
        {{ t('portal.backup.desc') }}
      </text>

      <view class="jn-btn--primary backup-btn mt-[24rpx]" @click="handleExport">
        <view class="i-carbon-copy h-[28rpx] w-[28rpx]" />
        <text>{{ t('portal.backup.exportBtn') }}</text>
      </view>

      <view class="backup-divider mt-[30rpx] pt-[26rpx]">
        <text class="jn-text-primary block text-[26rpx] font-bold">
          {{ t('portal.backup.importTitle') }}
        </text>
        <textarea
          v-model="importText"
          class="backup-textarea jn-text-primary mt-[14rpx]"
          :placeholder="t('portal.backup.importPlaceholder')"
          placeholder-class="jn-text-tertiary"
          :maxlength="-1"
        />
        <view class="jn-btn--secondary backup-btn mt-[18rpx]" @click="handleImport">
          <view class="i-carbon-upload h-[28rpx] w-[28rpx]" />
          <text>{{ t('portal.backup.importBtn') }}</text>
        </view>
      </view>
    </view>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.backup-sheet {
  padding-bottom: 32rpx;
}

.backup-btn {
  display: flex;
  gap: 10rpx;
  align-items: center;
  justify-content: center;
  height: 82rpx;
  font-size: 26rpx;
  font-weight: 600;
}

.backup-divider {
  border-top: 1rpx solid var(--jn-color-divider);
}

.backup-textarea {
  width: 100%;
  height: 180rpx;
  padding: 18rpx;
  font-size: 22rpx;
  line-height: 1.5;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: var(--jn-radius-control);
  box-sizing: border-box;
}
</style>
