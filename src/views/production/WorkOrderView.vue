<template>
  <PageContainer class="wo-page">
    <!-- ① 页面头部：标题 + 关键统计 -->
    <div class="wo-hero panel">
      <div class="wo-hero-main">
        <div class="wo-hello">PRODUCTION / WORK ORDER</div>
        <div class="wo-title">工单管理</div>
        <div class="wo-desc">统一管理生产工单的创建、排产与执行状态，支持多条件组合查询与分页浏览。</div>
      </div>
      <div class="wo-hero-stats">
        <div v-for="s in heroStatsView" :key="s.label" class="wo-hero-stat">
          <span class="wo-hero-stat-label">{{ s.label }}</span>
          <span class="wo-hero-stat-value" :style="{ color: s.color }">{{ s.value }}</span>
        </div>
      </div>
    </div>

    <!-- ② 查询模块 -->
    <div class="wo-query panel">
      <div class="wo-section-head">
        <span class="wo-section-title">工单查询</span>
        <span class="wo-section-en">QUERY FILTER</span>
        <span class="wo-query-tip">支持多条件组合筛选</span>
      </div>
      <div class="wo-query-grid">
        <div class="wo-field">
          <label class="wo-field-label">工单编号</label>
          <a-input
            v-model="query.no"
            allow-clear
            placeholder="如 WO-2026-0001"
            @press-enter="onSearch"
          />
        </div>
        <div class="wo-field">
          <label class="wo-field-label">工单名称</label>
          <a-input
            v-model="query.name"
            allow-clear
            placeholder="输入关键词模糊查询"
            @press-enter="onSearch"
          />
        </div>
        <div class="wo-field">
          <label class="wo-field-label">所属产线</label>
          <a-select v-model="query.line" allow-clear placeholder="全部产线">
            <a-option v-for="l in lineOptions" :key="l" :value="l">{{ l }}</a-option>
          </a-select>
        </div>
        <div class="wo-field">
          <label class="wo-field-label">工单状态</label>
          <a-select v-model="query.status" allow-clear placeholder="全部状态">
            <a-option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</a-option>
          </a-select>
        </div>
        <div class="wo-field">
          <label class="wo-field-label">优先级</label>
          <a-select v-model="query.priority" allow-clear placeholder="全部优先级">
            <a-option v-for="p in priorityOptions" :key="p" :value="p">{{ p }}</a-option>
          </a-select>
        </div>
        <div class="wo-field wo-field-range">
          <label class="wo-field-label">计划完工日期</label>
          <a-range-picker v-model="query.dates" allow-clear style="width: 100%" />
        </div>
        <div class="wo-query-actions">
          <a-button type="primary" @click="onSearch">
            <template #icon><IconSearch /></template>
            查询
          </a-button>
          <a-button @click="onReset">
            <template #icon><IconRefresh /></template>
            重置
          </a-button>
          <a-button :loading="exporting" @click="onExport">
            <template #icon><IconDownload /></template>
            导出当前结果
          </a-button>
        </div>
      </div>
    </div>

    <!-- ③ 列表模块 -->
    <div class="wo-list panel">
      <div class="wo-section-head">
        <span class="wo-section-title">工单列表</span>
        <span class="wo-section-en">WORK ORDER LIST</span>
        <span class="wo-list-total">共 <b>{{ pageTotal }}</b> 条记录</span>
        <div class="wo-list-tools">
          <a-button type="primary" size="small" @click="onCreate">
            <template #icon><IconPlus /></template>
            新增工单
          </a-button>
          <a-button size="small" :loading="templateLoading" @click="onDownloadTemplate">
            <template #icon><IconDownload /></template>
            下载模板
          </a-button>
          <a-button size="small" :loading="importing" @click="triggerImport">
            <template #icon><IconUpload /></template>
            导入工单
          </a-button>
        </div>
        <input
          ref="fileInput"
          type="file"
          accept=".csv,.txt"
          class="wo-hidden-file"
          @change="onFileChange"
        />
      </div>

      <!-- 状态快捷筛选条 -->
      <div class="wo-status-tabs">
        <button
          v-for="tab in statusTabs"
          :key="tab"
          class="wo-status-tab"
          :class="{ 'is-active': applied.status === tabValue(tab) }"
          @click="onTab(tab)"
        >
          {{ tab }}
          <em>{{ tabCount(tab) }}</em>
        </button>
      </div>

      <div class="wo-table">
        <a-table
          :columns="columns"
          :data="pageList"
          :loading="listLoading"
          :pagination="false"
          row-key="id"
          :scroll="{ x: 1180 }"
        >
          <template #qty="{ record }">
            <span class="wo-qty">{{ record.done.toLocaleString() }} / {{ record.qty.toLocaleString() }}</span>
          </template>
          <template #progress="{ record }">
            <div class="wo-progress">
              <div class="wo-progress-track">
                <div
                  class="wo-progress-fill"
                  :style="{ width: progressOf(record) + '%', background: progressColor(record) }"
                />
              </div>
              <span class="wo-progress-text">{{ progressOf(record) }}%</span>
            </div>
          </template>
          <template #status="{ record }">
            <a-tag :color="statusColor(record.status)">{{ record.status }}</a-tag>
          </template>
          <template #priority="{ record }">
            <a-tag :color="priorityColor(record.priority)">{{ record.priority }}</a-tag>
          </template>
          <template #action="{ record }">
            <a-button type="text" size="small" @click="onView(record)">查看</a-button>
            <a-button type="text" size="small" @click="onEdit(record)">编辑</a-button>
          </template>
        </a-table>
      </div>

      <!-- 分页 -->
      <div class="wo-pagination">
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
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { IconSearch, IconRefresh, IconDownload, IconUpload, IconPlus } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import {
  getWorkOrders, getWorkOrderPage, exportWorkOrders, downloadWorkOrderTemplate, importWorkOrders,
} from '@/api'
import type { WorkOrder, WorkOrderQuery, OrderStatus, OrderPriority } from '@/api/types'

