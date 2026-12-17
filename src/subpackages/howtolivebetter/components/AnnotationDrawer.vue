<script setup lang="ts">
import type { ReaderNote } from '../types'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  modelValue: boolean
  initialQuote?: string
  contextLabel?: string
  notes?: ReaderNote[]
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  'saveNote': [payload: { quote: string, content: string }]
  'shareQuote': [quote: string]
  'removeNote': [id: string]
}>()

const { t } = useI18n()
const quoteText = ref('')
const noteText = ref('')
const showQuoteEditor = ref(false)
const safeBottom = ref(0)

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const sortedNotes = computed(() =>
  [...(props.notes || [])].sort((a, b) => b.createdAt - a.createdAt),
)

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      quoteText.value = (props.initialQuote || '').trim()
      noteText.value = ''
      showQuoteEditor.value = false
    }
  },
)

onMounted(() => {
  try {
    safeBottom.value = uni.getWindowInfo().safeAreaInsets?.bottom || 0
  }
  catch {
    safeBottom.value = 0
  }
})

function formatDate(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function pasteFromClipboard() {
  uni.getClipboardData({
    success: (res) => {
      if (res.data && res.data.trim()) {
        quoteText.value = res.data.trim().slice(0, 300)
        showQuoteEditor.value = true
      }
      else {
        uni.showToast({ icon: 'none', title: t('howtolivebetter.annotation.clipboardEmpty') })
      }
    },
  })
}

function handleShare() {
  const quote = quoteText.value.trim()
  if (!quote) {
    uni.showToast({ icon: 'none', title: t('howtolivebetter.annotation.needQuote') })
    return
  }
  visible.value = false
  emit('shareQuote', quote)
}

function handleSaveNote() {
  const content = noteText.value.trim()
  if (!content) {
    uni.showToast({ icon: 'none', title: t('howtolivebetter.annotation.needNote') })
    return
  }
  emit('saveNote', { quote: quoteText.value.trim(), content })
  noteText.value = ''
}
</script>

<template>
  <JnDrawer
    v-model="visible"
    position="bottom"
    :title="t('howtolivebetter.annotation.qidianDrawerTitle')"
    height="74vh"
    :show-footer="true"
    :z-index="2008"
  >
    <view class="qd-drawer">
      <!-- 顶部：本条原文摘录卡片 -->
      <view v-if="contextLabel || quoteText" class="qd-origin">
        <view class="flex items-center justify-between gap-[12rpx]">
          <text v-if="contextLabel" class="jn-primary text-[21rpx] font-semibold">
            {{ contextLabel }}
          </text>
          <view class="flex items-center gap-[16rpx]">
            <text class="jn-text-tertiary text-[20rpx]" @click="showQuoteEditor = !showQuoteEditor">
              {{ showQuoteEditor ? t('common.cancel') : t('howtolivebetter.annotation.quoteLabel') }}
            </text>
            <text v-if="quoteText" class="jn-primary text-[20rpx]" @click="handleShare">
              {{ t('howtolivebetter.annotation.shareAction') }}
            </text>
          </view>
        </view>
        <text v-if="quoteText && !showQuoteEditor" class="qd-origin__quote jn-text-secondary">
          {{ quoteText }}
        </text>
        <view v-if="showQuoteEditor" class="mt-[10rpx]">
          <textarea
            v-model="quoteText"
            class="qd-quote-input jn-text-primary"
            :placeholder="t('howtolivebetter.annotation.quotePlaceholder')"
            placeholder-class="jn-text-tertiary"
            :maxlength="300"
          />
          <text class="jn-primary mt-[6rpx] inline-block text-[20rpx]" @click="pasteFromClipboard">
            {{ t('howtolivebetter.annotation.pasteClipboard') }}
          </text>
        </view>
      </view>

      <!-- 数量标题 -->
      <view class="qd-bar">
        <text class="jn-text-primary text-[24rpx] font-bold">
          {{ t('howtolivebetter.annotation.qidianCount', { count: sortedNotes.length }) }}
        </text>
      </view>

      <!-- 纯本地想法列表（按时间倒序） -->
      <view class="qd-list">
        <view v-if="!sortedNotes.length" class="qd-empty">
          <view class="i-carbon-chat jn-text-tertiary mb-[10rpx] h-[44rpx] w-[44rpx]" />
          <text class="jn-text-tertiary text-[23rpx] leading-[1.6]">
            {{ t('howtolivebetter.annotation.qidianEmpty') }}
          </text>
        </view>

        <view
          v-for="item in sortedNotes"
          :key="item.id"
          class="qd-item"
        >
          <view class="qd-item__head">
            <text class="jn-text-tertiary text-[21rpx]">
              {{ formatDate(item.createdAt) }}
            </text>
            <view class="qd-op-btn" @click="emit('removeNote', item.id)">
              <view class="i-carbon-trash-can h-[24rpx] w-[24rpx]" />
            </view>
          </view>
          <text v-if="item.quote && item.quote !== quoteText" class="qd-item__quote jn-text-tertiary">
            「{{ item.quote }}」
          </text>
          <text class="qd-item__body jn-text-primary" user-select>
            {{ item.content }}
          </text>
        </view>
      </view>
    </view>

    <!-- 始终固定在抽屉底部的发言栏（与右侧发布按钮严格等高对齐） -->
    <template #footer>
      <view class="qd-composer" :style="{ paddingBottom: `${safeBottom}px` }">
        <input
          v-model="noteText"
          class="qd-input jn-text-primary"
          :placeholder="t('howtolivebetter.annotation.qidianPlaceholder')"
          placeholder-class="jn-text-tertiary"
          :maxlength="600"
          confirm-type="send"
          @confirm="handleSaveNote"
        >
        <view class="jn-btn--primary qd-send-btn" @click="handleSaveNote">
          <text>{{ t('howtolivebetter.annotation.qidianSend') }}</text>
        </view>
      </view>
    </template>
  </JnDrawer>
</template>

<style lang="scss" scoped>
.qd-drawer {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.qd-origin {
  padding: 16rpx 18rpx;
  border-radius: 14rpx;
  border-left: 6rpx solid var(--jn-color-primary);
  background: var(--jn-color-surface-muted);
}

.qd-origin__quote {
  display: -webkit-box;
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.6;
  overflow: hidden;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.qd-quote-input {
  width: 100%;
  height: 110rpx;
  padding: 12rpx 14rpx;
  font-size: 22rpx;
  line-height: 1.55;
  background: var(--jn-color-surface);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 10rpx;
  box-sizing: border-box;
}

.qd-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4rpx 2rpx;
}

.qd-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  min-height: 220rpx;
}

.qd-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 56rpx 24rpx;
  text-align: center;
}

