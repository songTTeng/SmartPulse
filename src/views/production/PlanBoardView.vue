<template>
  <PageContainer class="pb-page">
    <!-- 页头：计划概览 + 刷新 / 导出 -->
    <div class="pb-hero panel">
      <div class="pb-hero-main">
        <div class="pb-hello">PRODUCTION / PLAN BOARD</div>
        <div class="pb-title">计划看板</div>
        <div class="pb-desc">按排程状态查看生产计划，卡片可直接派发任务；派发结果在任务派发页继续流转。</div>
        <div class="pb-hero-actions">
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button size="small" :loading="exporting" @click="onExport">
            <template #icon><IconDownload /></template>
            导出看板
          </a-button>
        </div>
      </div>
      <div class="pb-hero-stats">
        <div v-for="s in heroStats" :key="s.label" class="pb-stat">
          <span class="pb-stat-label">{{ s.label }}</span>
          <span class="pb-stat-value" :style="{ color: s.color }">{{ s.value }}</span>
        </div>
      </div>
    </div>

    <!-- 查询区 -->
    <div class="pb-query panel">
      <div class="pb-section-head">
        <span class="pb-section-title">计划查询</span>
        <span class="pb-section-en">PLAN FILTER</span>
        <span class="pb-query-tip">共 {{ filtered.length }} 条匹配计划</span>
      </div>
      <div class="pb-query-grid">
        <div class="pb-field">
          <label class="pb-field-label">关键词</label>
          <a-input v-model="query.keyword" allow-clear placeholder="计划编号 / 名称 / 产品" @press-enter="onSearch" />
        </div>
        <div class="pb-field">
          <label class="pb-field-label">所属产线</label>
          <a-select v-model="query.line" allow-clear placeholder="全部产线">
            <a-option v-for="l in lineOptions" :key="l" :value="l">{{ l }}</a-option>
          </a-select>
        </div>
        <div class="pb-field">
          <label class="pb-field-label">计划状态</label>
          <a-select v-model="query.status" allow-clear placeholder="全部状态">
            <a-option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</a-option>
          </a-select>
        </div>
        <div class="pb-field">
          <label class="pb-field-label">优先级</label>
          <a-select v-model="query.priority" allow-clear placeholder="全部优先级">
            <a-option v-for="p in priorityOptions" :key="p" :value="p">{{ p }}</a-option>
          </a-select>
        </div>
        <div class="pb-field pb-field-range">
          <label class="pb-field-label">计划完工日期</label>
          <a-range-picker v-model="query.dates" allow-clear style="width: 100%" />
        </div>
        <div class="pb-query-actions">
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

    <!-- 四状态看板 -->
    <div class="pb-board">
      <section v-for="col in columns" :key="col.status" class="pb-column panel">
        <header class="pb-column-head">
          <span class="pb-column-dot" :style="{ background: col.color }" />
          <span class="pb-column-title">{{ col.status }}</span>
          <em>{{ columnPlans(col.status).length }}</em>
        </header>
        <div class="pb-column-body">
          <article
            v-for="plan in columnPlans(col.status)"
            :key="plan.id"
            class="pb-card"
            @click="onDetail(plan)"
          >
            <div class="pb-card-top">
              <span class="pb-card-id">{{ plan.id }}</span>
              <a-tag size="small" :color="priorityColor(plan.priority)">{{ plan.priority }}</a-tag>
            </div>
            <div class="pb-card-title">{{ plan.title }}</div>
            <div class="pb-card-meta">{{ plan.product }} · {{ plan.line }}</div>
            <div class="pb-card-progress">
              <span>{{ plan.done.toLocaleString() }} / {{ plan.qty.toLocaleString() }}</span>
              <span>{{ progressOf(plan) }}%</span>
            </div>
            <div class="pb-card-track">
              <div :style="{ width: progressOf(plan) + '%', background: col.color }" />
            </div>
            <div class="pb-card-foot">
              <span>{{ plan.owner }}</span>
              <span>完工 {{ plan.planEnd }}</span>
            </div>
            <div class="pb-card-actions">
              <a-button size="mini" type="text" @click.stop="onDetail(plan)">详情</a-button>
              <a-button
                v-if="plan.status !== '已完成'"
                size="mini"
                type="text"
                :disabled="Boolean(plan.taskId)"
                @click.stop="onDispatch(plan)"
              >
                {{ plan.taskId ? '已派发' : '派发任务' }}
              </a-button>
            </div>
          </article>
          <div v-if="!columnPlans(col.status).length" class="pb-empty">暂无计划</div>
        </div>
      </section>
    </div>

    <!-- 计划详情 -->
    <a-modal v-model:visible="detailVisible" title="计划详情" :width="520">
      <div class="pb-detail">
        <div v-for="row in detailRows" :key="row.label" class="pb-detail-row">
          <span class="pb-detail-label">{{ row.label }}</span>
          <span class="pb-detail-value">{{ row.value }}</span>
        </div>
      </div>
      <template #footer><span /></template>
    </a-modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { IconRefresh, IconDownload, IconSearch } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import { getPlanBoard, getDispatchTasks, exportPlanBoard } from '@/api'
