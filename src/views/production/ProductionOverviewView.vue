<template>
  <PageContainer class="po-page">
    <!-- ① 页面头部：横向 hero + 右侧紧凑状态卡，与运行监控基准一致 -->
    <div class="po-hero panel">
      <div class="po-hero-main">
        <div class="po-hello">PRODUCTION / LINE OVERVIEW</div>
        <div class="po-title">产线总览</div>
        <div class="po-desc">实时掌握各产线运行节拍、产能达成与工序质量，异常事件秒级推送。</div>
        <div class="po-live"><i /> 实时更新中</div>
      </div>
      <div class="po-hero-stats">
        <div class="po-stat is-date">
          <span class="po-stat-label">日期</span>
          <span class="po-stat-value">{{ today }}<small>{{ weekday }}</small></span>
        </div>
        <div class="po-stat">
          <span class="po-stat-label">当前时间</span>
          <span class="po-stat-value">{{ clock }}</span>
        </div>
        <div class="po-stat">
          <span class="po-stat-label">运行中</span>
          <span class="po-stat-value is-good">{{ runningCount }}<small>/ {{ lines.length }} 条</small></span>
        </div>
        <div class="po-stat">
          <span class="po-stat-label">异常产线</span>
          <span class="po-stat-value" :class="alarmCount ? 'is-alarm' : 'is-good'">
            {{ alarmCount }}<small>条</small>
          </span>
        </div>
      </div>
    </div>

    <!-- ② 核心 KPI：数字滚动 + 迷你走势 -->
    <div class="po-kpis">
      <div v-for="kpi in kpiViews" :key="kpi.label" class="po-kpi panel">
        <div class="po-kpi-head">
          <span class="po-kpi-label">{{ kpi.label }}</span>
          <span class="po-kpi-icon" :style="{ color: kpi.color, borderColor: kpi.color }">
            <component :is="kpi.icon" />
          </span>
        </div>
        <div class="po-kpi-value" :style="{ color: kpi.color }">
          {{ kpi.display }}<small>{{ kpi.unit }}</small>
        </div>
        <div class="po-kpi-foot">
          <span class="po-kpi-trend" :class="kpi.up ? 'is-up' : 'is-down'">
            {{ kpi.up ? '▲' : '▼' }} {{ kpi.delta }}%
          </span>
          <svg class="po-kpi-spark" viewBox="0 0 90 30" preserveAspectRatio="none">
            <polyline :points="kpi.points" fill="none" :style="{ stroke: kpi.color }" stroke-width="1.6" opacity="0.85" />
          </svg>
        </div>
      </div>
    </div>

    <!-- ③ 产线状态总览：6 条产线实时卡片 -->
    <div class="po-section panel">
      <div class="po-section-head">
        <span class="po-section-title">产线运行状态</span>
        <span class="po-section-en">LINE STATUS · LIVE</span>
        <span class="po-legend">
          <i class="dot-run" />运行 <i class="dot-idle" />待机 <i class="dot-alarm" />异常
        </span>
      </div>
      <div class="po-lines">
        <div v-for="line in lines" :key="line.name" class="po-line" :class="'is-' + line.state">
          <div class="po-line-top">
            <span class="po-line-name">{{ line.name }}</span>
            <span class="po-line-badge">{{ stateText(line.state) }}</span>
          </div>
          <div class="po-line-order">{{ line.order }}</div>
          <div class="po-line-metrics">
            <span>节拍 <b>{{ line.takt }}s</b></span>
            <span>产量 <b>{{ line.output }}</b></span>
          </div>
          <div class="po-line-progress">
            <div class="po-line-progress-fill" :style="{ width: line.progress + '%' }" />
          </div>
          <div class="po-line-bottom">
            <span>达成 {{ Math.round(line.progress) }}%</span>
            <span>OEE {{ line.oee.toFixed(1) }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ④ 产能趋势 + ⑤ 产线负荷对比 -->
    <div class="po-grid">
      <div class="po-section panel po-trend">
        <div class="po-section-head">
          <span class="po-section-title">产能趋势</span>
          <span class="po-section-en">OUTPUT TREND · 12H</span>
          <span class="po-trend-now">当前 <b>{{ throughput }}</b> 件/h</span>
        </div>
        <div class="po-chart"><EChart :option="trendOption" /></div>
      </div>
      <div class="po-section panel po-load">
        <div class="po-section-head">
          <span class="po-section-title">产线负荷对比</span>
          <span class="po-section-en">LINE LOAD</span>
        </div>
        <div class="po-chart"><EChart :option="loadOption" /></div>
      </div>
    </div>

    <!-- ⑥ 实时事件流 + ⑦ 工序良品漏斗 -->
    <div class="po-grid">
      <div class="po-section panel po-events">
        <div class="po-section-head">
          <span class="po-section-title">实时事件流</span>
          <span class="po-section-en">EVENT STREAM</span>
          <span class="po-events-count">{{ events.length }} 条</span>
        </div>
        <div class="po-event-list">
          <transition-group name="event">
            <div v-for="ev in events" :key="ev.id" class="po-event" :class="'ev-' + ev.level">
              <span class="po-event-time">{{ ev.time }}</span>
              <span class="po-event-dot" />
              <span class="po-event-text"><b>{{ ev.line }}</b> {{ ev.text }}</span>
              <span class="po-event-tag">{{ levelText(ev.level) }}</span>
            </div>
          </transition-group>
        </div>
      </div>
      <div class="po-section panel po-funnel">
        <div class="po-section-head">
          <span class="po-section-title">工序良品漏斗</span>
          <span class="po-section-en">YIELD FUNNEL</span>
          <span class="po-funnel-rate">综合直通率 <b>{{ fpyRate }}%</b></span>
        </div>
        <div class="po-chart"><EChart :option="funnelOption" /></div>
      </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, markRaw, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Component } from 'vue'
