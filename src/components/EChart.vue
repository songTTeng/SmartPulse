<template>
  <div ref="chartEl" class="echart" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'

const props = defineProps<{
  option: EChartsOption
}>()

const chartEl = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (!chartEl.value) return
  // 使用 canvas 渲染；尺寸跟随容器而不是 window，适配 Arco Content 内嵌和全屏场景。
  chart = echarts.init(chartEl.value, undefined, { renderer: 'canvas' })
  chart.setOption(props.option)
  resizeObserver = new ResizeObserver(() => chart?.resize())
  resizeObserver.observe(chartEl.value)
})

// option 由父级 computed 生成，依赖变化时会返回新对象；
// 这里只需监听引用变化，去掉 deep 可避免每层递归遍历带来的额外开销。
watch(
  () => props.option,
  (option) => chart?.setOption(option, { lazyUpdate: true }),
)

onBeforeUnmount(() => {
  // 路由切换时销毁图表实例和观察器，避免残留监听造成内存泄漏。
  resizeObserver?.disconnect()
  chart?.dispose()
  chart = null
})
</script>

<style scoped lang="scss">
.echart {
  width: 100%;
  height: 100%;
}
</style>
