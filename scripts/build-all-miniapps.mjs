import { spawnSync } from 'node:child_process'
import process from 'node:process'
import { listAggregateMiniApps, normalizePlatform, projectRoot, resolveMiniApp, resolveOutputDirectory } from './miniapp-config.mjs'

const [platformName = 'wx', ...rawOptions] = process.argv.slice(2)
const platform = normalizePlatform(platformName)
const aggregateApp = resolveMiniApp('all')
const miniAppNames = listAggregateMiniApps()

if (!miniAppNames.length)
  throw new Error('聚合小程序没有配置业务分包，请在 miniapps.config.json 中设置 includeInAggregate。')

console.log(`开始构建聚合小程序：${aggregateApp.name}`)
console.log(`业务分包：${miniAppNames.map(appName => resolveMiniApp(appName).name).join('、')}`)
console.log(`平台：${platform}`)

const result = spawnSync(process.execPath, ['scripts/run-miniapp.mjs', 'build', aggregateApp.id, platform, ...rawOptions], {
  cwd: projectRoot,
  stdio: 'inherit',
})

if (result.error)
  throw result.error
if (result.status !== 0)
  process.exit(result.status ?? 1)

console.log(`聚合小程序构建完成：${resolveOutputDirectory('build', aggregateApp.id, platform)}`)