import type { EChartsOption } from 'echarts'
import {
  IconApps, IconHeart, IconSettings, IconBarChart,
} from '@arco-design/web-vue/es/icon'
import EChart from '@/components/EChart.vue'
import PageContainer from '@/components/PageContainer.vue'
import { isSceneLight } from '@/composables/useAppBackground'
import { getProductionOverview } from '@/api'
import type { ProductionOverview as ProductionOverviewData } from '@/api/types'

// ============ 类型定义 ============
type LineState = 'run' | 'idle' | 'alarm'
type EventLevel = 'info' | 'warn' | 'done'

interface Kpi {
  label: string
  unit: string
  color: string
  target: number
  decimals: number
  up: boolean
  delta: string
  ratio: number
  icon: Component
}

interface Line {
  name: string
  order: string
  state: LineState
  takt: number
  output: number
  progress: number
  oee: number
}

interface PEvent {
  id: number
  time: string
  line: string
  text: string
  level: EventLevel
}

// ============ KPI 数据 ============
const kpis: Kpi[] = [
  // KPI 色走全局主题变量，与图表/主色板保持一致（SVG 折线用 style.stroke 才能解析变量）
  { label: '今日产量', unit: ' 件', color: 'var(--cyan)', target: 12846, decimals: 0, up: true, delta: '8.2', ratio: 0.012, icon: markRaw(IconApps) },
  { label: '一次良品率', unit: '%', color: 'var(--green)', target: 98.6, decimals: 1, up: true, delta: '0.4', ratio: 0.004, icon: markRaw(IconHeart) },
  { label: '设备综合效率', unit: '%', color: 'var(--blue)', target: 92.4, decimals: 1, up: true, delta: '1.6', ratio: 0.004, icon: markRaw(IconSettings) },
  { label: '在制工单', unit: ' 单', color: 'var(--amber)', target: 36, decimals: 0, up: false, delta: '2.1', ratio: 0.06, icon: markRaw(IconBarChart) },
]
// 接口返回的 KPI 目标值；首屏骨架值与 kpis.target 一致，接口返回后整体替换
const kpiTargets = ref<number[]>(kpis.map((k) => k.target))
const animValues = ref<number[]>([0, 0, 0, 0])
const sparks = ref<number[][]>([
  [12, 16, 14, 20, 18, 24, 22, 28],
  [18, 17, 20, 19, 22, 21, 24, 25],
  [14, 18, 16, 19, 17, 21, 20, 23],
  [22, 20, 24, 21, 19, 17, 18, 15],
])

