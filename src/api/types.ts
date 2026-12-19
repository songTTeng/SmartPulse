/**
 * 请求层通用类型
 */

/** 后端统一响应结构（mock 与真实接口都遵循此格式） */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

/** 服务端分页通用结构：list 为当前页数据，total 为筛选后的总条数 */
export interface PageResult<T> {
  list: T[]
  total: number
}
/** 服务端分页通用入参 */
export interface PageParams {
  page: number
  pageSize: number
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

/** 通用附件：上传后落库的结构，前后端共用 */
export interface Attachment {
  uid: string        // 唯一标识，用于列表 key 与删除
  name: string       // 原始文件名
  url: string        // 访问地址，如 /uploads/2026/12/xxx.png
  size: number       // 字节数
  mime: string       // MIME 类型
}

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
  attachments: Attachment[]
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

/** 新建工单参数：编号由后端生成，进度初始为 0 */
export interface WorkOrderPayload {
  name: string
  product: string
  line: string
  qty: number
  status: OrderStatus
  priority: OrderPriority
  owner: string
  planEnd: string
  attachments: Attachment[]
}

/** 编辑工单参数：编号不可改，进度可维护 */
export interface WorkOrderUpdatePayload extends WorkOrderPayload {
  id: string
  done: number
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

// ============ 设备台账 / 运行监控 ============
export type DeviceState = '运行' | '待机' | '故障' | '停用'

export interface Device {
  id: string
  name: string
  code: string
  type: string
  workshop: string
  line: string
  model: string
  vendor: string
  installedAt: string
  status: DeviceState
  owner: string
  runtimeHours: number
  health: number
  load: number
  temperature: number
  vibration: number
  lastMaintenance: string
}

export interface DeviceQuery {
  keyword?: string
  workshop?: string
  line?: string
  type?: string
  status?: string
}

/** 新建 / 编辑设备：id 由服务端生成，创建后不可改 */
export interface DevicePayload {
  name: string
  code: string
  type: string
  workshop: string
  line: string
  model: string
  vendor: string
  installedAt: string
  status: DeviceState
  owner: string
  lastMaintenance: string
}
export interface DeviceUpdatePayload extends DevicePayload { id: string }
export interface DeviceStatusPayload { id: string; status: DeviceState }

/** 运行监控快照：读数每次请求生成，状态来自台账 */
export interface DeviceMonitor {
  summary: Array<{ label: string; value: number; color: string }>
  items: Array<{
    id: string
    name: string
    code: string
    workshop: string
    line: string
    status: DeviceState
    load: number
    temperature: number
    vibration: number
    health: number
    runtimeHours: number
    updatedAt: string
  }>
  alerts: Array<{ id: string; time: string; device: string; text: string; level: 'warn' | 'danger' }>
}

// ============ 维保工单 ============
export type MaintenanceStatus = '待处理' | '处理中' | '已完成' | '已关闭'
export type MaintenancePriority = '紧急' | '高' | '中' | '低'

export interface MaintenanceOrder {
  id: string
  title: string
  deviceId: string
  deviceName: string
  type: string
  assignee: string
  priority: MaintenancePriority
  status: MaintenanceStatus
  planDate: string
  finishDate: string
  description: string
  createdAt: string
}

export interface MaintenanceQuery {
  keyword?: string
  deviceId?: string
  status?: string
  priority?: string
  assignee?: string
}

export interface MaintenancePayload {
  title: string
  deviceId: string
  type: string
  assignee: string
  priority: MaintenancePriority
  planDate: string
  description: string
}
export interface MaintenanceUpdatePayload extends MaintenancePayload { id: string }
export interface MaintenanceStatusPayload { id: string; status: MaintenanceStatus }

// ============ 能耗总览 / 能耗分析 ============
export type EnergyType = '电力' | '天然气' | '压缩空气' | '蒸汽'

export interface EnergyReading {
  id: number
  date: string
  workshop: string
  type: EnergyType
  value: number
  baseline: number
}

export interface EnergyQuery {
  startDate?: string
  endDate?: string
  workshop?: string
  type?: string
}

export interface EnergyOverview {
  kpis: Array<{ label: string; value: number; unit: string; change: string; direction: 'up' | 'down' }>
  trendLabels: string[]
  trendActual: number[]
  trendBaseline: number[]
  types: Array<{ name: string; value: number }>
  workshops: Array<{ name: string; value: number; baseline: number }>
  efficiency: number
  carbon: number
  alerts: Array<{ date: string; text: string; level: 'info' | 'warn' }>
  flow: EnergyFlow
}

export interface EnergyAnalysis {
  labels: string[]
  actual: number[]
  baseline: number[]
  total: number
  saved: number
  peak: { label: string; value: number }
  workshopCompare: Array<{ name: string; actual: number; baseline: number; rate: number }>
  typeShare: Array<{ name: string; value: number }>
  anomalies: Array<{ date: string; workshop: string; text: string; deviation: number }>
  deviation: EnergyDeviation[]
}

/** 日期 × 车间交叉矩阵：每格是该日该车间实际能耗相对基准的偏离率 */
export interface EnergyDeviation {
  date: string
  workshop: string
  actual: number
  baseline: number
  rate: number
}

/** 能源流向：来源与车间为节点，links 为两者的实际读数合计 */
export interface EnergyFlow {
  sources: Array<{ name: string; value: number }>
  workshops: Array<{ name: string; value: number }>
  links: Array<{ source: string; target: string; value: number }>
  total: number
}

// ============ 质检记录 / 质量追溯 ============
export type QualityResult = '合格' | '返工' | '报废'
export type QualityStage = '来料' | '首件' | '巡检' | '终检'

export interface QualityCheck {
  id: string
  batch: string
  product: string
  line: string
  workOrder: string
  stage: QualityStage
  inspector: string
  result: QualityResult
  samples: number
  defects: number
  defectType: string
  remark: string
  createdAt: string
}

export interface QualityQuery {
  keyword?: string
  batch?: string
  result?: string
  stage?: string
  line?: string
}

export interface QualityPayload {
  batch: string
  product: string
  line: string
  workOrder: string
  stage: QualityStage
  inspector: string
  result: QualityResult
  samples: number
  defects: number
  defectType: string
  remark: string
}
export interface QualityUpdatePayload extends QualityPayload { id: string }
export interface QualityResultPayload { id: string; result: QualityResult }

export interface Traceability {
  batch: string
  product: string
  line: string
  workOrder: string
  producedAt: string
  stages: Array<{ name: string; time: string; operator: string; status: 'done' | 'current' | 'pending' }>
  checks: QualityCheck[]
  summary: { total: number; passed: number; rework: number; scrap: number; passRate: number }
}

// ============ 参数配置 / 数据字典 / 通知设置 ============
export type ParamGroup = '生产' | '质量' | '设备' | '系统'
export type ParamValueType = 'string' | 'number' | 'boolean'

export interface SysParam {
  key: string
  name: string
  group: ParamGroup
  value: string
  valueType: ParamValueType
  description: string
  updatedAt: string
}
export interface ParamPayload {
  key: string
  name: string
  group: ParamGroup
  value: string
  valueType: ParamValueType
  description: string
}

export interface DictItem {
  id: number
  type: string
  label: string
  value: string
  sortOrder: number
  enabled: boolean
  remark: string
}
export interface DictPayload {
  type: string
  label: string
  value: string
  sortOrder: number
  enabled: boolean
  remark: string
}
export interface DictUpdatePayload extends DictPayload { id: number }

export interface NoticeSetting {
  id: string
  event: string
  channel: string
  enabled: boolean
  receivers: string
  template: string
  updatedAt: string
}
export interface NoticePayload {
  event: string
  channel: string
  enabled: boolean
  receivers: string
  template: string
}
export interface NoticeUpdatePayload extends NoticePayload { id: string }

/** 角色增删改参数（角色列表 SysRole 定义在 config/permission.ts） */
export interface RolePayload { name: string; desc: string }
export interface RoleUpdatePayload extends RolePayload { id: string }

/** 角色与用户权限类型定义在 config/permission.ts，这里重导出供页面统一从 @/api 引入 */
export type { SysRole, SysUser, CurrentUserView, RoleMenuPayload, UserRolePayload } from '../config/permission'

// ============ 智能体 ============
/** 会话摘要 */
export interface AgentSession {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messageCount: number
}

/** 消息角色 */
export type AgentMessageRole = 'user' | 'assistant' | 'tool'

/** 会话中的一条消息 */
export interface AgentMessage {
  id: string
  sessionId: string
  role: AgentMessageRole
  content: string
  toolName: string | null
  createdAt: string
}

/** 联网额度告警：本月用量、总额度 */
export interface AgentQuotaWarning {
  message: string
  used: number
  quota: number
}

/** SSE 事件回调：status 提示/tool 查询中/token 文本分片/done 结束/error 错误/quota_warning 额度告警 */
export interface AgentStreamHandlers {
  onStatus?: (message: string, tool?: string) => void
  onToken: (text: string) => void
  onDone: (sessionId: string) => void
  onError: (message: string) => void
  onQuotaWarning?: (warning: AgentQuotaWarning) => void
}
