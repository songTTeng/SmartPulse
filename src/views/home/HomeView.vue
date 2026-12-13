<template>
  <PageContainer class="home-page">
    <!-- 指挥舱 Hero：标题 + 数字孪生核心，配色跟随全局背景色设置 -->
    <section class="home-hero">
      <div class="home-scanline" />
      <div class="home-hero-text">
        <div class="home-hello">WELCOME BACK · 运营中枢</div>
        <h1 class="home-title">智造脉搏</h1>
        <p class="home-desc">实时掌握产线运行、设备健康与能耗态势。<br />数字孪生驱动每一次决策，让工厂的脉搏清晰可见。</p>
        <div class="home-hero-btns">
          <a-button type="primary" size="large" @click="router.push({ name: 'Cockpit' })">
            <template #icon><IconDashboard /></template>
            进入数据驾驶舱
          </a-button>
          <a-button size="large" class="home-btn-ghost" @click="router.push({ name: 'EnergyAnalysis' })">
            <template #icon><IconBarChart /></template>
            查看运营分析
          </a-button>
        </div>
      </div>

      <div class="home-visual-core">
        <div class="twin-core-wrap">
          <div class="twin-ring twin-ring-a" />
          <div class="twin-ring twin-ring-b" />
          <div class="twin-ring twin-ring-c" />
          <div class="twin-cross" />
          <div class="twin-wave" />
          <div class="twin-wave twin-wave-2" />
          <div class="twin-orbit"><i /><i /></div>
          <div class="twin-core">
            <span class="twin-core-value">{{ throughput.toLocaleString('zh-CN') }}</span>
            <span class="twin-core-unit">吞吐 /s</span>
          </div>
        </div>
        <div v-for="pin in heroPins" :key="pin.label" class="twin-float" :class="pin.pos">
          {{ pin.label }} <b>{{ pin.value }}</b>
        </div>
      </div>
    </section>

    <!-- 核心 KPI：玻璃拟态卡 + 发光迷你面积图 -->
    <div class="home-cards">
      <div
        v-for="card in cardViews"
        :key="card.title"
        class="home-card"
        :style="{ '--kc': card.color }"
      >
        <div class="kpi-head">
          <span class="kpi-label">{{ card.title }}</span>
          <div class="kpi-ico"><component :is="card.icon" /></div>
        </div>
        <div class="kpi-val">{{ card.display }}</div>
        <div class="kpi-foot">
          <span class="kpi-trend">较昨日 <b :style="{ color: card.down ? 'var(--green)' : card.color }">{{ card.change }}</b></span>
          <svg class="kpi-spark" viewBox="0 0 92 30" preserveAspectRatio="none">
            <defs>
              <linearGradient :id="card.gid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" :stop-color="card.color" stop-opacity="0.45" />
                <stop offset="1" :stop-color="card.color" stop-opacity="0" />
              </linearGradient>
            </defs>
            <polygon :points="card.area" :fill="`url(#${card.gid})`" />
            <polyline :points="card.points" fill="none" :stroke="card.color" stroke-width="1.6" />
          </svg>
        </div>
      </div>
    </div>

    <!-- 主视觉：车间产能 / 实时吞吐 / 核心指标 -->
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
              v-for="bar in barViews"
              :key="bar.label"
              class="cbar"
              :style="{ '--h': bar.value + '%', '--c1': bar.c1 }"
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
          <svg viewBox="0 0 400 176" preserveAspectRatio="none">
            <defs>
              <linearGradient id="home-flow-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="var(--cyan)" stop-opacity="0.38" />
                <stop offset="1" stop-color="var(--cyan)" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path :d="flowLine.area" fill="url(#home-flow-fill)" />
            <path :d="flowLine.path" fill="none" stroke="var(--cyan)" stroke-width="2" />
            <circle :cx="flowLine.tip.x" :cy="flowLine.tip.y" r="4" fill="var(--cyan)" />
          </svg>
        </div>
      </div>

      <div class="visual-panel visual-rings">
        <div class="visual-head">
          <span class="visual-title">核心运行指标</span>
          <span class="visual-en">CORE METRICS</span>
        </div>
        <div class="rings-row">
          <div v-for="ring in ringViews" :key="ring.label" class="ring-item">
            <div class="ring-gauge" :style="{ '--ring': ring.color, '--pct': ring.value / 100 }">
              <svg viewBox="0 0 84 84">
                <circle class="ring-ticks" cx="42" cy="42" r="40" />
                <circle class="ring-track" cx="42" cy="42" r="33" />
                <circle class="ring-fill" cx="42" cy="42" r="33" />
              </svg>
              <div class="ring-center">
                <span class="ring-num" :style="{ color: ring.color }">{{ ring.value.toFixed(1) }}</span>
              </div>
            </div>
            <div class="ring-label">{{ ring.label }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部：系统概览 + 实时事件流 -->
    <div class="home-bottom">
      <div class="home-overview">
        <div class="bottom-head">
          <span class="visual-title">系统概览</span>
          <span class="visual-en">SYSTEM OVERVIEW</span>
        </div>
        <div class="overview-row">
          <div v-for="item in overview" :key="item.label" class="overview-item">
            <div class="overview-label">{{ item.label }}</div>
            <div class="overview-value">{{ item.value }}</div>
            <div class="overview-desc">{{ item.desc }}</div>
          </div>
        </div>
      </div>

      <div class="home-events">
        <div class="bottom-head">
          <span class="visual-title">实时事件流</span>
          <span class="visual-en">LIVE EVENTS</span>
        </div>
        <div class="events-row">
          <div v-for="(event, i) in events" :key="i" class="event-item">
            <span class="event-dot" :style="{ background: event.color, boxShadow: `0 0 8px ${event.color}` }" />
            <span class="event-text">{{ event.text }}</span>
            <span class="event-time">{{ event.time }}</span>
          </div>
        </div>
      </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, markRaw, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IconDashboard, IconApps, IconBarChart, IconHeart, IconSettings } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import { getHomeRealtime } from '@/api'
