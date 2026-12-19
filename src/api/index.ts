/**
 * API 统一出口
 * 页面统一从 '@/api' 引入接口，不直接依赖 request 或 mock 实现。
 */
import { get, post, exportFile, uploadFile } from './request'
import type {
  DashboardData, HomeRealtime, ProductionOverview,
  WorkOrder, WorkOrderQuery, WorkOrderImportResult, WorkOrderPayload, WorkOrderUpdatePayload, Attachment,
  ProductionPlan, PlanQuery, DispatchTask, TaskQuery,
  TaskDispatchPayload, TaskUpdatePayload, TaskStatusPayload,
  Device, DeviceQuery, DevicePayload, DeviceUpdatePayload, DeviceStatusPayload, DeviceMonitor,
  MaintenanceOrder, MaintenanceQuery, MaintenancePayload, MaintenanceUpdatePayload, MaintenanceStatusPayload,
  EnergyQuery, EnergyOverview, EnergyAnalysis, EnergyFlow,
  QualityCheck, QualityQuery, QualityPayload, QualityUpdatePayload, QualityResultPayload, Traceability,
  SysParam, ParamPayload, DictItem, DictPayload, DictUpdatePayload,
  NoticeSetting, NoticePayload, NoticeUpdatePayload, RolePayload, RoleUpdatePayload,
  MenuManageItem, MenuUpdatePayload, MenuCreatePayload,
  SysRole, SysUser, CurrentUserView, RoleMenuPayload, UserRolePayload,
  LoginPayload, LoginResult, UploadProgressHandler,
  PageResult, PageParams,
} from './types'

/** 大屏 / 驾驶舱数据（每次调用返回推进后的最新快照） */
export const getDashboard = () => get<DashboardData>('/dashboard')

/** 首页实时区数据 */
export const getHomeRealtime = () => get<HomeRealtime>('/home/realtime')

/** 产线总览数据 */
export const getProductionOverview = () => get<ProductionOverview>('/production/overview')

/** 工单列表（全量，供统计卡片 / tab 计数使用） */
export const getWorkOrders = () => get<WorkOrder[]>('/workorders')

/** 工单列表分页（服务端筛选 + 翻页，供表格使用） */
export const getWorkOrderPage = (params: WorkOrderQuery & PageParams) =>
  get<PageResult<WorkOrder>>('/workorders/page', params)

/** 工单详情（按编号查询单条） */
export const getWorkOrderApi = (id: string) => get<WorkOrder | null>('/workorders/detail', { id })

/** 新建工单 */
export const createWorkOrderApi = (payload: WorkOrderPayload) => post<WorkOrder>('/workorders/create', payload)

/** 编辑工单，返回更新后的完整列表 */
export const updateWorkOrderApi = (payload: WorkOrderUpdatePayload) => post<WorkOrder[]>('/workorders/update', payload)

/** 登录 */
export const loginApi = (payload: LoginPayload) => post<LoginResult>('/auth/login', payload)

// ============ 计划看板 / 任务派发 ============
/** 计划看板列表（含当前有效派发任务编号） */
export const getPlanBoard = () => get<ProductionPlan[]>('/plan-board')

/** 派发任务列表（全量，供统计 / 人员负载 / 可用计划使用） */
export const getDispatchTasks = () => get<DispatchTask[]>('/tasks')

/** 派发任务列表分页（服务端筛选 + 翻页，供表格使用） */
export const getDispatchTaskPage = (params: TaskQuery & PageParams) =>
  get<PageResult<DispatchTask>>('/tasks/page', params)

/** 新建派发任务 */
export const createTaskApi = (payload: TaskDispatchPayload) => post<DispatchTask>('/tasks/create', payload)

/** 编辑未结束的派发任务 */
export const updateTaskApi = (payload: TaskUpdatePayload) => post<DispatchTask[]>('/tasks/update', payload)

/** 任务状态流转 */
export const updateTaskStatusApi = (payload: TaskStatusPayload) => post<DispatchTask[]>('/tasks/status', payload)

// ============ 设备台账 / 运行监控 ============
/** 设备台账列表 */
export const getDevices = (params?: DeviceQuery) => get<Device[]>('/devices', params)