// 本页使用的类型别名（保留原页面命名，指向 api 中的统一类型）
type Priority = OrderPriority

// ============ 常量 ============
const lineOptions = ['一号产线', '二号产线', '三号产线', '四号产线', '五号产线', '六号产线']
const statusOptions: OrderStatus[] = ['生产中', '待排产', '已完工', '已暂停', '已取消']
const priorityOptions: Priority[] = ['紧急', '高', '中', '低']
const statusTabs = ['全部', '生产中', '待排产', '已完工', '已暂停', '已取消']

// ============ 工单数据 ============
// allOrders 只供统计卡片与 tab 计数使用（需要全量口径）；表格走服务端分页接口。
const allOrders = ref<WorkOrder[]>([])
const pageList = ref<WorkOrder[]>([])
const pageTotal = ref(0)
const listLoading = ref(false)

/** 全量统计：统计卡片 / tab 计数需要全库口径，与表格分页互不干扰 */
async function loadOrders(): Promise<void> {
  try {
    allOrders.value = await getWorkOrders()
  } catch {
    // 保留旧值，错误提示由请求层统一处理
  }
}

/** 表格分页：筛选与翻页都交给服务端，本地不再 slice */
async function loadPage(): Promise<void> {
  listLoading.value = true
  try {
    const q = applied.value
    const res = await getWorkOrderPage({
      no: q.no,
      name: q.name,
      line: q.line,
      status: q.status,
      priority: q.priority,
      startDate: q.dates[0] ? String(q.dates[0]).slice(0, 10) : undefined,
      endDate: q.dates[1] ? String(q.dates[1]).slice(0, 10) : undefined,
      page: page.value,
      pageSize: pageSize.value,
    })
    pageList.value = res.list
    pageTotal.value = res.total
  } catch {
    // 保留旧值，错误提示由请求层统一处理
  } finally {
    listLoading.value = false
  }
}

onMounted(() => {
  void loadOrders()
  void loadPage()
})

// ============ 导出 / 下载 / 上传 ============
const exporting = ref(false)
const templateLoading = ref(false)
const importing = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

/** 按当前筛选条件导出，所见即所导 */
async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const q = applied.value
    const params: WorkOrderQuery = {
      no: q.no,
      name: q.name,
      line: q.line,
      status: q.status,
      priority: q.priority,
      startDate: q.dates[0] ? String(q.dates[0]).slice(0, 10) : undefined,
      endDate: q.dates[1] ? String(q.dates[1]).slice(0, 10) : undefined,
    }
    const filename = await exportWorkOrders(params)
    Message.success(`已导出：${filename}`)
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    exporting.value = false
  }
}

async function onDownloadTemplate(): Promise<void> {
  templateLoading.value = true
  try {
    const filename = await downloadWorkOrderTemplate()
    Message.success(`已下载：${filename}`)
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    templateLoading.value = false
  }
}

function triggerImport(): void {
  fileInput.value?.click()
}

