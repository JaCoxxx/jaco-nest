<script setup lang="ts">
import { getSharedThreeRuntime } from './runtime'

definePage({ layout: 'blank' })

onLoad(() => {
  ;(globalThis as Record<string, unknown>).__jnGetSharedThreeRuntime = getSharedThreeRuntime
})

defineExpose({
  getSharedThreeRuntime,
})
</script>

<template>
  <view />
</template>
