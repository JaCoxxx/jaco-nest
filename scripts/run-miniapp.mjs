import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import { generateInitialPagesJson, generateMiniAppRouteTypes, normalizePlatform, projectRoot, resolveMiniApp, resolveOutputDirectory } from './miniapp-config.mjs'

const [action, appName, platformName, ...rawOptions] = process.argv.slice(2)

if (!['dev', 'build'].includes(action))
  throw new Error('请指定 dev 或 build，例如：pnpm app:build guajian wx')

function loadEnvFile(filePath, targetEnv) {
  if (!existsSync(filePath))
    return
  const content = readFileSync(filePath, 'utf8')
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#'))
      continue
    const eqIndex = line.indexOf('=')
    if (eqIndex <= 0)
      continue
    const key = line.slice(0, eqIndex).trim()
    if (!key || Object.prototype.hasOwnProperty.call(targetEnv, key))
      continue
    let value = line.slice(eqIndex + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith('\'') && value.endsWith('\'')))
      value = value.slice(1, -1)
    targetEnv[key] = value
  }
}

function loadEnvInto(targetEnv, mode) {
  const candidates = [`.env.${mode}.local`, `.env.${mode}`, '.env.local', '.env']
  for (const fileName of candidates)
    loadEnvFile(resolve(projectRoot, fileName), targetEnv)
}

const miniApp = resolveMiniApp(appName)
const platform = normalizePlatform(platformName)
const outputDirectory = resolveOutputDirectory(action, miniApp.id, platform)
const unhExecutable = resolve(projectRoot, 'node_modules', '.bin', process.platform === 'win32' ? 'unh.cmd' : 'unh')
const options = rawOptions[0] === '--' ? rawOptions.slice(1) : rawOptions

if (!existsSync(unhExecutable))
  throw new Error(`找不到 unh：${unhExecutable}。请先在仓库根目录安装依赖。`)

// 路由声明包含所有已注册应用，避免切换应用后让其他应用的跳转类型失效。
generateMiniAppRouteTypes()

// H5 会在页面插件完成扫描前初始化路由。先写入当前应用的完整路由骨架，
// 避免 unh 创建的单页占位 pages.json 让 navigateTo 永久失效。
generateInitialPagesJson(miniApp.id)
rmSync(resolve(projectRoot, 'src/manifest.json'), { force: true })

console.log(`应用：${miniApp.name} (${miniApp.id})`)
console.log(`平台：${platform}`)
console.log(`输出：${outputDirectory}`)

const mode = action === 'build' ? 'production' : 'development'
const childEnvironment = {
  ...process.env,
  MINI_APP: miniApp.id,
  UNI_OUTPUT_DIR: outputDirectory,
}
loadEnvInto(childEnvironment, mode)

if (miniApp.id === 'pregnancy' || miniApp.id === 'all') {
  const requiredKeys = [
    'VITE_PREGNANCY_CLOUD_SPACE_ID',
    'VITE_PREGNANCY_CLOUD_SPACE_APP_ID',
    'VITE_PREGNANCY_CLOUD_ACCESS_KEY',
    'VITE_PREGNANCY_CLOUD_SECRET_KEY',
  ]
  const missing = requiredKeys.filter(key => !childEnvironment[key]?.trim())
  if (missing.length === 0)
    console.log(`孕期云空间：已加载 (${childEnvironment.VITE_PREGNANCY_CLOUD_SPACE_ID})`)
  else
    console.warn(`孕期云空间：缺少环境变量 ${missing.join(', ')}（云端提醒将不可用，请在 .env.local 或 CI Secrets 中配置）`)
}

// macOS 在大型 workspace 中可能先耗尽原生文件监听额度。生产构建不需要
// HMR，因此使用轮询可避免 EMFILE；开发模式仍保留响应更快的原生监听。
if (action === 'build' && process.platform === 'darwin' && !childEnvironment.CHOKIDAR_USEPOLLING)
  childEnvironment.CHOKIDAR_USEPOLLING = 'true'

const result = spawnSync(unhExecutable, [action, platform, ...options], {
  cwd: projectRoot,
  env: childEnvironment,
  stdio: 'inherit',
})

if (result.error)
  throw result.error

if (result.status === 0 && action === 'build' && platform === 'mp-weixin') {
  // 裁剪单包微信小程序中无用的静态资源，避免超出 2MB 主包限制。
  rmSync(resolve(outputDirectory, 'static/logo.svg'), { force: true })
  const logoKeepMap = {
    howtocook: 'zaobian.png',
    howtolivebetter: 'wenxu.png',
    pregnancy: 'pregnancy.png',
    guajian: 'guajian.png',
  }
  const keepLogo = logoKeepMap[miniApp.id]
  const logosDir = resolve(outputDirectory, 'static/logos')
  if (keepLogo && existsSync(logosDir)) {
    for (const file of readdirSync(logosDir)) {
      if (file !== keepLogo)
        rmSync(resolve(logosDir, file), { force: true })
    }
  }
  if (miniApp.id !== 'all' && miniApp.id !== 'guajian')
    rmSync(resolve(outputDirectory, 'static/guajian-iconfont.ttf'), { force: true })
}

process.exit(result.status ?? 1)