.qd-item {
  padding: 18rpx 20rpx;
  border-radius: 14rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-divider);
}

.qd-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.qd-op-btn {
  display: inline-flex;
  align-items: center;
  padding: 6rpx 10rpx;
  color: var(--jn-color-text-tertiary);
}

.qd-item__quote {
  display: block;
  margin-top: 10rpx;
  padding-left: 12rpx;
  border-left: 4rpx solid var(--jn-color-border);
  font-size: 21rpx;
  line-height: 1.5;
}

.qd-item__body {
  display: block;
  margin-top: 10rpx;
  font-size: 25rpx;
  line-height: 1.65;
}

.qd-composer {
  display: flex;
  align-items: center;
  gap: 14rpx;
  width: 100%;
  box-sizing: border-box;
}

.qd-input {
  flex: 1;
  min-width: 0;
  height: 76rpx;
  padding: 0 22rpx;
  font-size: 25rpx;
  line-height: 76rpx;
  background: var(--jn-color-surface-muted);
  border: 1rpx solid var(--jn-color-border);
  border-radius: 14rpx;
  box-sizing: border-box;
}

.qd-send-btn {
  flex-shrink: 0;
  height: 76rpx;
  padding: 0 30rpx;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 14rpx;
  font-size: 25rpx;
  font-weight: 600;
  box-sizing: border-box;
}
</style>
