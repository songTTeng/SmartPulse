/**
 * Mock 适配器：按 URL 分发到 mock 数据函数。
 * 文件接口返回 { __blob, filename } 时转为 Blob + content-disposition。
 */
import type {
  AxiosAdapter,
  AxiosProgressEvent,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios'
import type {
  ApiResult, WorkOrderQuery, WorkOrderPayload, WorkOrderUpdatePayload, PlanQuery, TaskQuery, TaskDispatchPayload, TaskUpdatePayload,
  PageParams,
  TaskStatusPayload, DeviceQuery, DevicePayload, DeviceUpdatePayload, DeviceStatusPayload,
  MaintenanceQuery, MaintenancePayload, MaintenanceUpdatePayload, MaintenanceStatusPayload,
  EnergyQuery, MenuUpdatePayload, MenuCreatePayload, RoleMenuPayload, UserRolePayload,
  QualityQuery, QualityPayload, QualityUpdatePayload, QualityResultPayload,
  ParamPayload, DictPayload, DictUpdatePayload, NoticePayload, NoticeUpdatePayload,
  RolePayload, RoleUpdatePayload,
} from '../types'
import {
  fetchDashboard, fetchHomeRealtime, fetchProduction, fetchWorkOrders, fetchWorkOrder, fetchWorkOrderPage,
  createWorkOrder, updateWorkOrder, fetchLogin,
  exportWorkOrders, exportProductionReport, downloadWorkOrderTemplate, importWorkOrders, uploadAttachment,
  fetchPlans, fetchTasks, fetchTaskPage, createTask, updateTask, updateTaskStatus, exportPlans, exportTasks,
  fetchDevices, fetchDeviceMonitor, createDevice, updateDevice, changeDeviceStatus, exportDevices,
  fetchMaintenance, createMaintenance, updateMaintenance, changeMaintenanceStatus, exportMaintenance,
  fetchEnergyOverview, fetchEnergyAnalysis, fetchEnergyFlow, exportEnergy,
  fetchMenus, updateMenu, reorderMenus, resetMenus, createMenu,
  fetchRoles, fetchUsers, fetchCurrentUser, saveRoleMenus, changeUserRole, switchCurrentUser, resetAccess,
  fetchChecks, createCheck, updateCheck, changeCheckResult, traceBatch, exportChecks,
  fetchParams, saveParam, deleteParam,
  fetchDicts, createDict, updateDict, deleteDict,
  fetchNotices, createNotice, updateNotice, deleteNotice,
  createRole, updateRole, deleteRole,
} from './data'

type Handler = (config: InternalAxiosRequestConfig) => unknown

/** mock 文件响应：handler 返回该结构时，adapter 转为 Blob + 文件名响应头 */
interface MockFileResult {
  __blob: Blob
  filename: string
}
function isFileResult(value: unknown): value is MockFileResult {
  return !!value && typeof value === 'object' && '__blob' in value
}

/** URL -> mock 处理函数（与真实后端接口路径保持一致，便于将来切换） */
const handlers: Record<string, Handler> = {
  '/dashboard': fetchDashboard,
  '/home/realtime': fetchHomeRealtime,
  '/production/overview': fetchProduction,
  '/workorders': fetchWorkOrders,
  '/workorders/page': (config) =>
    fetchWorkOrderPage(config.params as WorkOrderQuery & PageParams),
  '/workorders/detail': (config) => fetchWorkOrder(String(config.params?.id ?? '')),
  '/workorders/create': (config) => createWorkOrder(JSON.parse(config.data || '{}') as WorkOrderPayload),
  '/workorders/update': (config) => updateWorkOrder(JSON.parse(config.data || '{}') as WorkOrderUpdatePayload),
  '/auth/login': (config) => fetchLogin(JSON.parse(config.data || '{}')),
  '/export/workorders': (config) => exportWorkOrders(config.params as WorkOrderQuery | undefined),
  '/export/production': () => exportProductionReport(),
  '/download/template': () => downloadWorkOrderTemplate(),
  '/upload/workorders': (config) => importWorkOrders(config.data as FormData),
  '/upload/file': (config) => uploadAttachment(config.data as FormData),
  '/plan-board': fetchPlans,
  '/tasks': fetchTasks,
  '/tasks/page': (config) => fetchTaskPage(config.params as TaskQuery & PageParams),
  '/tasks/create': (config) => createTask(JSON.parse(config.data || '{}') as TaskDispatchPayload),
  '/tasks/update': (config) => updateTask(JSON.parse(config.data || '{}') as TaskUpdatePayload),
  '/tasks/status': (config) => updateTaskStatus(JSON.parse(config.data || '{}') as TaskStatusPayload),
  '/export/plans': (config) => exportPlans(config.params as PlanQuery | undefined),
  '/export/tasks': (config) => exportTasks(config.params as TaskQuery | undefined),
  '/devices': (config) => fetchDevices(config.params as DeviceQuery | undefined),
  '/devices/monitor': fetchDeviceMonitor,
  '/devices/create': (config) => createDevice(JSON.parse(config.data || '{}') as DevicePayload),
  '/devices/update': (config) => updateDevice(JSON.parse(config.data || '{}') as DeviceUpdatePayload),
  '/devices/status': (config) => changeDeviceStatus(JSON.parse(config.data || '{}') as DeviceStatusPayload),
  '/export/devices': (config) => exportDevices(config.params as DeviceQuery | undefined),
  '/maintenance': (config) => fetchMaintenance(config.params as MaintenanceQuery | undefined),
  '/maintenance/create': (config) => createMaintenance(JSON.parse(config.data || '{}') as MaintenancePayload),
  '/maintenance/update': (config) => updateMaintenance(JSON.parse(config.data || '{}') as MaintenanceUpdatePayload),
  '/maintenance/status': (config) => changeMaintenanceStatus(JSON.parse(config.data || '{}') as MaintenanceStatusPayload),
  '/export/maintenance': (config) => exportMaintenance(config.params as MaintenanceQuery | undefined),
  '/energy/overview': fetchEnergyOverview,
  '/energy/analysis': (config) => fetchEnergyAnalysis(config.params as EnergyQuery | undefined),
  '/energy/flow': (config) => fetchEnergyFlow(config.params as EnergyQuery | undefined),
  '/export/energy': (config) => exportEnergy(config.params as EnergyQuery | undefined),
  '/menus': fetchMenus,
  '/menus/update': (config) => updateMenu(JSON.parse(config.data || '{}') as MenuUpdatePayload),
  '/menus/reorder': (config) => reorderMenus((JSON.parse(config.data || '{}') as { keys: string[] }).keys),
  '/menus/reset': () => resetMenus(),
  '/menus/create': (config) => createMenu(JSON.parse(config.data || '{}') as MenuCreatePayload),
  '/roles': fetchRoles,
  '/users': fetchUsers,
  '/user/current': fetchCurrentUser,
  '/roles/menus': (config) => saveRoleMenus(JSON.parse(config.data || '{}') as RoleMenuPayload),
  '/users/role': (config) => changeUserRole(JSON.parse(config.data || '{}') as UserRolePayload),
  '/user/switch': (config) => switchCurrentUser((JSON.parse(config.data || '{}') as { id: string }).id),
  '/access/reset': () => resetAccess(),
  '/roles/create': (config) => createRole(JSON.parse(config.data || '{}') as RolePayload),
  '/roles/update': (config) => updateRole(JSON.parse(config.data || '{}') as RoleUpdatePayload),
  '/roles/delete': (config) => deleteRole((JSON.parse(config.data || '{}') as { id: string }).id),
  '/quality/checks': (config) => fetchChecks(config.params as QualityQuery | undefined),
  '/quality/trace': (config) => traceBatch(String(config.params?.batch ?? '')),
  '/quality/checks/create': (config) => createCheck(JSON.parse(config.data || '{}') as QualityPayload),
  '/quality/checks/update': (config) => updateCheck(JSON.parse(config.data || '{}') as QualityUpdatePayload),
  '/quality/checks/result': (config) => changeCheckResult(JSON.parse(config.data || '{}') as QualityResultPayload),
  '/export/checks': (config) => exportChecks(config.params as QualityQuery | undefined),
  '/params': (config) => fetchParams((config.params as { group?: string } | undefined)?.group),
  '/params/save': (config) => saveParam(JSON.parse(config.data || '{}') as ParamPayload),
  '/params/delete': (config) => deleteParam((JSON.parse(config.data || '{}') as { key: string }).key),
  '/dicts': (config) => fetchDicts((config.params as { type?: string } | undefined)?.type),
  '/dicts/create': (config) => createDict(JSON.parse(config.data || '{}') as DictPayload),
  '/dicts/update': (config) => updateDict(JSON.parse(config.data || '{}') as DictUpdatePayload),
  '/dicts/delete': (config) => deleteDict(Number((JSON.parse(config.data || '{}') as { id: number }).id)),
  '/notices': fetchNotices,
  '/notices/create': (config) => createNotice(JSON.parse(config.data || '{}') as NoticePayload),
  '/notices/update': (config) => updateNotice(JSON.parse(config.data || '{}') as NoticeUpdatePayload),
  '/notices/delete': (config) => deleteNotice((JSON.parse(config.data || '{}') as { id: string }).id),
}

/** 模拟网络延迟，让 loading 状态真实可见 */
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** mock 上传进度：模拟 xhr 的 onUploadProgress，让上层进度 UI 真实工作 */
async function emulateUploadProgress(config: InternalAxiosRequestConfig): Promise<void> {
  const emit = config.onUploadProgress
  if (!emit) return
  const file = (config.data as FormData).get('file') as File
  const total = file.size
  const steps = 6
  for (let i = 1; i <= steps; i++) {
    await delay(35)
    const loaded = Math.round((i / steps) * total)
    const elapsed = i * 0.035
    const event: AxiosProgressEvent = {
      loaded,
      total,
      progress: i / steps,
      bytes: total,
      rate: loaded / elapsed,
      estimated: (total - loaded) / (loaded / elapsed),
      lengthComputable: true,
    }
    emit(event)
  }
}

export const mockAdapter: AxiosAdapter = async (config) => {
  await delay(120 + Math.random() * 120)

  const url = config.url || ''
  const handler = handlers[url]
  const ok = (data: unknown): ApiResult<unknown> => ({ code: 0, message: 'ok', data })

  const responseHeaders: Record<string, string> = {}
  let body: unknown
  let status = 200

  if (!handler) {
    body = { code: 404, message: `Mock 接口不存在: ${url}`, data: null }
    status = 404
  } else {
    try {
      // 上传接口分多次触发进度，让上层进度 UI 有真实反馈
      if (config.onUploadProgress) {
        await emulateUploadProgress(config)
      }
      const result = handler(config)
      if (isFileResult(result)) {
        body = result.__blob
        responseHeaders['content-type'] = result.__blob.type || 'application/octet-stream'
        responseHeaders['content-disposition'] =
          `attachment; filename*=UTF-8''${encodeURIComponent(result.filename)}; filename="${result.filename}"`
      } else {
        body = ok(result)
      }
    } catch (e) {
      // 业务错误（如登录失败、上传文件非法）用 code 非 0 表示，HTTP 仍为 200
      body = { code: 1, message: e instanceof Error ? e.message : '请求失败', data: null }
    }
  }

  const response: AxiosResponse<unknown> = {
    data: body,
    status,
    statusText: status === 200 ? 'OK' : 'Not Found',
    headers: responseHeaders,
    config,
  }
  return response
}
