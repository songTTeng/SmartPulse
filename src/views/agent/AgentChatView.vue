<template>
  <PageContainer class="agent-page">
    <div class="agent-hero panel">
      <div class="agent-hero-main">
        <div class="agent-hello">INTELLIGENT AGENT / OPERATION ASSISTANT</div>
        <div class="agent-title">AI 助手</div>
        <div class="agent-desc">可查询平台生产、设备、能耗与质量数据，也能回答通用问题；平台数据只读查询，不改动业务数据。</div>
      </div>
      <div class="agent-hero-stats">
        <div class="agent-stat"><span class="agent-stat-label">当前会话</span><span class="agent-stat-value">{{ sessions.length }}</span></div>
        <div class="agent-stat"><span class="agent-stat-label">本轮消息</span><span class="agent-stat-value">{{ messages.length }}</span></div>
        <div class="agent-stat"><span class="agent-stat-label">状态</span><span class="agent-stat-value is-ok">{{ streaming ? '响应中' : '就绪' }}</span></div>
      </div>
    </div>

    <!-- 额度用量：联网次数按月重置，token 为累计赠送额度 -->
    <div class="agent-quota panel">
      <div class="agent-quota-head">
        <span class="agent-section-title">额度用量</span>
        <span class="agent-quota-month">{{ quota.month }} 联网额度 · 每月重置</span>
      </div>
      <div class="agent-quota-grid">
        <div class="agent-quota-block">
          <div class="agent-quota-block-title">联网搜索次数</div>
          <div class="agent-quota-nums">
            <div class="agent-quota-num"><span>总次数</span><b>{{ quota.quota.toLocaleString() }}</b></div>
            <div class="agent-quota-num"><span>使用次数</span><b class="is-cyan">{{ quota.used.toLocaleString() }}</b></div>
            <div class="agent-quota-num"><span>已用占比</span><b class="is-amber">{{ usedRatio.toFixed(1) }}%</b></div>
          </div>
          <div class="agent-quota-bar"><i class="bar-search" :style="{ width: usedRatio + '%' }"/></div>
        </div>
        <div class="agent-quota-block">
          <div class="agent-quota-block-title">模型 Token <span class="agent-quota-tip">累计赠送额度</span></div>
          <div class="agent-quota-nums">
            <div class="agent-quota-num"><span>免费总额</span><b>{{ quota.freeTokens.toLocaleString() }}</b></div>
            <div class="agent-quota-num"><span>已使用</span><b class="is-cyan">{{ quota.usedTokens.toLocaleString() }}</b></div>
            <div class="agent-quota-num"><span>使用占比</span><b class="is-amber">{{ quota.tokensUsedRatio.toFixed(2) }}%</b></div>
            <div class="agent-quota-num"><span>剩余占比</span><b class="is-green">{{ quota.tokensRemainRatio.toFixed(2) }}%</b></div>
          </div>
          <div class="agent-quota-bar"><i class="bar-token" :style="{ width: tokenBar + '%' }"/></div>
        </div>
      </div>
    </div>

    <div class="agent-workspace">
      <!-- 会话列表 -->
      <div class="agent-sessions panel">
        <div class="agent-section-head">
          <span class="agent-section-title">历史会话</span>
          <button class="agent-new-btn" @click="newChat">+ 新对话</button>
        </div>
        <div class="agent-session-list">
          <div
            v-for="s in sessions"
            :key="s.id"
            class="agent-session-item"
            :class="{ active: s.id === sessionId }"
            @click="openSession(s.id)"
          >
            <div class="agent-session-title">{{ s.title }}</div>
            <div class="agent-session-meta">{{ s.messageCount }} 条 · {{ formatTime(s.updatedAt) }}</div>
            <button class="agent-session-del" title="删除会话" @click.stop="removeSession(s.id)">×</button>
          </div>
          <div v-if="!sessions.length" class="agent-empty">暂无会话，点击「新对话」开始</div>
        </div>
        <div class="agent-quick">
          <div class="agent-section-title">快捷提问</div>
          <button
            v-for="q in quickQuestions"
            :key="q"
            class="agent-quick-item"
            :disabled="streaming"
            @click="ask(q)"
          >{{ q }}</button>
        </div>
      </div>

      <!-- 对话区 -->
      <div class="agent-chat panel">
        <div class="agent-chat-head">
          <span class="agent-section-title">对话</span>
          <span class="agent-chat-model">{{ modelName }}</span>
        </div>
        <div ref="scrollRef" class="agent-chat-body">
          <div v-if="!messages.length" class="agent-welcome">
            <div class="agent-welcome-mark">AI</div>
            <div class="agent-welcome-title">有什么可以帮你？</div>
            <div class="agent-welcome-desc">试着问一句：今天哪条产线产量最高？</div>
          </div>

          <div v-for="m in messages" :key="m.id" class="agent-msg" :class="`is-${m.role}`">
            <div class="agent-msg-role">{{ roleLabel(m.role) }}</div>
            <div
              v-if="m.role === 'assistant'"
              class="agent-msg-bubble agent-md"
              v-html="renderMd(m.content)"
            />
            <div v-else-if="m.role === 'user'" class="agent-msg-bubble">{{ m.content }}</div>
            <div v-else class="agent-msg-tool">调用工具：{{ m.toolName }}</div>
          </div>

          <!-- 流式进行中的临时气泡 -->
          <div v-if="streaming" class="agent-msg is-assistant">
            <div class="agent-msg-role">助手</div>
            <div class="agent-msg-bubble agent-md" v-html="renderMd(streamText || statusText)"/>
            <div v-if="streamText" class="agent-caret"/>
          </div>
        </div>

        <div class="agent-input-bar">
          <a-textarea
            v-model="input"
            :auto-size="{ minRows: 1, maxRows: 4 }"
            placeholder="输入你的问题，Enter 发送，Shift+Enter 换行"
            :disabled="streaming"
            @press-enter="onEnter"
          />
          <a-button v-if="streaming" type="primary" @click="stop">停止</a-button>
          <a-button v-else type="primary" :disabled="!input.trim()" @click="ask(input)">发送</a-button>
        </div>
      </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import MarkdownIt from 'markdown-it'
