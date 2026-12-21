<template>
  <PageContainer class="tr-page">
    <div class="tr-hero panel">
      <div class="tr-hero-main">
        <div class="tr-hello">QUALITY / TRACEABILITY</div>
        <div class="tr-title">质量追溯</div>
        <div class="tr-desc">按生产批次回溯全工序链与检验记录，快速定位不良工序与责任环节。</div>
        <div class="tr-hero-actions">
          <a-button type="primary" size="small" :loading="loading" @click="onSearch">
            <template #icon><IconSearch /></template>
            追溯查询
          </a-button>
        </div>
      </div>
      <div class="tr-hero-stats">
        <div class="tr-stat"><span class="tr-stat-label">检验工序</span><span class="tr-stat-value">{{ trace?.stages.length ?? 0 }}</span></div>
        <div class="tr-stat"><span class="tr-stat-label">合格</span><span class="tr-stat-value is-good">{{ trace?.summary.passed ?? 0 }}</span></div>
        <div class="tr-stat"><span class="tr-stat-label">不良</span><span class="tr-stat-value is-bad">{{ badCount }}</span></div>
        <div class="tr-stat"><span class="tr-stat-label">合格率</span><span class="tr-stat-value">{{ trace?.summary.passRate ?? 0 }}%</span></div>
      </div>
    </div>

    <div class="tr-query panel">
      <div class="tr-section-head">
        <span class="tr-section-title">批次查询</span>
        <span class="tr-section-en">BATCH QUERY</span>
        <span class="tr-query-tip">按批次回溯全工序链</span>
      </div>
      <div class="tr-query-grid">
        <div class="tr-field">
          <label class="tr-field-label">批次号</label>
          <a-input v-model="batch" allow-clear placeholder="如 BATCH-2026-0001" @press-enter="onSearch" />
        </div>
        <div class="tr-field">
          <label class="tr-field-label">选择批次</label>
          <a-select v-model="selectedBatch" allow-clear placeholder="或从已有批次选择">
            <a-option v-for="b in batchOptions" :key="b" :value="b">{{ b }}</a-option>
          </a-select>
        </div>
        <div class="tr-query-actions">
          <a-button type="primary" @click="onSearch">
            <template #icon><IconSearch /></template>
            追溯查询
          </a-button>
        </div>
      </div>
    </div>

    <template v-if="trace">
      <div class="tr-info panel">
        <div class="tr-info-item"><span>批次号</span><b>{{ trace.batch }}</b></div>
        <div class="tr-info-item"><span>产品名称</span><b>{{ trace.product }}</b></div>
        <div class="tr-info-item"><span>所属产线</span><b>{{ trace.line }}</b></div>
        <div class="tr-info-item"><span>关联工单</span><b>{{ trace.workOrder }}</b></div>
        <div class="tr-info-item"><span>生产日期</span><b>{{ trace.producedAt }}</b></div>
      </div>

      <div class="tr-body">
        <div class="tr-flow panel">
          <div class="tr-section-head">
            <span class="tr-section-title">工序流转</span>
            <span class="tr-section-en">PROCESS FLOW</span>
          </div>
          <div class="tr-timeline">
            <div v-for="(stage, index) in trace.stages" :key="stage.name" class="tr-stage" :class="'is-' + stage.status">
              <div class="tr-stage-node">
                <i class="tr-stage-dot" />
                <span v-if="index < trace.stages.length - 1" class="tr-stage-line" />
              </div>
              <div class="tr-stage-body">
                <div class="tr-stage-head">
                  <b>{{ stage.name }}</b>
                  <a-tag size="small" :color="stageStatusColor(stage.status)">{{ stageStatusText(stage.status) }}</a-tag>
                </div>
                <div class="tr-stage-meta">{{ stage.time || '待流转' }}<span v-if="stage.operator"> · {{ stage.operator }}</span></div>
              </div>
            </div>
          </div>
        </div>

        <div class="tr-checks panel">
          <div class="tr-section-head">
            <span class="tr-section-title">检验记录</span>
            <span class="tr-section-en">CHECK RECORDS</span>
            <span class="tr-checks-count">{{ trace.checks.length }} 条</span>
          </div>
          <div class="tr-check-list">
            <div v-for="c in trace.checks" :key="c.id" class="tr-check">
              <div class="tr-check-row">
                <span class="tr-check-stage">{{ c.stage }}</span>
                <a-tag size="small" :color="resultColor(c.result)">{{ c.result }}</a-tag>
                <span class="tr-check-time">{{ c.createdAt }}</span>
              </div>
              <div class="tr-check-sub">{{ c.inspector }} · 抽检 {{ c.samples }} 件 / 不良 {{ c.defects }} 件<span v-if="c.defectType"> · {{ c.defectType }}</span></div>
            </div>
            <div v-if="!trace.checks.length" class="tr-empty">该批次暂无检验记录</div>
          </div>
        </div>
      </div>
    </template>

    <div v-else class="tr-placeholder panel">
      <IconSafe class="tr-placeholder-icon" />
      <div>输入批次号开始追溯</div>
      <span>可查看该批次从来料到终检的完整工序链与检验结果</span>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { IconSearch, IconSafe } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import { getTraceability, getChecks } from '@/api'
import type { Traceability, QualityResult } from '@/api'

const route = useRoute()
const loading = ref(false)
const batch = ref('')
const selectedBatch = ref('')
const trace = ref<Traceability | null>(null)
const batchOptions = ref<string[]>([])

