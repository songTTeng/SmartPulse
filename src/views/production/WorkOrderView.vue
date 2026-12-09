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
        </div>
      </div>
    </div>

    <!-- ③ 列表模块 -->
    <div class="wo-list panel">
      <div class="wo-section-head">
        <span class="wo-section-title">工单列表</span>
        <span class="wo-section-en">WORK ORDER LIST</span>
        <span class="wo-list-total">共 <b>{{ filtered.length }}</b> 条记录</span>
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
          :data="paged"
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
          </template>
        </a-table>
      </div>

      <!-- 分页 -->
      <div class="wo-pagination">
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
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Message } from '@arco-design/web-vue'
import { IconSearch, IconRefresh } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'

// ============ 类型与常量 ============
type OrderStatus = '生产中' | '待排产' | '已完工' | '已暂停' | '已取消'
type Priority = '紧急' | '高' | '中' | '低'

interface WorkOrder {
  id: string
  name: string
  product: string
  line: string
  qty: number
  done: number
  status: OrderStatus
  priority: Priority
  owner: string
  planEnd: string
}

const lineOptions = ['一号产线', '二号产线', '三号产线', '四号产线', '五号产线', '六号产线']
const statusOptions: OrderStatus[] = ['生产中', '待排产', '已完工', '已暂停', '已取消']
const priorityOptions: Priority[] = ['紧急', '高', '中', '低']
const statusTabs = ['全部', '生产中', '待排产', '已完工', '已暂停', '已取消']

const products = ['智能控制盒 A2', '工业网关 G7', '传感器模组 S3', '驱动板 V5', '显示终端 D1', '电源模块 P8']
const owners = ['张伟', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']

// ============ 固定种子伪随机，保证每次数据一致（便于复现与截图） ============
let seed = 20261209
function rnd(): number {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rnd() * arr.length)]
}
function pad(n: number, len = 4): string {
  return String(n).padStart(len, '0')
}

/** 生成 66 条工单模拟数据 */
function buildOrders(): WorkOrder[] {
  const list: WorkOrder[] = []
  for (let i = 1; i <= 66; i++) {
    const status = pick<OrderStatus>([
      '生产中', '生产中', '生产中', '待排产', '待排产',
      '已完工', '已完工', '已暂停', '已取消',
    ])
    const qty = 800 + Math.floor(rnd() * 9200)
    const ratio = status === '已完工' ? 1 : status === '生产中' ? 0.15 + rnd() * 0.7 : status === '待排产' ? 0 : rnd() * 0.3
    const done = Math.floor(qty * ratio)
    const month = 12
    const day = 1 + Math.floor(rnd() * 29)
    list.push({
      id: `WO-2026-${pad(i)}`,
      name: `${pick(products)} · ${status === '已完工' ? '量产' : '批次'}订单`,
      product: pick(products),
      line: pick(lineOptions),
      qty,
      done,
      status,
      priority: pick<Priority>(['紧急', '高', '中', '中', '低']),
      owner: pick(owners),
      planEnd: `2026-${pad(month, 2)}-${pad(day, 2)}`,
    })
  }
  return list
}

const allOrders = buildOrders()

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

// ============ 过滤 + 分页 ============
const filtered = computed(() => {
  const q = applied.value
  const from = q.dates[0] ? String(q.dates[0]).slice(0, 10) : ''
  const to = q.dates[1] ? String(q.dates[1]).slice(0, 10) : ''
  return allOrders.filter((o) => {
    if (q.no && !o.id.toLowerCase().includes(q.no.toLowerCase())) return false
    if (q.name && !o.name.toLowerCase().includes(q.name.toLowerCase())) return false
    if (q.line && o.line !== q.line) return false
    if (q.status && o.status !== q.status) return false
    if (q.priority && o.priority !== q.priority) return false
    if (from && o.planEnd < from) return false
    if (to && o.planEnd > to) return false
    return true
  })
})

const page = ref(1)
const pageSize = ref(10)
const paged = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

// ============ 展示辅助 ============
function heroStats() {
  return [
    { label: '工单总数', value: allOrders.length, color: 'var(--cyan)' },
    { label: '生产中', value: allOrders.filter((o) => o.status === '生产中').length, color: 'var(--blue)' },
    { label: '待排产', value: allOrders.filter((o) => o.status === '待排产').length, color: 'var(--amber)' },
    { label: '已完工', value: allOrders.filter((o) => o.status === '已完工').length, color: 'var(--green)' },
  ]
}
const heroStatsView = heroStats()

function tabCount(tab: string): number {
  const v = tabValue(tab)
  return v ? allOrders.filter((o) => o.status === v).length : allOrders.length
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
function onView(o: WorkOrder) {
  Message.info(`${o.id} · ${o.name} · 计划 ${o.planEnd} 完工`)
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
    color: #04212b;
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
}
</style>