function sparkPoints(i: number): string {
  return sparks.value[i]
    .map((v, idx) => `${(idx / (sparks.value[i].length - 1)) * 90},${30 - (v / 30) * 26}`)
    .join(' ')
}

const kpiViews = computed(() =>
  kpis.map((kpi, i) => ({
    ...kpi,
    display: animValues.value[i].toLocaleString('zh-CN', {
      minimumFractionDigits: kpi.decimals,
      maximumFractionDigits: kpi.decimals,
    }),
    points: sparkPoints(i),
  })),
)

// ============ 产线数据 ============
const lines = ref<Line[]>([
  { name: '总装一线', order: 'WO-2408-013', state: 'run', takt: 42, output: 2180, progress: 86, oee: 94.2 },
  { name: '总装二线', order: 'WO-2408-014', state: 'run', takt: 45, output: 1960, progress: 74, oee: 91.8 },
  { name: '焊装线', order: 'WO-2408-009', state: 'alarm', takt: 38, output: 1520, progress: 62, oee: 83.5 },
  { name: '涂装线', order: 'WO-2408-011', state: 'run', takt: 55, output: 1740, progress: 78, oee: 89.6 },
  { name: '冲压线', order: 'WO-2408-007', state: 'idle', takt: 30, output: 980, progress: 45, oee: 76.2 },
  { name: '包装线', order: 'WO-2408-016', state: 'run', takt: 36, output: 2320, progress: 92, oee: 95.1 },
])

function stateText(state: LineState): string {
  return { run: '运行中', idle: '待机', alarm: '异常' }[state]
}

// ============ 实时事件流 ============
let eventId = 0
function clockLabel(): string {
  return new Date().toTimeString().slice(0, 8)
}
// 首屏骨架事件；后续由接口返回的事件流整体替换
const events = ref<PEvent[]>([
  { id: ++eventId, time: clockLabel(), line: '焊装线', text: '工位传感器信号异常，请检查', level: 'warn' },
  { id: ++eventId, time: clockLabel(), line: '总装一线', text: '完成批次质检，全部合格', level: 'done' },
  { id: ++eventId, time: clockLabel(), line: '涂装线', text: '物料补给到位，继续生产', level: 'info' },
  { id: ++eventId, time: clockLabel(), line: '包装线', text: '工单投产，节拍稳定', level: 'done' },
  { id: ++eventId, time: clockLabel(), line: '冲压线', text: '产线进入待机，等待排程', level: 'info' },
])

function levelText(level: EventLevel): string {
  return { info: '信息', warn: '告警', done: '完成' }[level]
}

// ============ 图表数据 ============
const throughput = ref(1842)
const trendLabels = ref<string[]>([])
const trendActual = ref<number[]>([])
const trendTarget = ref<number[]>([])
for (let i = 11; i >= 0; i--) {
  const d = new Date(Date.now() - i * 3600 * 1000)
  trendLabels.value.push(`${String(d.getHours()).padStart(2, '0')}:00`)
  trendActual.value.push(1500 + Math.round(Math.random() * 600))
  trendTarget.value.push(1800 + Math.round(Math.random() * 120))
}

const funnelStages = ref([
  { name: '上料', value: 12846 },
  { name: '冲压', value: 12580 },
  { name: '焊装', value: 12240 },
  { name: '涂装', value: 12010 },
  { name: '总装', value: 11860 },
  { name: '成品', value: 11680 },
])
const fpyRate = computed(() => ((funnelStages.value[5].value / funnelStages.value[0].value) * 100).toFixed(1))