import PageContainer from '@/components/PageContainer.vue'
import {
  getAgentSessions, getAgentMessages, getAgentQuota, deleteAgentSession, streamAgentChat,
  type AgentSession, type AgentMessage,
} from '@/api'
import { Message } from '@arco-design/web-vue'

/** 只渲染文本类 Markdown，关闭 html 避免模型输出注入脚本 */
const md = new MarkdownIt({ html: false, linkify: true })
const renderMd = (text: string) => md.render(text || '')

const sessions = ref<AgentSession[]>([])
const messages = ref<AgentMessage[]>([])
const sessionId = ref('')
const input = ref('')
const streaming = ref(false)
const streamText = ref('')
const statusText = ref('')
const scrollRef = ref<HTMLElement | null>(null)
const abortRef = ref<AbortController | null>(null)
const quota = ref({
  month: '', used: 0, quota: 0, threshold: 0,
  usedTokens: 0, freeTokens: 0, tokensUsedRatio: 0, tokensRemainRatio: 0,
})

// 两个进度条占比：联网次数按总额算，token 进度条封顶 100%（后端口径可能超 100%）
const usedRatio = computed(() => quota.value.quota ? quota.value.used / quota.value.quota * 100 : 0)
const tokenBar = computed(() => Math.min(100, quota.value.tokensUsedRatio))

/** 拉取额度用量（联网次数 + token） */
const loadQuota = async () => {
  quota.value = await getAgentQuota()
}

const modelName = '豆包 · 火山方舟'
const quickQuestions = [
  '今天哪条产线产量最高？',
  '哪些设备处于故障状态？',
  '本周能耗超基准的车间是哪个？',
  '有没有需要关注的质检异常？',
]

const roleLabel = (role: AgentMessage['role']) =>
  role === 'user' ? '你' : role === 'assistant' ? '助手' : '工具'

