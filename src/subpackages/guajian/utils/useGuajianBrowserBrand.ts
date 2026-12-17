import wenxuLogo from '../static/wenxu-logo.jpg'

/** 仅在 H5 浏览问序时替换浏览器标签页图标。 */
export function useGuajianBrowserBrand() {
  // #ifdef H5
  onMounted(() => {
    let favicon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')
    if (!favicon) {
      favicon = document.createElement('link')
      favicon.rel = 'icon'
      document.head.appendChild(favicon)
    }
    favicon.href = wenxuLogo
  })
  // #endif
}
