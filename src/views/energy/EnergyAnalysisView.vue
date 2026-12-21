<template>
  <PageContainer class="ea-page">
    <div class="ea-hero panel">
      <div class="ea-hero-main">
        <div class="ea-hello">ENERGY / ANALYSIS</div>
        <div class="ea-title">能耗分析</div>
        <div class="ea-desc">按日期、车间与能源类型拆解能耗，对照基准识别异常与节能空间。</div>
        <div class="ea-hero-actions">
          <a-button size="small" :loading="loading" @click="loadData()">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button size="small" :loading="exporting" @click="onExport">
            <template #icon><IconDownload /></template>
            导出明细
          </a-button>
        </div>
      </div>
      <div class="ea-kpis">
        <div v-for="kpi in summaryCards" :key="kpi.label" class="ea-kpi">
          <span class="ea-kpi-label">{{ kpi.label }}</span>
          <span class="ea-kpi-value" :style="{ color: kpi.color }">{{ kpi.value }}<em>{{ kpi.unit }}</em></span>
        </div>
      </div>
    </div>

    <div class="ea-query panel">
      <div class="ea-section-head">
        <span class="ea-section-title">分析条件</span>
        <span class="ea-section-en">ANALYSIS FILTER</span>
        <span class="ea-query-tip">数据区间 {{ analysis.labels.length ? `${analysis.labels[0]} ~ ${analysis.labels[analysis.labels.length - 1]}` : '-' }}</span>
      </div>
      <div class="ea-query-grid">
        <div class="ea-field">
          <label class="ea-field-label">统计日期</label>
          <a-range-picker v-model="query.dates" allow-clear style="width: 100%" />
        </div>
        <div class="ea-field">
          <label class="ea-field-label">所属车间</label>
          <a-select v-model="query.workshop" allow-clear placeholder="全部车间">
            <a-option v-for="w in workshops" :key="w" :value="w">{{ w }}</a-option>
          </a-select>
        </div>
        <div class="ea-field">
          <label class="ea-field-label">能源类型</label>
          <a-select v-model="query.type" allow-clear placeholder="全部能源类型">
            <a-option v-for="t in types" :key="t" :value="t">{{ t }}</a-option>
          </a-select>
        </div>
        <div class="ea-query-actions">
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

    <div class="ea-charts">
      <div class="ea-trend panel">
        <div class="ea-section-head">
          <span class="ea-section-title">实际 / 基准趋势</span>
          <span class="ea-section-en">TREND COMPARE</span>
        </div>
        <div class="ea-chart-body"><EChart :option="trendOption" /></div>
      </div>
      <div class="ea-share panel">
        <div class="ea-section-head">
          <span class="ea-section-title">能源类型占比</span>
          <span class="ea-section-en">TYPE SHARE</span>
        </div>
        <div class="ea-chart-body"><EChart :option="shareOption" /></div>
      </div>
    </div>

    <div class="ea-bottom">
      <div class="ea-compare panel">
        <div class="ea-section-head">
          <span class="ea-section-title">车间能耗对比</span>
          <span class="ea-section-en">WORKSHOP COMPARE</span>
        </div>
        <div class="ea-chart-body"><EChart :option="compareOption" /></div>
      </div>
      <div class="ea-anomalies panel">
        <div class="ea-section-head">
          <span class="ea-section-title">异常读数</span>
          <span class="ea-section-en">ANOMALIES</span>
          <span class="ea-anomaly-count">{{ analysis.anomalies.length }} 条</span>
        </div>
        <div class="ea-anomaly-list">
          <div v-for="(item, index) in analysis.anomalies" :key="index" class="ea-anomaly">
            <div class="ea-anomaly-head">
              <span class="ea-anomaly-name"><i />{{ item.workshop }}</span>
              <em>+{{ item.deviation }}%</em>
            </div>
            <div class="ea-anomaly-foot">
              <span class="ea-anomaly-text">{{ item.text }}</span>
              <span class="ea-anomaly-date">{{ item.date }}</span>
            </div>
          </div>
          <div v-if="!analysis.anomalies.length" class="ea-empty">当前区间未发现异常读数</div>
        </div>
      </div>
    </div>

    <EnergyDeviationPanel :rows="analysis.deviation" />
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Message } from '@arco-design/web-vue'
import { IconRefresh, IconDownload, IconSearch } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import EChart from '@/components/EChart.vue'
import EnergyDeviationPanel from '@/components/EnergyDeviationPanel.vue'
import { getEnergyAnalysis, exportEnergy } from '@/api'
import { buildEnergyTrendOption, buildEnergyOption, buildEnergyCompareOption } from '@/utils/chartOptions'
import type { EnergyAnalysis, EnergyQuery } from '@/api/types'

const workshops = ['冲压车间', '焊装车间', '涂装车间', '总装车间', '机加车间', '包装车间']
const types = ['电力', '天然气', '压缩空气', '蒸汽']
const loading = ref(false)
const exporting = ref(false)
const analysis = ref<EnergyAnalysis>({
  labels: [], actual: [], baseline: [], total: 0, saved: 0,
  peak: { label: '', value: 0 }, workshopCompare: [], typeShare: [], anomalies: [], deviation: [],
})

const query = reactive({
  dates: [] as (string | number)[],
  workshop: '',
  type: '',
})

function toParams(): EnergyQuery {
  return {
    startDate: query.dates[0] ? String(query.dates[0]).slice(0, 10) : undefined,
    endDate: query.dates[1] ? String(query.dates[1]).slice(0, 10) : undefined,
    workshop: query.workshop,
    type: query.type,
  }
}