import type { ProductionPlan, PlanStatus, DispatchTask, OrderPriority } from '@/api/types'

const router = useRouter()
const allPlans = ref<ProductionPlan[]>([])
const tasks = ref<DispatchTask[]>([])
const loading = ref(false)
const exporting = ref(false)

async function loadData(): Promise<void> {
  loading.value = true
  try {
    const [plans, list] = await Promise.all([getPlanBoard(), getDispatchTasks()])
    allPlans.value = plans
    tasks.value = list
  } catch {
    // 保留旧值，错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => { void loadData() })

// ============ 查询条件（点「查询」才生效） ============
const lineOptions = ['总装一线', '总装二线', '焊装线', '涂装线', '冲压线', '包装线']
const statusOptions: PlanStatus[] = ['待排产', '已排产', '生产中', '已完成']
const priorityOptions: OrderPriority[] = ['紧急', '高', '中', '低']

const query = reactive({
  keyword: '',
  line: '',
  status: '',
  priority: '',
  dates: [] as (string | number)[],
})
const applied = ref({ ...query, dates: [...query.dates] })

function onSearch(): void {
  applied.value = { ...query, dates: [...query.dates] }
}

function onReset(): void {
  query.keyword = ''
  query.line = ''
  query.status = ''
  query.priority = ''
  query.dates = []
  onSearch()
}

const filtered = computed(() => {
  const q = applied.value
  const from = q.dates[0] ? String(q.dates[0]).slice(0, 10) : ''
  const to = q.dates[1] ? String(q.dates[1]).slice(0, 10) : ''
  const text = q.keyword.trim().toLowerCase()
  return allPlans.value.filter((p) => {
    if (text && !`${p.id} ${p.title} ${p.product}`.toLowerCase().includes(text)) return false
    if (q.line && p.line !== q.line) return false
    if (q.status && p.status !== q.status) return false
    if (q.priority && p.priority !== q.priority) return false
    if (from && p.planEnd < from) return false
    if (to && p.planEnd > to) return false
    return true
  })
})

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const q = applied.value
    const filename = await exportPlanBoard({
      keyword: q.keyword,
      line: q.line,
      status: q.status,
      priority: q.priority,
      startDate: q.dates[0] ? String(q.dates[0]).slice(0, 10) : undefined,
      endDate: q.dates[1] ? String(q.dates[1]).slice(0, 10) : undefined,
    })
    Message.success(`已导出：${filename}`)
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    exporting.value = false
  }
}

// ============ 看板 ============
const columns: Array<{ status: PlanStatus; color: string }> = [
  { status: '待排产', color: 'var(--amber)' },
  { status: '已排产', color: 'var(--blue)' },
  { status: '生产中', color: 'var(--cyan)' },
  { status: '已完成', color: 'var(--green)' },
]

function columnPlans(status: PlanStatus): ProductionPlan[] {
  return filtered.value.filter((p) => p.status === status)
}

function progressOf(plan: ProductionPlan): number {
  return plan.qty ? Math.round((plan.done / plan.qty) * 100) : 0
}

function priorityColor(priority: OrderPriority): string {
  const map: Record<OrderPriority, string> = { 紧急: 'red', 高: 'orange', 中: 'arcoblue', 低: 'gray' }
  return map[priority]
}

const heroStats = computed(() => {
  const list = allPlans.value
  const done = list.filter((p) => p.status === '已完成').length
  return [
    { label: '计划总数', value: list.length, color: 'var(--cyan)' },
    { label: '待排产', value: list.filter((p) => p.status === '待排产').length, color: 'var(--amber)' },
    { label: '生产中', value: list.filter((p) => p.status === '生产中').length, color: 'var(--blue)' },
    { label: '计划达成率', value: `${list.length ? Math.round((done / list.length) * 100) : 0}%`, color: 'var(--green)' },
  ]
})

// ============ 详情 / 派发 ============
const detailVisible = ref(false)
const selectedPlan = ref<ProductionPlan | null>(null)
const relatedTask = computed(() => tasks.value.find((t) => t.id === selectedPlan.value?.taskId))

function onDetail(plan: ProductionPlan): void {
  selectedPlan.value = plan
  detailVisible.value = true
}

const detailRows = computed(() => {
  const p = selectedPlan.value
  if (!p) return []
  return [
    { label: '计划编号', value: p.id },
    { label: '计划名称', value: p.title },
    { label: '产品型号', value: p.product },
    { label: '所属产线', value: p.line },
    { label: '计划数量', value: `${p.done.toLocaleString()} / ${p.qty.toLocaleString()} 件` },
    { label: '状态 / 优先级', value: `${p.status} / ${p.priority}` },
    { label: '负责人', value: p.owner },
    { label: '计划周期', value: `${p.planStart} ~ ${p.planEnd}` },
    { label: '派发任务', value: p.taskId ? `${p.taskId} · ${relatedTask.value?.status ?? '进行中'}` : '未派发' },
  ]
})

