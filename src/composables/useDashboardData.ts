import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { getDashboard } from '@/api'
import type { DashboardData } from '@/api/types'

// 类型再导出，保持驾驶舱等既有 import 路径可用
export type { Metric, Alert, DashboardData } from '@/api/types'

const REFRESH_INTERVAL = 2600

/** 空数据骨架：接口返回前先占位，避免模板访问 undefined */
function emptyData(): DashboardData {
  return {
    metrics: [], trendHours: [], trendActual: [], trendPlan: [],
    workshops: [], workshopValues: [], energy: [], radar: [], rank: [],
    alerts: [], ticker: [], stageStats: [],
  }
}

/**
 * 大屏数据 composable
 * ------------------------------------------------------------------
 * 数据不再本地生成，统一走 getDashboard() 请求（mock 模式下由 mock adapter 提供）。
 * 保留原来的定时轮询行为：首次加载 + 每 2.6 秒刷新，页面隐藏时暂停、卸载时清理。
 */
export function useDashboardData() {
  const data = reactive<DashboardData>(emptyData())
  const now = ref(new Date())
  let timer = 0
  let stopped = false

  async function load(): Promise<void> {
    try {
      const next = await getDashboard()
      if (stopped) return
      Object.assign(data, next)
      now.value = new Date()
    } catch {
      // 请求失败保留上一次数据，等待下一轮重试
    }
  }

  function start(): void {
    stop()
    timer = window.setInterval(() => { void load() }, REFRESH_INTERVAL)
  }
  function stop(): void {
    if (timer) { window.clearInterval(timer); timer = 0 }
  }
  function onVisibility(): void {
    if (document.hidden) stop()
    else { void load(); start() }
  }

  onMounted(() => {
    stopped = false
    void load()
    start()
    document.addEventListener('visibilitychange', onVisibility)
  })
  onBeforeUnmount(() => {
    stopped = true
    stop()
    document.removeEventListener('visibilitychange', onVisibility)
  })

  return { data, now }
}
