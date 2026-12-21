<template>
  <PageContainer class="nc-page">
    <div class="nc-hero panel">
      <div class="nc-hero-main">
        <div class="nc-hello">SYSTEM / NOTIFICATION SETTINGS</div>
        <div class="nc-title">通知设置</div>
        <div class="nc-desc">按事件与渠道配置通知规则，控制接收角色与消息模板。</div>
        <div class="nc-hero-actions">
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button type="primary" size="small" @click="openCreate">
            <template #icon><IconPlus /></template>
            新增配置
          </a-button>
        </div>
      </div>
      <div class="nc-hero-stats">
        <div class="nc-stat"><span class="nc-stat-label">配置总数</span><span class="nc-stat-value">{{ rows.length }}</span></div>
        <div class="nc-stat"><span class="nc-stat-label">已开启</span><span class="nc-stat-value is-on">{{ enabledCount }}</span></div>
        <div class="nc-stat"><span class="nc-stat-label">已关闭</span><span class="nc-stat-value is-off">{{ rows.length - enabledCount }}</span></div>
        <div class="nc-stat"><span class="nc-stat-label">通知事件</span><span class="nc-stat-value">{{ eventCount }}</span></div>
      </div>
    </div>

    <div class="nc-list panel">
      <div class="nc-section-head">
        <span class="nc-section-title">通知规则</span>
        <span class="nc-section-en">NOTICE RULES</span>
        <span class="nc-tip">同一事件的多个渠道可分别开启</span>
      </div>
      <div class="nc-grid">
        <div v-for="row in rows" :key="row.id" class="nc-card" :class="{ 'is-off': !row.enabled }">
          <div class="nc-card-head">
            <div class="nc-card-title">
              <span class="nc-event">{{ row.event }}</span>
              <a-tag size="small" :color="channelColor(row.channel)">{{ row.channel }}</a-tag>
            </div>
            <a-switch :model-value="row.enabled" size="small" @change="(v: unknown) => onToggle(row, Boolean(v))" />
          </div>
          <div class="nc-card-row">
            <span>接收角色</span>
            <div class="nc-receivers">
              <a-tag v-for="r in receiverList(row)" :key="r" size="small" color="arcoblue">{{ r }}</a-tag>
              <span v-if="!receiverList(row).length" class="nc-empty">未设置</span>
            </div>
          </div>
          <div class="nc-card-row is-template"><span>消息模板</span><code>{{ row.template || '未设置模板' }}</code></div>
          <div class="nc-card-foot">
            <span class="nc-updated">{{ row.updatedAt ? `更新于 ${row.updatedAt}` : '初始配置' }}</span>
            <div>
              <a-button type="text" size="small" @click="openEdit(row)">编辑</a-button>
              <a-button type="text" size="small" status="danger" @click="onDelete(row)">删除</a-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <a-modal
      v-model:visible="formVisible"
      :title="editingId ? '编辑通知配置' : '新增通知配置'"
      @ok="onSubmit"
      :confirm-loading="submitting"
    >
      <a-form :model="form" layout="vertical">
        <a-form-item label="通知事件" required>
          <a-select v-model="form.event" placeholder="选择或输入事件">
            <a-option v-for="e in eventOptions" :key="e" :value="e">{{ e }}</a-option>
          </a-select>
        </a-form-item>
        <a-form-item label="通知渠道" required>
          <a-select v-model="form.channel" placeholder="选择渠道">
            <a-option v-for="c in channels" :key="c" :value="c">{{ c }}</a-option>
          </a-select>
        </a-form-item>
        <a-form-item label="接收角色" extra="多个角色用逗号分隔">
          <a-input v-model="form.receivers" placeholder="如 设备主管,维修组" />
        </a-form-item>
        <a-form-item label="消息模板" extra="可用占位符：{device}、{batch}、{order} 等">
          <a-textarea v-model="form.template" :rows="3" placeholder="输入消息模板" />
        </a-form-item>
        <a-form-item label="状态">
          <a-switch v-model="form.enabled" /> <span class="nc-form-hint">关闭后该渠道不再推送此类通知</span>
        </a-form-item>
      </a-form>
    </a-modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Message } from '@arco-design/web-vue'
import { IconRefresh, IconPlus } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import { getNotices, createNoticeApi, updateNoticeApi, deleteNoticeApi } from '@/api'
import type { NoticeSetting, NoticePayload } from '@/api'

const channels = ['站内信', '邮件', '短信']
const eventOptions = ['设备告警', '质检异常', '工单完工', '能耗超标', '计划延期']

