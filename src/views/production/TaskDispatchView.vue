<template>
  <PageContainer class="dt-page">
    <!-- 页头：任务概览 + 新建派发 -->
    <div class="dt-hero panel">
      <div class="dt-hero-main">
        <div class="dt-hello">PRODUCTION / TASK DISPATCH</div>
        <div class="dt-title">任务派发</div>
        <div class="dt-desc">把生产计划派发给负责人，跟踪接单、执行与完成情况；人员负载按当前任务实时统计。</div>
        <div class="dt-hero-actions">
          <a-button type="primary" size="small" @click="openCreate()">
            <template #icon><IconBranch /></template>
            新建派发
          </a-button>
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button size="small" :loading="exporting" @click="onExport">
            <template #icon><IconDownload /></template>
            导出任务
          </a-button>
        </div>
      </div>
      <div class="dt-hero-stats">
        <div v-for="s in heroStats" :key="s.label" class="dt-stat">
          <span class="dt-stat-label">{{ s.label }}</span>
          <span class="dt-stat-value" :style="{ color: s.color }">{{ s.value }}</span>
        </div>
      </div>
    </div>

    <!-- 查询区 -->
    <div class="dt-query panel">
      <div class="dt-section-head">
        <span class="dt-section-title">任务查询</span>
        <span class="dt-section-en">TASK FILTER</span>
        <span class="dt-query-tip">共 {{ pageTotal }} 条匹配任务</span>
      </div>
      <div class="dt-query-grid">
        <div class="dt-field">
          <label class="dt-field-label">关键词</label>
          <a-input v-model="query.keyword" allow-clear placeholder="任务编号 / 标题 / 计划编号" @press-enter="onSearch" />
        </div>
        <div class="dt-field">
          <label class="dt-field-label">负责人</label>
          <a-select v-model="query.assignee" allow-clear placeholder="全部负责人">
            <a-option v-for="name in assignees" :key="name" :value="name">{{ name }}</a-option>
          </a-select>
        </div>
        <div class="dt-field">
          <label class="dt-field-label">任务状态</label>
          <a-select v-model="query.status" allow-clear placeholder="全部状态">
            <a-option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</a-option>
          </a-select>
        </div>
        <div class="dt-field">
          <label class="dt-field-label">优先级</label>
          <a-select v-model="query.priority" allow-clear placeholder="全部优先级">
            <a-option v-for="p in priorityOptions" :key="p" :value="p">{{ p }}</a-option>
          </a-select>
        </div>
        <div class="dt-query-actions">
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

    <div class="dt-main">
      <!-- 任务列表 -->
      <div class="dt-list panel">
        <div class="dt-section-head">
          <span class="dt-section-title">派发任务</span>
          <span class="dt-section-en">DISPATCH LIST</span>
          <span class="dt-list-total">共 {{ pageTotal }} 条记录</span>
        </div>
        <div class="dt-table">
          <a-table
            :columns="columns"
            :data="pageList"
            :loading="loading"
            :pagination="false"
            row-key="id"
            :scroll="{ x: 1080 }"
          >
            <template #planId="{ record }">
              <span class="dt-plan">{{ record.planId }}</span>
              <span class="dt-plan-title">{{ planTitle(record.planId) }}</span>
            </template>
            <template #priority="{ record }">
              <a-tag size="small" :color="priorityColor(record.priority)">{{ record.priority }}</a-tag>
            </template>
            <template #status="{ record }">
              <a-tag size="small" :color="statusColor(record.status)">{{ record.status }}</a-tag>
            </template>
            <template #deadline="{ record }">
              <span :class="{ 'is-overdue': isOverdue(record) }">{{ record.deadline }}</span>
            </template>
            <template #progress="{ record }">
              <span class="dt-progress">{{ record.progress }}%</span>
            </template>
            <template #action="{ record }">
              <div class="dt-actions">
                <a-button v-if="record.status === '待接单'" type="text" size="small" @click="startTask(record)">开始</a-button>
                <a-button v-if="record.status === '执行中'" type="text" size="small" @click="finishTask(record)">完成</a-button>
                <a-button v-if="['待接单', '执行中'].includes(record.status)" type="text" size="small" @click="openEdit(record)">编辑</a-button>
                <a-button v-if="['待接单', '执行中'].includes(record.status)" type="text" size="small" status="danger" @click="onCancel(record)">撤销</a-button>
                <a-button v-if="record.status === '已取消'" type="text" size="small" @click="restoreTask(record)">恢复</a-button>
                <a-button type="text" size="small" @click="onDetail(record)">详情</a-button>
              </div>
            </template>
          </a-table>
        </div>
        <div class="dt-pagination">
          <a-pagination
            v-model:current="page"
            v-model:page-size="pageSize"
            :total="pageTotal"
            :page-size-options="[10, 20, 50]"
            show-total
            show-jumper
            size="small"
          />
        </div>
      </div>

      <!-- 人员负载 -->
      <aside class="dt-load panel">
        <div class="dt-section-head">
          <span class="dt-section-title">人员负载</span>
          <span class="dt-section-en">WORKLOAD</span>
        </div>
        <p class="dt-load-tip">点击负责人可直接筛选其任务</p>
        <div
          v-for="item in loadView"
          :key="item.name"
          class="dt-load-item"
          :class="{ 'is-active': query.assignee === item.name }"
          @click="onWorker(item.name)"
        >
          <div class="dt-load-head">
            <span>{{ item.name }}</span>
            <em>{{ item.active }} 待处理</em>
          </div>
          <div class="dt-load-track"><div :style="{ width: loadWidth(item.active) }" /></div>
          <div class="dt-load-detail">
            待接单 {{ item.pending }} · 执行中 {{ item.running }} · 已完成 {{ item.done }}
          </div>
        </div>
      </aside>
    </div>

    <!-- 新建 / 编辑派发 -->
    <a-modal v-model:visible="formVisible" :title="editingId ? '编辑派发任务' : '新建任务派发'" :width="560">
      <a-form :model="form" layout="vertical">
        <a-form-item v-if="!editingId" label="关联计划" required>
          <a-select v-model="form.planId" placeholder="选择待派发计划">
            <a-option v-for="plan in availablePlans" :key="plan.id" :value="plan.id">
              {{ plan.id }} · {{ plan.title }}
            </a-option>
          </a-select>
        </a-form-item>
        <a-form-item label="任务标题" required>
          <a-input v-model="form.title" allow-clear placeholder="输入任务标题" />
        </a-form-item>
        <div class="dt-form-grid">
          <a-form-item label="负责人" required>
            <a-select v-model="form.assignee" placeholder="选择负责人">
              <a-option v-for="name in assignees" :key="name" :value="name">{{ name }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="优先级" required>
            <a-select v-model="form.priority">
              <a-option v-for="p in priorityOptions" :key="p" :value="p">{{ p }}</a-option>
            </a-select>
          </a-form-item>
        </div>
        <div class="dt-form-grid">
          <a-form-item label="截止时间" required>
            <input v-model="form.deadline" type="date" class="dt-date" />
          </a-form-item>
          <a-form-item label="当前状态">
            <a-tag v-if="editingId" size="small" :color="statusColor(editingStatus)">{{ editingStatus }}</a-tag>
            <span v-else class="dt-form-hint">创建后为「待接单」</span>
          </a-form-item>
        </div>
        <a-form-item label="备注">
          <a-textarea v-model="form.remark" :rows="3" placeholder="补充交付要求或注意事项（选填）" />
        </a-form-item>
      </a-form>
      <template #footer>
        <div class="dt-modal-footer">
          <a-button @click="formVisible = false">取消</a-button>
          <a-button type="primary" :loading="saving" @click="onSubmit">
            {{ editingId ? '保存修改' : '确认派发' }}
          </a-button>
        </div>
      </template>
    </a-modal>

    <!-- 任务详情 -->
    <a-modal v-model:visible="detailVisible" title="任务详情" :width="520">
      <div class="dt-detail">
        <div v-for="row in detailRows" :key="row.label" class="dt-detail-row">
          <span class="dt-detail-label">{{ row.label }}</span>
          <span class="dt-detail-value">{{ row.value }}</span>
        </div>
      </div>
      <template #footer><span /></template>
    </a-modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Message, Modal } from '@arco-design/web-vue'