// ============ 图表配置（随主题切换配色） ============
const trendOption = computed<EChartsOption>(() => {
  const light = isSceneLight.value
  const axisColor = light ? '#52697f' : '#5f88a8'
  const splitColor = light ? 'rgba(30,74,110,.12)' : 'rgba(72,150,200,.12)'
  const lineColor = light ? '#0e7490' : '#2ce3ff'
  return {
    animationDuration: 400,
    grid: { left: 44, right: 16, top: 30, bottom: 28 },
    legend: {
      right: 8,
      top: 0,
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: axisColor, fontSize: 10 },
      data: ['实际产量', '计划目标'],
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: light ? 'rgba(255,255,255,.96)' : 'rgba(6,22,40,.94)',
      borderColor: light ? 'rgba(14,116,144,.3)' : 'rgba(44,227,255,.35)',
      textStyle: { color: light ? '#16283a' : '#d9ecff', fontSize: 11 },
    },
    xAxis: {
      type: 'category',
      data: trendLabels.value,
      boundaryGap: false,
      axisLine: { lineStyle: { color: splitColor } },
      axisTick: { show: false },
      axisLabel: { color: axisColor, fontSize: 9 },
    },
    yAxis: {
      type: 'value',
      min: 1000,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: splitColor } },
      axisLabel: { color: axisColor, fontSize: 9 },
    },
    series: [
      {
        name: '实际产量',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: trendActual.value,
        lineStyle: { width: 2, color: lineColor, shadowColor: light ? 'rgba(14,116,144,.25)' : 'rgba(44,227,255,.6)', shadowBlur: 8 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: light ? 'rgba(14,116,144,.22)' : 'rgba(44,227,255,.35)' },
              { offset: 1, color: light ? 'rgba(14,116,144,0)' : 'rgba(44,227,255,0)' },
            ],
          },
        },
      },
      {
        name: '计划目标',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: trendTarget.value,
        lineStyle: { width: 1.5, type: 'dashed', color: light ? '#b45309' : '#ffb547' },
      },
    ],
  }
})

const loadOption = computed<EChartsOption>(() => {
  const light = isSceneLight.value
  const axisColor = light ? '#52697f' : '#8fb0cc'
  const splitColor = light ? 'rgba(30,74,110,.12)' : 'rgba(72,150,200,.12)'
  return {
    animationDuration: 400,
    grid: { left: 62, right: 30, top: 10, bottom: 20 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: light ? 'rgba(255,255,255,.96)' : 'rgba(6,22,40,.94)',
      borderColor: light ? 'rgba(14,116,144,.3)' : 'rgba(44,227,255,.35)',
      textStyle: { color: light ? '#16283a' : '#d9ecff', fontSize: 11 },
      valueFormatter: (v) => `${v}%`,
    },
    xAxis: {
      type: 'value',
      max: 100,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: splitColor } },
      axisLabel: { color: axisColor, fontSize: 9, formatter: '{value}%' },
    },
    yAxis: {
      type: 'category',
      data: [...lines.value].map((l) => l.name).reverse(),
      axisLine: { lineStyle: { color: splitColor } },
      axisTick: { show: false },
      axisLabel: { color: axisColor, fontSize: 10 },
    },
    series: [
      {
        type: 'bar',
        data: [...lines.value].reverse().map((l) => ({
          value: Math.round(l.oee),
          itemStyle: {
            borderRadius: [0, 4, 4, 0],
            color: {
              type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
              colorStops: light
                ? [{ offset: 0, color: '#0e7490' }, { offset: 1, color: '#3b9fb8' }]
                : [{ offset: 0, color: '#1466c8' }, { offset: 1, color: '#2ce3ff' }],
            },
          },
        })),
        barWidth: 10,
        label: { show: true, position: 'right', color: axisColor, fontSize: 9, formatter: '{c}%' },
      },
    ],
  }
})

