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

const axisText = (): string => theme('#5b7185', '#7198b8')
const splitLine = (): string => theme('rgba(42, 96, 140, 0.14)', 'rgba(72, 150, 200, 0.13)')
const axisLine = (): string => theme('rgba(42, 96, 140, 0.22)', 'rgba(72, 150, 200, 0.28)')

const tooltip = () =>
  theme(
    {
      backgroundColor: 'rgba(255, 255, 255, 0.96)',
      borderColor: 'rgba(20, 102, 200, 0.3)',
      borderWidth: 1,
      textStyle: { color: '#1b2b3a', fontSize: 12 },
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
    color: theme(['#0891b2', '#d97706'], ['#2ce3ff', '#ffb547']),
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
          color: theme('#0891b2', '#2ce3ff'),
          shadowColor: light ? 'rgba(8, 145, 178, 0.2)' : 'rgba(44, 227, 255, 0.6)',
          shadowBlur: light ? 0 : 10,
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: light ? 'rgba(8, 145, 178, 0.24)' : 'rgba(44, 227, 255, 0.42)' },
            { offset: 1, color: light ? 'rgba(8, 145, 178, 0)' : 'rgba(44, 227, 255, 0.01)' },
          ]),
        },
      },
      {
        name: '计划产量',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: plan,
        lineStyle: { width: 1.5, type: 'dashed', color: theme('#d97706', '#ffb547'), opacity: 0.75 },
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
            { offset: 0, color: light ? '#0891b2' : '#2ce3ff' },
            { offset: 1, color: light ? 'rgba(37, 99, 235, 0.3)' : 'rgba(34, 92, 255, 0.25)' },
          ]),
        },
        showBackground: true,
        backgroundStyle: { color: light ? 'rgba(42, 96, 140, 0.08)' : 'rgba(58, 148, 200, 0.08)' },
      },
    ],
  }
}

export function buildEnergyOption(energy: Array<{ name: string; value: number }>): EChartsOption {
  const total = energy.reduce((sum, item) => sum + item.value, 0)
  return {
    animationDuration: 700,
    color: theme(
      ['#0891b2', '#2563eb', '#d97706', '#0f9d76'],
      ['#2ce3ff', '#3d7dff', '#ffb547', '#36e0a8'],
    ),
    tooltip: { trigger: 'item', formatter: '{b}: {c} kWh ({d}%)', ...tooltip() },
    legend: {
      bottom: 0,
      itemWidth: 9,
      itemHeight: 9,
      itemGap: 14,
      textStyle: { color: axisText(), fontSize: 11 },
    },
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: '40%',
        style: {
          text: total.toLocaleString('zh-CN'),
          fill: theme('#1b2b3a', '#d9ecff'),
          fontSize: 24,
          fontWeight: 700,
        },
      },
      {
        type: 'text',
        left: 'center',
        top: '54%',
        style: { text: '总能耗 kWh', fill: theme('#5b7185', '#5c8baa'), fontSize: 11 },
      },
    ],
    series: [
      {
        type: 'pie',
        radius: ['53%', '72%'],
        center: ['50%', '47%'],
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: theme('#ffffff', '#07182c'), borderWidth: 3 },
        data: energy,
      },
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
      axisName: { color: theme('#5b7185', '#8fb4d0'), fontSize: 11 },
      axisLine: { lineStyle: { color: axisLine() } },
      splitLine: { lineStyle: { color: light ? 'rgba(42, 96, 140, 0.16)' : 'rgba(72, 150, 200, 0.2)' } },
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
            lineStyle: { color: theme('#0891b2', '#2ce3ff'), width: 2 },
            itemStyle: { color: theme('#0891b2', '#2ce3ff') },
            areaStyle: { color: light ? 'rgba(8, 145, 178, 0.18)' : 'rgba(44, 227, 255, 0.28)' },
          },
        ],
      },
    ],
  }
}