/** 选文件后上传，进度复用同一条消息 */
async function onFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // 清空以便重复选择同一文件
  if (!file) return

  importing.value = true
  const progressId = 'wo-import-progress'
  let loadingHandle: ReturnType<typeof Message.loading> | undefined
  try {
    loadingHandle = Message.loading({ id: progressId, content: '正在导入 0%' })
    const result = await importWorkOrders(file, (e) => {
      Message.loading({
        id: progressId,
        content: `正在导入 ${Math.round((e.progress || 0) * 100)}%`,
      })
    })
    Message.success({
      id: progressId,
      content: `导入完成：成功 ${result.success} 条，失败 ${result.fail} 条`,
    })
    void loadOrders()
    void loadPage()
  } catch {
    loadingHandle?.close()
  } finally {
    importing.value = false
  }
}

// ============ 查询条件（点「查询」才生效） ============
const query = reactive({
  no: '',
  name: '',
  line: '',
  status: '',
  priority: '',
  dates: [] as (string | number)[],
})
const applied = ref({ ...query, dates: [...query.dates] })

function onSearch() {
  applied.value = { ...query, dates: [...query.dates] }
  page.value = 1
}
function onReset() {
  query.no = ''
  query.name = ''
  query.line = ''
  query.status = ''
  query.priority = ''
  query.dates = []
  onSearch()
}

function tabValue(tab: string): string {
  return tab === '全部' ? '' : tab
}
function onTab(tab: string) {
  query.status = tabValue(tab)
  applied.value = { ...query, dates: [...query.dates] }
  page.value = 1
}

// ============ 分页 ============
const page = ref(1)
const pageSize = ref(10)

// 筛选条件或页码变化即重新请求服务端分页；用 watch 统一收敛，避免每个入口重复调用
watch([applied, page, pageSize], () => { void loadPage() })

// ============ 展示辅助 ============
// 用 computed 而非一次性取值：接口数据返回后统计卡片要跟着更新
const heroStatsView = computed(() => [
  { label: '工单总数', value: allOrders.value.length, color: 'var(--cyan)' },
  { label: '生产中', value: allOrders.value.filter((o) => o.status === '生产中').length, color: 'var(--blue)' },
  { label: '待排产', value: allOrders.value.filter((o) => o.status === '待排产').length, color: 'var(--amber)' },
  { label: '已完工', value: allOrders.value.filter((o) => o.status === '已完工').length, color: 'var(--green)' },
])

function tabCount(tab: string): number {
  const v = tabValue(tab)
  return v ? allOrders.value.filter((o) => o.status === v).length : allOrders.value.length
}
function progressOf(o: WorkOrder): number {
  return o.qty ? Math.round((o.done / o.qty) * 100) : 0
}
function progressColor(o: WorkOrder): string {
  if (o.status === '已完工') return 'var(--green)'
  if (o.status === '已暂停' || o.status === '已取消') return 'var(--red)'
  if (o.status === '待排产') return 'var(--text-faint)'
  return 'var(--cyan)'
}
function statusColor(s: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    生产中: 'arcoblue', 待排产: 'orange', 已完工: 'green', 已暂停: 'red', 已取消: 'gray',
  }
  return map[s]
}
function priorityColor(p: Priority): string {
  const map: Record<Priority, string> = { 紧急: 'red', 高: 'orange', 中: 'arcoblue', 低: 'gray' }
  return map[p]
}
const router = useRouter()

/** 查看 / 编辑跳到独立录入页，用 query 区分模式 */
function onView(o: WorkOrder) {
  void router.push({ name: 'WorkOrderForm', query: { id: o.id, mode: 'view' } })
}
function onEdit(o: WorkOrder) {
  void router.push({ name: 'WorkOrderForm', query: { id: o.id, mode: 'edit' } })
}
function onCreate() {
  void router.push({ name: 'WorkOrderForm' })
}

const columns = [
  { title: '工单编号', dataIndex: 'id', width: 140 },
  { title: '工单名称', dataIndex: 'name', width: 200 },
  { title: '产品型号', dataIndex: 'product', width: 150 },
  { title: '所属产线', dataIndex: 'line', width: 110 },
  { title: '数量/已完成', slotName: 'qty', width: 130 },
  { title: '进度', slotName: 'progress', width: 150 },
  { title: '状态', slotName: 'status', width: 100 },
  { title: '优先级', slotName: 'priority', width: 90 },
  { title: '负责人', dataIndex: 'owner', width: 90 },
  { title: '计划完工', dataIndex: 'planEnd', width: 120 },
  { title: '操作', slotName: 'action', width: 80 },
]
</script>