const badCount = computed(() => (trace.value?.summary.rework ?? 0) + (trace.value?.summary.scrap ?? 0))

function resultColor(result: QualityResult): string {
  return { 合格: 'green', 返工: 'orange', 报废: 'red' }[result]
}
function stageStatusText(status: string): string {
  return { done: '已完成', current: '进行中', pending: '待处理' }[status] ?? status
}
function stageStatusColor(status: string): string {
  return { done: 'green', current: 'arcoblue', pending: 'gray' }[status] ?? 'gray'
}

async function onSearch(): Promise<void> {
  const target = (selectedBatch.value || batch.value).trim()
  if (!target) { Message.warning('请输入或选择批次号'); return }
  loading.value = true
  try {
    trace.value = await getTraceability(target)
    batch.value = target
  } catch (e) {
    trace.value = null
    Message.error(e instanceof Error ? e.message : '追溯失败')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const checks = await getChecks()
  batchOptions.value = [...new Set(checks.map((c) => c.batch))].sort()
  const fromQuery = route.query.batch
  if (typeof fromQuery === 'string' && fromQuery) {
    batch.value = fromQuery
    await onSearch()
  }
})
</script>

<style scoped lang="scss">
.tr-page { display: flex; flex-direction: column; gap: 16px; > * { flex-shrink: 0; } }
.tr-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .tr-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .tr-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); }
  .tr-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .tr-hero-actions { margin-top: 14px; :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; } }
  .tr-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .tr-stat {
    min-width: 104px; padding: 10px 14px; text-align: center;
    border: 1px solid var(--line); border-radius: 6px; background: var(--bg-stage);
    .tr-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
    .tr-stat-value { display: block; margin-top: 6px; font-family: var(--font-num); font-size: 22px; font-weight: 700; color: var(--cyan);
      &.is-good { color: var(--green); }
      &.is-bad { color: var(--red, var(--orange)); }
    }
  }
}
.tr-query { padding: 20px 24px 22px; }
.tr-info, .tr-flow, .tr-checks { padding: 16px 20px; }
.tr-query {
  .tr-query-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 20px; }
  .tr-field { display: flex; flex-direction: column; gap: 8px; min-width: 0; .tr-field-label { font-size: 12px; color: var(--text-dim); } }
  .tr-query-actions { grid-column: 1 / -1; display: flex; gap: 12px; padding-top: 2px; }
  :deep(.arco-input-wrapper), :deep(.arco-select-view) {
    background: var(--bg-stage) !important; border-color: var(--line) !important; color: var(--text) !important;
    &:hover { border-color: var(--line-strong) !important; }
  }
  :deep(.arco-input), :deep(.arco-select-view-value) { color: var(--text) !important; }
  :deep(.arco-input::placeholder) { color: var(--text-faint) !important; }
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
}
.tr-section-head {
  display: flex; align-items: center; gap: 12px; padding-bottom: 12px; margin-bottom: 14px;
  border-bottom: 1px solid var(--line);
  .tr-section-title { font-size: 16px; font-weight: 600; color: var(--text); }
  .tr-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .tr-query-tip, .tr-checks-count { margin-left: auto; font-size: 12px; color: var(--text-dim); }
}
.tr-info { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; }
.tr-info-item { display: flex; flex-direction: column; gap: 6px; span { font-size: 11px; color: var(--text-dim); } b { font-size: 14px; color: var(--text); } }
.tr-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 1fr); gap: 16px; align-items: start; }
.tr-timeline { display: flex; flex-direction: column; }
.tr-stage { display: flex; gap: 14px; min-height: 76px; }
.tr-stage-node { display: flex; flex-direction: column; align-items: center; flex: 0 0 14px; }
.tr-stage-dot { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--line-strong, var(--line)); background: var(--bg-stage); margin-top: 4px; }
.tr-stage-line { flex: 1; width: 2px; background: var(--line); margin: 4px 0; }
.tr-stage.is-done .tr-stage-dot { border-color: var(--green); background: var(--green); }
.tr-stage.is-current .tr-stage-dot { border-color: var(--cyan); box-shadow: 0 0 8px var(--cyan); }
.tr-stage-body { flex: 1; padding-bottom: 14px; }
.tr-stage-head { display: flex; align-items: center; gap: 10px; b { font-size: 14px; color: var(--text); } }
.tr-stage-meta { margin-top: 6px; font-size: 11px; color: var(--text-dim); font-family: var(--font-num); }
.tr-check-list { max-height: 320px; overflow-y: auto; padding-right: 6px; }
.tr-check { padding: 10px 12px; margin-bottom: 8px; border-radius: 6px; background: var(--bg-stage); }
.tr-check-row { display: flex; align-items: center; gap: 10px; .tr-check-stage { font-size: 13px; font-weight: 600; color: var(--text); } .tr-check-time { margin-left: auto; font-size: 11px; font-family: var(--font-num); color: var(--text-faint); } }
.tr-check-sub { margin-top: 6px; font-size: 11px; color: var(--text-dim); }
.tr-empty { padding: 40px 0; text-align: center; font-size: 12px; color: var(--text-faint); }
.tr-placeholder { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 320px; color: var(--text-dim); font-size: 14px; span { font-size: 12px; color: var(--text-faint); } }
.tr-placeholder-icon { font-size: 40px; color: var(--cyan); opacity: 0.6; }
@media (max-width: 1280px) {
  .tr-info { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tr-body { grid-template-columns: minmax(0, 1fr); }
  .tr-hero { flex-direction: column; align-items: stretch; }
}
</style>