function onDispatch(plan: ProductionPlan): void {
  if (plan.taskId) {
    Message.info(`该计划已派发任务 ${plan.taskId}`)
    return
  }
  void router.push({ name: 'Dispatch', query: { planId: plan.id } })
}
</script>

<style scoped lang="scss">
.pb-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  > .panel {
    flex: 0 0 auto;
  }
}

.pb-hero {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  gap: 24px;

  .pb-hello {
    font-size: 11px;
    letter-spacing: 2px;
    color: var(--cyan);
    opacity: 0.85;
  }
  .pb-title {
    margin-top: 4px;
    font-size: 24px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: 1px;
  }
  .pb-desc {
    margin-top: 6px;
    font-size: 13px;
    color: var(--text-dim);
  }
  .pb-hero-actions {
    display: flex;
    gap: 10px;
    margin-top: 14px;

    :deep(.arco-btn) {
      border-color: var(--line);
      background: var(--bg-stage);
      color: var(--text-dim);
    }
  }
  .pb-hero-stats {
    display: flex;
    gap: 10px;
    flex-shrink: 0;

    .pb-stat {
      min-width: 96px;
      padding: 10px 14px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--bg-stage);
      text-align: center;
    }
    .pb-stat-label {
      display: block;
      font-size: 12px;
      color: var(--text-dim);
    }
    .pb-stat-value {
      display: block;
      margin-top: 4px;
      font-family: var(--font-num);
      font-size: 22px;
      font-weight: 700;
    }
  }
}

.pb-section-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--line);

  .pb-section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
  }
  .pb-section-en {
    font-size: 11px;
    letter-spacing: 1px;
    color: var(--text-faint);
  }
  .pb-query-tip {
    margin-left: auto;
    font-size: 12px;
    color: var(--text-dim);
  }
}

.pb-query {
  padding: 20px 24px 22px;

  .pb-query-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px 20px;
  }
  .pb-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;

    .pb-field-label {
      font-size: 12px;
      color: var(--text-dim);
    }
  }
  .pb-query-actions {
    grid-column: 1 / -1;
    display: flex;
    gap: 12px;
  }
  :deep(.arco-input-wrapper),
  :deep(.arco-select-view),
  :deep(.arco-picker) {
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

.pb-board {
  display: grid;
  grid-template-columns: repeat(4, minmax(240px, 1fr));
  gap: 14px;
  align-items: start;
}

.pb-column {
  min-width: 0;
  padding: 16px;

  .pb-column-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 12px;
    margin-bottom: 12px;
    border-bottom: 1px solid var(--line);
    font-size: 14px;
    font-weight: 600;
    color: var(--text);

    em {
      margin-left: auto;
      font-style: normal;
      font-family: var(--font-num);
      font-size: 13px;
      color: var(--text-dim);
    }
  }
  .pb-column-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .pb-column-body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-height: 620px;
    overflow-y: auto;
    padding-right: 2px;
  }
}

.pb-card {
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--bg-stage);
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.2s ease;

  &:hover {
    border-color: var(--line-strong);
    transform: translateY(-2px);
  }
  .pb-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .pb-card-id {
    font-family: var(--font-num);
    font-size: 12px;
    color: var(--text-faint);
  }
  .pb-card-title {
    margin-top: 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text);
    line-height: 1.5;
  }
  .pb-card-meta {
    margin-top: 4px;
    font-size: 12px;
    color: var(--text-dim);
  }
  .pb-card-progress {
    display: flex;
    justify-content: space-between;
    margin-top: 12px;
    font-family: var(--font-num);
    font-size: 12px;
    color: var(--text-dim);
  }
  .pb-card-track {
    height: 5px;
    margin-top: 6px;
    border-radius: 3px;
    background: var(--bg-glow);
    overflow: hidden;

    div {
      height: 100%;
      border-radius: 3px;
      transition: width 0.3s ease;
    }
  }
  .pb-card-foot {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin-top: 10px;
    font-size: 11px;
    color: var(--text-faint);
  }
  .pb-card-actions {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid var(--line);

    :deep(.arco-btn-text) {
      color: var(--cyan);
      font-size: 12px;
    }
    :deep(.arco-btn-text[disabled]) {
      color: var(--text-faint);
    }
  }
}

.pb-empty {
  padding: 28px 0;
  text-align: center;
  font-size: 12px;
  color: var(--text-faint);
}

.pb-detail {
  .pb-detail-row {
    display: flex;
    gap: 16px;
    padding: 9px 0;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .pb-detail-label {
    width: 96px;
    flex-shrink: 0;
    color: var(--text-dim);
  }
  .pb-detail-value {
    color: var(--text);
  }
}

@media (max-width: 1280px) {
  .pb-board {
    grid-template-columns: repeat(2, minmax(240px, 1fr));
  }
  .pb-query-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