import { IconRefresh, IconDownload, IconSearch, IconBranch } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import {
  getPlanBoard, getDispatchTasks, getDispatchTaskPage,
  createTaskApi, updateTaskApi, updateTaskStatusApi, exportDispatchTasks,
} from '@/api'
import type {
  ProductionPlan, DispatchTask, TaskStatus, OrderPriority,
} from '@/api/types'

const route = useRoute()
const plans = ref<ProductionPlan[]>([])
// tasks 全量只供统计卡片 / 人员负载 / 可用计划判断；表格走服务端分页接口。
const tasks = ref<DispatchTask[]>([])
const pageList = ref<DispatchTask[]>([])
const pageTotal = ref(0)
const loading = ref(false)
const exporting = ref(false)

/** 全量数据：统计、人员负载、可用计划需要全库口径 */
async function loadData(): Promise<void> {
  try {
    const [planList, taskList] = await Promise.all([getPlanBoard(), getDispatchTasks()])
    plans.value = planList
    tasks.value = taskList
  } catch {
    // 保留旧值，错误提示由请求层统一处理
  }
}

/** 表格分页：筛选与翻页交给服务端，本地不再 slice */
async function loadPage(): Promise<void> {
  loading.value = true
  try {
    const res = await getDispatchTaskPage({ ...applied.value, page: page.value, pageSize: pageSize.value })
    pageList.value = res.list
    pageTotal.value = res.total
  } catch {
    // 保留旧值，错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadData()
  void loadPage()
  // 从计划看板跳转过来时直接打开派发表单
  openCreateFromRoute()
})