/** 运行监控快照（读数每次请求推进） */
export const getDeviceMonitor = () => get<DeviceMonitor>('/devices/monitor')

/** 新增设备 */
export const createDeviceApi = (payload: DevicePayload) => post<Device>('/devices/create', payload)

/** 编辑设备 */
export const updateDeviceApi = (payload: DeviceUpdatePayload) => post<Device[]>('/devices/update', payload)

/** 变更设备状态 */
export const changeDeviceStatusApi = (payload: DeviceStatusPayload) => post<Device[]>('/devices/status', payload)

// ============ 维保工单 ============
/** 维保工单列表 */
export const getMaintenanceOrders = (params?: MaintenanceQuery) => get<MaintenanceOrder[]>('/maintenance', params)

/** 新建维保工单 */
export const createMaintenanceApi = (payload: MaintenancePayload) => post<MaintenanceOrder>('/maintenance/create', payload)

/** 编辑未结束的维保工单 */
export const updateMaintenanceApi = (payload: MaintenanceUpdatePayload) => post<MaintenanceOrder[]>('/maintenance/update', payload)

/** 维保状态流转 */
export const changeMaintenanceStatusApi = (payload: MaintenanceStatusPayload) =>
  post<MaintenanceOrder[]>('/maintenance/status', payload)

// ============ 能耗总览 / 能耗分析 ============
/** 能耗总览（近 14 天） */
export const getEnergyOverview = () => get<EnergyOverview>('/energy/overview')

/** 能耗分析（按筛选条件聚合） */
export const getEnergyAnalysis = (params?: EnergyQuery) => get<EnergyAnalysis>('/energy/analysis', params)

/** 能源流向（来源 → 车间的实际读数矩阵） */
export const getEnergyFlow = (params?: EnergyQuery) => get<EnergyFlow>('/energy/flow', params)

// ============ 菜单管理 ============
/** 菜单列表 */
export const getMenus = () => get<MenuManageItem[]>('/menus')

/** 编辑菜单（标题 / 排序 / 启用状态） */
export const updateMenuApi = (payload: MenuUpdatePayload) => post<MenuManageItem>('/menus/update', payload)

/** 同级菜单排序：传入调整后的 key 顺序 */
export const reorderMenus = (keys: string[]) => post<MenuManageItem[]>('/menus/reorder', { keys })

/** 新增菜单 */
export const createMenuApi = (payload: MenuCreatePayload) => post<MenuManageItem[]>('/menus/create', payload)

/** 恢复默认菜单配置 */
export const resetMenus = () => post<MenuManageItem[]>('/menus/reset')

// ============ 角色与用户权限 ============
/** 角色列表 */
export const getRoles = () => get<SysRole[]>('/roles')

/** 用户列表 */
export const getUsers = () => get<SysUser[]>('/users')

/** 当前用户（含角色名） */
export const getCurrentUser = () => get<CurrentUserView>('/user/current')

/** 保存角色授权的菜单 */
export const updateRoleMenus = (payload: RoleMenuPayload) => post<SysRole[]>('/roles/menus', payload)

/** 变更用户角色 */
export const updateUserRole = (payload: UserRolePayload) => post<SysUser[]>('/users/role', payload)

/** 切换当前用户 */
export const switchUser = (id: string) => post<CurrentUserView>('/user/switch', { id })

/** 恢复默认角色与用户 */
export const resetAccess = () =>
  post<{ roles: SysRole[]; users: SysUser[]; current: CurrentUserView }>('/access/reset')

/** 新增角色 */
export const createRoleApi = (payload: RolePayload) => post<SysRole[]>('/roles/create', payload)
/** 编辑角色名称 / 描述 */
export const updateRoleApi = (payload: RoleUpdatePayload) => post<SysRole[]>('/roles/update', payload)
/** 删除角色（内置角色与仍被引用的角色不可删） */
export const deleteRoleApi = (id: string) => post<SysRole[]>('/roles/delete', { id })

// ============ 质检记录 / 质量追溯 ============
/** 质检记录列表 */
export const getChecks = (params?: QualityQuery) => get<QualityCheck[]>('/quality/checks', params)

/** 按批次追溯 */
export const getTraceability = (batch: string) => get<Traceability>('/quality/trace', { batch })