async function loadData(): Promise<void> {
  loading.value = true
  try {
    analysis.value = await getEnergyAnalysis(toParams())
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => { void loadData() })

function onSearch(): void { void loadData() }
function onReset(): void {
  query.dates = []
  query.workshop = ''
  query.type = ''
  void loadData()
}

const summaryCards = computed(() => [
  { label: '区间总能耗', value: analysis.value.total.toLocaleString(), unit: 'kWh', color: 'var(--cyan)' },
  { label: '相对基准节约', value: analysis.value.saved.toLocaleString(), unit: 'kWh', color: analysis.value.saved >= 0 ? 'var(--green)' : 'var(--red)' },
  { label: '峰值日能耗', value: analysis.value.peak.value.toLocaleString(), unit: 'kWh', color: 'var(--amber)' },
  { label: '异常读数', value: analysis.value.anomalies.length, unit: '条', color: 'var(--red)' },
])

const trendOption = computed(() => buildEnergyTrendOption(
  analysis.value.labels, analysis.value.actual, analysis.value.baseline,
))
const shareOption = computed(() => buildEnergyOption(analysis.value.typeShare))
const compareOption = computed(() => {
  const rows = analysis.value.workshopCompare
  return buildEnergyCompareOption(
    rows.map((r) => r.name), rows.map((r) => r.actual), rows.map((r) => r.baseline),
  )
})

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const filename = await exportEnergy(toParams())
    Message.success(`已导出：${filename}`)
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped lang="scss">
.ea-page { display: flex; flex-direction: column; gap: 16px; > .panel { flex: 0 0 auto; } }

.ea-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .ea-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .ea-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); letter-spacing: 1px; }
  .ea-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .ea-hero-actions { display: flex; gap: 10px; margin-top: 14px; :deep(.arco-btn) { border-color: var(--line); background: var(--bg-stage); color: var(--text-dim); } }
  .ea-kpis { display: flex; gap: 10px; flex-shrink: 0; }
  // 统计卡：标签在上、数字在下、居中，样式与运行监控页统一
  .ea-kpi {
    min-width: 104px; padding: 10px 14px; border: 1px solid var(--line);
    border-radius: 6px; background: var(--bg-stage); text-align: center;
  }
  .ea-kpi-label { display: block; font-size: 12px; color: var(--text-dim); }
  .ea-kpi-value {
    display: block; margin-top: 4px; font-family: var(--font-num); font-size: 22px; font-weight: 700;
    em { margin-left: 3px; font-size: 11px; font-style: normal; font-weight: 400; opacity: 0.75; }
  }
}

.ea-section-head {
  display: flex; align-items: center; gap: 12px; padding-bottom: 12px;
  margin-bottom: 10px; border-bottom: 1px solid var(--line);
  .ea-section-title { font-size: 15px; font-weight: 600; color: var(--text); }
  .ea-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .ea-query-tip { margin-left: auto; font-size: 12px; color: var(--text-dim); }
}

.ea-query {
  padding: 20px 24px 22px;
  .ea-query-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 20px; }
  .ea-field { display: flex; flex-direction: column; gap: 8px; min-width: 0; .ea-field-label { font-size: 12px; color: var(--text-dim); } }
  .ea-query-actions { grid-column: 1 / -1; display: flex; gap: 12px; padding-top: 2px; }
  :deep(.arco-select-view), :deep(.arco-picker) {
    background: var(--bg-stage) !important; border-color: var(--line) !important; color: var(--text) !important;
    &:hover { border-color: var(--line-strong) !important; }
  }
  :deep(.arco-select-view-value) { color: var(--text) !important; }
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
}

// 上下两行共用同一套栅格，保证左右两列边界对齐
.ea-charts, .ea-bottom {
  display: grid; grid-template-columns: minmax(0, 2fr) minmax(320px, 1fr);
  gap: 16px; align-items: stretch;
}
.ea-trend, .ea-share, .ea-compare, .ea-anomalies { padding: 18px 22px; }
.ea-chart-body { height: 300px; }

.ea-anomaly-count { margin-left: auto; font-size: 11px; color: var(--red); }
// 限高对齐左侧 300px 图表区：每行约 60px * 5，超出滚动查看
.ea-anomaly-list {
  max-height: 300px; overflow-y: auto; padding-right: 6px;
  scrollbar-width: thin; scrollbar-color: var(--line-strong) transparent;
  &::-webkit-scrollbar { width: 6px; }
  &::-webkit-scrollbar-thumb { border-radius: 3px; background: var(--line-strong); }
  &::-webkit-scrollbar-track { background: transparent; }
}
.ea-anomaly {
  padding: 8px 12px; margin-bottom: 6px; border: 1px solid var(--line); border-left: 3px solid var(--red);
  border-radius: 5px; background: var(--bg-stage);
  .ea-anomaly-head {
    display: flex; justify-content: space-between; align-items: center; font-size: 12px; line-height: 1.4; color: var(--text);
    .ea-anomaly-name { display: inline-flex; align-items: center; gap: 7px; font-weight: 600; i { width: 6px; height: 6px; border-radius: 50%; background: var(--red); box-shadow: 0 0 6px var(--red); } }
    em { font-style: normal; padding: 2px 6px; border-radius: 4px; font-family: var(--font-num); font-size: 10px; color: var(--red); background: rgba(225, 29, 72, 0.1); }
  }
  .ea-anomaly-foot {
    display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 4px;
    .ea-anomaly-text { font-size: 11px; line-height: 1.4; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ea-anomaly-date { flex-shrink: 0; font-family: var(--font-num); font-size: 10px; color: var(--text-faint); }
  }
}
.ea-empty { padding: 40px 0; text-align: center; font-size: 12px; color: var(--text-faint); }

@media (max-width: 1280px) {
  .ea-charts, .ea-bottom { grid-template-columns: minmax(0, 1fr); }
}
</style>
