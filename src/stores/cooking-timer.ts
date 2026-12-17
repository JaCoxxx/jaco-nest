import type { CookingTimerItem } from '@/subpackages/howtocook/types'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { i18n } from '@/i18n'

export interface StartCookingTimerPayload {
  label: string
  seconds: number
  recipeId?: string
}

export const useCookingTimerStore = defineStore('cooking-timer', () => {
  const timers = ref<CookingTimerItem[]>([])
  let ticker: ReturnType<typeof setInterval> | null = null

  const runningCount = computed(() => timers.value.filter(item => item.status === 'running').length)
  const doneCount = computed(() => timers.value.filter(item => item.status === 'done').length)
  const activeCount = computed(() => timers.value.length)

  // 悬浮胶囊优先展示“已到点”的计时器，其次展示剩余时间最短的运行中计时器。
  const primaryTimer = computed<CookingTimerItem | undefined>(() => {
    const done = timers.value.find(item => item.status === 'done')
    if (done)
      return done
    const running = timers.value
      .filter(item => item.status === 'running')
      .sort((a, b) => a.remainingSeconds - b.remainingSeconds)
    if (running.length)
      return running[0]
    return timers.value[0]
  })

  function stopTickerIfIdle() {
    if (ticker && !timers.value.some(item => item.status === 'running')) {
      clearInterval(ticker)
      ticker = null
    }
  }

  function notifyTimerDone(timer: CookingTimerItem) {
    try {
      uni.vibrateLong?.({})
    }
    catch {
      // H5 或不支持震动的环境忽略
    }
    try {
      const title = i18n.global.t('howtocook.timer.timeUpToast', { label: timer.label })
      uni.showToast({
        icon: 'none',
        title,
        duration: 3000,
      })
    }
    catch {
      // 测试环境忽略
    }
  }

  function tickOnce() {
    let finished: CookingTimerItem | null = null
    timers.value = timers.value.map((item) => {
      if (item.status !== 'running')
        return item
      const nextRemaining = Math.max(0, item.remainingSeconds - 1)
      if (nextRemaining === 0) {
        const doneItem: CookingTimerItem = {
          ...item,
          remainingSeconds: 0,
          status: 'done',
        }
        finished = doneItem
        return doneItem
      }
      return {
        ...item,
        remainingSeconds: nextRemaining,
      }
    })
    if (finished)
      notifyTimerDone(finished)
    stopTickerIfIdle()
  }

  function ensureTicker() {
    if (ticker)
      return
    ticker = setInterval(tickOnce, 1000)
  }

  function startTimer(payload: StartCookingTimerPayload): CookingTimerItem {
    const safeSeconds = Math.max(5, Math.round(payload.seconds))
    const item: CookingTimerItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: payload.label.trim() || 'Timer',
      initialSeconds: safeSeconds,
      totalSeconds: safeSeconds,
      remainingSeconds: safeSeconds,
      status: 'running',
      recipeId: payload.recipeId,
      createdAt: Date.now(),
    }
    timers.value = [item, ...timers.value]
    ensureTicker()
    return item
  }

  function pauseTimer(id: string) {
    timers.value = timers.value.map(item => (
      item.id === id && item.status === 'running'
        ? { ...item, status: 'paused' }
        : item
    ))
    stopTickerIfIdle()
  }

  function resumeTimer(id: string) {
    timers.value = timers.value.map(item => (
      item.id === id && item.status === 'paused' && item.remainingSeconds > 0
        ? { ...item, status: 'running' }
        : item
    ))
    if (timers.value.some(item => item.status === 'running'))
      ensureTicker()
  }

  function toggleTimer(id: string) {
    const target = timers.value.find(item => item.id === id)
    if (!target)
      return
    if (target.status === 'running')
      pauseTimer(id)
    else if (target.status === 'paused')
      resumeTimer(id)
    else
      resetTimer(id, true)
  }

  function addSeconds(id: string, deltaSeconds: number) {
    timers.value = timers.value.map((item) => {
      if (item.id !== id)
        return item
      const nextRemaining = Math.max(1, item.remainingSeconds + deltaSeconds)
      return {
        ...item,
        totalSeconds: Math.max(item.totalSeconds, nextRemaining),
        remainingSeconds: nextRemaining,
        status: item.status === 'done' ? 'running' : item.status,
      }
    })
    if (timers.value.some(item => item.status === 'running'))
      ensureTicker()
  }

  function resetTimer(id: string, autoStart = false) {
    timers.value = timers.value.map(item => (
      item.id === id
        ? {
            ...item,
            totalSeconds: item.initialSeconds,
            remainingSeconds: item.initialSeconds,
            status: autoStart ? 'running' : 'paused',
          }
        : item
    ))
    if (autoStart)
      ensureTicker()
    else
      stopTickerIfIdle()
  }

  function removeTimer(id: string) {
    timers.value = timers.value.filter(item => item.id !== id)
    stopTickerIfIdle()
  }

  function clearDoneTimers() {
    timers.value = timers.value.filter(item => item.status !== 'done')
    stopTickerIfIdle()
  }

  return {
    timers,
    runningCount,
    doneCount,
    activeCount,
    primaryTimer,
    startTimer,
    pauseTimer,
    resumeTimer,
    toggleTimer,
    addSeconds,
    resetTimer,
    removeTimer,
    clearDoneTimers,
    tickOnce,
  }
})
