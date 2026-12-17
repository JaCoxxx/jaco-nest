<script setup lang="ts">
import type { ThemeName } from '@/stores/theme'

import amberNightPreview from '@/theme/amber-night-preview.jpg'
import amberNight from '@/theme/amber-night.jpg'
import arcticCircuit from '@/theme/assets/arctic-circuit.jpg'
import baguaTaoist from '@/theme/assets/bagua-taoist.jpg'
import inkLandscape from '@/theme/assets/ink-landscape.jpg'
import jadeScroll from '@/theme/assets/jade-scroll.jpg'
import neonMatrix from '@/theme/assets/neon-matrix.jpg'
import quantumViolet from '@/theme/assets/quantum-violet.jpg'
import sapphireOrbit from '@/theme/assets/sapphire-orbit.jpg'
import vermilionPalace from '@/theme/assets/vermilion-palace.jpg'
import deepOceanPreview from '@/theme/deep-ocean-preview.jpg'
import deepOcean from '@/theme/deep-ocean.jpg'
import duskBlushPreview from '@/theme/dusk-blush-preview.jpg'
import duskBlush from '@/theme/dusk-blush.jpg'
import morningMistPreview from '@/theme/morning-mist-preview.jpg'
import morningMist from '@/theme/morning-mist.jpg'
import obsidianGoldPreview from '@/theme/obsidian-gold-preview.jpg'
import obsidianGold from '@/theme/obsidian-gold.jpg'

const props = defineProps<{
  theme?: ThemeName
  preview?: boolean
}>()

const { currentTheme } = storeToRefs(useThemeStore())
const themeImages: Partial<Record<ThemeName, string>> = {
  'morning-mist': morningMist,
  'deep-ocean': deepOcean,
  'amber-night': amberNight,
  'dusk-blush': duskBlush,
  'obsidian-gold': obsidianGold,
  'ink-landscape': inkLandscape,
  'vermilion-palace': vermilionPalace,
  'jade-scroll': jadeScroll,
  'bagua-taoist': baguaTaoist,
  'neon-matrix': neonMatrix,
  'quantum-violet': quantumViolet,
  'arctic-circuit': arcticCircuit,
  'sapphire-orbit': sapphireOrbit,
}

const previewImages: Partial<Record<ThemeName, string>> = {
  'morning-mist': morningMistPreview,
  'deep-ocean': deepOceanPreview,
  'amber-night': amberNightPreview,
  'dusk-blush': duskBlushPreview,
  'obsidian-gold': obsidianGoldPreview,
}

const imageSrc = computed(() => {
  const theme = props.theme || currentTheme.value
  return props.preview ? previewImages[theme] || themeImages[theme] : themeImages[theme]
})
</script>

<template>
  <image
    v-if="imageSrc"
    class="jn-theme-image"
    :class="{ 'jn-theme-image--preview': preview }"
    :src="imageSrc"
    mode="aspectFill"
  />
</template>

<style scoped>
.jn-theme-image {
  position: fixed;
  z-index: 0;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  opacity: .88;
}

.jn-theme-image--preview {
  position: absolute;
  opacity: 1;
}
</style>