/** 新增质检记录 */
export const createCheckApi = (payload: QualityPayload) => post<QualityCheck>('/quality/checks/create', payload)

/** 编辑质检记录 */
export const updateCheckApi = (payload: QualityUpdatePayload) => post<QualityCheck[]>('/quality/checks/update', payload)

/** 判定流转 */
export const changeCheckResultApi = (payload: QualityResultPayload) =>
  post<QualityCheck[]>('/quality/checks/result', payload)

// ============ 参数配置 / 数据字典 / 通知设置 ============
/** 参数列表（可按分组筛选） */
export const getParams = (group?: string) => get<SysParam[]>('/params', group ? { group } : undefined)
/** 新增 / 编辑参数（按 key upsert） */
export const saveParamApi = (payload: ParamPayload) => post<SysParam[]>('/params/save', payload)
/** 删除参数 */
export const deleteParamApi = (key: string) => post<SysParam[]>('/params/delete', { key })

/** 字典项列表（可按类型筛选） */
export const getDicts = (type?: string) => get<DictItem[]>('/dicts', type ? { type } : undefined)
/** 新增字典项 */
export const createDictApi = (payload: DictPayload) => post<DictItem[]>('/dicts/create', payload)
/** 编辑字典项 */
export const updateDictApi = (payload: DictUpdatePayload) => post<DictItem[]>('/dicts/update', payload)
/** 删除字典项 */
export const deleteDictApi = (id: number) => post<DictItem[]>('/dicts/delete', { id })

/** 通知设置列表 */
export const getNotices = () => get<NoticeSetting[]>('/notices')
/** 新增通知设置 */
export const createNoticeApi = (payload: NoticePayload) => post<NoticeSetting[]>('/notices/create', payload)
/** 编辑通知设置 */
export const updateNoticeApi = (payload: NoticeUpdatePayload) => post<NoticeSetting[]>('/notices/update', payload)
/** 删除通知设置 */
export const deleteNoticeApi = (id: string) => post<NoticeSetting[]>('/notices/delete', { id })

// ============ 文件：导出 / 下载 / 上传 ============

/** 按当前筛选条件导出工单，返回保存的文件名 */
export const exportWorkOrders = (params?: WorkOrderQuery) =>
  exportFile('/export/workorders', params)

/** 导出产线总览报表 */
export const exportProductionReport = () => exportFile('/export/production')

/** 按当前筛选条件导出计划看板 */
export const exportPlanBoard = (params?: PlanQuery) => exportFile('/export/plans', params)

/** 按当前筛选条件导出派发任务 */
export const exportDispatchTasks = (params?: TaskQuery) => exportFile('/export/tasks', params)

/** 按当前筛选条件导出设备台账 */
export const exportDevices = (params?: DeviceQuery) => exportFile('/export/devices', params)

/** 按当前筛选条件导出维保工单 */
export const exportMaintenance = (params?: MaintenanceQuery) => exportFile('/export/maintenance', params)

/** 按当前筛选条件导出能耗明细 */
export const exportEnergy = (params?: EnergyQuery) => exportFile('/export/energy', params)

/** 按当前筛选条件导出质检记录 */
export const exportChecks = (params?: QualityQuery) => exportFile('/export/checks', params)

/** 下载工单导入模板 */
export const downloadWorkOrderTemplate = () => exportFile('/download/template')

/** 上传工单文件并导入 */
export const importWorkOrders = (file: File, onProgress?: UploadProgressHandler) =>
  uploadFile<WorkOrderImportResult>('/upload/workorders', file, onProgress)

/** 通用文件上传：返回附件元信息，供业务表单（如工单附件）保存 */
export const uploadAttachment = (file: File, onProgress?: UploadProgressHandler) =>
  uploadFile<Attachment>('/upload/file', file, onProgress)

// ============ 智能体 ============
export {
  getAgentSessions, createAgentSession, getAgentMessages, deleteAgentSession, getAgentQuota, streamAgentChat,
  type AgentQuota,
} from './agent'

/** 底层文件工具：需要自行处理 Blob 或文件名时使用 */
export { downloadFile, exportFile, uploadFile, parseFilename, resolveFileUrl } from './request'

export type * from './types'
