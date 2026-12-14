/**
 * 智能体接口：会话管理走普通 JSON，问答走独立的 SSE fetch 流。
 * SSE 不能用 axios（会把流当普通响应缓冲），故单独用 fetch 解析 text/event-stream。
 */
import { get, post } from './request'
import { getToken } from '@/utils/auth'
import type { AgentSession, AgentMessage, AgentStreamHandlers } from './types'

const useMock = import.meta.env.VITE_USE_MOCK !== 'false'
const baseURL = useMock ? '' : import.meta.env.VITE_API_BASE_URL

export interface AgentQuota {
  used: number
  quota: number
  threshold: number
  usedTokens: number
  freeTokens: number
  tokensUsedRatio: number
  tokensRemainRatio: number
  month: string
}

export const getAgentQuota = () => get<AgentQuota>('/agent/quota')

export const getAgentSessions = () => get<AgentSession[]>('/agent/sessions')

export const createAgentSession = (title?: string) =>
  post<AgentSession>('/agent/sessions', title ? { title } : {})

export const getAgentMessages = (sessionId: string) =>
  get<AgentMessage[]>(`/agent/sessions/${sessionId}/messages`)

export const deleteAgentSession = (sessionId: string) =>
  post<{ id: string }>(`/agent/sessions/${sessionId}/delete`)

/**
 * 发起流式问答：逐块解析 SSE 事件并回调。
 * AbortSignal 用于用户中止回答，前端卸载页面时也应调用。
 */
export async function streamAgentChat(
  payload: { sessionId?: string; question: string },
  handlers: AgentStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const token = getToken()
  const response = await fetch(`${baseURL}/agent/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  })

  if (!response.ok || !response.body) {
    handlers.onError(`请求失败（${response.status}）`)
    return
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    // SSE 以空行分隔事件，按 \n\n 切块；尾部不完整块留到下一轮
    const blocks = buffer.split('\n\n')
    buffer = blocks.pop() ?? ''
    for (const block of blocks) {
      handleBlock(block, handlers)
    }
  }
  if (buffer.trim()) handleBlock(buffer, handlers)
}

/** 解析单个 SSE 块：取 event 行与 data 行，分发到对应回调 */
function handleBlock(block: string, handlers: AgentStreamHandlers): void {
  const lines = block.split('\n')
  let event = 'message'
  let rawData = ''
  for (const line of lines) {
    if (line.startsWith('event: ')) event = line.slice(7)
    else if (line.startsWith('data: ')) rawData += line.slice(6)
  }
  if (!rawData) return
  let data: Record<string, string>
  try {
    data = JSON.parse(rawData)
  } catch {
    return
  }
  switch (event) {
    case 'status':
      handlers.onStatus?.(data.message ?? '', data.tool)
      break
    case 'token':
      handlers.onToken(data.text ?? '')
      break
    case 'done':
      handlers.onDone(data.sessionId ?? '')
      break
    case 'error':
      handlers.onError(data.message ?? '未知错误')
      break
    case 'quota_warning':
      handlers.onQuotaWarning?.({
        message: data.message ?? '',
        used: Number(data.used) || 0,
        quota: Number(data.quota) || 0,
      })
      break
  }
}
