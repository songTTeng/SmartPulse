<template>
  <PageContainer class="home-page">
    <div class="home-hero">
      <div class="home-hero-text">
        <div class="home-hello">欢迎回来，管理员</div>
        <div class="home-title">智造脉搏</div>
        <div class="home-desc">实时掌握产线运行、设备健康与能耗态势，让数据驱动每一次决策。</div>
        <a-button type="primary" size="large" @click="router.push({ name: 'Cockpit' })">
          <template #icon><IconDashboard /></template>
          进入数据驾驶舱
        </a-button>
      </div>
      <div class="home-hero-deco">
        <div class="home-ring home-ring-a" />
        <div class="home-ring home-ring-b" />
        <div class="home-ring home-ring-c" />
        <div class="home-ring-core" />
      </div>
    </div>

    <div class="home-cards">
      <a-card v-for="card in cardViews" :key="card.title" class="home-card" :bordered="false">
        <div class="home-card-inner">
          <div class="home-card-icon" :style="{ color: card.color, borderColor: card.color }">
            <component :is="card.icon" />
          </div>
          <div class="home-card-body">
            <div class="home-card-label">{{ card.title }}</div>
            <div class="home-card-value" :style="{ color: card.color }">{{ card.display }}</div>
            <div class="home-card-trend">{{ card.trend }}</div>
          </div>
          <div class="home-card-spark">
            <svg viewBox="0 0 90 30" preserveAspectRatio="none">
              <polyline :points="card.points" fill="none" :stroke="card.color" stroke-width="1.6" opacity="0.85" />
            </svg>
          </div>
        </div>
      </a-card>
    </div>

    <div class="home-visual">
      <div class="visual-panel visual-bars">
        <div class="visual-head">
          <span class="visual-title">车间实时产能</span>
          <span class="visual-en">WORKSHOP OUTPUT · 3D</span>
        </div>
        <div class="bars-stage">
          <div class="bars-floor" />
          <div class="bars-row">
            <div
              v-for="bar in bars"
              :key="bar.label"
              class="cbar"
              :style="{ '--h': bar.value + '%', '--c1': bar.c1, '--c2': bar.c2 }"
            >
              <div class="cbar-top" />
              <div class="cbar-front" />
              <div class="cbar-side" />
              <div class="cbar-value">{{ Math.round(bar.value) }}</div>
              <div class="cbar-label">{{ bar.label }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="visual-panel visual-realtime">
        <div class="visual-head">
          <span class="visual-title">实时数据吞吐</span>
          <span class="visual-en">LIVE THROUGHPUT</span>
        </div>
        <div class="realtime-metric">
          <span class="realtime-value">{{ throughput.toLocaleString('zh-CN') }}</span>
          <span class="realtime-unit">条 / 秒</span>
          <span class="realtime-live"><i /> LIVE</span>
        </div>
        <div class="realtime-chart">
          <EChart :option="realtimeOption" />
        </div>
      </div>

      <div class="visual-panel visual-rings">
        <div class="visual-head">
          <span class="visual-title">核心运行指标</span>
          <span class="visual-en">CORE METRICS</span>
        </div>
        <div class="rings-row">
          <div v-for="ring in rings" :key="ring.label" class="ring-item">
            <div class="ring-gauge" :style="{ '--ring': ring.color, '--pct': ring.value / 100 }">
              <svg viewBox="0 0 120 120">
                <circle class="ring-track" cx="60" cy="60" r="50" />
                <circle class="ring-fill" cx="60" cy="60" r="50" />
              </svg>
              <div class="ring-center">
                <span class="ring-num" :style="{ color: ring.color }">{{ ring.value.toFixed(1) }}</span>
                <span class="ring-unit">%</span>
              </div>
            </div>
            <div class="ring-label">{{ ring.label }}</div>
          </div>
        </div>
      </div>
    </div>

    <a-card class="home-overview" :bordered="false" title="系统概览">
      <a-row :gutter="16">
        <a-col :span="8" v-for="item in overview" :key="item.label">
          <div class="home-overview-item">
            <div class="home-overview-label">{{ item.label }}</div>
            <div class="home-overview-value">{{ item.value }}</div>
            <div class="home-overview-desc">{{ item.desc }}</div>
          </div>
        </a-col>
      </a-row>
    </a-card>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { markRaw } from 'vue'
import { IconDashboard, IconApps, IconBarChart, IconHeart, IconSettings } from '@arco-design/web-vue/es/icon'
import EChart from '@/components/EChart.vue'
import PageContainer from '@/components/PageContainer.vue'
import type { EChartsOption } from 'echarts'
import { isLightBg } from '@/composables/useAppBackground'

const router = useRouter()

interface Card {
  title: string
  trend: string
  color: string
  decimals: number
  suffix: string
  icon: ReturnType<typeof markRaw>
}

const cards: Card[] = [
  { title: '今日产量', trend: '较昨日 +8.2%', color: '#2ce3ff', decimals: 0, suffix: '', icon: markRaw(IconApps) },
  { title: '一次良品率', trend: '较昨日 +0.4%', color: '#36e0a8', decimals: 1, suffix: '%', icon: markRaw(IconHeart) },
  { title: '设备在线率', trend: '较昨日 +1.1%', color: '#3d7dff', decimals: 1, suffix: '%', icon: markRaw(IconSettings) },
  { title: '综合能耗', trend: '较昨日 -2.7%', color: '#ffb547', decimals: 0, suffix: '', icon: markRaw(IconBarChart) },
]

const cardTargets = [12846, 98.6, 96.2, 2748]
const animValues = ref<number[]>([0, 0, 0, 0])
const sparks = ref<number[][]>([
  [12, 16, 14, 20, 18, 24, 22, 28],
  [18, 17, 20, 19, 22, 21, 24, 25],
  [14, 18, 16, 19, 17, 21, 20, 23],
  [22, 20, 24, 21, 19, 17, 18, 15],
])

function cardValue(i: number): string {
  const v = animValues.value[i]
  return (
    v.toLocaleString('zh-CN', {
      minimumFractionDigits: cards[i].decimals,
      maximumFractionDigits: cards[i].decimals,
    }) + cards[i].suffix
  )
}

function sparkPoints(i: number): string {
  return sparks.value[i]
    .map((v, idx) => `${(idx / (sparks.value[i].length - 1)) * 90},${30 - (v / 30) * 26}`)
    .join(' ')
}

const cardViews = computed(() =>
  cards.map((card, i) => ({
    ...card,
    display: cardValue(i),
    points: sparkPoints(i),
  })),
)

const bars = ref([
  { label: '一车间', value: 76, c1: '#2ce3ff', c2: '#1466c8' },
  { label: '二车间', value: 92, c1: '#36e0a8', c2: '#12856b' },
  { label: '三车间', value: 64, c1: '#3d7dff', c2: '#2240b0' },
  { label: '四车间', value: 84, c1: '#2ce3ff', c2: '#1466c8' },
  { label: '五车间', value: 70, c1: '#ffb547', c2: '#b56a12' },
  { label: '六车间', value: 88, c1: '#36e0a8', c2: '#12856b' },
])

const rings = ref([
  { label: '设备健康度', value: 96.2, color: '#2ce3ff' },
  { label: '能源效率', value: 88.5, color: '#36e0a8' },
  { label: '计划达成率', value: 92.4, color: '#ffb547' },
])

const throughput = ref(1842)
const timeLabels = ref<string[]>([])
const flowData = ref<number[]>([])

function clockLabel(offsetSec = 0): string {
  const d = new Date(Date.now() + offsetSec * 1000)
  return d.toTimeString().slice(0, 8)
}

for (let i = 11; i >= 0; i--) {
  timeLabels.value.push(clockLabel(-i * 2))
  flowData.value.push(1500 + Math.round(Math.random() * 600))
}

// 曲线的文字、tooltip 与描边按背景明暗切换：ECharts 走 canvas，无法直接继承 CSS 变量
const realtimeOption = computed<EChartsOption>(() => {
  const light = isLightBg.value
  return {
    animation: false,
    grid: { left: 6, right: 6, top: 10, bottom: 18 },
    xAxis: {
      type: 'category',
      data: timeLabels.value,
      boundaryGap: false,
      axisLine: { lineStyle: { color: light ? 'rgba(42,96,140,.2)' : 'rgba(72,150,200,.25)' } },
      axisTick: { show: false },
      axisLabel: { color: light ? '#5b7185' : '#5f88a8', fontSize: 9, interval: 5 },
    },
    yAxis: {
      type: 'value',
      min: 1000,
      max: 2400,
      show: false,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: light ? 'rgba(255,255,255,.96)' : 'rgba(6,22,40,.94)',
      borderColor: light ? 'rgba(20,102,200,.3)' : 'rgba(44,227,255,.35)',
      textStyle: { color: light ? '#1b2b3a' : '#d9ecff', fontSize: 11 },
    },
    series: [
      {
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: flowData.value,
        lineStyle: {
          width: 2,
          color: light ? '#0891b2' : '#2ce3ff',
          shadowColor: light ? 'rgba(8,145,178,.25)' : 'rgba(44,227,255,.6)',
          shadowBlur: 8,
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: light ? 'rgba(8,145,178,.22)' : 'rgba(44,227,255,.38)' },
              { offset: 1, color: light ? 'rgba(8,145,178,0)' : 'rgba(44,227,255,0)' },
            ],
          },
        },
      },
    ],
  }
})

