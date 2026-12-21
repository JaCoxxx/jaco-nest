# 拾光匣 · jaco-nest

基于 **Vue 3 + TypeScript + Vite + uni-app + UnoCSS + Pinia + Three.js** 构建的同仓库多小程序工程，支持一套源码分别产出 **拾光匣（聚合版）** 与 **问序（独立版）** 等微信小程序及 H5 应用。

---

## 模块与应用矩阵

所有应用均在 [`miniapps.config.json`](./miniapps.config.json) 中统一注册，支持独立构建、独立上传，或作为分包聚合进主小程序：

| 应用标识 | 名称 | 源码目录 | 微信 AppID | 说明 |
| --- | --- | --- | --- | --- |
| `all` | **拾光匣** | `src/pages` | `wxfd5d4c43d1f9dcdb` | 聚合主小程序，收录问序、做饭指南、人生指南、今日衣色等全部业务分包 |
| `guajian` | **问序** | `src/subpackages/guajian` | `wxd939e6a0f10f2091` | 传统文化卦象记录与解读（3D 抛铜钱起卦、六十四卦典藏、默认「太极八卦」主题） |
| `howtocook` | **做饭指南** | `src/subpackages/howtocook` | `wxfd5d4c43d1f9dcdb` | 基于 `Anduin2017/HowToCook` 的离线量化菜谱、买菜清单、专注做饭计时器与做过记录 |
| `howtolivebetter` | **人生指南** | `src/subpackages/howtolivebetter` | `wxfd5d4c43d1f9dcdb` | 基于 `eternity4719/HowToLiveBetter` 的循证生活决策手册（沉浸式阅读、证据等级筛选、本地想法与长按摘录） |
| `pregnancy` | **孕期手账** | `src/subpackages/pregnancy` | `wxfd5d4c43d1f9dcdb` | 记录末次月经/预产期，自动换算孕周，按阶段给出待办清单、就医提醒与体重/日常记录 |

### 运行时共享 / 异步分包

为严格控制微信小程序单包 2 MB 体积限制，重资源与公共 3D 引擎均通过原生分包异步化（`require.async` / 动态 `import()`）按需加载，**0 字节占用主包**：

- `src/subpackages/shared-three`：公共 Three.js 0.187 运行时（含小程序 `AbortController` / `DOMException` polyfill 与跨平台 WebGL 渲染封装），供「问序」与「今日衣色」共同复用。
- `src/subpackages/guajian-coin`：问序 512×512 无损 PNG 高清铜钱贴图分包，独立启动或从拾光匣进入问序首页时自动在后台静默预加载。
- `src/subpackages/daily-color`：今日衣色 3D 穿搭试色模块（内置轻量 A-Pose GLB 人模，支持男女体型与裤裙/丝袜/外套组合切换）。
- `src/subpackages/howtolivebetter-chapters`：人生指南第 11–35 章数据分包，阅读时按需加载。

---

## 核心特性

- **26 套主题皮肤**：涵盖轻盈纸感、经典古风、太极八卦、深色夜幕与科技风格；小程序端同步原生窗口底色与状态栏颜色，切换页面无闪白；支持按应用在 `miniapps.config.json` 配置 `defaultTheme`。
- **中英双语**：内置 `vue-i18n`（自定义无 `eval` 编译器，完全兼容微信小程序安全策略）。
- **纯本地数据 & 备份**：收藏、记录、想法、摘录等数据均本地持久化存储，支持 JSON 一键导出与导入恢复。
- **统一基础组件**：自动导入 `JnPageLayout`、`JnAppHeader`、`JnDrawer`、`JnDialog`、`JnThemeImage` 等 `Jn*` 组件，适配各端状态栏与安全区。

---

## 目录结构

```text
.
├── miniapps.config.json        # 多小程序注册表（名称、首页、AppID、默认主题、运行时分包）
├── miniapps.config.ts          # 构建期读取并解析当前目标应用配置
├── vite.config.ts              # Vite + uni-app + Three.js 分包路由与静态资源发射配置
├── scripts/                    # 多应用开发/构建、微信 CI 上传、第三方数据子模块同步脚本
├── vendor/                     # 外部数据源 git submodules（HowToCook / HowToLiveBetter）
├── test/                       # Vitest 单元测试
└── src/
    ├── pages/                  # 聚合版主包页面（首页、主题、关于等）
    ├── components/             # 全局通用 Jn* 组件
    ├── stores/                 # Pinia 状态（主题、语言等）
    ├── theme/                  # 26 套主题样式与背景图资源
    ├── i18n/                   # 中英文语言包
    ├── utils/                  # Three.js / 铜钱预加载 / 本地备份等公共工具
    └── subpackages/            # 业务与运行时分包
        ├── guajian/            # 问序
        ├── guajian-coin/       # 问序高清铜钱贴图分包
        ├── daily-color/        # 今日衣色 3D 穿搭
        ├── howtocook/          # 做饭指南
        ├── howtolivebetter/    # 人生指南
        ├── howtolivebetter-chapters/ # 人生指南扩展章节分包
        ├── pregnancy/          # 孕期手账
        └── shared-three/       # 公共 Three.js 运行时分包
```

