import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import { isSceneLight } from '@/composables/useAppBackground'

/**
 * 图表配色按背景明暗切换。ECharts 走 canvas 渲染，无法继承 CSS 变量，
 * 因此在 computed 内读取 isSceneLight，实现和页面主题联动；驾驶舱内固定深色。
 */
function theme<T>(light: T, dark: T): T {
  return isSceneLight.value ? light : dark
}

const axisText = (): string => theme('#52697f', '#7198b8')
const splitLine = (): string => theme('rgba(30, 74, 110, 0.14)', 'rgba(72, 150, 200, 0.13)')
const axisLine = (): string => theme('rgba(30, 74, 110, 0.22)', 'rgba(72, 150, 200, 0.28)')

const tooltip = () =>
  theme(
    {
      backgroundColor: 'rgba(255, 255, 255, 0.96)',
      borderColor: 'rgba(14, 116, 144, 0.3)',
      borderWidth: 1,
      textStyle: { color: '#16283a', fontSize: 12 },
      extraCssText: 'box-shadow: 0 6px 20px rgba(15, 43, 70, 0.14);',
    },
    {
      backgroundColor: 'rgba(6, 22, 40, 0.94)',
      borderColor: 'rgba(44, 227, 255, 0.35)',
      borderWidth: 1,
      textStyle: { color: '#d9ecff', fontSize: 12 },
      extraCssText: 'box-shadow: 0 0 18px rgba(0,0,0,.5);',
    },
  )

export function buildTrendOption(hours: string[], actual: number[], plan: number[]): EChartsOption {
  const light = isSceneLight.value
  return {
    animationDuration: 700,
    color: theme(['#0e7490', '#b45309'], ['#2ce3ff', '#ffb547']),
    tooltip: { trigger: 'axis', ...tooltip() },
    legend: {
      top: 0,
      right: 4,
      itemWidth: 14,
      itemHeight: 3,
      textStyle: { color: axisText(), fontSize: 11 },
      data: ['实际产量', '计划产量'],
    },
    grid: { left: 44, right: 12, top: 34, bottom: 26 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: hours,
      axisLine: { lineStyle: { color: axisLine() } },
      axisTick: { show: false },
      axisLabel: { color: axisText(), fontSize: 10, interval: 3 },
    },
    yAxis: {
      type: 'value',
      min: 200,
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: axisText(), fontSize: 10 },
      splitLine: { lineStyle: { color: splitLine(), type: 'dashed' } },
    },
    series: [
      {
        name: '实际产量',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: actual,
        lineStyle: {
          width: 2,
          color: theme('#0e7490', '#2ce3ff'),
          shadowColor: light ? 'rgba(14, 116, 144, 0.2)' : 'rgba(44, 227, 255, 0.6)',
          shadowBlur: light ? 0 : 10,
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: light ? 'rgba(14, 116, 144, 0.24)' : 'rgba(44, 227, 255, 0.42)' },
            { offset: 1, color: light ? 'rgba(14, 116, 144, 0)' : 'rgba(44, 227, 255, 0.01)' },
          ]),
        },
      },
      {
        name: '计划产量',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: plan,
        lineStyle: { width: 1.5, type: 'dashed', color: theme('#b45309', '#ffb547'), opacity: 0.75 },
      },
    ],
  }
}

export function buildWorkshopOption(names: string[], values: number[]): EChartsOption {
  const light = isSceneLight.value
  return {
    animationDuration: 700,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...tooltip() },
    grid: { left: 48, right: 14, top: 16, bottom: 30 },
    xAxis: {
      type: 'category',
      data: names,
      axisLine: { lineStyle: { color: axisLine() } },
      axisTick: { show: false },
      axisLabel: { color: axisText(), fontSize: 10, interval: 0 },
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: axisText(), fontSize: 10 },
      splitLine: { lineStyle: { color: splitLine(), type: 'dashed' } },
    },
    series: [
      {
        type: 'bar',
        data: values,
        barWidth: 16,
        itemStyle: {
          borderRadius: [2, 2, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: light ? '#0e7490' : '#2ce3ff' },
            { offset: 1, color: light ? 'rgba(37, 99, 235, 0.3)' : 'rgba(34, 92, 255, 0.25)' },
          ]),
        },
        showBackground: true,
        backgroundStyle: { color: light ? 'rgba(30, 74, 110, 0.08)' : 'rgba(58, 148, 200, 0.08)' },
      },
    ],
  }
}