const funnelOption = computed<EChartsOption>(() => {
  const light = isSceneLight.value
  return {
    animationDuration: 400,
    tooltip: {
      trigger: 'item',
      backgroundColor: light ? 'rgba(255,255,255,.96)' : 'rgba(6,22,40,.94)',
      borderColor: light ? 'rgba(14,116,144,.3)' : 'rgba(44,227,255,.35)',
      textStyle: { color: light ? '#16283a' : '#d9ecff', fontSize: 11 },
      formatter: '{b}: {c} 件',
    },
    series: [
      {
        type: 'funnel',
        left: '8%',
        top: 6,
        bottom: 6,
        width: '80%',
        min: 0,
        max: funnelStages.value[0].value,
        minSize: '18%',
        maxSize: '100%',
        sort: 'descending',
        gap: 2,
        label: {
          show: true,
          position: 'inside',
          color: '#fff',
          fontSize: 10,
          formatter: (p: unknown) => {
            const item = p as { name?: string; value?: unknown }
            const v = typeof item.value === 'number' ? item.value.toLocaleString() : ''
            return `${item.name ?? ''} ${v}`
          },
        },
        labelLine: { show: false },
        itemStyle: { borderColor: light ? '#fff' : '#06182c', borderWidth: 1 },
        data: funnelStages.value.map((s, i) => ({
          name: s.name,
          value: s.value,
          itemStyle: {
            // 浅色档用同族青蓝色阶，深色档保留霓虹色板
            color: (light
              ? ['#0e7490', '#117e9c', '#1689a6', '#1f96b0', '#2fa6ba', '#0d9488']
              : ['#2ce3ff', '#3d7dff', '#6366f1', '#8b5cf6', '#ec4899', '#36e0a8'])[i],
            opacity: 0.9 - i * 0.06,
          },
        })),
      },
    ],
  }
})

// ============ 时钟与产线状态概览 ============
const clock = ref(clockLabel())
const today = ref('')
const weekday = ref('')
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
function refreshClock(): void {
  const d = new Date()
  clock.value = d.toTimeString().slice(0, 8)
  today.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  weekday.value = WEEKDAYS[d.getDay()]
}
refreshClock()

// hero 状态卡数据直接来自产线列表，随接口轮询自动更新
const runningCount = computed(() => lines.value.filter((l) => l.state === 'run').length)
const alarmCount = computed(() => lines.value.filter((l) => l.state === 'alarm').length)

// ============ 动态刷新 ============
const COUNT_UP_DURATION = 1300
const DATA_REFRESH_INTERVAL = 2400
let rafId: number | undefined
let countFallbackTimer: number | undefined
let dataTimer: number | undefined
let clockTimer: number | undefined

function finishCountUp(): void {
  if (rafId !== undefined) { window.cancelAnimationFrame(rafId); rafId = undefined }
  if (countFallbackTimer !== undefined) { window.clearTimeout(countFallbackTimer); countFallbackTimer = undefined }
  animValues.value = [...kpiTargets.value]
}

function startCountUp(): void {
  const startedAt = performance.now()
  const tick = (now: number) => {
    const progress = Math.min(1, (now - startedAt) / COUNT_UP_DURATION)
    const eased = 1 - Math.pow(1 - progress, 3)
    animValues.value = kpiTargets.value.map((target) => target * eased)
    if (progress < 1) { rafId = window.requestAnimationFrame(tick); return }
    finishCountUp()
  }
  rafId = window.requestAnimationFrame(tick)
  countFallbackTimer = window.setTimeout(finishCountUp, COUNT_UP_DURATION + 200)
}

let dataLoading = false
async function refreshRealtimeData(): Promise<void> {
  // 数据统一由接口提供（mock 模式由 mock adapter 生成并推进），页面不再本地生产随机数。
  if (dataLoading) return
  dataLoading = true
  try {
    const snap: ProductionOverviewData = await getProductionOverview()
    kpiTargets.value = snap.kpiValues
    animValues.value = [...snap.kpiValues]
    sparks.value = snap.sparks
    lines.value = snap.lines
    events.value = snap.events
    trendLabels.value = snap.trendLabels
    trendActual.value = snap.trendActual
    trendTarget.value = snap.trendTarget
    throughput.value = snap.throughput
    funnelStages.value = snap.funnelStages
  } catch {
    // 请求失败保留上一次数据，等待下一轮重试
  } finally {
    dataLoading = false
  }
}