import type { HomeRealtime } from '@/api/types'

const router = useRouter()

interface Card {
  title: string
  change: string
  down: boolean
  color: string
  decimals: number
  suffix: string
  gid: string
  icon: ReturnType<typeof markRaw>
}

// 颜色用主题变量，切换全局背景色时四张卡自动跟随明暗强调色
const cards: Card[] = [
  { title: '今日产量', change: '+8.2%', down: false, color: 'var(--cyan)', decimals: 0, suffix: '', gid: 'home-kpi-1', icon: markRaw(IconApps) },
  { title: '一次良品率', change: '+0.4%', down: false, color: 'var(--green)', decimals: 1, suffix: '%', gid: 'home-kpi-2', icon: markRaw(IconHeart) },
  { title: '设备在线率', change: '+1.1%', down: false, color: 'var(--blue)', decimals: 1, suffix: '%', gid: 'home-kpi-3', icon: markRaw(IconSettings) },
  { title: '综合能耗', change: '-2.7%', down: true, color: 'var(--amber)', decimals: 0, suffix: '', gid: 'home-kpi-4', icon: markRaw(IconBarChart) },
]

// 首屏骨架值：接口返回前先展示，返回后整体替换为真实（mock）数据
const cardTargets = ref<number[]>([12846, 98.6, 96.2, 2748])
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
    .map((v, idx) => `${(idx / (sparks.value[i].length - 1)) * 92},${30 - (v / 30) * 26}`)
    .join(' ')
}

function sparkArea(i: number): string {
  return `0,30 ${sparkPoints(i)} 92,30`
}

const cardViews = computed(() =>
  cards.map((card, i) => ({
    ...card,
    display: cardValue(i),
    points: sparkPoints(i),
    area: sparkArea(i),
  })),
)

const bars = ref([
  { label: '一车间', value: 76 },
  { label: '二车间', value: 92 },
  { label: '三车间', value: 64 },
  { label: '四车间', value: 84 },
  { label: '五车间', value: 70 },
  { label: '六车间', value: 88 },
])

const rings = ref([
  { label: '设备健康度', value: 96.2 },
  { label: '能源效率', value: 88.5 },
  { label: '计划达成率', value: 92.4 },
])

// 柱图/指标环按位置取主题变量，不沿用接口里的固定色值，切换背景色时自动跟随
// 同族青蓝梯度取代六色并列，仅一根琥珀作视觉焦点；随全局主色联动
const BAR_THEME_COLORS = [
  'color-mix(in srgb, var(--cyan) 74%, #ffffff)',
  'var(--cyan)',
  'color-mix(in srgb, var(--cyan) 80%, var(--blue))',
  'color-mix(in srgb, var(--cyan) 86%, #ffffff)',
  'var(--amber)',
  'color-mix(in srgb, var(--cyan) 88%, var(--green))',
]
const RING_THEME_COLORS = ['var(--cyan)', 'var(--green)', 'var(--amber)']
const barViews = computed(() => bars.value.map((bar, i) => ({ ...bar, c1: BAR_THEME_COLORS[i % BAR_THEME_COLORS.length] })))
const ringViews = computed(() => rings.value.map((ring, i) => ({ ...ring, color: RING_THEME_COLORS[i % RING_THEME_COLORS.length] })))

