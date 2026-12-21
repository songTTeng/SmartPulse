<template>
  <PageContainer class="eo-page">
    <div class="eo-hero panel">
      <div class="eo-hero-main">
        <div class="eo-hello">ENERGY / OVERVIEW</div>
        <div class="eo-title">能耗总览</div>
        <div class="eo-desc">汇总近 14 天各车间能源读数，跟踪实际能耗与基准差异，异常自动进入告警。</div>
        <div class="eo-hero-actions">
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button size="small" :loading="exporting" @click="onExport">
            <template #icon><IconDownload /></template>
            导出明细
          </a-button>
          <a-button type="primary" size="small" @click="router.push({ name: 'EnergyAnalysis' })">
            进入能耗分析
            <template #icon><IconRight /></template>
          </a-button>
        </div>
      </div>
      <div class="eo-kpis">
        <div v-for="kpi in overview.kpis" :key="kpi.label" class="eo-kpi">
          <span class="eo-kpi-label">{{ kpi.label }}</span>
          <span class="eo-kpi-value" :style="{ color: kpi.direction === 'up' ? 'var(--red)' : 'var(--green)' }">
            {{ typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value }}<em>{{ kpi.unit }}</em>
          </span>
        </div>
      </div>
    </div>

    <div class="eo-charts">
      <div class="eo-trend panel">
        <div class="eo-section-head">
          <span class="eo-section-title">能耗趋势</span>
          <span class="eo-section-en">ENERGY TREND · 14 DAYS</span>
          <span class="eo-trend-hint" :class="trendHint.over ? 'is-over' : 'is-good'">
            较基准 {{ trendHint.text }}
          </span>
        </div>
        <div class="eo-chart-body"><EChart :option="trendOption" /></div>
      </div>
      <div class="eo-share panel">
        <div class="eo-section-head">
          <span class="eo-section-title">能源构成</span>
          <span class="eo-section-en">ENERGY MIX</span>
        </div>
        <div class="eo-chart-body"><EChart :option="shareOption" /></div>
      </div>
    </div>

    <div class="eo-bottom">
      <div class="eo-workshops panel">
        <div class="eo-section-head">
          <span class="eo-section-title">车间能耗排名</span>
          <span class="eo-section-en">WORKSHOP RANKING</span>
        </div>
        <div v-for="(item, index) in sortedWorkshops" :key="item.name" class="eo-rank">
          <span class="eo-rank-index" :class="{ 'is-top': index < 3 }">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="eo-rank-name">{{ item.name }}</span>
          <div class="eo-rank-track"><div :style="{ width: rankWidth(item.value) }" /></div>
          <span class="eo-rank-value">{{ item.value.toLocaleString() }} <em>kWh</em></span>
          <span class="eo-rank-rate" :class="item.value > item.baseline ? 'is-over' : 'is-good'">
            {{ diffRate(item.value, item.baseline) }}
          </span>
        </div>
      </div>
      <div class="eo-alerts panel">
        <div class="eo-section-head">
          <span class="eo-section-title">能耗告警</span>
          <span class="eo-section-en">ALERTS</span>
          <span class="eo-alert-count">{{ overview.alerts.filter((a) => a.level === 'warn').length }} 条待处理</span>
        </div>
        <div class="eo-alert-list">
          <div v-for="(alert, index) in overview.alerts" :key="index" class="eo-alert" :class="alert.level">
            <div class="eo-alert-head">
              <span class="eo-alert-text"><i class="eo-alert-dot" />{{ alert.text }}</span>
            </div>
            <div class="eo-alert-foot">
              <span class="eo-alert-date">{{ alert.date }}</span>
            </div>
          </div>
          <div v-if="!overview.alerts.length" class="eo-alert-empty">当前无能耗告警</div>
        </div>
      </div>
    </div>

    <EnergyFlowPanel :flow="overview.flow" hint="近 14 天 · 能源类型 → 消耗车间" />
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { IconRefresh, IconDownload, IconRight } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import EChart from '@/components/EChart.vue'
import EnergyFlowPanel from '@/components/EnergyFlowPanel.vue'
import { getEnergyOverview, exportEnergy } from '@/api'
import { buildEnergyTrendOption, buildEnergyOption } from '@/utils/chartOptions'
import type { EnergyOverview } from '@/api/types'

