<template>
  <PageContainer class="dl-page">
    <div class="dl-hero panel">
      <div class="dl-hero-main">
        <div class="dl-hello">DEVICE / LEDGER</div>
        <div class="dl-title">设备台账</div>
        <div class="dl-desc">统一管理设备档案与运行状态，台账改动会同步到运行监控和维保工单。</div>
        <div class="dl-hero-actions">
          <a-button type="primary" size="small" @click="openCreate()">
            <template #icon><IconPlus /></template>
            新增设备
          </a-button>
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button size="small" :loading="exporting" @click="onExport">
            <template #icon><IconDownload /></template>
            导出台账
          </a-button>
        </div>
      </div>
      <div class="dl-hero-stats">
        <div v-for="s in heroStats" :key="s.label" class="dl-stat">
          <span class="dl-stat-label">{{ s.label }}</span>
          <span class="dl-stat-value" :style="{ color: s.color }">{{ s.value }}</span>
        </div>
      </div>
    </div>

    <div class="dl-query panel">
      <div class="dl-section-head">
        <span class="dl-section-title">设备查询</span>
        <span class="dl-section-en">DEVICE FILTER</span>
        <span class="dl-query-tip">共 {{ filtered.length }} 台设备</span>
      </div>
      <div class="dl-query-grid">
        <div class="dl-field">
          <label class="dl-field-label">关键词</label>
          <a-input v-model="query.keyword" allow-clear placeholder="设备名称 / 编号 / 型号" @press-enter="onSearch" />
        </div>
        <div class="dl-field">
          <label class="dl-field-label">所属车间</label>
          <a-select v-model="query.workshop" allow-clear placeholder="全部车间">
            <a-option v-for="w in workshops" :key="w" :value="w">{{ w }}</a-option>
          </a-select>
        </div>
        <div class="dl-field">
          <label class="dl-field-label">设备类型</label>
          <a-select v-model="query.type" allow-clear placeholder="全部类型">
            <a-option v-for="t in types" :key="t" :value="t">{{ t }}</a-option>
          </a-select>
        </div>
        <div class="dl-field">
          <label class="dl-field-label">运行状态</label>
          <a-select v-model="query.status" allow-clear placeholder="全部状态">
            <a-option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</a-option>
          </a-select>
        </div>
        <div class="dl-query-actions">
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

    <div class="dl-list panel">
      <div class="dl-section-head">
        <span class="dl-section-title">设备列表</span>
        <span class="dl-section-en">DEVICE LIST</span>
        <span class="dl-list-total">共 {{ filtered.length }} 条记录</span>
      </div>
      <a-table
        :columns="columns"
        :data="paged"
        :loading="loading"
        :pagination="false"
        row-key="id"
        :scroll="{ x: 1180 }"
      >
        <template #place="{ record }">
          <span>{{ record.workshop }}</span>
          <span class="dl-line">{{ record.line }}</span>
        </template>
        <template #status="{ record }">
          <a-tag size="small" :color="statusColor(record.status)">{{ record.status }}</a-tag>
        </template>
        <template #health="{ record }">
          <div class="dl-health">
            <div class="dl-health-track"><div :style="{ width: record.health + '%', background: healthColor(record.health) }" /></div>
            <span>{{ record.health }}</span>
          </div>
        </template>
        <template #action="{ record }">
          <div class="dl-actions">
            <a-button type="text" size="small" @click="openEdit(record)">编辑</a-button>
            <a-button type="text" size="small" :status="record.status === '停用' ? 'success' : 'danger'" @click="onToggle(record)">
              {{ record.status === '停用' ? '启用' : '停用' }}
            </a-button>
          </div>
        </template>
      </a-table>
      <div class="dl-pagination">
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

    <a-modal v-model:visible="formVisible" :title="editingId ? '编辑设备' : '新增设备'" :width="640">
      <a-form :model="form" layout="vertical">
        <div class="dl-form-grid">
          <a-form-item label="设备名称" required>
            <a-input v-model="form.name" placeholder="如 数控机床 01 号机" />
          </a-form-item>
          <a-form-item label="设备编号" required>
            <a-input v-model="form.code" placeholder="如 DEV-CNC-001" />
          </a-form-item>
          <a-form-item label="设备类型" required>
            <a-select v-model="form.type">
              <a-option v-for="t in types" :key="t" :value="t">{{ t }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="运行状态" required>
            <a-select v-model="form.status">
              <a-option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="所属车间" required>
            <a-select v-model="form.workshop">
              <a-option v-for="w in workshops" :key="w" :value="w">{{ w }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="所属产线" required>
            <a-select v-model="form.line">
              <a-option v-for="l in lines" :key="l" :value="l">{{ l }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="规格型号" required>
            <a-input v-model="form.model" placeholder="如 SP-1001" />
          </a-form-item>
          <a-form-item label="供应商" required>
            <a-input v-model="form.vendor" placeholder="设备供应商" />
          </a-form-item>
          <a-form-item label="责任人" required>
            <a-select v-model="form.owner">
              <a-option v-for="o in owners" :key="o" :value="o">{{ o }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="安装日期" required>
            <input v-model="form.installedAt" type="date" class="dl-date" />
          </a-form-item>
          <a-form-item label="最近维保">
            <input v-model="form.lastMaintenance" type="date" class="dl-date" />
          </a-form-item>
        </div>
      </a-form>
      <template #footer>
        <div class="dl-modal-footer">
          <a-button @click="formVisible = false">取消</a-button>
          <a-button type="primary" :loading="saving" @click="onSubmit">保存</a-button>
        </div>
      </template>
    </a-modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Message, Modal } from '@arco-design/web-vue'
import { IconPlus, IconRefresh, IconDownload, IconSearch } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import {
  getDevices, createDeviceApi, updateDeviceApi, changeDeviceStatusApi, exportDevices,
} from '@/api'
import type { Device, DeviceState, DeviceQuery } from '@/api/types'

const workshops = ['冲压车间', '焊装车间', '涂装车间', '总装车间', '机加车间', '包装车间']
const types = ['数控机床', '工业机器人', '传送带', 'AGV小车', '空压机', '检测设备', '装配工位', '仓储设备']
const lines = ['一号产线', '二号产线', '三号产线', '四号产线', '五号产线', '六号产线']
const owners = ['宋腾', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']
const statusOptions: DeviceState[] = ['运行', '待机', '故障', '停用']

const all = ref<Device[]>([])
const loading = ref(false)
const exporting = ref(false)

async function loadData(): Promise<void> {
  loading.value = true
  try {
    all.value = await getDevices()
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => { void loadData() })

const query = reactive({ keyword: '', workshop: '', type: '', status: '' })
const applied = ref({ ...query })
function onSearch(): void { applied.value = { ...query }; page.value = 1 }
function onReset(): void {
  Object.assign(query, { keyword: '', workshop: '', type: '', status: '' })
  onSearch()
}

const filtered = computed(() => {
  const q = applied.value
  const text = q.keyword.trim().toLowerCase()
  return all.value.filter((d) => {
    if (text && !`${d.name} ${d.code} ${d.model}`.toLowerCase().includes(text)) return false
    if (q.workshop && d.workshop !== q.workshop) return false
    if (q.type && d.type !== q.type) return false
    if (q.status && d.status !== q.status) return false
    return true
  })
})

const page = ref(1)
const pageSize = ref(10)
const paged = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

const heroStats = computed(() => [
  { label: '设备总数', value: all.value.length, color: 'var(--cyan)' },
  { label: '运行中', value: all.value.filter((d) => d.status === '运行').length, color: 'var(--green)' },
  { label: '故障设备', value: all.value.filter((d) => d.status === '故障').length, color: 'var(--red)' },
  {
    label: '平均健康度',
    value: all.value.length ? Math.round(all.value.reduce((s, d) => s + d.health, 0) / all.value.length) : 0,
    color: 'var(--blue)',
  },
])

function statusColor(status: DeviceState): string {
  const map: Record<DeviceState, string> = { 运行: 'green', 待机: 'arcoblue', 故障: 'red', 停用: 'gray' }
  return map[status]
}
function healthColor(value: number): string {
  return value >= 80 ? 'var(--green)' : value >= 60 ? 'var(--amber)' : 'var(--red)'
}

const columns = [
  { title: '设备编号', dataIndex: 'id', width: 110 },
  { title: '设备名称', dataIndex: 'name', width: 180 },
  { title: '设备编码', dataIndex: 'code', width: 140 },
  { title: '类型', dataIndex: 'type', width: 120 },
  { title: '车间 / 产线', slotName: 'place', width: 150 },
  { title: '状态', slotName: 'status', width: 90 },
  { title: '健康度', slotName: 'health', width: 130 },
  { title: '责任人', dataIndex: 'owner', width: 90 },
  { title: '最近维保', dataIndex: 'lastMaintenance', width: 120 },
  { title: '操作', slotName: 'action', width: 120 },
]

// ============ 新增 / 编辑 ============
const today = (() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})()
const formVisible = ref(false)
const saving = ref(false)
const editingId = ref('')
const form = reactive({
  name: '', code: '', type: types[0], status: '运行' as DeviceState,
  workshop: workshops[0], line: lines[0], model: '', vendor: '', owner: owners[0],
  installedAt: today, lastMaintenance: '',
})

function openCreate(): void {
  editingId.value = ''
  Object.assign(form, {
    name: '', code: '', type: types[0], status: '运行' as DeviceState,
    workshop: workshops[0], line: lines[0], model: '', vendor: '', owner: owners[0],
    installedAt: today, lastMaintenance: '',
  })
  formVisible.value = true
}

function openEdit(device: Device): void {
  editingId.value = device.id
  Object.assign(form, {
    name: device.name, code: device.code, type: device.type, status: device.status,
    workshop: device.workshop, line: device.line, model: device.model, vendor: device.vendor,
    owner: device.owner, installedAt: device.installedAt, lastMaintenance: device.lastMaintenance,
  })
  formVisible.value = true
}

async function onSubmit(): Promise<void> {
  if (!form.name.trim() || !form.code.trim() || !form.model.trim() || !form.vendor.trim() || !form.installedAt) {
    Message.warning('请填写设备名称、编号、型号、供应商与安装日期')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: form.name.trim(), code: form.code.trim(), type: form.type, status: form.status,
      workshop: form.workshop, line: form.line, model: form.model.trim(), vendor: form.vendor.trim(),
      owner: form.owner, installedAt: form.installedAt, lastMaintenance: form.lastMaintenance,
    }
    if (editingId.value) await updateDeviceApi({ id: editingId.value, ...payload })
    else await createDeviceApi(payload)
    Message.success(editingId.value ? '设备已更新' : '设备已新增')
    formVisible.value = false
    await loadData()
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    saving.value = false
  }
}

function onToggle(device: Device): void {
  const status: DeviceState = device.status === '停用' ? '运行' : '停用'
  Modal.confirm({
    title: `${status}设备`,
    content: `确认将「${device.name}」设为${status}？`,
    onOk: async () => {
      try {
        await changeDeviceStatusApi({ id: device.id, status })
        Message.success(`设备已${status}`)
        await loadData()
      } catch {
        // 错误提示由请求层统一处理
      }
    },
  })
}

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const filename = await exportDevices({ ...applied.value } as DeviceQuery)
    Message.success(`已导出：${filename}`)
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped lang="scss">
.dl-page { display: flex; flex-direction: column; gap: 16px; > .panel { flex: 0 0 auto; } }

.dl-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .dl-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .dl-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); letter-spacing: 1px; }
  .dl-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .dl-hero-actions {
    display: flex; gap: 10px; margin-top: 14px;
    :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
    :deep(.arco-btn:not(.arco-btn-primary)) { border-color: var(--line); background: var(--bg-stage); color: var(--text-dim); }
  }
  .dl-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .dl-stat {
    min-width: 92px; padding: 10px 14px; border: 1px solid var(--line);
    border-radius: 6px; background: var(--bg-stage); text-align: center;
  }
  .dl-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
  .dl-stat-value { display: block; margin-top: 4px; font-family: var(--font-num); font-size: 22px; font-weight: 700; }
}