const throughput = ref(1842)
const flowData = ref<number[]>([])

for (let i = 0; i < 12; i++) {
  flowData.value.push(1500 + Math.round(Math.random() * 600))
}

// 数字孪生核心四周的浮动数据标签，取实时快照里的派生值，不新增接口字段
const heroPins = computed(() => [
  { label: '在线设备', value: `${Math.round(rings.value[0].value * 2.95)}`, pos: 'fl-1' },
  { label: '计划达成', value: `${rings.value[2].value.toFixed(1)}%`, pos: 'fl-2' },
  { label: '吞吐峰值', value: `${Math.max(...flowData.value)}`, pos: 'fl-3' },
  { label: '数据源', value: '4 路', pos: 'fl-4' },
])

// 底部事件流由现有实时数据派生，随每轮刷新更新时间和内容，不单独占一个接口
const events = computed(() => {
  const top = [...bars.value].sort((a, b) => b.value - a.value)[0]
  const now = Date.now()
  const at = (sec: number) => new Date(now - sec * 1000).toTimeString().slice(0, 8)
  return [
    { color: 'var(--green)', text: `${top.label} 产能达到 ${Math.round(top.value)}%，运行平稳`, time: at(28) },
    { color: 'var(--amber)', text: '综合能耗较基准下降，节能态势良好', time: at(134) },
    { color: 'var(--red)', text: '冲压-03 设备温度偏高，已进入观察队列', time: at(365) },
    { color: 'var(--cyan)', text: '批次 B260912 完成终检，判定合格', time: at(508) },
  ]
})

// 吞吐曲线改为内联 SVG：描边与填充都用主题变量，切换背景色时随图表区一起变色
const FLOW_MIN = 1000
const FLOW_MAX = 2400
const FLOW_W = 400
const FLOW_H = 176

const flowLine = computed(() => {
  const span = Math.max(1, flowData.value.length - 1)
  const points = flowData.value.map((value, i) => ({
    x: (i / span) * FLOW_W,
    y: FLOW_H - ((value - FLOW_MIN) / (FLOW_MAX - FLOW_MIN)) * FLOW_H,
  }))
  let path = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const cur = points[i]
    const mid = (prev.x + cur.x) / 2
    // 控制点取相邻两点的水平中点，得到平滑的三次贝塞尔曲线
    path += ` C ${mid} ${prev.y}, ${mid} ${cur.y}, ${cur.x} ${cur.y}`
  }
  return {
    path,
    area: `${path} L ${FLOW_W} ${FLOW_H} L 0 ${FLOW_H} Z`,
    tip: points[points.length - 1],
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

/** 收尾数字滚动：取消未执行的动画帧和兜底定时器，并把值锁定到目标值。 */
function finishCountUp(): void {
  if (rafId !== undefined) {
    window.cancelAnimationFrame(rafId)
    rafId = undefined
  }
  if (countFallbackTimer !== undefined) {
    window.clearTimeout(countFallbackTimer)
    countFallbackTimer = undefined
  }
  animValues.value = [...cardTargets.value]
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
    animValues.value = cardTargets.value.map((target) => target * eased)

    if (progress < 1) {
      rafId = window.requestAnimationFrame(tick)
      return
    }
    finishCountUp()
  }

  rafId = window.requestAnimationFrame(tick)
  countFallbackTimer = window.setTimeout(finishCountUp, COUNT_UP_DURATION + 200)
}

let dataLoading = false
async function refreshRealtimeData(): Promise<void> {
  if (dataLoading) return
  dataLoading = true
  try {
    const snap: HomeRealtime = await getHomeRealtime()
    cardTargets.value = snap.kpiValues
    animValues.value = [...snap.kpiValues]
    sparks.value = snap.sparks
    bars.value = snap.bars
    rings.value = snap.rings
    flowData.value = snap.flowData
    throughput.value = snap.throughput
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
  if (dataTimer !== undefined) {
    window.clearInterval(dataTimer)
    dataTimer = undefined
  }
}

function handleVisibilityChange(): void {
  if (document.hidden) {
    stopDataTimer()
    return
  }
  refreshRealtimeData()
  startDataTimer()
}

onMounted(async () => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
  await refreshRealtimeData()
  startCountUp()
  startDataTimer()
})

onBeforeUnmount(() => {
  finishCountUp()
  stopDataTimer()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>
