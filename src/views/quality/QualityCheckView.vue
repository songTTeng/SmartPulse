<template>
  <PageContainer class="qc-page">
    <div class="qc-hero panel">
      <div class="qc-hero-main">
        <div class="qc-hello">QUALITY / CHECK RECORDS</div>
        <div class="qc-title">质检记录</div>
        <div class="qc-desc">记录来料、首件、巡检与终检结果，判定异常自动进入质量追溯。</div>
        <div class="qc-hero-actions">
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button size="small" :loading="exporting" @click="onExport">
            <template #icon><IconDownload /></template>
            导出明细
          </a-button>
          <a-button type="primary" size="small" @click="openCreate">
            <template #icon><IconPlus /></template>
            新增质检
          </a-button>
        </div>
      </div>
      <div class="qc-hero-stats">
        <div class="qc-stat"><span class="qc-stat-label">质检总数</span><span class="qc-stat-value">{{ stats.total }}</span></div>
        <div class="qc-stat"><span class="qc-stat-label">合格</span><span class="qc-stat-value is-good">{{ stats.passed }}</span></div>
        <div class="qc-stat"><span class="qc-stat-label">返工</span><span class="qc-stat-value is-warn">{{ stats.rework }}</span></div>
        <div class="qc-stat"><span class="qc-stat-label">合格率</span><span class="qc-stat-value">{{ stats.passRate }}%</span></div>
      </div>
    </div>

    <div class="qc-query panel">
      <div class="qc-section-head">
        <span class="qc-section-title">记录查询</span>
        <span class="qc-section-en">CHECK FILTER</span>
        <span class="qc-query-tip">共 {{ filtered.length }} 条记录</span>
      </div>
      <div class="qc-query-grid">
        <div class="qc-field">
          <label class="qc-field-label">关键词</label>
          <a-input v-model="keyword" allow-clear placeholder="批次 / 产品 / 工单号" @press-enter="onSearch" />
        </div>
        <div class="qc-field">
          <label class="qc-field-label">判定结果</label>
          <a-select v-model="query.result" allow-clear placeholder="全部判定">
            <a-option v-for="r in results" :key="r" :value="r">{{ r }}</a-option>
          </a-select>
        </div>
        <div class="qc-field">
          <label class="qc-field-label">工序</label>
          <a-select v-model="query.stage" allow-clear placeholder="全部工序">
            <a-option v-for="s in stages" :key="s" :value="s">{{ s }}</a-option>
          </a-select>
        </div>
        <div class="qc-field">
          <label class="qc-field-label">所属产线</label>
          <a-select v-model="query.line" allow-clear placeholder="全部产线">
            <a-option v-for="l in lines" :key="l" :value="l">{{ l }}</a-option>
          </a-select>
        </div>
        <div class="qc-query-actions">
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

    <div class="qc-list panel">
      <div class="qc-section-head">
        <span class="qc-section-title">质检明细</span>
        <span class="qc-section-en">CHECK LIST</span>
      </div>
      <a-table :columns="columns" :data="paged" :pagination="false" row-key="id" size="small">
        <template #result="{ record }">
          <a-tag size="small" :color="resultColor(record.result)">{{ record.result }}</a-tag>
        </template>
        <template #defect="{ record }">
          <span :class="{ 'qc-defect': record.defects > 0 }">
            {{ record.defects > 0 ? `${record.defects} / ${record.samples} · ${record.defectType}` : `${record.samples} 件全检` }}
          </span>
        </template>
        <template #action="{ record }">
          <a-button type="text" size="small" @click="openDetail(record)">详情</a-button>
          <a-button type="text" size="small" @click="goTrace(record.batch)">追溯</a-button>
          <a-button v-if="record.result !== '合格'" type="text" size="small" @click="changeResult(record, '合格')">改合格</a-button>
          <a-button type="text" size="small" @click="openEdit(record)">编辑</a-button>
        </template>
      </a-table>
      <div class="qc-pager">
        <span>共 {{ filtered.length }} 条</span>
        <a-pagination v-model="page" :total="filtered.length" :page-size="pageSize" size="small" simple />
      </div>
    </div>

    <!-- 详情 -->
    <a-modal v-model:visible="detailVisible" title="质检详情" :footer="false" width="560px">
      <div v-if="detail" class="qc-detail">
        <div class="qc-detail-grid">
          <div><span>质检编号</span><b>{{ detail.id }}</b></div>
          <div><span>批次号</span><b>{{ detail.batch }}</b></div>
          <div><span>产品</span><b>{{ detail.product }}</b></div>
          <div><span>产线</span><b>{{ detail.line }}</b></div>
          <div><span>关联工单</span><b>{{ detail.workOrder }}</b></div>
          <div><span>检验工序</span><b>{{ detail.stage }}</b></div>
          <div><span>检验员</span><b>{{ detail.inspector }}</b></div>
          <div><span>检验时间</span><b>{{ detail.createdAt }}</b></div>
        </div>
        <div class="qc-detail-result">
          <span>判定：<a-tag size="small" :color="resultColor(detail.result)">{{ detail.result }}</a-tag></span>
          <span>抽检 {{ detail.samples }} 件 / 不良 {{ detail.defects }} 件</span>
        </div>
        <div class="qc-detail-remark">{{ detail.defectType || '无不良项' }} · {{ detail.remark || '无备注' }}</div>
        <a-button type="primary" size="small" long @click="goTrace(detail.batch)">查看该批次质量追溯</a-button>
      </div>
    </a-modal>

    <!-- 新增 / 编辑 -->
    <a-modal
      v-model:visible="formVisible"
      :title="editingId ? '编辑质检记录' : '新增质检记录'"
      @ok="onSubmit"
      :confirm-loading="submitting"
    >
      <a-form :model="form" layout="vertical">
        <a-form-item label="批次号" required>
          <a-input v-model="form.batch" placeholder="如 BATCH-2026-0037" />
        </a-form-item>
        <a-form-item label="产品名称" required>
          <a-input v-model="form.product" placeholder="输入产品名称" />
        </a-form-item>
        <a-form-item label="所属产线">
          <a-select v-model="form.line" placeholder="选择产线">
            <a-option v-for="l in lines" :key="l" :value="l">{{ l }}</a-option>
          </a-select>
        </a-form-item>
        <a-form-item label="关联工单">
          <a-input v-model="form.workOrder" placeholder="如 WO-2026-0001" />
        </a-form-item>
        <a-form-item label="检验工序">
          <a-select v-model="form.stage" placeholder="选择工序">
            <a-option v-for="s in stages" :key="s" :value="s">{{ s }}</a-option>
          </a-select>
        </a-form-item>
        <a-form-item label="检验员">
          <a-input v-model="form.inspector" placeholder="输入检验员姓名" />
        </a-form-item>
        <a-form-item label="判定结果">
          <a-select v-model="form.result" placeholder="选择判定">
            <a-option v-for="r in results" :key="r" :value="r">{{ r }}</a-option>
          </a-select>
        </a-form-item>
        <a-form-item label="抽检 / 不良数">
          <a-space>
            <a-input-number v-model="form.samples" :min="0" placeholder="抽检数" />
            <a-input-number v-model="form.defects" :min="0" placeholder="不良数" />
          </a-space>
        </a-form-item>
        <a-form-item label="不良项">
          <a-input v-model="form.defectType" placeholder="主要不良项，可留空" />
        </a-form-item>
        <a-form-item label="备注">
          <a-textarea v-model="form.remark" :rows="2" placeholder="补充说明，可留空" />
        </a-form-item>
      </a-form>
    </a-modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import {
  IconRefresh, IconDownload, IconPlus, IconSearch,
} from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import {
  getChecks, createCheckApi, updateCheckApi, changeCheckResultApi, exportChecks,
} from '@/api'
import type {
  QualityCheck, QualityQuery, QualityPayload, QualityResult, QualityStage,
} from '@/api'