const router = useRouter()
const loading = ref(false)
const exporting = ref(false)
const overview = ref<EnergyOverview>({
  kpis: [], trendLabels: [], trendActual: [], trendBaseline: [],
  types: [], workshops: [], efficiency: 0, carbon: 0, alerts: [],
  flow: { sources: [], workshops: [], links: [], total: 0 },
})

async function loadData(): Promise<void> {
  loading.value = true
  try {
    overview.value = await getEnergyOverview()
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => { void loadData() })

const trendOption = computed(() => buildEnergyTrendOption(
  overview.value.trendLabels, overview.value.trendActual, overview.value.trendBaseline,
))
const shareOption = computed(() => buildEnergyOption(overview.value.types))

const sortedWorkshops = computed(() =>
  [...overview.value.workshops].sort((a, b) => b.value - a.value),
)
const maxWorkshop = computed(() => Math.max(1, ...sortedWorkshops.value.map((item) => item.value)))

// 末日实际与基准的偏离，作为趋势图的一句话结论
const trendHint = computed(() => {
  const labels = overview.value.trendLabels
  const last = labels.length - 1
  const actual = overview.value.trendActual[last] ?? 0
  const baseline = overview.value.trendBaseline[last] ?? 0
  const rate = baseline ? ((actual - baseline) / baseline) * 100 : 0
  return { over: rate > 0, text: `${rate >= 0 ? '+' : ''}${rate.toFixed(1)}%` }
})

function rankWidth(value: number): string {
  return `${Math.round((value / maxWorkshop.value) * 100)}%`
}
function diffRate(value: number, baseline: number): string {
  if (!baseline) return '0%'
  const rate = ((value - baseline) / baseline) * 100
  return `${rate >= 0 ? '+' : ''}${rate.toFixed(1)}%`
}

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const filename = await exportEnergy()
    Message.success(`已导出：${filename}`)
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped lang="scss">
.eo-page { display: flex; flex-direction: column; gap: 16px; > .panel { flex: 0 0 auto; } }

.eo-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .eo-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .eo-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); letter-spacing: 1px; }
  .eo-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .eo-hero-actions {
    display: flex; gap: 10px; margin-top: 14px;
    :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
    :deep(.arco-btn:not(.arco-btn-primary)) { border-color: var(--line); background: var(--bg-stage); color: var(--text-dim); }
  }
  .eo-kpis { display: flex; gap: 10px; flex-shrink: 0; }
  // 统计卡：标签在上、数字在下、居中，数字按方向着色
  .eo-kpi {
    min-width: 104px; padding: 10px 14px; border: 1px solid var(--line);
    border-radius: 6px; background: var(--bg-stage); text-align: center;
  }
  .eo-kpi-label { display: block; font-size: 12px; color: var(--text-dim); }
  .eo-kpi-value {
    display: block; margin-top: 4px; font-family: var(--font-num); font-size: 22px; font-weight: 700;
    em { margin-left: 3px; font-size: 11px; font-style: normal; font-weight: 400; opacity: 0.75; }
  }
}

.eo-section-head {
  display: flex; align-items: center; gap: 12px; padding-bottom: 12px;
  margin-bottom: 12px; border-bottom: 1px solid var(--line);
  .eo-section-title { font-size: 15px; font-weight: 600; color: var(--text); }
  .eo-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
}

// 上下两行共用同一套栅格，保证左侧趋势图与排名的右边界对齐
.eo-charts, .eo-bottom {
  display: grid; grid-template-columns: minmax(0, 2fr) minmax(320px, 1fr);
  gap: 16px; align-items: stretch;
}
.eo-trend, .eo-share, .eo-workshops, .eo-alerts { padding: 18px 22px; }
.eo-chart-body { height: 300px; }