// ============ 查询条件 ============
const assignees = ['宋腾', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']
const statusOptions: TaskStatus[] = ['待接单', '执行中', '已完成', '已取消']
const priorityOptions: OrderPriority[] = ['紧急', '高', '中', '低']
const today = (() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})()

const query = reactive({ keyword: '', assignee: '', status: '', priority: '' })
const applied = ref({ ...query })

function onSearch(): void {
  applied.value = { ...query }
  page.value = 1
}

function onReset(): void {
  Object.assign(query, { keyword: '', assignee: '', status: '', priority: '' })
  onSearch()
}

// ============ 分页 ============
const page = ref(1)
const pageSize = ref(10)

// 筛选条件或页码变化即重新请求服务端分页
watch([applied, page, pageSize], () => { void loadPage() })

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const filename = await exportDispatchTasks({ ...applied.value })
    Message.success(`已导出：${filename}`)
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    exporting.value = false
  }
}

// ============ 展示辅助 ============
function planTitle(id: string): string {
  return plans.value.find((p) => p.id === id)?.title ?? '未知计划'
}
function isOverdue(task: DispatchTask): boolean {
  return ['待接单', '执行中'].includes(task.status) && task.deadline < today
}
function priorityColor(priority: OrderPriority): string {
  const map: Record<OrderPriority, string> = { 紧急: 'red', 高: 'orange', 中: 'arcoblue', 低: 'gray' }
  return map[priority]
}
function statusColor(status: TaskStatus): string {
  const map: Record<TaskStatus, string> = { 待接单: 'orange', 执行中: 'arcoblue', 已完成: 'green', 已取消: 'gray' }
  return map[status]
}

const heroStats = computed(() => [
  { label: '任务总数', value: tasks.value.length, color: 'var(--cyan)' },
  { label: '待接单', value: tasks.value.filter((t) => t.status === '待接单').length, color: 'var(--amber)' },
  { label: '执行中', value: tasks.value.filter((t) => t.status === '执行中').length, color: 'var(--blue)' },
  { label: '已逾期', value: tasks.value.filter(isOverdue).length, color: 'var(--red)' },
])

