import { spawnSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import process from 'node:process'
import { projectRoot, resolveMiniApp, resolveOutputDirectory } from './miniapp-config.mjs'

const action = process.argv[2]
const miniApp = resolveMiniApp(process.argv[3])
const outputDirectory = resolveOutputDirectory('build', miniApp.id, 'mp-weixin')

if (!['preview', 'upload'].includes(action))
  throw new Error('请使用 preview 或 upload，例如：pnpm app:ci upload guajian')

// 删除旧产物，避免构建失败时错误地将上一版代码上传到微信。
rmSync(outputDirectory, { recursive: true, force: true })

const build = spawnSync(process.execPath, ['scripts/run-miniapp.mjs', 'build', miniApp.id, 'mp-weixin'], {
  cwd: projectRoot,
  stdio: 'inherit',
})
if (build.status !== 0) {
  console.error(`${miniApp.name}微信小程序构建失败，已停止 CI，不会执行预览或上传。`)
  process.exit(build.status ?? 1)
}

if (!existsSync(`${outputDirectory}/app.json`)) {
  console.error('未生成有效的微信小程序构建产物，已停止 CI。')
  process.exit(1)
}

const ci = spawnSync(process.execPath, ['scripts/wechat-ci.mjs', action, miniApp.id], {
  cwd: projectRoot,
  stdio: 'inherit',
})
process.exit(ci.status ?? 1)
