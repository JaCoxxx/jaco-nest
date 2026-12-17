import type { HeaderAction, HeaderBackMode } from '@/types/header'

type LeftType = 'back' | 'home' | 'none'

interface UseAppHeaderProps {
  backMode: HeaderBackMode
  isListPage: boolean
  homePath: string
  actions: HeaderAction[]
}

// JnAppHeader 的行为逻辑：左侧按钮（返回/首页/无）的自动判定、导航以及小程序胶囊避让。
export function useAppHeader(props: UseAppHeaderProps) {
  const statusBarHeight = ref(getStatusBarHeight())
  const navBarHeight = ref(44)
  const capsuleRightInset = ref(0)

  onMounted(() => {
    try {
      const windowInfo = uni.getWindowInfo()
      const top = windowInfo.statusBarHeight || statusBarHeight.value
      statusBarHeight.value = top

      const capsule = uni.getMenuButtonBoundingClientRect?.()
      if (capsule && capsule.width > 0) {
        // 右侧预留微信胶囊宽度 + 8px 呼吸间距，避免右上角 ⋯ 按钮被胶囊遮挡。
        capsuleRightInset.value = Math.max(windowInfo.windowWidth - capsule.left + 8, 0)
        // 反推导航内容区高度，使返回按钮、标题与 ⋯ 按钮和系统胶囊保持同一水平中心线。
        navBarHeight.value = Math.max((capsule.top - top) * 2 + capsule.height, 44)
      }
    }
    catch {
      // H5 或不支持胶囊 API 的平台保持默认高度与右侧边距
    }
  })

  function isHomePage() {
    const currentPage = getCurrentPages().at(-1)
    return currentPage?.route ? `/${currentPage.route}` === props.homePath : false
  }

  // auto: 有页面栈时返回；直接进入的非首页页面显示首页入口；首页不显示。
  const leftType = computed<LeftType>(() => {
    if (props.backMode === 'back')
      return 'back'
    if (props.backMode === 'home')
      return 'home'
    if (props.backMode === 'none')
      return 'none'
    if (getCurrentPages().length > 1)
      return 'back'

    return isHomePage() ? 'none' : 'home'
  })

  const actionList = computed(() => props.actions ?? [])

  function onBack() {
    if (getCurrentPages().length > 1)
      uni.navigateBack()
    else
      uni.reLaunch({ url: props.homePath })
  }

  function onHome() {
    uni.reLaunch({ url: props.homePath })
  }

  return {
    statusBarHeight,
    navBarHeight,
    capsuleRightInset,
    leftType,
    actionList,
    onBack,
    onHome,
  }
}