const columns = [
  { title: '任务编号', dataIndex: 'id', width: 140 },
  { title: '任务标题', dataIndex: 'title', width: 190 },
  { title: '关联计划', slotName: 'planId', width: 200 },
  { title: '负责人', dataIndex: 'assignee', width: 90 },
  { title: '优先级', slotName: 'priority', width: 90 },
  { title: '截止时间', slotName: 'deadline', width: 120 },
  { title: '状态', slotName: 'status', width: 100 },
  { title: '进度', slotName: 'progress', width: 80 },
  { title: '操作', slotName: 'action', width: 220 },
]

// ============ 人员负载 ============
const loadView = computed(() => assignees.map((name) => {
  const mine = tasks.value.filter((t) => t.assignee === name)
  const pending = mine.filter((t) => t.status === '待接单').length
  const running = mine.filter((t) => t.status === '执行中').length
  return { name, pending, running, done: mine.filter((t) => t.status === '已完成').length, active: pending + running }
}).sort((a, b) => b.active - a.active))
const maxLoad = computed(() => Math.max(1, ...loadView.value.map((item) => item.active)))

function loadWidth(active: number): string {
  return `${Math.round((active / maxLoad.value) * 100)}%`
}

function onWorker(name: string): void {
  query.assignee = query.assignee === name ? '' : name
  onSearch()
}

// ============ 新建 / 编辑 ============
const formVisible = ref(false)
const saving = ref(false)
const editingId = ref('')
const editingStatus = computed(() => tasks.value.find((t) => t.id === editingId.value)?.status ?? '待接单')
const form = reactive({
  planId: '',
  title: '',
  assignee: '',
  priority: '中' as OrderPriority,
  deadline: '',
  remark: '',
})

/** 计划未派发时才可作为候选，已取消的任务重新释放计划 */
const availablePlans = computed(() => {
  const occupied = new Set(tasks.value.filter((t) => t.status !== '已取消').map((t) => t.planId))
  return plans.value.filter((p) => p.status !== '已完成' && !occupied.has(p.id))
})

watch(() => form.planId, (id) => {
  if (editingId.value) return
  const plan = plans.value.find((p) => p.id === id)
  if (!plan) return
  form.title = `执行：${plan.title}`
  form.assignee = plan.owner
  form.priority = plan.priority
  form.deadline = plan.planEnd
})

function openCreate(planId?: string): void {
  editingId.value = ''
  const plan = (planId && plans.value.find((p) => p.id === planId)) || availablePlans.value[0]
  form.planId = plan?.id ?? ''
  form.title = plan ? `执行：${plan.title}` : ''
  form.assignee = plan?.owner ?? assignees[0]
  form.priority = plan?.priority ?? '中'
  form.deadline = plan?.planEnd ?? today
  form.remark = ''
  formVisible.value = true
}

function openCreateFromRoute(): void {
  const planId = route.query.planId
  if (typeof planId === 'string' && planId) openCreate(planId)
}

function openEdit(task: DispatchTask): void {
  editingId.value = task.id
  form.planId = task.planId
  form.title = task.title
  form.assignee = task.assignee
  form.priority = task.priority
  form.deadline = task.deadline
  form.remark = task.remark
  formVisible.value = true
}

async function onSubmit(): Promise<void> {
  if (!form.title.trim()) {
    Message.warning('请填写任务标题')
    return
  }
  if (!form.assignee) {
    Message.warning('请选择负责人')
    return
  }
  if (!form.deadline) {
    Message.warning('请选择截止时间')
    return
  }

  saving.value = true
  try {
    if (editingId.value) {
      await updateTaskApi({
        id: editingId.value,
        assignee: form.assignee,
        priority: form.priority,
        deadline: form.deadline,
        remark: form.remark,
      })
      Message.success('任务已更新')
    } else {
      if (!form.planId) {
        Message.warning('请选择关联计划')
        return
      }
      await createTaskApi({
        planId: form.planId,
        title: form.title,
        assignee: form.assignee,
        priority: form.priority,
        deadline: form.deadline,
        remark: form.remark,
      })
      Message.success('任务已派发')
    }
    formVisible.value = false
    await loadData()
    await loadPage()
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    saving.value = false
  }
}