const router = useRouter()
const results: QualityResult[] = ['合格', '返工', '报废']
const stages: QualityStage[] = ['来料', '首件', '巡检', '终检']
const lines = ['总装一线', '总装二线', '焊装线', '涂装线', '冲压线', '包装线']

const columns = [
  { title: '质检编号', dataIndex: 'id', width: 130 },
  { title: '批次号', dataIndex: 'batch', width: 150 },
  { title: '产品', dataIndex: 'product' },
  { title: '产线', dataIndex: 'line', width: 100 },
  { title: '工序', dataIndex: 'stage', width: 80 },
  { title: '检验员', dataIndex: 'inspector', width: 80 },
  { title: '判定', slotName: 'result', width: 80 },
  { title: '抽检 / 不良', slotName: 'defect', width: 160 },
  { title: '检验时间', dataIndex: 'createdAt', width: 150 },
  { title: '操作', slotName: 'action', width: 200 },
]

const loading = ref(false)
const exporting = ref(false)
const rows = ref<QualityCheck[]>([])
const query = reactive<QualityQuery>({})
const keyword = ref('')
const page = ref(1)
const pageSize = 10

const filtered = computed(() => rows.value)
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))
const stats = computed(() => {
  const passed = rows.value.filter((r) => r.result === '合格').length
  return {
    total: rows.value.length,
    passed,
    rework: rows.value.filter((r) => r.result === '返工').length,
    passRate: rows.value.length ? (passed / rows.value.length * 100).toFixed(1) : '0.0',
  }
})

function resultColor(result: QualityResult): string {
  return { 合格: 'green', 返工: 'orange', 报废: 'red' }[result]
}

async function loadData(): Promise<void> {
  loading.value = true
  try {
    rows.value = await getChecks({ ...query, keyword: keyword.value || undefined })
  } finally {
    loading.value = false
  }
}
function onSearch(): void { page.value = 1; void loadData() }
function onReset(): void {
  Object.assign(query, { result: undefined, stage: undefined, line: undefined })
  keyword.value = ''
  onSearch()
}
async function onExport(): Promise<void> {
  exporting.value = true
  try {
    await exportChecks({ ...query, keyword: keyword.value || undefined })
    Message.success('导出成功')
  } finally {
    exporting.value = false
  }
}