const overview = [
  { label: '接入设备', value: '295 台', desc: '覆盖 6 大生产车间' },
  { label: '实时数据流', value: '1,842 /s', desc: 'MES / SCADA / WMS / EMS' },
  { label: '待处理告警', value: '3 项', desc: '其中严重告警 1 项' },
]

// 数字滚动时长：按“时间差”计算进度，而不是按固定步数累加，
// 这样即使页面切到后台被节流，回来后也不会出现动画被拖长的情况。
const COUNT_UP_DURATION = 1300
// 业务数据刷新间隔：低频刷新即可，避免高频重绘和接口压力。
const DATA_REFRESH_INTERVAL = 2200

let rafId: number | undefined
let countFallbackTimer: number | undefined
let dataTimer: number | undefined

/**
 * 收尾数字滚动：取消未执行的动画帧和兜底定时器，并把值锁定到目标值。
 * 无论是动画正常结束、兜底触发，还是组件卸载，都走这里统一清理。
 */
function finishCountUp(): void {
  if (rafId !== undefined) {
    window.cancelAnimationFrame(rafId)
    rafId = undefined
  }
  if (countFallbackTimer !== undefined) {
    window.clearTimeout(countFallbackTimer)
    countFallbackTimer = undefined
  }
  animValues.value = [...cardTargets]
}