.dl-section-head {
  display: flex; align-items: center; gap: 12px; padding-bottom: 14px;
  margin-bottom: 16px; border-bottom: 1px solid var(--line);
  .dl-section-title { font-size: 16px; font-weight: 600; color: var(--text); }
  .dl-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .dl-query-tip, .dl-list-total { margin-left: auto; font-size: 12px; color: var(--text-dim); }
}

.dl-query {
  padding: 20px 24px 22px;
  .dl-query-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px 20px; }
  .dl-field { display: flex; flex-direction: column; gap: 8px; min-width: 0; .dl-field-label { font-size: 12px; color: var(--text-dim); } }
  .dl-query-actions { grid-column: 1 / -1; display: flex; gap: 12px; }
  :deep(.arco-input-wrapper), :deep(.arco-select-view) {
    background: var(--bg-stage) !important; border-color: var(--line) !important; color: var(--text) !important;
    &:hover { border-color: var(--line-strong) !important; }
  }
  :deep(.arco-input), :deep(.arco-select-view-value) { color: var(--text) !important; }
  :deep(.arco-input::placeholder) { color: var(--text-faint) !important; }
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
}

.dl-list {
  padding: 20px 24px 16px;
  :deep(.arco-table) { background: transparent; color: var(--text); border-color: var(--line); }
  :deep(.arco-table-th) { background: var(--bg-stage) !important; color: var(--text-dim) !important; border-color: var(--line) !important; font-size: 12px; }
  :deep(.arco-table-td) { background: transparent !important; color: var(--text) !important; border-color: var(--line) !important; font-size: 13px; }
  :deep(.arco-table-tr:hover .arco-table-td) { background: var(--menu-hover-bg) !important; }
  .dl-line { display: block; margin-top: 2px; font-size: 11px; color: var(--text-faint); }
  .dl-health { display: flex; align-items: center; gap: 8px; font-family: var(--font-num); font-size: 12px; color: var(--text-dim); }
  .dl-health-track { flex: 1; height: 5px; border-radius: 3px; background: var(--bg-glow); overflow: hidden; div { height: 100%; border-radius: 3px; } }
  .dl-actions :deep(.arco-btn-text) { font-size: 12px; }
  .dl-pagination {
    display: flex; justify-content: flex-end; padding-top: 16px;
    :deep(.arco-pagination-total) { color: var(--text-dim); }
    :deep(.arco-pagination-item) { border-color: var(--line); background: var(--bg-stage); color: var(--text-dim); }
    :deep(.arco-pagination-item-active) { border-color: var(--cyan); color: var(--cyan); }
  }
}

.dl-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 16px; }
.dl-date {
  width: 100%; height: 32px; padding: 0 10px; border: 1px solid var(--line);
  border-radius: 4px; background: var(--bg-stage); color: var(--text); outline: none;
  &:focus { border-color: var(--line-strong); }
}
.dl-modal-footer {
  display: flex; justify-content: flex-end; gap: 12px;
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
}

@media (max-width: 1280px) { .dl-query-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
