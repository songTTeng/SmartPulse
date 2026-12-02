import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'

const AXIS_TEXT = '#7198b8'
const SPLIT_LINE = 'rgba(72, 150, 200, 0.13)'
const TOOLTIP = {
  backgroundColor: 'rgba(6, 22, 40, 0.94)',
  borderColor: 'rgba(44, 227, 255, 0.35)',
  borderWidth: 1,
  textStyle: { color: '#d9ecff', fontSize: 12 },
  extraCssText: 'box-shadow: 0 0 18px rgba(0,0,0,.5);',
}

export function buildTrendOption(hours: string[], actual: number[], plan: number[]): EChartsOption {
  return {
    animationDuration: 700,
    color: ['#2ce3ff', '#ffb547'],
    tooltip: { trigger: 'axis', ...TOOLTIP },
    legend: {
      top: 0,
      right: 4,
      itemWidth: 14,
      itemHeight: 3,
      textStyle: { color: AXIS_TEXT, fontSize: 11 },
      data: ['实际产量', '计划产量'],
    },
    grid: { left: 44, right: 12, top: 34, bottom: 26 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: hours,
      axisLine: { lineStyle: { color: 'rgba(72, 150, 200, 0.28)' } },
      axisTick: { show: false },
      axisLabel: { color: AXIS_TEXT, fontSize: 10, interval: 3 },
    },
    yAxis: {
      type: 'value',
      min: 200,
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: AXIS_TEXT, fontSize: 10 },
      splitLine: { lineStyle: { color: SPLIT_LINE, type: 'dashed' } },
    },
    series: [
      {
        name: '实际产量',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: actual,
        lineStyle: { width: 2, color: '#2ce3ff', shadowColor: 'rgba(44,227,255,.6)', shadowBlur: 10 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(44, 227, 255, 0.42)' },
            { offset: 1, color: 'rgba(44, 227, 255, 0.01)' },
          ]),
        },
      },
      {
        name: '计划产量',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: plan,
        lineStyle: { width: 1.5, type: 'dashed', color: '#ffb547', opacity: 0.75 },
      },
    ],
  }
}

export function buildWorkshopOption(names: string[], values: number[]): EChartsOption {
  return {
    animationDuration: 700,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...TOOLTIP },
    grid: { left: 48, right: 14, top: 16, bottom: 30 },
    xAxis: {
      type: 'category',
      data: names,
      axisLine: { lineStyle: { color: 'rgba(72, 150, 200, 0.28)' } },
      axisTick: { show: false },
      axisLabel: { color: AXIS_TEXT, fontSize: 10, interval: 0 },
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: AXIS_TEXT, fontSize: 10 },
      splitLine: { lineStyle: { color: SPLIT_LINE, type: 'dashed' } },
    },
    series: [
      {
        type: 'bar',
        data: values,
        barWidth: 16,
        itemStyle: {
          borderRadius: [2, 2, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#2ce3ff' },
            { offset: 1, color: 'rgba(34, 92, 255, 0.25)' },
          ]),
        },
        showBackground: true,
        backgroundStyle: { color: 'rgba(58, 148, 200, 0.08)' },
      },
    ],
  }
}

export function buildEnergyOption(energy: Array<{ name: string; value: number }>): EChartsOption {
  const total = energy.reduce((sum, item) => sum + item.value, 0)
  return {
    animationDuration: 700,
    color: ['#2ce3ff', '#3d7dff', '#ffb547', '#36e0a8'],
    tooltip: { trigger: 'item', formatter: '{b}: {c} kWh ({d}%)', ...TOOLTIP },
    legend: {
      bottom: 0,
      itemWidth: 9,
      itemHeight: 9,
      itemGap: 14,
      textStyle: { color: AXIS_TEXT, fontSize: 11 },
    },
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: '40%',
        style: {
          text: total.toLocaleString('zh-CN'),
          fill: '#d9ecff',
          fontSize: 24,
          fontWeight: 700,
        },
      },
      {
        type: 'text',
        left: 'center',
        top: '54%',
        style: { text: '总能耗 kWh', fill: '#5c8baa', fontSize: 11 },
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
        itemStyle: { borderColor: '#07182c', borderWidth: 3 },
        data: energy,
      },
    ],
  }
}

export function buildRadarOption(radar: Array<{ name: string; value: number; max: number }>): EChartsOption {
  return {
    animationDuration: 700,
    tooltip: { ...TOOLTIP },
    radar: {
      center: ['50%', '52%'],
      radius: '63%',
      splitNumber: 4,
      indicator: radar.map((item) => ({ name: item.name, max: item.max })),
      axisName: { color: '#8fb4d0', fontSize: 11 },
      axisLine: { lineStyle: { color: 'rgba(72, 150, 200, 0.22)' } },
      splitLine: { lineStyle: { color: 'rgba(72, 150, 200, 0.2)' } },
      splitArea: {
        areaStyle: { color: ['rgba(14, 54, 88, 0.18)', 'rgba(9, 36, 64, 0.28)'] },
      },
    },
    series: [
      {
        type: 'radar',
        symbolSize: 4,
        data: [
          {
            value: radar.map((item) => item.value),
            name: '设备健康度',
            lineStyle: { color: '#2ce3ff', width: 2 },
            itemStyle: { color: '#2ce3ff' },
            areaStyle: { color: 'rgba(44, 227, 255, 0.28)' },
          },
        ],
      },
    ],
  }
}