export function buildEnergyOption(energy: Array<{ name: string; value: number }>): EChartsOption {
  const total = energy.reduce((sum, item) => sum + item.value, 0)
  const palette = theme(
    ['#0e7490', '#2563eb', '#b45309', '#0d9488'],
    ['#2ce3ff', '#3d7dff', '#ffb547', '#36e0a8'],
  )
  return {
    animationDuration: 700,
    color: palette,
    tooltip: { trigger: 'item', formatter: '{b}: {c} kWh ({d}%)', ...tooltip() },
    legend: {
      bottom: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      icon: 'circle',
      textStyle: { color: axisText(), fontSize: 11 },
      // 图例同时带出占比，省去用户悬停才能看到份额
      formatter: (name) => {
        const item = energy.find((e) => e.name === name)
        if (!item || !total) return name
        return `${name}  ${((item.value / total) * 100).toFixed(1)}%`
      },
    },
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: '39%',
        style: {
          text: total.toLocaleString('zh-CN'),
          fill: theme('#0e7490', '#2ce3ff'),
          fontSize: 26,
          fontWeight: 700,
          fontFamily: 'DIN Alternate, Bahnschrift, sans-serif',
        },
      },
      {
        type: 'text',
        left: 'center',
        top: '54%',
        style: { text: '总能耗 kWh', fill: theme('#52697f', '#5c8baa'), fontSize: 11 },
      },
    ],
    series: [
      {
        type: 'pie',
        radius: ['54%', '74%'],
        center: ['50%', '46%'],
        avoidLabelOverlap: false,
        itemStyle: { borderColor: theme('#ffffff', '#07182c'), borderWidth: 3, borderRadius: 5 },
        label: { show: false },
        labelLine: { show: false },
        emphasis: { scale: true, scaleSize: 6 },
        data: energy,
      },
    ],
  }
}