const formatTime = (iso: string) => {
  const d = new Date(iso)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const scrollToBottom = () => {
  nextTick(() => {
    if (scrollRef.value) scrollRef.value.scrollTop = scrollRef.value.scrollHeight
  })
}

const loadSessions = async () => {
  sessions.value = await getAgentSessions()
}

const newChat = () => {
  sessionId.value = ''
  messages.value = []
  input.value = ''
}

const openSession = async (id: string) => {
  if (id === sessionId.value) return
  sessionId.value = id
  messages.value = await getAgentMessages(id)
  scrollToBottom()
}

const removeSession = async (id: string) => {
  await deleteAgentSession(id)
  if (id === sessionId.value) newChat()
  await loadSessions()
  Message.success('会话已删除')
}

const onEnter = (e: KeyboardEvent) => {
  // Shift+Enter 换行，不发送
  if (e.shiftKey) return
  e.preventDefault()
  ask(input.value)
}

/** 发起问答：把用户消息先本地渲染，SSE 逐字回填助手回答，结束后刷新会话与消息 */
const ask = async (question: string) => {
  const text = question.trim()
  if (!text || streaming.value) return
  input.value = ''
  streaming.value = true
  streamText.value = ''
  statusText.value = '正在理解问题…'

  messages.value.push({
    id: `tmp-user-${Date.now()}`, sessionId: sessionId.value,
    role: 'user', content: text, toolName: null, createdAt: new Date().toISOString(),
  })
  scrollToBottom()

  const controller = new AbortController()
  abortRef.value = controller
  let answered = false

  await streamAgentChat(
    { sessionId: sessionId.value || undefined, question: text },
    {
      onStatus: (message) => { statusText.value = message; scrollToBottom() },
      onToken: (token) => {
        answered = true
        streamText.value += token
        scrollToBottom()
      },
      onQuotaWarning: (warning) => {
        Message.warning(warning.message)
        answered = true
        void loadQuota()
      },
      onDone: async (id) => {
        sessionId.value = id
        const hadSession = sessions.value.some((s) => s.id === id)
        if (!hadSession) await loadSessions()
        if (answered) {
          messages.value = await getAgentMessages(id)
        }
        streaming.value = false
        abortRef.value = null
        scrollToBottom()
        void loadQuota()
      },
      onError: (message) => {
        Message.error(message)
        streaming.value = false
        abortRef.value = null
      },
    },
    controller.signal,
  )
}

const stop = () => {
  abortRef.value?.abort()
  streaming.value = false
  abortRef.value = null
}

onMounted(() => {
  loadSessions()
  loadQuota()
})
</script>

<style scoped lang="scss">
.agent-page { display: flex; flex-direction: column; gap: 16px; }

.agent-hero {
  display: flex; flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
}
.agent-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: .85; }
.agent-title { font-size: 24px; font-weight: 700; margin-top: 4px; color: var(--text); }
.agent-desc { font-size: 13px; color: var(--text-dim); margin-top: 6px; }
.agent-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
.agent-stat {
  min-width: 96px; padding: 10px 14px; border: 1px solid var(--line);
  border-radius: 6px; background: var(--bg-stage); text-align: center;
}
.agent-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
.agent-stat-value {
  display: block; margin-top: 4px; font-family: var(--font-num);
  font-size: 20px; font-weight: 700; color: var(--text);
}
.agent-stat-value.is-ok { color: var(--green); font-size: 16px; padding-top: 4px; }

/* 额度用量面板 */
.agent-quota { padding: 14px 18px; }
.agent-quota-head {
  display: flex; align-items: baseline; justify-content: space-between;
  padding-bottom: 10px; border-bottom: 1px solid var(--line);
}
.agent-quota-month { font-size: 11px; color: var(--text-faint); }
.agent-quota-grid {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px; margin-top: 12px;
}
.agent-quota-block-title {
  font-size: 12px; color: var(--text-dim); margin-bottom: 10px;
}
.agent-quota-tip { margin-left: 8px; font-size: 11px; color: var(--text-faint); }
.agent-quota-nums {
  display: flex; flex-wrap: wrap; gap: 10px 26px;
}
.agent-quota-num { display: flex; flex-direction: column; gap: 3px; }
.agent-quota-num span { font-size: 11px; color: var(--text-faint); }
.agent-quota-num b {
  font-family: var(--font-num); font-size: 19px; font-weight: 700; color: var(--text);
}
.agent-quota-num b.is-cyan { color: var(--cyan); }
.agent-quota-num b.is-amber { color: var(--amber); }
.agent-quota-num b.is-green { color: var(--green); }
.agent-quota-bar {
  height: 5px; border-radius: 3px; background: var(--bg-stage);
  overflow: hidden; margin-top: 12px;
}
.agent-quota-bar i { display: block; height: 100%; border-radius: 3px; transition: width .4s ease; }
.agent-quota-bar i.bar-search { background: var(--cyan); }
.agent-quota-bar i.bar-token { background: var(--green); }

@media (max-width: 1280px) {
  .agent-quota-grid { grid-template-columns: 1fr; gap: 18px; }
}