<style scoped lang="scss">
.wo-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  > .panel {
    flex: 0 0 auto;
  }
}

.wo-hero {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  gap: 24px;

  .wo-hero-main {
    min-width: 0;
  }
  .wo-hello {
    font-size: 11px;
    letter-spacing: 2px;
    color: var(--cyan);
    opacity: 0.85;
  }
  .wo-title {
    margin-top: 4px;
    font-size: 24px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: 1px;
  }
  .wo-desc {
    margin-top: 6px;
    font-size: 13px;
    color: var(--text-dim);
  }
  .wo-hero-stats {
    display: flex;
    gap: 10px;
    flex-shrink: 0;

    .wo-hero-stat {
      min-width: 88px;
      padding: 10px 14px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--bg-stage);
      text-align: center;
    }
    .wo-hero-stat-label {
      display: block;
      font-size: 12px;
      color: var(--text-dim);
    }
    .wo-hero-stat-value {
      display: block;
      margin-top: 4px;
      font-family: var(--font-num);
      font-size: 22px;
      font-weight: 700;
    }
  }
}

.wo-section-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--line);

  .wo-section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
  }
  .wo-section-en {
    font-size: 11px;
    letter-spacing: 1px;
    color: var(--text-faint);
  }
  .wo-query-tip,
  .wo-list-total {
    margin-left: auto;
    font-size: 12px;
    color: var(--text-dim);

    b {
      color: var(--cyan);
      font-family: var(--font-num);
    }
  }
}

// ---------- 查询模块 ----------
.wo-query {
  padding: 20px 24px 22px;

  .wo-query-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px 20px;
  }
  .wo-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;

    .wo-field-label {
      font-size: 12px;
      color: var(--text-dim);
    }
  }
  .wo-query-actions {
    grid-column: 1 / -1;
    display: flex;
    gap: 12px;
    padding-top: 2px;
  }

  // Arco 表单控件接入项目主题变量
  :deep(.arco-input-wrapper),
  :deep(.arco-select-view),
  :deep(.arco-picker) {
    background: var(--bg-stage) !important;
    border-color: var(--line) !important;
    color: var(--text) !important;

    &:hover {
      border-color: var(--line-strong) !important;
    }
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

// ---------- 列表模块 ----------
.wo-list {
  padding: 20px 24px 16px;

  .wo-status-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;

    .wo-status-tab {
      padding: 6px 14px;
      border: 1px solid var(--line);
      border-radius: 4px;
      background: transparent;
      color: var(--text-dim);
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s ease;

      em {
        margin-left: 6px;
        font-style: normal;
        font-family: var(--font-num);
        color: var(--text-faint);
      }
      &:hover {
        border-color: var(--line-strong);
        color: var(--text);
      }
      &.is-active {
        border-color: var(--cyan);
        background: var(--menu-active-bg);
        color: var(--text);

        em {
          color: var(--cyan);
        }
      }
    }
  }

  .wo-table {
    :deep(.arco-table) {
      background: transparent;
      color: var(--text);
      border-color: var(--line);
    }
    :deep(.arco-table-th) {
      background: var(--bg-stage) !important;
      color: var(--text-dim) !important;
      border-color: var(--line) !important;
      font-weight: 600;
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
    :deep(.arco-table-container) {
      border-color: var(--line);
    }
    :deep(.arco-table-cell) {
      padding: 10px 12px;
    }
  }

  .wo-qty {
    font-family: var(--font-num);
    color: var(--text-dim);
  }
  .wo-progress {
    display: flex;
    align-items: center;
    gap: 8px;

    .wo-progress-track {
      flex: 1;
      height: 6px;
      border-radius: 3px;
      background: var(--bg-glow);
      overflow: hidden;
    }
    .wo-progress-fill {
      height: 100%;
      border-radius: 3px;
      transition: width 0.3s ease;
    }
    .wo-progress-text {
      width: 38px;
      text-align: right;
      font-family: var(--font-num);
      font-size: 12px;
      color: var(--text-dim);
    }
  }

  .wo-pagination {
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
    :deep(.arco-pagination-options) {
      color: var(--text-dim);
    }
  }

  .wo-list-tools {
    display: flex;
    gap: 8px;

    :deep(.arco-btn) {
      border-color: var(--line);
      background: var(--bg-stage);
      color: var(--text-dim);
    }
  }
  .wo-hidden-file {
    display: none;
  }
}
</style>