/**
 * KPI 数字滚动：
 * 1. 优先用 requestAnimationFrame，跟随屏幕刷新率绘制，动画更顺滑；
 * 2. 额外加一个 setTimeout 兜底，防止无头浏览器或后台标签页把 rAF 节流后停在中间帧；
 * 3. 两条路径最终都调用 finishCountUp，保证只清理一次、终值一致。
 */
function startCountUp(): void {
  const startedAt = performance.now()

  const tick = (now: number) => {
    const progress = Math.min(1, (now - startedAt) / COUNT_UP_DURATION)
    const eased = 1 - Math.pow(1 - progress, 3)
    animValues.value = cardTargets.map((target) => target * eased)

    if (progress < 1) {
      rafId = window.requestAnimationFrame(tick)
      return
    }
    finishCountUp()
  }

  rafId = window.requestAnimationFrame(tick)
  // 兜底时间比动画时长多留 200ms，正常情况下 rAF 会先完成并清掉它。
  countFallbackTimer = window.setTimeout(finishCountUp, COUNT_UP_DURATION + 200)
}

/**
 * 单次实时数据刷新逻辑。
 * 抽成独立函数，是为了让页面从后台回到前台时可以“立即补一次”，
 * 同时保持定时器和手动触发走完全相同的更新路径。
 */
function refreshRealtimeData(): void {
  // KPI 数字小幅实时波动：整数类指标波动幅度略大，百分比类保持平稳。
  animValues.value = animValues.value.map((v, i) => {
    const base = cardTargets[i]
    const ratio = base === 12846 || base === 2748 ? 0.012 : 0.004
    return Math.max(0, v + (Math.random() - 0.5) * base * ratio)
  })
  // 3D 柱高度：限制在 35% ~ 100%，避免视觉上失真。
  bars.value.forEach((bar) => {
    bar.value = Math.min(100, Math.max(35, bar.value + (Math.random() - 0.5) * 16))
  })
  // 环形指标：贴近真实业务，限制在 70% ~ 99.9%。
  rings.value.forEach((ring) => {
    ring.value = Math.min(99.9, Math.max(70, ring.value + (Math.random() - 0.5) * 2.4))
  })
  // 实时吞吐曲线：用新数组替换旧数组，保证 computed 能感知变化并触发图表更新。
  const next = 1500 + Math.round(Math.random() * 600)
  timeLabels.value = [...timeLabels.value.slice(1), clockLabel()]
  flowData.value = [...flowData.value.slice(1), next]
  throughput.value = next
  // 迷你走势：每次只推进最后一个点，折线更平滑。
  sparks.value = sparks.value.map((s) => [
    ...s.slice(1),
    Math.max(8, Math.min(28, s[s.length - 1] + (Math.random() - 0.5) * 8)),
  ])
}

/** 启动数据轮询；先停后启，避免重复注册导致多个定时器叠加。 */
function startDataTimer(): void {
  stopDataTimer()
  dataTimer = window.setInterval(refreshRealtimeData, DATA_REFRESH_INTERVAL)
}

/** 停止数据轮询；卸载和页面隐藏时都会调用。 */
function stopDataTimer(): void {
  if (dataTimer !== undefined) {
    window.clearInterval(dataTimer)
    dataTimer = undefined
  }
}

/**
 * 页面可见性变化时控制轮询：
 * 隐藏时暂停定时器，避免后台空跑；回到前台立即刷新一次，再恢复轮询。
 */
function handleVisibilityChange(): void {
  if (document.hidden) {
    stopDataTimer()
    return
  }
  refreshRealtimeData()
  startDataTimer()
}

onMounted(() => {
  startCountUp()
  startDataTimer()
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  // 组件卸载时统一清理动画帧、兜底定时器和轮询定时器，防止内存泄漏。
  finishCountUp()
  stopDataTimer()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>
