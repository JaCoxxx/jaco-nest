<script setup lang="ts">
import { loadCoreChapterByNum } from './loader'

definePage({ layout: 'blank' })

onLoad(() => {
  ;(globalThis as any).__htlbCoreChapterLoader = loadCoreChapterByNum
})

defineExpose({
  loadCoreChapterByNum,
})
</script>

<template>
  <view />
</template>