function startDataTimer(): void {
  stopDataTimer()
  dataTimer = window.setInterval(refreshRealtimeData, DATA_REFRESH_INTERVAL)
}
function stopDataTimer(): void {
  if (dataTimer !== undefined) { window.clearInterval(dataTimer); dataTimer = undefined }
}
function handleVisibilityChange(): void {
  if (document.hidden) { stopDataTimer(); return }
  refreshClock()
  refreshRealtimeData()
  startDataTimer()
}

onMounted(async () => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
  clockTimer = window.setInterval(refreshClock, 1000)
  // 首屏先拉一次数据，拿到真实目标值后再开始数字滚动与轮询
  await refreshRealtimeData()
  startCountUp()
  startDataTimer()
})

onBeforeUnmount(() => {
  finishCountUp()
  stopDataTimer()
  if (clockTimer !== undefined) { window.clearInterval(clockTimer); clockTimer = undefined }
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<style scoped lang="scss">
.po-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  // 全局 .panel 是 flex + overflow:hidden，纵向 flex 容器会压缩子项；
  // 这里禁止压缩，让各区块保持内容高度，超出部分由 PageContainer 滚动。
  > * {
    flex-shrink: 0;
  }
}

.panel {
  background: var(--bg-panel-a);
  border: 1px solid var(--line);
  border-radius: 8px;
}

.po-hero {
  // 必须显式覆盖全局 .panel 的 flex-direction: column，否则 hero 会上下堆叠
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 20px 24px;

  .po-hello {
    margin-bottom: 4px;
    font-family: var(--font-num);
    font-size: 11px;
    letter-spacing: 2px;
    color: var(--cyan);
    opacity: 0.85;
  }
  .po-title {
    font-size: 24px;
    font-weight: 700;
    letter-spacing: 2px;
    color: var(--text);
  }
  .po-desc {
    margin-top: 6px;
    font-size: 13px;
    color: var(--text-dim);
  }
  .po-live {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    padding: 5px 12px;
    border: 1px solid var(--line);
    border-radius: 20px;
    font-size: 11px;
    color: var(--green);
    i {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--green);
      box-shadow: 0 0 8px var(--green);
      animation: po-pulse 1.6s ease-in-out infinite;
    }
  }

  // 右侧紧凑状态卡：标签在上、数字在下，沿用运行监控基准
  .po-hero-stats {
    display: flex;
    gap: 10px;
    flex-shrink: 0;
  }
  .po-stat {
    min-width: 112px;
    padding: 10px 14px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--bg-stage);
    text-align: center;
    .po-stat-label {
      display: block;
      font-size: 12px;
      color: var(--text-dim);
    }
    .po-stat-value {
      display: block;
      margin-top: 6px;
      font-family: var(--font-num);
      font-size: 21px;
      font-weight: 700;
      line-height: 1.2;
      color: var(--cyan);
      white-space: nowrap;
      small {
        margin-left: 3px;
        font-size: 11px;
        font-weight: 400;
        color: var(--text-faint);
      }
      &.is-good { color: var(--green); }
      &.is-alarm { color: var(--red, var(--orange)); }
    }
    // 完整年月日较长，缩小字号避免卡片被撑宽
    &.is-date .po-stat-value { font-size: 16px; }
  }
}

@keyframes po-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.po-kpis {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;

  .po-kpi {
    padding: 16px 18px;
    .po-kpi-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      .po-kpi-label {
        font-size: 12px;
        color: var(--text-dim);
      }
      .po-kpi-icon {
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px solid;
        border-radius: 6px;
        font-size: 15px;
      }
    }
    .po-kpi-value {
      margin: 10px 0 6px;
      font-family: var(--font-num);
      font-size: 28px;
      font-weight: 600;
      small {
        margin-left: 4px;
        font-size: 12px;
        font-weight: 400;
      }
    }
    .po-kpi-foot {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      .po-kpi-trend {
        font-size: 11px;
        &.is-up { color: var(--green); }
        &.is-down { color: var(--orange); }
      }
      .po-kpi-spark {
        width: 90px;
        height: 30px;
      }
    }
  }
}

