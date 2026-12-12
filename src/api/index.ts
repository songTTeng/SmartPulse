/**
 * API 统一出口
 * 页面统一从 '@/api' 引入接口，不直接依赖 request 或 mock 实现。
 */
import { get, post, exportFile, uploadFile } from './request'
import type {
  DashboardData, HomeRealtime, ProductionOverview,
  WorkOrder, WorkOrderQuery, WorkOrderImportResult,
  ProductionPlan, PlanQuery, DispatchTask, TaskQuery,
  TaskDispatchPayload, TaskUpdatePayload, TaskStatusPayload,
  MenuManageItem, MenuUpdatePayload, MenuCreatePayload,
  SysRole, SysUser, CurrentUserView, RoleMenuPayload, UserRolePayload,
  LoginPayload, LoginResult, UploadProgressHandler,
} from './types'

/** 大屏 / 驾驶舱数据（每次调用返回推进后的最新快照） */
export const getDashboard = () => get<DashboardData>('/dashboard')

/** 首页实时区数据 */
export const getHomeRealtime = () => get<HomeRealtime>('/home/realtime')

/** 产线总览数据 */
export const getProductionOverview = () => get<ProductionOverview>('/production/overview')

/** 工单列表 */
export const getWorkOrders = () => get<WorkOrder[]>('/workorders')

/** 登录 */
export const loginApi = (payload: LoginPayload) => post<LoginResult>('/auth/login', payload)

// ============ 计划看板 / 任务派发 ============
/** 计划看板列表（含当前有效派发任务编号） */
export const getPlanBoard = () => get<ProductionPlan[]>('/plan-board')

/** 派发任务列表 */
export const getDispatchTasks = () => get<DispatchTask[]>('/tasks')

/** 新建派发任务 */
export const createTaskApi = (payload: TaskDispatchPayload) => post<DispatchTask>('/tasks/create', payload)

/** 编辑未结束的派发任务 */
export const updateTaskApi = (payload: TaskUpdatePayload) => post<DispatchTask[]>('/tasks/update', payload)

/** 任务状态流转 */
export const updateTaskStatusApi = (payload: TaskStatusPayload) => post<DispatchTask[]>('/tasks/status', payload)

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

/** 下载工单导入模板 */
export const downloadWorkOrderTemplate = () => exportFile('/download/template')

/** 上传工单文件并导入 */
export const importWorkOrders = (file: File, onProgress?: UploadProgressHandler) =>
  uploadFile<WorkOrderImportResult>('/upload/workorders', file, onProgress)

/** 底层文件工具：需要自行处理 Blob 或文件名时使用 */
export { downloadFile, exportFile, uploadFile, parseFilename } from './request'

export type * from './types'
