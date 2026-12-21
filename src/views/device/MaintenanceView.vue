<template>
  <PageContainer class="mt-page">
    <div class="mt-hero panel">
      <div class="mt-hero-main">
        <div class="mt-hello">DEVICE / MAINTENANCE ORDER</div>
        <div class="mt-title">维保工单</div>
        <div class="mt-desc">从台账设备直接开单，跟踪处理进度；工单状态流转后写入实际完成日期。</div>
        <div class="mt-hero-actions">
          <a-button type="primary" size="small" @click="openCreate()">
            <template #icon><IconPlus /></template>
            新建工单
          </a-button>
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button size="small" :loading="exporting" @click="onExport">
            <template #icon><IconDownload /></template>
            导出工单
          </a-button>
        </div>
      </div>
      <div class="mt-hero-stats">
        <div v-for="s in heroStats" :key="s.label" class="mt-stat">
          <span class="mt-stat-label">{{ s.label }}</span>
          <span class="mt-stat-value" :style="{ color: s.color }">{{ s.value }}</span>
        </div>
      </div>
    </div>

    <div class="mt-query panel">
      <div class="mt-section-head">
        <span class="mt-section-title">工单查询</span>
        <span class="mt-section-en">MAINTENANCE FILTER</span>
        <span class="mt-query-tip">共 {{ filtered.length }} 条匹配工单</span>
      </div>
      <div class="mt-query-grid">
        <div class="mt-field">
          <label class="mt-field-label">关键词</label>
          <a-input v-model="query.keyword" allow-clear placeholder="工单号 / 标题 / 设备" @press-enter="onSearch" />
        </div>
        <div class="mt-field">
          <label class="mt-field-label">关联设备</label>
          <a-select v-model="query.deviceId" allow-clear placeholder="全部设备">
            <a-option v-for="d in devices" :key="d.id" :value="d.id">{{ d.name }}</a-option>
          </a-select>
        </div>
        <div class="mt-field">
          <label class="mt-field-label">工单状态</label>
          <a-select v-model="query.status" allow-clear placeholder="全部状态">
            <a-option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</a-option>
          </a-select>
        </div>
        <div class="mt-field">
          <label class="mt-field-label">优先级</label>
          <a-select v-model="query.priority" allow-clear placeholder="全部优先级">
            <a-option v-for="p in priorityOptions" :key="p" :value="p">{{ p }}</a-option>
          </a-select>
        </div>
        <div class="mt-query-actions">
          <a-button type="primary" @click="onSearch">
            <template #icon><IconSearch /></template>
            查询
          </a-button>
          <a-button @click="onReset">
            <template #icon><IconRefresh /></template>
            重置
          </a-button>
        </div>
      </div>
    </div>

    <div class="mt-list panel">
      <div class="mt-section-head">
        <span class="mt-section-title">维保工单列表</span>
        <span class="mt-section-en">ORDER LIST</span>
        <span class="mt-list-total">共 {{ filtered.length }} 条记录</span>
      </div>
      <a-table
        :columns="columns"
        :data="paged"
        :loading="loading"
        :pagination="false"
        row-key="id"
        :scroll="{ x: 1250 }"
      >
        <template #priority="{ record }">
          <a-tag size="small" :color="priorityColor(record.priority)">{{ record.priority }}</a-tag>
        </template>
        <template #status="{ record }">
          <a-tag size="small" :color="statusColor(record.status)">{{ record.status }}</a-tag>
        </template>
        <template #planDate="{ record }">
          <span :class="{ 'is-overdue': isOverdue(record) }">{{ record.planDate }}</span>
        </template>
        <template #action="{ record }">
          <div class="mt-actions">
            <a-button v-if="record.status === '待处理'" type="text" size="small" @click="changeStatus(record, '处理中')">受理</a-button>
            <a-button v-if="record.status === '处理中'" type="text" size="small" @click="changeStatus(record, '已完成')">完成</a-button>
            <a-button v-if="['已完成'].includes(record.status)" type="text" size="small" @click="changeStatus(record, '已关闭')">关闭</a-button>
            <a-button v-if="['已关闭'].includes(record.status)" type="text" size="small" @click="changeStatus(record, '待处理')">重开</a-button>
            <a-button v-if="['待处理', '处理中'].includes(record.status)" type="text" size="small" @click="openEdit(record)">编辑</a-button>
            <a-button type="text" size="small" @click="onDetail(record)">详情</a-button>
          </div>
        </template>
      </a-table>
      <div class="mt-pagination">
        <a-pagination
          v-model:current="page"
          v-model:page-size="pageSize"
          :total="filtered.length"
          :page-size-options="[10, 20, 50]"
          show-total
          show-jumper
          size="small"
        />
      </div>
    </div>

    <a-modal v-model:visible="formVisible" :title="editingId ? '编辑维保工单' : '新建维保工单'" :width="600">
      <a-form :model="form" layout="vertical">
        <a-form-item label="工单标题" required>
          <a-input v-model="form.title" allow-clear placeholder="如 数控机床 01 号机 · 故障维修" />
        </a-form-item>
        <div class="mt-form-grid">
          <a-form-item label="关联设备" required>
            <a-select v-model="form.deviceId" placeholder="选择设备">
              <a-option v-for="d in devices" :key="d.id" :value="d.id">{{ d.name }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="维保类型" required>
            <a-select v-model="form.type">
              <a-option v-for="t in types" :key="t" :value="t">{{ t }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="执行人" required>
            <a-select v-model="form.assignee">
              <a-option v-for="o in owners" :key="o" :value="o">{{ o }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="优先级" required>
            <a-select v-model="form.priority">
              <a-option v-for="p in priorityOptions" :key="p" :value="p">{{ p }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="计划日期" required>
            <input v-model="form.planDate" type="date" class="mt-date" />
          </a-form-item>
        </div>
        <a-form-item label="故障 / 维保说明">
          <a-textarea v-model="form.description" :rows="3" placeholder="补充问题现象或处理要求（选填）" />
        </a-form-item>
      </a-form>
      <template #footer>
        <div class="mt-modal-footer">
          <a-button @click="formVisible = false">取消</a-button>
          <a-button type="primary" :loading="saving" @click="onSubmit">{{ editingId ? '保存修改' : '确认开单' }}</a-button>
        </div>
      </template>
    </a-modal>

    <a-modal v-model:visible="detailVisible" title="维保工单详情" :width="520">
      <div class="mt-detail">
        <div v-for="row in detailRows" :key="row.label" class="mt-detail-row">
          <span class="mt-detail-label">{{ row.label }}</span>
          <span class="mt-detail-value">{{ row.value }}</span>
        </div>
      </div>
      <template #footer><span /></template>
    </a-modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { IconPlus, IconRefresh, IconDownload, IconSearch } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import {
  getDevices, getMaintenanceOrders, createMaintenanceApi, updateMaintenanceApi,
  changeMaintenanceStatusApi, exportMaintenance,
} from '@/api'
import type {
  Device, MaintenanceOrder, MaintenanceStatus, MaintenancePriority,
} from '@/api/types'

const route = useRoute()
const devices = ref<Device[]>([])
const orders = ref<MaintenanceOrder[]>([])
const loading = ref(false)
const exporting = ref(false)

async function loadData(): Promise<void> {
  loading.value = true
  try {
    const [deviceList, orderList] = await Promise.all([getDevices(), getMaintenanceOrders()])
    devices.value = deviceList
    orders.value = orderList
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadData().then(() => {
    const deviceId = route.query.deviceId
    if (typeof deviceId === 'string' && deviceId) openCreate(deviceId)
  })
})

const owners = ['宋腾', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']
const types = ['预防性维保', '故障维修', '设备点检']
const statusOptions: MaintenanceStatus[] = ['待处理', '处理中', '已完成', '已关闭']
const priorityOptions: MaintenancePriority[] = ['紧急', '高', '中', '低']
const today = (() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})()

const query = reactive({ keyword: '', deviceId: '', status: '', priority: '' })
const applied = ref({ ...query })
function onSearch(): void { applied.value = { ...query }; page.value = 1 }
function onReset(): void {
  Object.assign(query, { keyword: '', deviceId: '', status: '', priority: '' })
  onSearch()
}

const filtered = computed(() => {
  const q = applied.value
  const text = q.keyword.trim().toLowerCase()
  return orders.value.filter((o) => {
    if (text && !`${o.id} ${o.title} ${o.deviceName}`.toLowerCase().includes(text)) return false
    if (q.deviceId && o.deviceId !== q.deviceId) return false
    if (q.status && o.status !== q.status) return false
    if (q.priority && o.priority !== q.priority) return false
    return true
  })
})

const page = ref(1)
const pageSize = ref(10)
const paged = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

function isOverdue(order: MaintenanceOrder): boolean {
  return ['待处理', '处理中'].includes(order.status) && order.planDate < today
}
function priorityColor(priority: MaintenancePriority): string {
  const map: Record<MaintenancePriority, string> = { 紧急: 'red', 高: 'orange', 中: 'arcoblue', 低: 'gray' }
  return map[priority]
}
function statusColor(status: MaintenanceStatus): string {
  const map: Record<MaintenanceStatus, string> = { 待处理: 'orange', 处理中: 'arcoblue', 已完成: 'green', 已关闭: 'gray' }
  return map[status]
}

const heroStats = computed(() => [
  { label: '工单总数', value: orders.value.length, color: 'var(--cyan)' },
  { label: '待处理', value: orders.value.filter((o) => o.status === '待处理').length, color: 'var(--amber)' },
  { label: '处理中', value: orders.value.filter((o) => o.status === '处理中').length, color: 'var(--blue)' },
  { label: '已逾期', value: orders.value.filter(isOverdue).length, color: 'var(--red)' },
])

const columns = [
  { title: '工单编号', dataIndex: 'id', width: 140 },
  { title: '维保标题', dataIndex: 'title', width: 210 },
  { title: '设备名称', dataIndex: 'deviceName', width: 170 },
  { title: '类型', dataIndex: 'type', width: 120 },
  { title: '执行人', dataIndex: 'assignee', width: 90 },
  { title: '优先级', slotName: 'priority', width: 90 },
  { title: '状态', slotName: 'status', width: 100 },
  { title: '计划日期', slotName: 'planDate', width: 120 },
  { title: '完成日期', dataIndex: 'finishDate', width: 120 },
  { title: '操作', slotName: 'action', width: 190 },
]

// ============ 新建 / 编辑 ============
const formVisible = ref(false)
const saving = ref(false)
const editingId = ref('')
const form = reactive({
  title: '', deviceId: '', type: types[0], assignee: owners[0],
  priority: '中' as MaintenancePriority, planDate: today, description: '',
})

function openCreate(deviceId?: string): void {
  editingId.value = ''
  Object.assign(form, {
    title: '', deviceId: deviceId || devices.value[0]?.id || '', type: types[0],
    assignee: owners[0], priority: '中' as MaintenancePriority, planDate: today, description: '',
  })
  formVisible.value = true
}

function openEdit(order: MaintenanceOrder): void {
  editingId.value = order.id
  Object.assign(form, {
    title: order.title, deviceId: order.deviceId, type: order.type,
    assignee: order.assignee, priority: order.priority, planDate: order.planDate, description: order.description,
  })
  formVisible.value = true
}

async function onSubmit(): Promise<void> {
  if (!form.title.trim() || !form.deviceId || !form.planDate) {
    Message.warning('请填写工单标题、关联设备与计划日期')
    return
  }
  saving.value = true
  try {
    const payload = {
      title: form.title.trim(), deviceId: form.deviceId, type: form.type,
      assignee: form.assignee, priority: form.priority,
      planDate: form.planDate, description: form.description,
    }
    if (editingId.value) await updateMaintenanceApi({ id: editingId.value, ...payload })
    else await createMaintenanceApi(payload)
    Message.success(editingId.value ? '工单已更新' : '工单已创建')
    formVisible.value = false
    await loadData()
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    saving.value = false
  }
}

async function changeStatus(order: MaintenanceOrder, status: MaintenanceStatus): Promise<void> {
  try {
    await changeMaintenanceStatusApi({ id: order.id, status })
    Message.success(`工单已${status}`)
    await loadData()
  } catch {
    // 错误提示由请求层统一处理
  }
}

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const filename = await exportMaintenance({ ...applied.value })
    Message.success(`已导出：${filename}`)
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    exporting.value = false
  }
}

// ============ 详情 ============
const detailVisible = ref(false)
const selected = ref<MaintenanceOrder | null>(null)
function onDetail(order: MaintenanceOrder): void {
  selected.value = order
  detailVisible.value = true
}
const detailRows = computed(() => {
  const o = selected.value
  if (!o) return []
  return [
    { label: '工单编号', value: o.id },
    { label: '维保标题', value: o.title },
    { label: '关联设备', value: `${o.deviceId} · ${o.deviceName}` },
    { label: '维保类型', value: o.type },
    { label: '执行人', value: o.assignee },
    { label: '优先级 / 状态', value: `${o.priority} / ${o.status}` },
    { label: '计划日期', value: o.planDate },
    { label: '完成日期', value: o.finishDate || '未完成' },
    { label: '创建日期', value: o.createdAt },
    { label: '说明', value: o.description || '无' },
  ]
})
</script>

<style scoped lang="scss">
.mt-page { display: flex; flex-direction: column; gap: 16px; > .panel { flex: 0 0 auto; } }

.mt-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .mt-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .mt-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); letter-spacing: 1px; }
  .mt-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .mt-hero-actions {
    display: flex; gap: 10px; margin-top: 14px;
    :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
    :deep(.arco-btn:not(.arco-btn-primary)) { border-color: var(--line); background: var(--bg-stage); color: var(--text-dim); }
  }
  .mt-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .mt-stat {
    min-width: 88px; padding: 10px 14px; border: 1px solid var(--line);
    border-radius: 6px; background: var(--bg-stage); text-align: center;
  }
  .mt-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
  .mt-stat-value { display: block; margin-top: 4px; font-family: var(--font-num); font-size: 22px; font-weight: 700; }
}

