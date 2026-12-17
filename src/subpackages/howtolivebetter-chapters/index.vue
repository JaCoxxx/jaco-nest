<script setup lang="ts">
import { loadExtendedChapterByNum } from './loader'

definePage({ layout: 'blank' })

onLoad(() => {
  ;(globalThis as any).__htlbExtendedChapterLoader = loadExtendedChapterByNum
})

defineExpose({
  loadExtendedChapterByNum,
})
</script>

<template>
  <view />
</template>
