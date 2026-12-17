import { defineUniPages } from '@uni-helper/vite-plugin-uni-pages'
import { selectedMiniApp, selectedSubPackages } from './miniapps.config'

export default defineUniPages({
  pages: [],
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
  // tabBar: {
  //   backgroundColor: "@tabBgColor",
  //   borderStyle: "@tabBorderStyle",
  //   color: "@tabFontColor",
  //   selectedColor: "@tabSelectedColor",
  // },
})