.eo-trend-hint {
  margin-left: auto; padding: 4px 10px; border-radius: 20px;
  font-family: var(--font-num); font-size: 12px; font-weight: 600;
  &.is-over { color: var(--red); background: rgba(255, 84, 112, 0.1); }
  &.is-good { color: var(--green); background: rgba(54, 224, 168, 0.1); }
}

.eo-rank {
  display: grid; grid-template-columns: 30px 84px minmax(60px, 1fr) 118px 62px;
  align-items: center; gap: 12px; padding: 11px 6px;
  border-radius: 6px; border-bottom: 1px solid var(--line);
  &:last-child { border-bottom: 0; }
  &:hover { background: var(--bg-stage); }
  .eo-rank-index {
    display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px;
    border-radius: 6px; font-family: var(--font-num); font-size: 12px; color: var(--text-faint);
    background: var(--bg-stage);
    // 浅色主题 --cyan 为深青、深色主题为亮青，用描边+同色字避免底色与字色撞色
    &.is-top { color: var(--cyan); border: 1px solid var(--cyan); background: transparent; font-weight: 700; }
  }
  .eo-rank-name { font-size: 13px; color: var(--text); }
  .eo-rank-track {
    height: 8px; border-radius: 4px; background: var(--bg-glow); overflow: hidden;
    div {
      position: relative; height: 100%; border-radius: 4px;
      background: linear-gradient(90deg, #0e7490, var(--cyan));
      box-shadow: 0 0 8px color-mix(in srgb, var(--cyan) 25%, transparent);
    }
  }
  .eo-rank-value { font-family: var(--font-num); font-size: 13px; color: var(--text); text-align: right; em { font-size: 10px; font-style: normal; color: var(--text-faint); } }
  .eo-rank-rate {
    justify-self: end; padding: 3px 7px; border-radius: 4px;
    font-family: var(--font-num); font-size: 11px;
    &.is-good { color: var(--green); background: rgba(54, 224, 168, 0.1); }
    &.is-over { color: var(--red); background: rgba(255, 84, 112, 0.1); }
  }
}

.eo-alert-count { margin-left: auto; font-size: 11px; color: var(--amber); }
// 限高对齐左侧排名列表：每行约 60px * 5，超出滚动查看
.eo-alert-list {
  max-height: 300px; overflow-y: auto; padding-right: 6px;
  scrollbar-width: thin; scrollbar-color: var(--line-strong) transparent;
  &::-webkit-scrollbar { width: 6px; }
  &::-webkit-scrollbar-thumb { border-radius: 3px; background: var(--line-strong); }
  &::-webkit-scrollbar-track { background: transparent; }
}
.eo-alert {
  padding: 8px 12px; margin-bottom: 6px; border: 1px solid var(--line); border-left: 3px solid var(--amber);
  border-radius: 5px; background: var(--bg-stage);
  &.info { border-left-color: var(--cyan); }
  .eo-alert-head {
    display: flex; align-items: center; font-size: 12px; line-height: 1.4; color: var(--text);
    .eo-alert-text { display: inline-flex; align-items: center; gap: 7px; }
    .eo-alert-dot { flex: 0 0 auto; width: 6px; height: 6px; border-radius: 50%; background: var(--amber); box-shadow: 0 0 6px var(--amber); }
  }
  &.info .eo-alert-dot { background: var(--cyan); box-shadow: 0 0 6px var(--cyan); }
  .eo-alert-foot { margin-top: 4px; }
  .eo-alert-date { font-family: var(--font-num); font-size: 10px; color: var(--text-faint); }
}
.eo-alert-empty { padding: 40px 0; text-align: center; font-size: 12px; color: var(--text-faint); }

@media (max-width: 1280px) {
  .eo-charts, .eo-bottom { grid-template-columns: minmax(0, 1fr); }
}
</style>