async function changeStatus(task: DispatchTask, status: TaskStatus): Promise<void> {
  try {
    await updateTaskStatusApi({ id: task.id, status })
    Message.success(`任务已${status}`)
    await loadData()
    await loadPage()
  } catch {
    // 错误提示由请求层统一处理
  }
}

function startTask(task: DispatchTask): void { void changeStatus(task, '执行中') }
function finishTask(task: DispatchTask): void { void changeStatus(task, '已完成') }
function restoreTask(task: DispatchTask): void { void changeStatus(task, '待接单') }

function onCancel(task: DispatchTask): void {
  Modal.confirm({
    title: '撤销任务',
    content: `确认撤销「${task.title}」？撤销后该计划可重新派发。`,
    onOk: () => changeStatus(task, '已取消'),
  })
}

// ============ 详情 ============
const detailVisible = ref(false)
const selectedTask = ref<DispatchTask | null>(null)

function onDetail(task: DispatchTask): void {
  selectedTask.value = task
  detailVisible.value = true
}

const detailRows = computed(() => {
  const t = selectedTask.value
  if (!t) return []
  return [
    { label: '任务编号', value: t.id },
    { label: '任务标题', value: t.title },
    { label: '关联计划', value: `${t.planId} · ${planTitle(t.planId)}` },
    { label: '所属产线', value: t.line },
    { label: '负责人', value: t.assignee },
    { label: '优先级 / 状态', value: `${t.priority} / ${t.status}` },
    { label: '截止时间', value: t.deadline },
    { label: '当前进度', value: `${t.progress}%` },
    { label: '创建日期', value: t.createdAt },
    { label: '备注', value: t.remark || '无' },
  ]
})
</script>

<style scoped lang="scss">
.dt-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  > .panel {
    flex: 0 0 auto;
  }
}

.dt-hero {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  gap: 24px;

  .dt-hello {
    font-size: 11px;
    letter-spacing: 2px;
    color: var(--cyan);
    opacity: 0.85;
  }
  .dt-title {
    margin-top: 4px;
    font-size: 24px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: 1px;
  }
  .dt-desc {
    margin-top: 6px;
    font-size: 13px;
    color: var(--text-dim);
  }
  .dt-hero-actions {
    display: flex;
    gap: 10px;
    margin-top: 14px;

    :deep(.arco-btn-primary) {
      background: var(--cyan);
      border-color: var(--cyan);
      color: var(--bg-deep);
      font-weight: 600;
    }
    :deep(.arco-btn:not(.arco-btn-primary)) {
      border-color: var(--line);
      background: var(--bg-stage);
      color: var(--text-dim);
    }
  }
  .dt-hero-stats {
    display: flex;
    gap: 10px;
    flex-shrink: 0;

    .dt-stat {
      min-width: 88px;
      padding: 10px 14px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--bg-stage);
      text-align: center;
    }
    .dt-stat-label {
      display: block;
      font-size: 12px;
      color: var(--text-dim);
    }
    .dt-stat-value {
      display: block;
      margin-top: 4px;
      font-family: var(--font-num);
      font-size: 22px;
      font-weight: 700;
    }
  }
}

.dt-section-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--line);

  .dt-section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
  }
  .dt-section-en {
    font-size: 11px;
    letter-spacing: 1px;
    color: var(--text-faint);
  }
  .dt-query-tip,
  .dt-list-total {
    margin-left: auto;
    font-size: 12px;
    color: var(--text-dim);
  }
}

.dt-query {
  padding: 20px 24px 22px;

  .dt-query-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px 20px;
  }
  .dt-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;

    .dt-field-label {
      font-size: 12px;
      color: var(--text-dim);
    }
  }
  .dt-query-actions {
    grid-column: 1 / -1;
    display: flex;
    gap: 12px;
  }
  :deep(.arco-input-wrapper),
  :deep(.arco-select-view) {
    background: var(--bg-stage) !important;
    border-color: var(--line) !important;
    color: var(--text) !important;
    &:hover { border-color: var(--line-strong) !important; }
  }
  :deep(.arco-input),
  :deep(.arco-select-view-value) {
    color: var(--text) !important;
  }
  :deep(.arco-input::placeholder) {
    color: var(--text-faint) !important;
  }
  :deep(.arco-btn-primary) {
    background: var(--cyan);
    border-color: var(--cyan);
    color: var(--bg-deep);
    font-weight: 600;
  }
}

