import { presetUni } from '@uni-helper/unocss-preset-uni'
import {
  defineConfig,
  presetIcons,
} from 'unocss'

export default defineConfig({
  // uni-app MP 编译已改写 SFC，再经 UnoCSS transformer 处理会触发
  // MagicString 的二次编辑冲突。项目只使用 class 模式，因此关闭 attributify。
  transformers: [],
  presets: [
    presetUni({ attributify: false }),
    presetIcons({
      scale: 1.2,
      warn: true,
      extraProperties: {
        'display': 'inline-block',
        'vertical-align': 'middle',
      },
      // HBuilderX 必须针对要使用的 Collections 做异步导入
      // collections: {
      //   carbon: () => import('@iconify-json/carbon/icons.json').then(i => i.default),
      // },
    }),
  ],
})
