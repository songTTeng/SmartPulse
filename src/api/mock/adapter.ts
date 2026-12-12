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
  ApiResult, WorkOrderQuery, PlanQuery, TaskQuery, TaskDispatchPayload, TaskUpdatePayload,
  TaskStatusPayload, MenuUpdatePayload, MenuCreatePayload, RoleMenuPayload, UserRolePayload,
} from '../types'
import {
  fetchDashboard, fetchHomeRealtime, fetchProduction, fetchWorkOrders, fetchLogin,
  exportWorkOrders, exportProductionReport, downloadWorkOrderTemplate, importWorkOrders,
  fetchPlans, fetchTasks, createTask, updateTask, updateTaskStatus, exportPlans, exportTasks,
  fetchMenus, updateMenu, reorderMenus, resetMenus, createMenu,
  fetchRoles, fetchUsers, fetchCurrentUser, saveRoleMenus, changeUserRole, switchCurrentUser, resetAccess,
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
  '/auth/login': (config) => fetchLogin(JSON.parse(config.data || '{}')),
  '/export/workorders': (config) => exportWorkOrders(config.params as WorkOrderQuery | undefined),
  '/export/production': () => exportProductionReport(),
  '/download/template': () => downloadWorkOrderTemplate(),
  '/upload/workorders': (config) => importWorkOrders(config.data as FormData),
  '/plan-board': fetchPlans,
  '/tasks': fetchTasks,
  '/tasks/create': (config) => createTask(JSON.parse(config.data || '{}') as TaskDispatchPayload),
  '/tasks/update': (config) => updateTask(JSON.parse(config.data || '{}') as TaskUpdatePayload),
  '/tasks/status': (config) => updateTaskStatus(JSON.parse(config.data || '{}') as TaskStatusPayload),
  '/export/plans': (config) => exportPlans(config.params as PlanQuery | undefined),
  '/export/tasks': (config) => exportTasks(config.params as TaskQuery | undefined),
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
