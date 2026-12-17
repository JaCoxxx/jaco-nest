import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import Uni from '@uni-helper/plugin-uni'
import UniHelperComponents from '@uni-helper/vite-plugin-uni-components'
import UniHelperManifest from '@uni-helper/vite-plugin-uni-manifest'
import UniHelperPages from '@uni-helper/vite-plugin-uni-pages'
import UnoCSS from 'unocss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import { defineConfig } from 'vite'
import UniPolyfill from 'vite-plugin-uni-polyfill'
import { selectedDefaultTheme, selectedMiniApp, selectedSubPackageDirectories } from './miniapps.config'

function toKebabCase(name: string) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

function resolveUniModule(name: string) {
  if (!name.startsWith('Uni'))
    return

  const componentName = toKebabCase(name)
  const source = `src/uni_modules/${componentName}/${componentName}.vue`
  if (!existsSync(resolve(process.cwd(), source)))
    return

  return {
    name,
    from: `@/uni_modules/${componentName}/${componentName}.vue`,
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    __DEFAULT_THEME__: JSON.stringify(selectedDefaultTheme),
    __MINI_APP_ID__: JSON.stringify(selectedMiniApp.id),
  },
  resolve: {
    alias: {
      // 使用自包含 runtime ESM 产物，避免 @intlify/* 在 pnpm workspace 下的版本/解析冲突，
      // 同时完全规避小程序端禁用 eval/new Function 的限制（配合自定义 messageCompiler）。
      'vue-i18n': 'vue-i18n/dist/vue-i18n.runtime.esm-browser.prod.js',
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // 当前 uni-app 依赖的 Vite 5.2 内部仍调用 Sass legacy API；静默其已知弃用提示。
        silenceDeprecations: ['legacy-js-api'],
      },
    },
  },
  plugins: [
    // https://uni-helper.js.org/vite-plugin-uni-manifest
    UniHelperManifest(),
    // https://uni-helper.js.org/vite-plugin-uni-pages
    UniHelperPages({
      dts: false,
      dir: selectedMiniApp.sourceDir,
      homePage: selectedMiniApp.homePage,
      subPackages: selectedSubPackageDirectories,
      exclude: ['node_modules', '.git', '**/__*__/**', '**/components/**'],
    }),
    // https://uni-helper.js.org/vite-plugin-uni-components
    UniHelperComponents({
      dts: 'src/components.d.ts',
      directoryAsNamespace: true,
      resolvers: [resolveUniModule],
    }),
    // https://uni-helper.js.org/plugin-uni
    Uni(),
    UniPolyfill(),
    // https://github.com/antfu/unplugin-auto-import
    AutoImport({
      imports: ['vue', '@vueuse/core', 'uni-app', 'pinia'],
      dts: 'src/auto-imports.d.ts',
      dirs: ['src/composables', 'src/stores', 'src/utils'],
      vueTemplate: true,
    }),
    // https://github.com/antfu/unocss
    // see unocss.config.ts for config
    UnoCSS(),
    {
      name: 'split-three-chunk',
      enforce: 'post',
      configResolved(config) {
        if (!process.env.UNI_PLATFORM?.startsWith('mp-'))
          return
        const output = config.build.rollupOptions.output
        if (!output || Array.isArray(output) || typeof output.manualChunks !== 'function')
          return

        const orig = output.manualChunks
        const subPkgRoots = selectedSubPackageDirectories
          .map(dir => dir.replace(/^src\//, '').replace(/\/$/, ''))
          .filter(Boolean)

        let resolvedThreeChunk: string | null = null

        const resolveThreeTargetChunk = (
          startId: string,
          getModuleInfo: (id: string) => { importers?: readonly string[], dynamicImporters?: readonly string[] } | null,
        ) => {
          if (resolvedThreeChunk)
            return resolvedThreeChunk

          // 单应用独立打包（无分包）直接归入当前包公共 vendor-three
          if (subPkgRoots.length === 0) {
            resolvedThreeChunk = 'common/vendor-three'
            return resolvedThreeChunk
          }

          const visited = new Set<string>()
          const queue: string[] = [startId]
          const matchedSubPkgs = new Set<string>()
          let usedInMainPkg = false

          while (queue.length > 0) {
            const cur = queue.shift()!
            if (visited.has(cur))
              continue
            visited.add(cur)

            const info = getModuleInfo(cur)
            const importers = [
              ...(info?.importers || []),
              ...(info?.dynamicImporters || []),
            ]

            for (const imp of importers) {
              const normalized = imp.replace(/\\/g, '/')
              if (normalized.includes('node_modules')) {
                queue.push(imp)
                continue
              }
              const subRoot = subPkgRoots.find(root => normalized.includes(`/src/${root}/`))
              if (subRoot) {
                matchedSubPkgs.add(subRoot)
                continue
              }
              if (normalized.includes('/src/pages/') || normalized.endsWith('/src/main.ts') || normalized.endsWith('/src/App.vue')) {
                usedInMainPkg = true
                continue
              }
              queue.push(imp)
            }
          }

          // 仅单个分包使用时自动落入该分包节省主包体积；多方共用时自动提升到公共 common/vendor-three
          resolvedThreeChunk = (!usedInMainPkg && matchedSubPkgs.size === 1)
            ? `${[...matchedSubPkgs][0]}/vendor-three`
            : 'common/vendor-three'
          return resolvedThreeChunk
        }

        output.manualChunks = (id, meta) => {
          const normalized = id.replace(/\\/g, '/')
          const isSharedThreeRuntime = normalized.endsWith('/src/subpackages/shared-three/runtime.ts')
          if (isSharedThreeRuntime && subPkgRoots.includes('subpackages/shared-three'))
            return 'subpackages/shared-three/runtime'
          const isGuajianCoinRuntime = normalized.endsWith('/src/subpackages/guajian-coin/runtime.ts')
          if (isGuajianCoinRuntime && subPkgRoots.includes('subpackages/guajian-coin'))
            return 'subpackages/guajian-coin/runtime'
          const isThreeModule = normalized.includes('node_modules') && normalized.includes('/three/')
          if (isThreeModule) {
            if (subPkgRoots.includes('subpackages/shared-three'))
              return 'subpackages/shared-three/vendor-three'
            return resolveThreeTargetChunk(id, meta.getModuleInfo)
          }
          return orig(id, meta)
        }
      },
    },
    {
      name: 'emit-guajian-coin-static',
      generateBundle() {
        if (!process.env.UNI_PLATFORM?.startsWith('mp-'))
          return
        if (!selectedSubPackageDirectories.includes('src/subpackages/guajian-coin'))
          return
        const staticDir = resolve(process.cwd(), 'src/subpackages/guajian-coin/static')
        if (!existsSync(staticDir))
          return
        for (const fileName of readdirSync(staticDir)) {
          if (!/\.(?:png|jpg|jpeg|webp)$/i.test(fileName))
            continue
          this.emitFile({
            type: 'asset',
            fileName: `subpackages/guajian-coin/static/${fileName}`,
            source: readFileSync(resolve(staticDir, fileName)),
          })
        }
      },
    },
  ],
})