.agent-workspace {
  display: grid; grid-template-columns: minmax(220px, 300px) minmax(0, 1fr);
  gap: 16px; flex: 1; min-height: 0;
}
.agent-sessions, .agent-chat { display: flex; flex-direction: column; min-height: 0; }
.agent-section-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; border-bottom: 1px solid var(--line);
}
.agent-section-title { font-size: 14px; font-weight: 600; color: var(--text); }
.agent-new-btn {
  background: transparent; border: 1px solid var(--line); color: var(--cyan);
  border-radius: 4px; padding: 4px 10px; cursor: pointer; font-size: 12px;
}
.agent-new-btn:hover { border-color: var(--cyan); }

.agent-session-list { flex: 1; overflow-y: auto; padding: 8px; }
.agent-session-item {
  position: relative; padding: 10px 12px; border-radius: 6px; cursor: pointer;
  border: 1px solid transparent; margin-bottom: 6px;
}
.agent-session-item:hover { background: var(--bg-stage); }
.agent-session-item.active { background: var(--bg-stage); border-color: var(--line-strong); }
.agent-session-title { font-size: 13px; color: var(--text); padding-right: 16px; }
.agent-session-meta { font-size: 11px; color: var(--text-faint); margin-top: 4px; }
.agent-session-del {
  position: absolute; right: 8px; top: 10px; background: transparent;
  border: none; color: var(--text-faint); cursor: pointer; font-size: 16px; line-height: 1;
}
.agent-session-del:hover { color: var(--amber); }
.agent-empty { padding: 20px 8px; font-size: 12px; color: var(--text-faint); text-align: center; }

.agent-quick { padding: 12px; border-top: 1px solid var(--line); }
.agent-quick-item {
  display: block; width: 100%; text-align: left; margin-top: 8px; padding: 8px 10px;
  background: var(--bg-stage); border: 1px solid var(--line); border-radius: 6px;
  color: var(--text-dim); font-size: 12px; cursor: pointer; line-height: 1.4;
}
.agent-quick-item:hover:not(:disabled) { color: var(--cyan); border-color: var(--line-strong); }
.agent-quick-item:disabled { opacity: .5; cursor: not-allowed; }

.agent-chat-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; border-bottom: 1px solid var(--line);
}
.agent-chat-model { font-size: 11px; color: var(--text-faint); }
.agent-chat-body { flex: 1; overflow-y: auto; padding: 20px 24px; min-height: 320px; }
.agent-welcome { display: flex; flex-direction: column; align-items: center; padding-top: 80px; }
.agent-welcome-mark {
  width: 56px; height: 56px; border-radius: 16px; display: grid; place-items: center;
  border: 1px solid var(--line-strong); color: var(--cyan); font-size: 22px; font-weight: 700;
}
.agent-welcome-title { margin-top: 16px; font-size: 18px; color: var(--text); }
.agent-welcome-desc { margin-top: 8px; font-size: 13px; color: var(--text-dim); }

.agent-msg { margin-bottom: 20px; }
.agent-msg-role { font-size: 11px; color: var(--text-faint); margin-bottom: 6px; }
.agent-msg.is-user .agent-msg-role { text-align: right; }
.agent-msg-bubble {
  display: inline-block; max-width: 86%; padding: 10px 14px; border-radius: 10px;
  font-size: 13px; line-height: 1.7; color: var(--text);
  background: var(--bg-stage); border: 1px solid var(--line);
}
.agent-msg.is-user { text-align: right; }
.agent-msg.is-user .agent-msg-bubble { background: var(--bg-panel-a); border-color: var(--line-strong); }
.agent-msg-tool {
  display: inline-block; font-size: 11px; color: var(--text-faint);
  padding: 4px 10px; border-left: 2px solid var(--line-strong); margin-top: 4px;
}
.agent-caret {
  display: inline-block; width: 2px; height: 14px; background: var(--cyan);
  vertical-align: middle; animation: agent-blink 1s steps(2) infinite;
}
@keyframes agent-blink { 50% { opacity: 0; } }

.agent-input-bar { display: flex; gap: 10px; align-items: flex-end; padding: 14px 16px; border-top: 1px solid var(--line); }
.agent-input-bar :deep(.arco-textarea-wrapper) { flex: 1; }

@media (max-width: 1280px) {
  .agent-workspace { grid-template-columns: 1fr; }
}
</style>