const loading = ref(false)
const rows = ref<NoticeSetting[]>([])
const enabledCount = computed(() => rows.value.filter((r) => r.enabled).length)
const eventCount = computed(() => new Set(rows.value.map((r) => r.event)).size)

function channelColor(channel: string): string {
  return { 站内信: 'arcoblue', 邮件: 'green', 短信: 'orange' }[channel] ?? 'gray'
}
function receiverList(row: NoticeSetting): string[] {
  return row.receivers.split(',').map((r) => r.trim()).filter(Boolean)
}

async function loadData(): Promise<void> {
  loading.value = true
  try {
    rows.value = await getNotices()
  } finally {
    loading.value = false
  }
}
async function onToggle(row: NoticeSetting, enabled: boolean): Promise<void> {
  await updateNoticeApi({ ...row, enabled })
  await loadData()
}

const formVisible = ref(false)
const submitting = ref(false)
const editingId = ref('')
const emptyForm = (): NoticePayload => ({
  event: '设备告警', channel: '站内信', enabled: true, receivers: '', template: '',
})
const form = reactive<NoticePayload>(emptyForm())

function openCreate(): void {
  editingId.value = ''
  Object.assign(form, emptyForm())
  formVisible.value = true
}
function openEdit(row: NoticeSetting): void {
  editingId.value = row.id
  Object.assign(form, {
    event: row.event, channel: row.channel, enabled: row.enabled,
    receivers: row.receivers, template: row.template,
  })
  formVisible.value = true
}
async function onSubmit(): Promise<void> {
  if (!form.event || !form.channel) { Message.warning('请选择通知事件与渠道'); return }
  submitting.value = true
  try {
    if (editingId.value) await updateNoticeApi({ ...form, id: editingId.value })
    else await createNoticeApi(form)
    Message.success('已保存')
    formVisible.value = false
    await loadData()
  } catch (e) {
    Message.error(e instanceof Error ? e.message : '保存失败')
  } finally {
    submitting.value = false
  }
}
async function onDelete(row: NoticeSetting): Promise<void> {
  try {
    await deleteNoticeApi(row.id)
    Message.success('已删除')
    await loadData()
  } catch (e) {
    Message.error(e instanceof Error ? e.message : '删除失败')
  }
}

onMounted(loadData)
</script>

<style scoped lang="scss">
.nc-page { display: flex; flex-direction: column; gap: 16px; > * { flex-shrink: 0; } }
.nc-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .nc-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .nc-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); }
  .nc-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .nc-hero-actions { display: flex; gap: 10px; margin-top: 14px; :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; } }
  .nc-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .nc-stat {
    min-width: 104px; padding: 10px 14px; text-align: center;
    border: 1px solid var(--line); border-radius: 6px; background: var(--bg-stage);
    .nc-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
    .nc-stat-value { display: block; margin-top: 6px; font-family: var(--font-num); font-size: 22px; font-weight: 700; color: var(--cyan); &.is-on { color: var(--green); } &.is-off { color: var(--text-dim); } }
  }
}
.nc-list { padding: 16px 20px; }
.nc-section-head { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; margin-bottom: 14px; border-bottom: 1px solid var(--line); .nc-section-title { font-size: 15px; font-weight: 600; color: var(--text); } .nc-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); } .nc-tip { margin-left: auto; font-size: 11px; color: var(--text-dim); } }
.nc-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.nc-card { padding: 14px 16px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg-stage); &.is-off { opacity: 0.65; } }
.nc-card-head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 10px; margin-bottom: 10px; border-bottom: 1px solid var(--line); }
.nc-card-title { display: flex; align-items: center; gap: 8px; .nc-event { font-size: 14px; font-weight: 600; color: var(--text); } }
.nc-card-row { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 8px; font-size: 11px; > span { flex: 0 0 56px; color: var(--text-dim); } .nc-receivers { display: flex; flex-wrap: wrap; gap: 4px; } .nc-empty { color: var(--text-faint); } &.is-template code { flex: 1; padding: 6px 8px; border-radius: 4px; background: var(--bg-panel-a); font-size: 11px; color: var(--text-dim); line-height: 1.5; } }
.nc-card-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); .nc-updated { font-size: 10px; color: var(--text-faint); } }
.nc-form-hint { margin-left: 8px; font-size: 11px; color: var(--text-faint); }
@media (max-width: 1280px) { .nc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .nc-hero { flex-direction: column; align-items: stretch; } }
@media (max-width: 900px) { .nc-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
