import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const configPath = resolve(projectRoot, 'miniapps.config.json')
const config = JSON.parse(readFileSync(configPath, 'utf8'))

export function resolveMiniApp(name = process.env.MINI_APP || config.defaultApp) {
  const miniApp = name === config.aggregateApp.id ? config.aggregateApp : config.apps[name]

  if (!miniApp)
    throw new Error(`未知小程序应用“${name}”，可选值：${[config.aggregateApp.id, ...Object.keys(config.apps)].join('、')}`)

  const sourceDirectory = resolve(projectRoot, miniApp.sourceDir)
  const homePageFile = resolve(projectRoot, 'src', `${miniApp.homePage}.vue`)

  if (!existsSync(sourceDirectory))
    throw new Error(`应用“${name}”的源码目录不存在：${sourceDirectory}`)
  if (!existsSync(homePageFile))
    throw new Error(`应用“${name}”的首页不存在：${homePageFile}`)

  return {
    id: name,
    ...miniApp,
  }
}

export function normalizePlatform(platform = 'h5') {
  const aliases = {
    wx: 'mp-weixin',
    weixin: 'mp-weixin',
    web: 'h5',
  }

  return aliases[platform] || platform
}

export function resolveOutputDirectory(action, appName, platform) {
  return resolve(projectRoot, 'dist', action === 'build' ? 'build' : 'dev', appName, normalizePlatform(platform))
}

export function listMiniApps() {
  return Object.keys(config.apps)
}

export function listAggregateMiniApps() {
  return Object.entries(config.apps)
    .filter(([, miniApp]) => miniApp.includeInAggregate)
    .map(([appName]) => appName)
}

function getRuntimeSubPackages(miniApp) {
  return Array.isArray(miniApp.runtimeSubPackages) ? miniApp.runtimeSubPackages : []
}

function collectPageFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.'))
      return []

    const entryPath = resolve(directory, entry.name)
    if (entry.isDirectory())
      return entry.name === 'components' ? [] : collectPageFiles(entryPath)

    return entry.isFile() && entry.name.endsWith('.vue') ? [entryPath] : []
  })
}

function getPagePaths(sourceDirectory) {
  const sourceRoot = resolve(projectRoot, 'src')
  return collectPageFiles(resolve(projectRoot, sourceDirectory))
    .map(file => relative(sourceRoot, file).split(sep).join('/').replace(/\.vue$/, ''))
}

function putHomePageFirst(pagePaths, homePage) {
  return [...pagePaths].sort((left, right) => {
    if (left === homePage)
      return -1
    if (right === homePage)
      return 1
    return left.localeCompare(right)
  })
}

export function generateInitialPagesJson(appName) {
  const miniApp = resolveMiniApp(appName)
  const isAggregateApp = miniApp.id === config.aggregateApp.id
  const pages = putHomePageFirst(getPagePaths(miniApp.sourceDir), miniApp.homePage)
    .map(path => ({ path }))
  if (!isAggregateApp && !pages.some(p => p.path === 'pages/theme'))
    pages.push({ path: 'pages/theme' })
  const subPackageDirectories = isAggregateApp
    ? listAggregateMiniApps().flatMap((subAppName) => {
        const subApp = resolveMiniApp(subAppName)
        return [subApp.sourceDir, ...getRuntimeSubPackages(subApp)]
      })
    : getRuntimeSubPackages(miniApp)
  const subPackages = subPackageDirectories.map((sourceDirectory) => {
    const root = sourceDirectory.replace(/^src\//, '')
    return {
      root,
      pages: getPagePaths(sourceDirectory).map(path => ({ path: path.replace(`${root}/`, '') })),
    }
  })
  const needsHowToLiveBetterPreload = miniApp.id === 'howtolivebetter' || isAggregateApp
  const pagesJson = {
    globalStyle: {
      backgroundColor: '@bgColor',
      backgroundColorBottom: '@bgColorBottom',
      backgroundColorTop: '@bgColorTop',
      backgroundTextStyle: '@bgTxtStyle',
      navigationBarBackgroundColor: '#000000',
      navigationBarTextStyle: '@navTxtStyle',
      navigationBarTitleText: miniApp.navigationBarTitleText,
      navigationStyle: 'custom',
    },
    easycom: {
      autoscan: true,
    },
    pages,
    subPackages,
    ...(needsHowToLiveBetterPreload
      ? {
          preloadRule: {
            'subpackages/howtolivebetter/index': {
              network: 'all',
              packages: ['subpackages/howtolivebetter-chapters-core', 'subpackages/howtolivebetter-chapters'],
            },
          },
        }
      : {}),
  }

  writeFileSync(resolve(projectRoot, 'src/pages.json'), `${JSON.stringify(pagesJson, null, 2)}\n`)
}

export function generateMiniAppRouteTypes() {
  const sourceRoot = resolve(projectRoot, 'src')
  const sourceDirectories = [config.aggregateApp.sourceDir, ...listMiniApps().flatMap((appName) => {
    const miniApp = resolveMiniApp(appName)
    return [miniApp.sourceDir, ...getRuntimeSubPackages(miniApp)]
  })]
  const routes = sourceDirectories
    .flatMap(sourceDirectory => getPagePaths(sourceDirectory))
    .map(pagePath => `/${pagePath}`)
  const uniqueRoutes = [...new Set(routes)].sort()
  const routeUnion = uniqueRoutes.map(route => `  ${JSON.stringify(route)}`).join(' |\n')
  const declaration = `/* eslint-disable */
/* prettier-ignore */
// @ts-nocheck
// Generated by scripts/miniapp-config.mjs for every registered mini app.

type _LocationUrl =
${routeUnion};

interface NavigateToOptions {
  url: _LocationUrl;
}
interface RedirectToOptions extends NavigateToOptions {}

interface SwitchTabOptions {
}

type ReLaunchOptions = NavigateToOptions | SwitchTabOptions;

declare interface Uni {
  navigateTo(options: UniNamespace.NavigateToOptions & NavigateToOptions): void;
  redirectTo(options: UniNamespace.RedirectToOptions & RedirectToOptions): void;
  switchTab(options: UniNamespace.SwitchTabOptions & SwitchTabOptions): void;
  reLaunch(options: UniNamespace.ReLaunchOptions & ReLaunchOptions): void;
}

declare module "virtual:uni-pages" {
  export type LocationUrl = _LocationUrl;
}
`

  writeFileSync(resolve(sourceRoot, 'uni-pages.d.ts'), declaration)
}
