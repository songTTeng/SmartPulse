/**
 * 请求层通用类型
 */

/** 后端统一响应结构（mock 与真实接口都遵循此格式） */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

/** 业务数据类型集中在此声明，页面从 '@/api' 引入，避免和页面耦合 */

export interface Metric {
  label: string
  value: number
  unit: string
  change: string
  direction: 'up' | 'down'
}

export interface Alert {
  time: string
  text: string
  level: 'info' | 'warn' | 'danger'
}

/** 首页 / 驾驶舱共用的大屏数据 */
export interface DashboardData {
  metrics: Metric[]
  trendHours: string[]
  trendActual: number[]
  trendPlan: number[]
  workshops: string[]
  workshopValues: number[]
  energy: Array<{ name: string; value: number }>
  radar: Array<{ name: string; value: number; max: number }>
  rank: Array<{ name: string; value: number }>
  alerts: Alert[]
  ticker: string[]
  stageStats: Array<{ label: string; value: string }>
}

/** 首页实时区数据 */
export interface HomeRealtime {
  kpiValues: number[]
  sparks: number[][]
  bars: Array<{ label: string; value: number; c1: string; c2: string }>
  rings: Array<{ label: string; value: number; color: string }>
  throughput: number
  timeLabels: string[]
  flowData: number[]
}

export type LineState = 'run' | 'idle' | 'alarm'
export type EventLevel = 'info' | 'warn' | 'done'

/** 产线总览数据 */
export interface ProductionOverview {
  kpiValues: number[]
  sparks: number[][]
  lines: Array<{
    name: string
    order: string
    state: LineState
    takt: number
    output: number
    progress: number
    oee: number
  }>
  events: Array<{ id: number; time: string; line: string; text: string; level: EventLevel }>
  throughput: number
  trendLabels: string[]
  trendActual: number[]
  trendTarget: number[]
  funnelStages: Array<{ name: string; value: number }>
}

export type OrderStatus = '生产中' | '待排产' | '已完工' | '已暂停' | '已取消'
export type OrderPriority = '紧急' | '高' | '中' | '低'

/** 工单 */
export interface WorkOrder {
  id: string
  name: string
  product: string
  line: string
  qty: number
  done: number
  status: OrderStatus
  priority: OrderPriority
  owner: string
  planEnd: string
}

/** 工单查询参数 */
export interface WorkOrderQuery {
  no?: string
  name?: string
  line?: string
  status?: string
  priority?: string
  startDate?: string
  endDate?: string
}

/** 登录请求 / 响应 */
export interface LoginPayload {
  username: string
  password: string
}
export interface LoginResult {
  token: string
  username: string
}

/** 文件传输相关类型 */

/** 上传进度（字段与 axios 对齐） */
export interface UploadProgressEvent {
  loaded: number
  total?: number
  progress?: number
  rate?: number
  estimated?: number
  lengthComputable: boolean
}
export type UploadProgressHandler = (event: UploadProgressEvent) => void

/** 下载结果 */
export interface DownloadResult {
  blob: Blob
  filename: string
}

/** 工单导入结果 */
export interface WorkOrderImportResult {
  total: number
  success: number
  fail: number
  errors: Array<{ row: number; message: string }>
}