---

## 快速开始

### 环境要求

- Node.js `>= 22`（仓库已配置 [`mise.toml`](./mise.toml)）
- pnpm `9.15.4`

```bash
# 1. 拉取外部数据子模块（首次克隆或需要重新同步菜谱/人生指南数据时）
git submodule update --init --recursive

# 2. 安装依赖
pnpm install

# 3. 启动聚合版 H5 / 微信小程序开发
pnpm dev
pnpm dev:wx
```

---

## 常用命令

### 开发与构建

```bash
# 聚合版「拾光匣」
pnpm dev:all            # H5 开发
pnpm dev:all:wx         # 微信小程序开发
pnpm app:build all wx   # 微信小程序生产构建 -> dist/build/all/mp-weixin

# 独立版「问序」
pnpm dev:guajian        # H5 开发
pnpm dev:guajian:wx     # 微信小程序开发
pnpm build:guajian      # H5 生产构建
pnpm build:guajian:wx   # 微信小程序生产构建 -> dist/build/guajian/mp-weixin

# 其他单应用开发 / 构建（通用格式：pnpm app:<dev|build> <appId> <h5|wx>）
pnpm app:dev howtocook h5
pnpm app:build howtolivebetter wx

# 一键构建全部应用
pnpm build:all          # 微信小程序
pnpm build:all:h5       # H5
```

### 数据同步、校验与测试

```bash
# 从 vendor/ 子模块重新编译离线结构化数据
pnpm sync:howtocook
pnpm sync:howtolivebetter

# 类型检查、单元测试与代码规范检查
pnpm type-check
pnpm test
pnpm lint
```

---

## 微信小程序预览与上传（CI）

项目集成官方 `miniprogram-ci`，每次预览/上传前会自动重新构建对应应用并校验产物完整性：

```bash
# 生成预览二维码（输出到 dist/preview/<appId>.jpg）
pnpm app:ci preview guajian

# 上传代码到微信公众平台
pnpm app:ci upload guajian
pnpm app:ci upload all

# 临时覆盖私钥、版本号与备注
WECHAT_PRIVATE_KEY_PATH=/abs/path/private.key \
WECHAT_MINIPROGRAM_VERSION=1.0.3 \
WECHAT_MINIPROGRAM_DESC='功能更新' \
pnpm app:ci upload guajian
```

> 上传私钥（`scripts/private.*.key`）仅保存在本地或 CI Secret 中，已通过 `.gitignore` 忽略，**切勿提交到仓库**。

### GitHub Actions 自动上传

工作流定义位于 [`.github/workflows/wechat-miniprogram.yml`](./.github/workflows/wechat-miniprogram.yml)。为对应应用创建同名 GitHub Environment（如 `guajian`、`all`），并配置 Secret `WECHAT_MINIPROGRAM_PRIVATE_KEY`，即可在 Actions 页面手动触发对应版本的构建与上传。

---

## 新增小程序指引

1. 在 `src/subpackages/<appId>` 下创建页面、组件与资源目录。
2. 在 [`miniapps.config.json`](./miniapps.config.json) 的 `apps` 中注册应用信息（`name`、`sourceDir`、`homePage`、`includeInAggregate`、`defaultTheme`、`weixin` 等）。
3. 执行 `pnpm app:build <appId> wx` 验证独立打包，或 `pnpm app:build all wx` 验证聚合分包。

---

## 第三方数据与开源致谢

- 做饭指南数据源自 [Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook)，详见 [`src/subpackages/howtocook/data/THIRD_PARTY_NOTICES.md`](./src/subpackages/howtocook/data/THIRD_PARTY_NOTICES.md)。
- 人生指南数据源自 [eternity4719/HowToLiveBetter](https://github.com/eternity4719/HowToLiveBetter)。
- 3D 穿搭人模基于 MIT 协议模型资产离线烘焙。
