import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'

export interface Metric {
  label: string
  value: number
  unit: string
  change: string
  direction: 'up' | 'down'
}

export interface Alert {
  time: string
  text: string
  level: 'info' | 'warn' | 'danger'
}

export interface DashboardData {
  metrics: Metric[]
  trendHours: string[]
  trendActual: number[]
  trendPlan: number[]
  workshops: string[]
  workshopValues: number[]
  energy: Array<{ name: string; value: number }>
  radar: Array<{ name: string; value: number; max: number }>
  rank: Array<{ name: string; value: number }>
  alerts: Alert[]
  ticker: string[]
  stageStats: Array<{ label: string; value: string }>
}

const pad = (value: number) => String(value).padStart(2, '0')
const timeLabel = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`

function createInitialData(): DashboardData {
  const hours = Array.from({ length: 24 }, (_, i) => `${pad(i)}:00`)
  const trendPlan = hours.map((_, i) => 320 + Math.round(Math.sin((i / 24) * Math.PI * 2) * 55))

  return {
    metrics: [
      { label: '今日产量', value: 12846, unit: '件', change: '+8.2%', direction: 'up' },
      { label: '一次良品率', value: 98.6, unit: '%', change: '+0.4%', direction: 'up' },
      { label: '设备在线率', value: 96.2, unit: '%', change: '+1.1%', direction: 'up' },
      { label: '综合能耗', value: 2748, unit: 'kWh', change: '-2.7%', direction: 'down' },
    ],
    trendHours: hours,
    trendActual: trendPlan.map((value, i) => value + Math.round(Math.sin(i * 1.7) * 24 + Math.cos(i * 0.6) * 12)),
    trendPlan,
    workshops: ['冲压车间', '焊装车间', '涂装车间', '总装车间', '机加车间', '包装车间'],
    workshopValues: [1240, 986, 812, 1486, 1064, 738],
    energy: [
      { name: '电力', value: 1420 },
      { name: '天然气', value: 628 },
      { name: '压缩空气', value: 418 },
      { name: '蒸汽', value: 282 },
    ],
    radar: [
      { name: '稼动率', value: 92, max: 100 },
      { name: '完好率', value: 88, max: 100 },
      { name: '能效', value: 78, max: 100 },
      { name: '节拍达成', value: 85, max: 100 },
      { name: '维护响应', value: 94, max: 100 },
      { name: '质量稳定性', value: 90, max: 100 },
    ],
    rank: [
      { name: '总装一线', value: 98 },
      { name: '焊装 A 线', value: 94 },
      { name: '冲压二线', value: 89 },
      { name: '涂装一线', value: 83 },
      { name: '机加三线', value: 76 },
    ],
    alerts: [
      { time: timeLabel(new Date(Date.now() - 42_000)), text: '涂装车间 3 号烘干炉温度波动异常', level: 'danger' },
      { time: timeLabel(new Date(Date.now() - 186_000)), text: '总装一线 AGV-07 电量低于 20%', level: 'warn' },
      { time: timeLabel(new Date(Date.now() - 420_000)), text: '焊装车间机器人 R12 完成预防性维护', level: 'info' },
      { time: timeLabel(new Date(Date.now() - 705_000)), text: '空压站压力恢复至标准区间', level: 'info' },
      { time: timeLabel(new Date(Date.now() - 980_000)), text: '冲压车间原料批次校验通过', level: 'info' },
    ],
    ticker: [
      '生产计划完成率 <b>96.8%</b>',
      '当前在线设备 <b>284 / 295</b> 台',
      '今日累计产量 <b>12,846</b> 件',
      '质量异常待处理 <b>3</b> 项',
      '能耗较昨日下降 <b>2.7%</b>',
      '订单交付准时率 <b>99.1%</b>',
    ],
    stageStats: [
      { label: '接入设备总数', value: '295' },
      { label: '实时数据流', value: '1,842 /s' },
      { label: '数字孪生节点', value: '28' },
      { label: '系统运行时长', value: '128 天' },
    ],
  }
}

const jitter = (value: number, amount: number, decimals = 0) => {
  const next = value + (Math.random() - 0.45) * amount
  return Number(next.toFixed(decimals))
}

export function useDashboardData() {
  const data = reactive<DashboardData>(createInitialData())
  const now = ref(new Date())
  let timer = 0

  onMounted(() => {
    timer = window.setInterval(() => {
      now.value = new Date()

      data.metrics[0].value += Math.floor(Math.random() * 9) + 2
      data.metrics[1].value = Math.min(99.9, jitter(data.metrics[1].value, 0.25, 1))
      data.metrics[2].value = Number(Math.min(99.5, Math.max(93, jitter(data.metrics[2].value, 0.6, 1))).toFixed(1))
      data.metrics[3].value = Math.max(2400, jitter(data.metrics[3].value, 14))

      const hour = now.value.getHours()
      data.trendActual[hour] = Math.max(240, jitter(data.trendActual[hour], 26))
      data.workshopValues = data.workshopValues.map((value) => Math.max(400, jitter(value, 26)))
      data.energy = data.energy.map((item) => ({ ...item, value: Math.max(120, jitter(item.value, 12)) }))
      data.radar = data.radar.map((item) => ({ ...item, value: Math.min(99, Math.max(65, jitter(item.value, 2))) }))
      data.rank = [...data.rank]
        .map((item) => ({ ...item, value: Math.min(100, Math.max(60, jitter(item.value, 2))) }))
        .sort((a, b) => b.value - a.value)
    }, 2600)
  })

  onBeforeUnmount(() => {
    window.clearInterval(timer)
  })

  return { data, now }
}
