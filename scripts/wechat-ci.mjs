import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { projectRoot, resolveMiniApp, resolveOutputDirectory } from './miniapp-config.mjs'

const require = createRequire(import.meta.url)
const ci = require('miniprogram-ci')

const action = process.argv[2]
const miniApp = resolveMiniApp(process.argv[3])
const appId = process.env.WECHAT_APP_ID || miniApp.weixin.appid
const configuredPrivateKeyPath = process.env.WECHAT_PRIVATE_KEY_PATH || miniApp.weixin.privateKeyPath
const privateKeyPath = configuredPrivateKeyPath ? resolve(projectRoot, configuredPrivateKeyPath) : ''
const projectPath = process.env.WECHAT_PROJECT_PATH
  ? resolve(projectRoot, process.env.WECHAT_PROJECT_PATH)
  : resolveOutputDirectory('build', miniApp.id, 'mp-weixin')
const version = process.env.WECHAT_MINIPROGRAM_VERSION || miniApp.versionName
const description = process.env.WECHAT_MINIPROGRAM_DESC || `${miniApp.name} CI upload`

if (!['preview', 'upload'].includes(action))
  throw new Error('请使用 preview 或 upload，例如：pnpm app:ci upload guajian')
if (!appId)
  throw new Error(`应用“${miniApp.id}”没有配置微信小程序 AppID。`)
if (!privateKeyPath)
  throw new Error(`应用“${miniApp.id}”没有配置上传密钥，请设置 WECHAT_PRIVATE_KEY_PATH。`)
if (!existsSync(privateKeyPath))
  throw new Error(`找不到微信上传密钥：${privateKeyPath}`)
if (!existsSync(projectPath))
  throw new Error(`找不到小程序构建产物：${projectPath}。请先执行 pnpm build:wx。`)
if (action === 'upload' && !version)
  throw new Error('上传需要 WECHAT_MINIPROGRAM_VERSION，例如 1.0.0。')

const project = new ci.Project({
  appid: appId,
  type: 'miniProgram',
  projectPath,
  privateKeyPath: resolve(privateKeyPath),
  ignores: ['node_modules/**/*'],
})

const setting = {
  es6: true,
  minify: true,
  minifyWXML: true,
  minifyWXSS: true,
  minifyJS: true,
  autoPrefixWXSS: true,
  codeProtect: false,
}

function onProgressUpdate({ _status, _msg }) {
  if (_msg)
    console.log(`[${_status || 'CI'}] ${_msg}`)
}

if (action === 'preview') {
  const qrcodeOutputDest = process.env.WECHAT_QRCODE_PATH
    ? resolve(projectRoot, process.env.WECHAT_QRCODE_PATH)
    : resolve(projectRoot, 'dist', 'preview', `${miniApp.id}.jpg`)
  mkdirSync(dirname(qrcodeOutputDest), { recursive: true })
  await ci.preview({ project, desc: description, setting, qrcodeFormat: 'image', qrcodeOutputDest, onProgressUpdate })
  console.log(`${miniApp.name}预览成功，二维码已输出到 ${qrcodeOutputDest}`)
}
else {
  const result = await ci.upload({ project, version, desc: description, setting, onProgressUpdate })
  console.log(`${miniApp.name}上传成功：${appId} v${result.version || version}`)
}
