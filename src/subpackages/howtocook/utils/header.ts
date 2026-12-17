import type { HeaderAction } from '@/types/header'
import { useI18n } from 'vue-i18n'

export function useHowToCookHeaderActions(
  extraActions?: () => HeaderAction[],
  options?: { hideAbout?: boolean, hideGuide?: boolean, onStartTour?: () => void },
) {
  const { t } = useI18n()
  const localeStore = useLocaleStore()

  return computed<HeaderAction[]>(() => {
    const baseActions: HeaderAction[] = [
      {
        text: localeStore.isEnglish ? t('common.switchToZh') : t('common.switchToEn'),
        onClick: () => {
          const next = localeStore.toggleLocale()
          uni.showToast({
            icon: 'none',
            title: next === 'en-US' ? t('common.switchedToEn') : t('common.switchedToZh'),
          })
        },
      },
      {
        text: t('common.theme'),
        onClick: () => {
          uni.navigateTo({ url: '/pages/theme' })
        },
      },
    ]

    if (!options?.hideGuide) {
      baseActions.push({
        text: t('common.guide'),
        onClick: () => {
          if (options?.onStartTour) {
            options.onStartTour()
            return
          }
          uni.redirectTo({ url: '/subpackages/howtocook/index?tour=1' as '/subpackages/howtocook/index' })
        },
      })
    }

    if (!options?.hideAbout) {
      baseActions.push({
        text: t('common.about'),
        onClick: () => {
          uni.navigateTo({ url: '/subpackages/howtocook/about' })
        },
      })
    }

    return extraActions ? [...extraActions(), ...baseActions] : baseActions
  })
}
