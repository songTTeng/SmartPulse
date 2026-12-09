import { ref } from 'vue'

/**
 * 驾驶舱全屏快捷入口的来源页面。
 * 从右上角图标进入全屏前记下当前页，退出全屏后自动返回；取完即清空，避免下次误跳。
 */
export const cockpitReturnPath = ref<string | null>(null)

/** 登录页与驾驶舱自身不能作为返回目标 */
function isReturnable(path: string | null): boolean {
  return Boolean(path) && path !== '/cockpit' && !path!.startsWith('/login')
}

/** 明确指定来源页（从右上角图标进入时调用） */
export function setCockpitReturnPath(path: string): void {
  cockpitReturnPath.value = isReturnable(path) ? path : '/home'
}

/** 没有明确来源时，从浏览器历史兜底取上一页；取不到则回首页 */
export function ensureCockpitReturnPath(): void {
  if (cockpitReturnPath.value) return
  const back = window.history.state?.back
  cockpitReturnPath.value = isReturnable(typeof back === 'string' ? back : null) ? back : '/home'
}

/** 退出全屏时消费来源页，取完清空 */
export function takeCockpitReturnPath(): string {
  const path = cockpitReturnPath.value
  cockpitReturnPath.value = null
  return isReturnable(path) ? path! : '/home'
}