.po-section {
  padding: 16px 20px;

  .po-section-head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 14px;
    .po-section-title {
      font-size: 15px;
      font-weight: 600;
      color: var(--text);
    }
    .po-section-en {
      font-family: var(--font-num);
      font-size: 10px;
      letter-spacing: 1px;
      color: var(--text-faint);
    }
    .po-legend {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10px;
      color: var(--text-dim);
      i {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        margin-left: 8px;
      }
      .dot-run { background: #36e0a8; }
      .dot-idle { background: #ffb547; }
      .dot-alarm { background: #ff5470; }
    }
    .po-trend-now,
    .po-events-count,
    .po-funnel-rate {
      margin-left: auto;
      font-size: 11px;
      color: var(--text-dim);
      b { color: var(--cyan); font-family: var(--font-num); font-size: 14px; }
    }
  }
}

.po-lines {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px;

  .po-line {
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--bg-stage);
    transition: border-color 0.3s;

    &.is-run { border-left: 3px solid #36e0a8; }
    &.is-idle { border-left: 3px solid #ffb547; }
    &.is-alarm { border-left: 3px solid #ff5470; }

    .po-line-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
      .po-line-name {
        font-size: 13px;
        font-weight: 600;
        color: var(--text);
      }
      .po-line-badge {
        padding: 2px 6px;
        border-radius: 3px;
        font-size: 9px;
        color: #fff;
      }
    }
    &.is-run .po-line-badge { background: #16a34a; }
    &.is-idle .po-line-badge { background: #b45309; }
    &.is-alarm .po-line-badge { background: #dc2626; }

    .po-line-order {
      font-family: var(--font-num);
      font-size: 10px;
      color: var(--text-faint);
      margin-bottom: 10px;
    }
    .po-line-metrics {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: var(--text-dim);
      b {
        font-family: var(--font-num);
        font-size: 13px;
        color: var(--text);
      }
    }
    .po-line-progress {
      height: 5px;
      margin: 10px 0 6px;
      border-radius: 3px;
      background: rgba(128, 150, 170, 0.2);
      overflow: hidden;
      .po-line-progress-fill {
        height: 100%;
        border-radius: 3px;
        background: linear-gradient(90deg, var(--blue), var(--cyan));
        transition: width 0.6s ease;
      }
    }
    .po-line-bottom {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: var(--text-faint);
    }
  }
}

.po-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 16px;

  .po-chart {
    height: 240px;
    width: 100%;
  }
}

.po-events {
  .po-event-list {
    max-height: 240px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 2px;
    .po-event {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 4px;
      font-size: 11px;
      background: var(--bg-stage);
      .po-event-time {
        font-family: var(--font-num);
        color: var(--text-faint);
        flex: 0 0 62px;
      }
      .po-event-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        flex: 0 0 6px;
      }
      .po-event-text {
        flex: 1;
        color: var(--text-dim);
        b { color: var(--text); font-weight: 600; }
      }
      .po-event-tag {
        padding: 2px 7px;
        border-radius: 3px;
        font-size: 9px;
      }
    }
    .ev-info .po-event-dot { background: #3d7dff; }
    .ev-warn .po-event-dot { background: #ff5470; box-shadow: 0 0 8px #ff5470; }
    .ev-done .po-event-dot { background: #36e0a8; }
    .ev-info .po-event-tag { background: rgba(61, 125, 255, 0.15); color: #3d7dff; }
    .ev-warn .po-event-tag { background: rgba(255, 84, 112, 0.15); color: #ff5470; }
    .ev-done .po-event-tag { background: rgba(54, 224, 168, 0.15); color: #36e0a8; }
  }
}

.event-enter-active {
  transition: all 0.4s ease;
}
.event-enter-from {
  opacity: 0;
  transform: translateY(-12px);
}

@media (max-width: 1400px) {
  .po-lines { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 1100px) {
  .po-kpis { grid-template-columns: repeat(2, 1fr); }
  .po-grid { grid-template-columns: 1fr; }
}
@media (max-width: 900px) {
  .po-hero { flex-direction: column; align-items: stretch; }
  .po-hero-stats { flex-wrap: wrap; }
}
</style>
