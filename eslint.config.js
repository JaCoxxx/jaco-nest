import uni from '@uni-helper/eslint-config'

export default uni(
  {
    unocss: true,
  },
  {
    // 第三方组件库与导入的数据文件不参与风格检查：
    // uni_modules 是 DCloud 官方组件，zhouyi.ts 是 @freizl/yijing 的原文数据，
    // 重新导入时会被原始格式覆盖，强行 fix 只会制造无意义的 diff。
    // README 里的示例代码块也一并跳过，文档示例不等于可编译源码。
    ignores: [
      'dist/**',
      'vendor/**',
      'src/uni_modules/**',
      'src/subpackages/guajian/data/zhouyi.ts',
      'src/subpackages/howtocook/data/generated/**',
      'src/subpackages/howtolivebetter/data/generated/**',
      'src/subpackages/howtolivebetter-chapters/chapters/**',
      '**/*.md',
    ],
  },
  {
    files: ['src/subpackages/guajian/components/CoinModel3D.vue'],
    rules: {
      // WebGL 渲染器样板代码：纹理绑定、矩阵设置按调用顺序单行串联，
      // 拆成逐语句反而增加阅读跳转。
      'style/max-statements-per-line': 'off',
    },
  },
)
