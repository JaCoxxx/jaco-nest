import { defineUniPages } from '@uni-helper/vite-plugin-uni-pages'
import { selectedMiniApp, selectedSubPackages } from './miniapps.config'

const needsHowToLiveBetterPreload = selectedMiniApp.id === 'howtolivebetter' || selectedMiniApp.id === 'all'

export default defineUniPages({
  pages: selectedMiniApp.id === 'all' ? [] : [{ path: 'pages/theme' }],
  globalStyle: {
    backgroundColor: '@bgColor',
    backgroundColorBottom: '@bgColorBottom',
    backgroundColorTop: '@bgColorTop',
    backgroundTextStyle: '@bgTxtStyle',
    navigationBarBackgroundColor: '#000000',
    navigationBarTextStyle: '@navTxtStyle',
    navigationBarTitleText: selectedMiniApp.navigationBarTitleText,
    navigationStyle: 'custom',
  },
  easycom: {
    autoscan: true,
  },
  subPackages: selectedSubPackages,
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
  // tabBar: {
  //   backgroundColor: "@tabBgColor",
  //   borderStyle: "@tabBorderStyle",
  //   color: "@tabFontColor",
  //   selectedColor: "@tabSelectedColor",
  // },
})
