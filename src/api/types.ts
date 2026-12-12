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

// ============ 计划看板 / 任务派发 ============

export type PlanStatus = '待排产' | '已排产' | '生产中' | '已完成'

/** 生产计划：taskId 由当前有效派发任务推导，已取消的任务不占用计划 */
export interface ProductionPlan {
  id: string
  title: string
  product: string
  line: string
  qty: number
  done: number
  status: PlanStatus
  priority: OrderPriority
  owner: string
  planStart: string
  planEnd: string
  taskId?: string
}

/** 计划导出参数（与看板筛选条件一致） */
export interface PlanQuery {
  keyword?: string
  line?: string
  status?: string
  priority?: string
  startDate?: string
  endDate?: string
}

export type TaskStatus = '待接单' | '执行中' | '已完成' | '已取消'

/** 派发任务 */
export interface DispatchTask {
  id: string
  planId: string
  title: string
  line: string
  assignee: string
  priority: OrderPriority
  deadline: string
  status: TaskStatus
  progress: number
  remark: string
  createdAt: string
}

/** 任务导出参数（与任务页筛选条件一致） */
export interface TaskQuery {
  keyword?: string
  assignee?: string
  status?: string
  priority?: string
}

/** 新建派发任务参数：标题留空时取计划标题 */
export interface TaskDispatchPayload {
  planId: string
  assignee: string
  priority: OrderPriority
  deadline: string
  remark: string
  title?: string
}

/** 编辑派发任务参数：关联计划与任务标题创建后不再修改 */
export interface TaskUpdatePayload {
  id: string
  assignee: string
  priority: OrderPriority
  deadline: string
  remark: string
}

/** 任务状态流转参数 */
export interface TaskStatusPayload {
  id: string
  status: TaskStatus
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

/** 菜单管理项（扁平化，带层级） */
export interface MenuManageItem {
  key: string
  title: string
  parentKey: string
  level: number
  type: 'group' | 'item'
  order: number
  enabled: boolean
}

/** 菜单编辑参数：key 是路由标识，不可修改；parentKey 变化表示移动菜单 */
export interface MenuUpdatePayload {
  key: string
  title: string
  order: number
  enabled: boolean
  parentKey?: string
}

/** 新增菜单参数：key 作为路由标识，需唯一 */
export interface MenuCreatePayload {
  key: string
  title: string
  parentKey: string
  type: 'group' | 'item'
}

/** 角色与用户权限类型定义在 config/permission.ts，这里重导出供页面统一从 @/api 引入 */
export type { SysRole, SysUser, CurrentUserView, RoleMenuPayload, UserRolePayload } from '../config/permission'