/** 能耗趋势：实际与基准对比，legend 与产量趋势区分开 */
export function buildEnergyTrendOption(labels: string[], actual: number[], baseline: number[]): EChartsOption {
  const light = isSceneLight.value
  // 能耗读数集中在一个窄幅区间，Y 轴若从 0 起会把曲线压成直线；按数据区间自适应并留白。
  const values = [...actual, ...baseline]
  let yMin = 0
  let yMax = 16000
  if (values.length) {
    const low = Math.min(...values)
    const high = Math.max(...values)
    const pad = Math.max(100, Math.round((high - low) * 0.6 / 500) * 500)
    yMin = Math.max(0, low - pad)
    yMax = high + pad
  }
  const actualColor = theme('#0e7490', '#2ce3ff')
  return {
    animationDuration: 700,
    color: theme(['#0e7490', '#b45309'], ['#2ce3ff', '#ffb547']),
    tooltip: { trigger: 'axis', valueFormatter: (v) => `${Number(v).toLocaleString()} kWh`, ...tooltip() },
    legend: {
      top: 0,
      right: 4,
      itemWidth: 16,
      itemHeight: 3,
      icon: 'roundRect',
      textStyle: { color: axisText(), fontSize: 11 },
      data: ['实际能耗', '基准能耗'],
    },
    grid: { left: 56, right: 16, top: 36, bottom: 28 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: labels,
      axisLine: { lineStyle: { color: axisLine() } },
      axisTick: { show: false },
      axisLabel: { color: axisText(), fontSize: 10, interval: labels.length > 14 ? 1 : 0 },
    },
    yAxis: {
      type: 'value',
      min: yMin,
      max: yMax,
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: axisText(),
        fontSize: 10,
        formatter: (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(1)}万` : String(v)),
      },
      splitLine: { lineStyle: { color: splitLine(), type: 'dashed' } },
    },
    series: [
      {
        name: '实际能耗',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: false,
        emphasis: { focus: 'series', scale: 1.5 },
        data: actual,
        lineStyle: { width: 2.5, color: actualColor },
        itemStyle: { color: actualColor, borderColor: theme('#fff', '#07182c'), borderWidth: 1.5 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: light ? 'rgba(14, 116, 144, 0.26)' : 'rgba(44, 227, 255, 0.42)' },
            { offset: 1, color: light ? 'rgba(14, 116, 144, 0)' : 'rgba(44, 227, 255, 0.01)' },
          ]),
        },
      },
      {
        name: '基准能耗',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: baseline,
        lineStyle: { width: 1.5, type: 'dashed', color: theme('#b45309', '#ffb547'), opacity: 0.85 },
      },
    ],
  }
}

/** 车间能耗对比：实际与基准双条形，超出基准一眼可见 */
export function buildEnergyCompareOption(
  names: string[], actual: number[], baseline: number[],
): EChartsOption {
  return {
    animationDuration: 700,
    color: theme(['#0e7490', '#cbd5e1'], ['#2ce3ff', '#4e7192']),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...tooltip() },
    legend: { top: 0, right: 4, textStyle: { color: axisText(), fontSize: 11 } },
    grid: { left: 84, right: 16, top: 34, bottom: 20 },
    xAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: axisText(), fontSize: 10 },
      splitLine: { lineStyle: { color: splitLine(), type: 'dashed' } },
    },
    yAxis: {
      type: 'category',
      data: names,
      axisLine: { lineStyle: { color: axisLine() } },
      axisTick: { show: false },
      axisLabel: { color: axisText(), fontSize: 11 },
    },
    series: [
      { name: '实际能耗', type: 'bar', data: actual, barWidth: 10, itemStyle: { borderRadius: [0, 3, 3, 0] } },
      { name: '基准能耗', type: 'bar', data: baseline, barWidth: 10, itemStyle: { borderRadius: [0, 3, 3, 0] } },
    ],
  }
}

export function buildRadarOption(radar: Array<{ name: string; value: number; max: number }>): EChartsOption {
  const light = isSceneLight.value
  // 接口返回前 radar 为空：ECharts 对空 indicator 会抛错，用占位维度兜底
  const safeRadar = radar.length
    ? radar
    : [{ name: '加载中', value: 0, max: 100 }, { name: '', value: 0, max: 100 }, { name: '', value: 0, max: 100 }]
  return {
    animationDuration: 700,
    tooltip: { ...tooltip() },
    radar: {
      center: ['50%', '52%'],
      radius: '63%',
      splitNumber: 4,
      indicator: safeRadar.map((item) => ({ name: item.name, max: item.max })),
      axisName: { color: theme('#52697f', '#8fb4d0'), fontSize: 11 },
      axisLine: { lineStyle: { color: axisLine() } },
      splitLine: { lineStyle: { color: light ? 'rgba(30, 74, 110, 0.16)' : 'rgba(72, 150, 200, 0.2)' } },
      splitArea: {
        areaStyle: {
          color: light
            ? ['rgba(255, 255, 255, 0.55)', 'rgba(240, 245, 250, 0.6)']
            : ['rgba(14, 54, 88, 0.18)', 'rgba(9, 36, 64, 0.28)'],
        },
      },
    },
    series: [
      {
        type: 'radar',
        symbolSize: 4,
        data: [
          {
            value: safeRadar.map((item) => item.value),
            name: '设备健康度',
            lineStyle: { color: theme('#0e7490', '#2ce3ff'), width: 2 },
            itemStyle: { color: theme('#0e7490', '#2ce3ff') },
            areaStyle: { color: light ? 'rgba(14, 116, 144, 0.18)' : 'rgba(44, 227, 255, 0.28)' },
          },
        ],
      },
    ],
  }
}

/** 能源流向的固定顺序，保证左右节点与流带配色一致 */
export const ENERGY_FLOW_TYPES = ['电力', '天然气', '压缩空气', '蒸汽']

/** 能源流向配色与能源构成一致，节点和流带共用一套色板 */
export const energyFlowPalette = (): string[] =>
  theme(
    ['#0e7490', '#2563eb', '#b45309', '#0d9488'],
    ['#2ce3ff', '#3d7dff', '#ffb547', '#36e0a8'],
  )