.dt-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 250px;
  gap: 16px;
  align-items: start;
}

.dt-list {
  min-width: 0;
  padding: 20px 24px 16px;

  .dt-table {
    :deep(.arco-table) {
      background: transparent;
      color: var(--text);
      border-color: var(--line);
    }
    :deep(.arco-table-th) {
      background: var(--bg-stage) !important;
      color: var(--text-dim) !important;
      border-color: var(--line) !important;
      font-size: 12px;
    }
    :deep(.arco-table-td) {
      background: transparent !important;
      color: var(--text) !important;
      border-color: var(--line) !important;
      font-size: 13px;
    }
    :deep(.arco-table-tr:hover .arco-table-td) {
      background: var(--menu-hover-bg) !important;
    }
    :deep(.arco-table-cell) {
      padding: 10px 12px;
    }
  }
  .dt-plan {
    display: block;
    font-family: var(--font-num);
    font-size: 12px;
    color: var(--cyan);
  }
  .dt-plan-title {
    display: block;
    margin-top: 2px;
    font-size: 11px;
    color: var(--text-faint);
  }
  .dt-progress {
    font-family: var(--font-num);
    color: var(--text-dim);
  }
  .is-overdue {
    color: var(--red);
  }
  .dt-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;

    :deep(.arco-btn-text) {
      font-size: 12px;
    }
  }
  .dt-pagination {
    display: flex;
    justify-content: flex-end;
    padding-top: 16px;

    :deep(.arco-pagination-total) {
      color: var(--text-dim);
    }
    :deep(.arco-pagination-item) {
      border-color: var(--line);
      background: var(--bg-stage);
      color: var(--text-dim);
    }
    :deep(.arco-pagination-item-active) {
      border-color: var(--cyan);
      color: var(--cyan);
    }
  }
}

.dt-load {
  padding: 20px;

  .dt-load-tip {
    margin: -6px 0 14px;
    font-size: 12px;
    color: var(--text-faint);
  }
  .dt-load-item {
    padding: 10px;
    margin-bottom: 8px;
    border: 1px solid transparent;
    border-radius: 6px;
    background: var(--bg-stage);
    cursor: pointer;
    transition: border-color 0.2s ease;

    &:hover,
    &.is-active {
      border-color: var(--cyan);
    }
  }
  .dt-load-head {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    color: var(--text);

    em {
      font-style: normal;
      font-family: var(--font-num);
      font-size: 12px;
      color: var(--cyan);
    }
  }
  .dt-load-track {
    height: 5px;
    margin: 8px 0 6px;
    border-radius: 3px;
    background: var(--bg-glow);
    overflow: hidden;

    div {
      height: 100%;
      border-radius: 3px;
      background: var(--cyan);
      transition: width 0.3s ease;
    }
  }
  .dt-load-detail {
    font-size: 11px;
    color: var(--text-faint);
  }
}

.dt-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.dt-date {
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--bg-stage);
  color: var(--text);
  outline: none;

  &:focus {
    border-color: var(--line-strong);
  }
}

.dt-form-hint {
  font-size: 13px;
  color: var(--text-faint);
}

.dt-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;

  :deep(.arco-btn-primary) {
    background: var(--cyan);
    border-color: var(--cyan);
    color: var(--bg-deep);
    font-weight: 600;
  }
}

.dt-detail {
  .dt-detail-row {
    display: flex;
    gap: 16px;
    padding: 9px 0;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .dt-detail-label {
    width: 96px;
    flex-shrink: 0;
    color: var(--text-dim);
  }
  .dt-detail-value {
    color: var(--text);
  }
}

@media (max-width: 1440px) {
  .dt-main {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
