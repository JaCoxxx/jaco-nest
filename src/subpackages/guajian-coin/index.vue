<script setup lang="ts">
import { getGuajianCoinAssets } from './runtime'

// 通过 onLoad + defineExpose 强制保留 runtime.ts 导出，防止 Rollup 生产构建将分包入口 tree-shake 为空文件。
onLoad(() => {
  ;(globalThis as Record<string, unknown>).__jnGetGuajianCoinAssets = getGuajianCoinAssets
})

defineExpose({
  getGuajianCoinAssets,
})
</script>

<template>
  <view />
</template>
