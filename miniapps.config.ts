import process from 'node:process'
import config from './miniapps.config.json'

export type MiniAppName = keyof typeof config.apps

export function resolveMiniApp(name = process.env.MINI_APP || config.defaultApp) {
  const miniApp = name === config.aggregateApp.id
    ? config.aggregateApp
    : config.apps[name as MiniAppName]

  if (!miniApp) {
    throw new Error(`未知小程序应用“${name}”，可选值：${[config.aggregateApp.id, ...Object.keys(config.apps)].join('、')}`)
  }

  return {
    id: name as MiniAppName,
    ...miniApp,
  }
}

function getRuntimeSubPackages(miniApp: Record<string, unknown>): string[] {
  const raw = miniApp.runtimeSubPackages
  return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : []
}

export const selectedMiniApp = resolveMiniApp()
export const selectedDefaultTheme: string = 'defaultTheme' in selectedMiniApp && typeof selectedMiniApp.defaultTheme === 'string'
  ? selectedMiniApp.defaultTheme
  : 'morning-mist'
export const aggregateSubPackageDirectories: string[] = Object.values(config.apps)
  .filter(miniApp => miniApp.includeInAggregate)
  .flatMap(miniApp => [miniApp.sourceDir, ...getRuntimeSubPackages(miniApp)])
export const aggregateSubPackages = Object.values(config.apps)
  .filter(miniApp => miniApp.includeInAggregate)
  .map(miniApp => ({
    root: miniApp.sourceDir.replace(/^src\//, ''),
    pages: [],
  }))
export const selectedSubPackageDirectories: string[] = selectedMiniApp.id === config.aggregateApp.id
  ? aggregateSubPackageDirectories
  : getRuntimeSubPackages(selectedMiniApp)
export const selectedSubPackages = selectedMiniApp.id === config.aggregateApp.id
  ? aggregateSubPackages
  : []
