/**
 * 请求层：普通 JSON 与文件传输各用一个 axios 实例。
 * 两者共用 token 注入和 401 跳转；mock 模式由 VITE_USE_MOCK 控制。
 */
import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { Message } from '@arco-design/web-vue'
import { getToken, removeToken } from '@/utils/auth'
import type { ApiResult, DownloadResult, UploadProgressHandler } from './types'
import { mockAdapter } from './mock/adapter'

const useMock = import.meta.env.VITE_USE_MOCK !== 'false'
const baseURL = useMock ? '' : import.meta.env.VITE_API_BASE_URL

/** 两个实例共用：注入 token */
function injectToken(config: InternalAxiosRequestConfig) {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
}

/** 两个实例共用：401 时清 token 并跳登录 */
function handleUnauthorized(error: AxiosError) {
  if (error.response?.status === 401) {
    removeToken()
    if (location.pathname !== '/login') location.href = '/login'
  }
}

// ---------- 普通 JSON 请求 ----------
const request = axios.create({
  baseURL,
  timeout: 10000,
  ...(useMock ? { adapter: mockAdapter } : {}),
})

request.interceptors.request.use(injectToken)

request.interceptors.response.use(
  (response) => {
    const body = response.data as ApiResult<unknown>
    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code === 0) return body.data as never
      // 登录错误由页面自己提示，避免重复弹窗
      if (!response.config.url?.includes('/auth/login')) Message.error(body.message)
      return Promise.reject(new Error(body.message))
    }
    return response.data as never
  },
  (error: AxiosError<ApiResult<unknown>>) => {
    handleUnauthorized(error)
    Message.error(error.response?.data?.message || error.message)
    return Promise.reject(error)
  },
)

/** GET：返回值已拆出 data */
export function get<T>(url: string, params?: object): Promise<T> {
  return request.get<T>(url, { params }) as unknown as Promise<T>
}

/** POST：返回值已拆出 data */
export function post<T>(url: string, data?: unknown): Promise<T> {
  return request.post<T>(url, data) as unknown as Promise<T>
}

// ---------- 文件请求：导出 / 下载 / 上传 ----------
// 文件传输耗时更长，且下载要保留响应头读取文件名
const fileRequest = axios.create({
  baseURL,
  timeout: 60000,
  ...(useMock ? { adapter: mockAdapter } : {}),
})

fileRequest.interceptors.request.use(injectToken)

fileRequest.interceptors.response.use(
  (response) => {
    const data = response.data
    // 下载/导出返回 Blob，保留完整 response 供读取 Content-Disposition
    if (data instanceof Blob) return response
    // 上传等业务响应仍遵循 { code, message, data }
    if (data && typeof data === 'object' && 'code' in data) {
      const body = data as ApiResult<unknown>
      if (body.code === 0) {
        response.data = body.data as never
        return response
      }
      Message.error(body.message)
      return Promise.reject(new Error(body.message))
    }
    return response
  },
  (error: AxiosError<ApiResult<unknown>>) => {
    handleUnauthorized(error)
    Message.error(error.response?.data?.message || error.message)
    return Promise.reject(error)
  },
)

/** 从 Content-Disposition 解析文件名，优先 filename*（UTF-8） */
export function parseFilename(disposition: string | undefined, fallback: string): string {
  if (!disposition) return fallback
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1]
  if (encoded) return decodeURIComponent(encoded)
  const plain = /filename="?([^";]+)"?/i.exec(disposition)?.[1]
  return plain ? decodeURIComponent(plain) : fallback
}

/** 下载文件：返回 Blob 和文件名，由调用方决定是否保存 */
export async function downloadFile(url: string, params?: object): Promise<DownloadResult> {
  const response = await fileRequest.get<Blob>(url, { params, responseType: 'blob' })
  const headers = response.headers as Record<string, string>
  return {
    blob: response.data,
    filename: parseFilename(headers['content-disposition'], 'download'),
  }
}

/** 导出文件：下载后自动保存到本地 */
export async function exportFile(url: string, params?: object): Promise<string> {
  const { blob, filename } = await downloadFile(url, params)
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  link.click()
  // 延后释放，避免浏览器尚未开始下载
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  return filename
}

/**
 * 把附件相对路径解析为可访问地址。
 * 后端返回 /uploads/...，真实模式下需拼 API 域名（前端与后端不同源），mock 模式原样返回。
 */
export function resolveFileUrl(url: string): string {
  if (!url || /^(https?:|data:|blob:)/i.test(url)) return url
  return `${baseURL || ''}${url}`
}

/** 上传文件：FormData + 进度回调 */
export async function uploadFile<T>(
  url: string,
  file: File,
  onProgress?: UploadProgressHandler,
): Promise<T> {
  const formData = new FormData()
  formData.append('file', file)
  const response = await fileRequest.post<T>(url, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
  })
  return response.data as T
}

export default request