.mt-section-head {
  display: flex; align-items: center; gap: 12px; padding-bottom: 14px;
  margin-bottom: 16px; border-bottom: 1px solid var(--line);
  .mt-section-title { font-size: 16px; font-weight: 600; color: var(--text); }
  .mt-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .mt-query-tip, .mt-list-total { margin-left: auto; font-size: 12px; color: var(--text-dim); }
}

.mt-query {
  padding: 20px 24px 22px;
  .mt-query-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px 20px; }
  .mt-field { display: flex; flex-direction: column; gap: 8px; min-width: 0; .mt-field-label { font-size: 12px; color: var(--text-dim); } }
  .mt-query-actions { grid-column: 1 / -1; display: flex; gap: 12px; }
  :deep(.arco-input-wrapper), :deep(.arco-select-view) {
    background: var(--bg-stage) !important; border-color: var(--line) !important; color: var(--text) !important;
    &:hover { border-color: var(--line-strong) !important; }
  }
  :deep(.arco-input), :deep(.arco-select-view-value) { color: var(--text) !important; }
  :deep(.arco-input::placeholder) { color: var(--text-faint) !important; }
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
}

.mt-list {
  padding: 20px 24px 16px;
  :deep(.arco-table) { background: transparent; color: var(--text); border-color: var(--line); }
  :deep(.arco-table-th) { background: var(--bg-stage) !important; color: var(--text-dim) !important; border-color: var(--line) !important; font-size: 12px; }
  :deep(.arco-table-td) { background: transparent !important; color: var(--text) !important; border-color: var(--line) !important; font-size: 13px; }
  :deep(.arco-table-tr:hover .arco-table-td) { background: var(--menu-hover-bg) !important; }
  .is-overdue { color: var(--red); }
  .mt-actions { display: flex; flex-wrap: wrap; gap: 2px; :deep(.arco-btn-text) { font-size: 12px; } }
  .mt-pagination {
    display: flex; justify-content: flex-end; padding-top: 16px;
    :deep(.arco-pagination-total) { color: var(--text-dim); }
    :deep(.arco-pagination-item) { border-color: var(--line); background: var(--bg-stage); color: var(--text-dim); }
    :deep(.arco-pagination-item-active) { border-color: var(--cyan); color: var(--cyan); }
  }
}

.mt-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 16px; }
.mt-date {
  width: 100%; height: 32px; padding: 0 10px; border: 1px solid var(--line);
  border-radius: 4px; background: var(--bg-stage); color: var(--text); outline: none;
  &:focus { border-color: var(--line-strong); }
}
.mt-modal-footer {
  display: flex; justify-content: flex-end; gap: 12px;
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
}
.mt-detail .mt-detail-row {
  display: flex; gap: 16px; padding: 9px 0; border-bottom: 1px solid var(--line); font-size: 13px;
  .mt-detail-label { width: 96px; flex-shrink: 0; color: var(--text-dim); }
  .mt-detail-value { color: var(--text); }
}

@media (max-width: 1280px) { .mt-query-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