const detailVisible = ref(false)
const detail = ref<QualityCheck | null>(null)
function openDetail(row: QualityCheck): void {
  detail.value = row
  detailVisible.value = true
}
function goTrace(batch: string): void {
  detailVisible.value = false
  void router.push({ name: 'Traceability', query: { batch } })
}

const formVisible = ref(false)
const submitting = ref(false)
const editingId = ref('')
const emptyForm = (): QualityPayload => ({
  batch: '', product: '', line: '', workOrder: '', stage: '来料', inspector: '',
  result: '合格', samples: 100, defects: 0, defectType: '', remark: '',
})
const form = reactive<QualityPayload>(emptyForm())

function openCreate(): void {
  editingId.value = ''
  Object.assign(form, emptyForm())
  formVisible.value = true
}
function openEdit(row: QualityCheck): void {
  editingId.value = row.id
  const { id: _id, createdAt: _createdAt, ...rest } = row
  Object.assign(form, rest)
  formVisible.value = true
}
async function changeResult(row: QualityCheck, result: QualityResult): Promise<void> {
  await changeCheckResultApi({ id: row.id, result })
  Message.success('判定已更新')
  await loadData()
}
async function onSubmit(): Promise<void> {
  if (!form.batch.trim()) { Message.warning('请填写批次号'); return }
  if (!form.product.trim()) { Message.warning('请填写产品名称'); return }
  if (form.defects > form.samples) { Message.warning('不良数不能大于抽检数'); return }
  submitting.value = true
  try {
    if (editingId.value) await updateCheckApi({ ...form, id: editingId.value })
    else await createCheckApi(form)
    Message.success(editingId.value ? '已保存' : '已新增')
    formVisible.value = false
    await loadData()
  } finally {
    submitting.value = false
  }
}

onMounted(loadData)
</script>

<style scoped lang="scss">
.qc-page { display: flex; flex-direction: column; gap: 16px; > * { flex-shrink: 0; } }
.qc-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .qc-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .qc-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); }
  .qc-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .qc-hero-actions {
    display: flex; gap: 10px; margin-top: 14px;
    :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
    :deep(.arco-btn:not(.arco-btn-primary)) { border-color: var(--line); background: var(--bg-stage); color: var(--text-dim); }
  }
  .qc-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .qc-stat {
    min-width: 104px; padding: 10px 14px; text-align: center;
    border: 1px solid var(--line); border-radius: 6px; background: var(--bg-stage);
    .qc-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
    .qc-stat-value {
      display: block; margin-top: 6px; font-family: var(--font-num); font-size: 22px; font-weight: 700; color: var(--cyan);
      &.is-good { color: var(--green); }
      &.is-warn { color: var(--amber, var(--orange)); }
    }
  }
}
.qc-section-head {
  display: flex; align-items: center; gap: 12px; padding-bottom: 12px; margin-bottom: 14px;
  border-bottom: 1px solid var(--line);
  .qc-section-title { font-size: 15px; font-weight: 600; color: var(--text); }
  .qc-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .qc-query-tip { margin-left: auto; font-size: 11px; color: var(--text-dim); }
}
.qc-query { padding: 20px 24px 22px; }
.qc-list { padding: 16px 20px; }
.qc-query-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px 20px; }
.qc-field { display: flex; flex-direction: column; gap: 8px; min-width: 0; .qc-field-label { font-size: 12px; color: var(--text-dim); } }
.qc-query-actions { grid-column: 1 / -1; display: flex; gap: 12px; padding-top: 2px; }
.qc-query {
  :deep(.arco-input-wrapper), :deep(.arco-select-view) {
    background: var(--bg-stage) !important; border-color: var(--line) !important; color: var(--text) !important;
    &:hover { border-color: var(--line-strong) !important; }
  }
  :deep(.arco-input), :deep(.arco-select-view-value) { color: var(--text) !important; }
  :deep(.arco-input::placeholder) { color: var(--text-faint) !important; }
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
}
.qc-defect { color: var(--red, var(--orange)); }
.qc-pager { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; font-size: 12px; color: var(--text-dim); }
.qc-detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.qc-detail-grid > div { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 6px; background: var(--bg-stage); span { font-size: 11px; color: var(--text-dim); } b { font-size: 13px; color: var(--text); } }
.qc-detail-result { display: flex; gap: 20px; margin-top: 14px; font-size: 12px; color: var(--text-dim); }
.qc-detail-remark { margin: 10px 0 16px; padding: 10px 12px; border-radius: 6px; background: var(--bg-stage); font-size: 12px; color: var(--text-dim); }
@media (max-width: 1280px) {
  .qc-query-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .qc-hero { flex-direction: column; align-items: stretch; }
}
</style>
