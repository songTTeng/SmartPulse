<template>
  <div class="efa-panel panel">
    <div class="efa-head">
      <div class="efa-head-main">
        <span class="efa-title">能源流向分析</span>
        <span class="efa-en">ENERGY ALLUVIAL FLOW</span>
      </div>
      <div class="efa-head-stat">
        <span class="efa-total">{{ compact(flow.total) }}<em>kWh</em></span>
        <span class="efa-hint">{{ sources.length }} 类能源 → {{ workshops.length }} 个车间 · 带宽对应实际能耗</span>
      </div>
    </div>

    <div ref="stageRef" class="efa-stage">
      <canvas ref="canvasRef" class="efa-canvas" />

      <div
        v-for="node in sourceNodes"
        :key="node.name"
        class="efa-node efa-node-source"
        :class="{ 'is-active': hovered?.name === node.name, 'is-dim': hovered && hovered.name !== node.name }"
        :style="{ top: `${node.top}px`, height: `${node.height}px`, '--node-color': node.color }"
        @mouseenter="hovered = { kind: 'source', name: node.name }"
        @mouseleave="hovered = null"
      >
        <span class="efa-node-name">{{ node.name }}</span>
        <span class="efa-node-value">{{ compact(node.value) }}</span>
      </div>

      <div
        v-for="node in workshopNodes"
        :key="node.name"
        class="efa-node efa-node-workshop"
        :class="{ 'is-active': hovered?.name === node.name, 'is-dim': hovered && hovered.name !== node.name }"
        :style="{ top: `${node.top}px`, height: `${node.height}px` }"
        @mouseenter="hovered = { kind: 'workshop', name: node.name }"
        @mouseleave="hovered = null"
      >
        <span class="efa-node-value">{{ compact(node.value) }}</span>
        <span class="efa-node-name">{{ node.name }}</span>
      </div>

      <div v-if="!flow.links.length" class="efa-empty">当前筛选区间暂无能耗流向数据</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ENERGY_FLOW_TYPES, energyFlowPalette } from '@/utils/chartOptions'
import type { EnergyFlow } from '@/api/types'

const props = defineProps<{
  flow: EnergyFlow
}>()

interface FlowNode { name: string; value: number; top: number; height: number; color: string }
interface Band {
  source: string
  target: string
  value: number
  color: string
  y0: number
  h0: number
  y1: number
  h1: number
  phase: number
}
type Hover = { kind: 'source' | 'workshop'; name: string } | null

// 舞台高度与节点间距固定，节点与带子共用同一套像素坐标，宽度才能守恒
const STAGE_HEIGHT = 260
const PAD_Y = 16
const GAP = 10

const stageRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const hovered = ref<Hover>(null)

const palette = computed(() => energyFlowPalette())
const sources = computed(() =>
  [...props.flow.sources]
    .filter((item) => item.value > 0)
    .sort((a, b) => ENERGY_FLOW_TYPES.indexOf(a.name) - ENERGY_FLOW_TYPES.indexOf(b.name)),
)
const workshops = computed(() =>
  [...props.flow.workshops].filter((item) => item.value > 0).sort((a, b) => b.value - a.value),
)

/** 按流量堆叠节点、按能源顺序排列入出边：同源带子相邻，交叉最少 */
const layout = computed(() => {
  const total = props.flow.total
  if (!total || !sources.value.length || !workshops.value.length) {
    return { scale: 0, sourceNodes: [] as FlowNode[], workshopNodes: [] as FlowNode[], bands: [] as Band[] }
  }
  const maxCount = Math.max(sources.value.length, workshops.value.length)
  const scale = (STAGE_HEIGHT - PAD_Y * 2 - (maxCount - 1) * GAP) / total

  const stack = (list: Array<{ name: string; value: number }>, colorOf: (name: string, index: number) => string) => {
    const used = list.reduce((sum, item) => sum + item.value * scale, 0) + (list.length - 1) * GAP
    let y = PAD_Y + (STAGE_HEIGHT - PAD_Y * 2 - used) / 2
    return list.map((item, index): FlowNode => {
      const node = { ...item, top: y, height: item.value * scale, color: colorOf(item.name, index) }
      y += node.height + GAP
      return node
    })
  }

  const sourceNodes = stack(sources.value, (_name, index) => palette.value[index % palette.value.length])
  const workshopNodes = stack(workshops.value, () => palette.value[0])
  const sourceIndex = new Map(sources.value.map((item, index) => [item.name, index]))
  const workshopIndex = new Map(workshops.value.map((item, index) => [item.name, index]))

  const leftOffset = new Map(sourceNodes.map((node) => [node.name, node.top]))
  const rightOffset = new Map(workshopNodes.map((node) => [node.name, node.top]))
  const links = [...props.flow.links].sort(
    (a, b) =>
      (sourceIndex.get(a.source) ?? 0) - (sourceIndex.get(b.source) ?? 0) ||
      (workshopIndex.get(a.target) ?? 0) - (workshopIndex.get(b.target) ?? 0),
  )
  const bands = links.map((link, index): Band => {
    const height = link.value * scale
    const y0 = leftOffset.get(link.source) ?? PAD_Y
    const y1 = rightOffset.get(link.target) ?? PAD_Y
    leftOffset.set(link.source, y0 + height)
    rightOffset.set(link.target, y1 + height)
    return {
      ...link,
      color: palette.value[sourceIndex.get(link.source) ?? 0] ?? palette.value[0],
      y0,
      h0: height,
      y1,
      h1: height,
      phase: (index * 0.137) % 1,
    }
  })

  return { scale, sourceNodes, workshopNodes, bands }
})

const sourceNodes = computed(() => layout.value.sourceNodes)
const workshopNodes = computed(() => layout.value.workshopNodes)

let ctx: CanvasRenderingContext2D | null = null
let leftEdge = 0
let rightEdge = 0
let frame = 0
let observer: ResizeObserver | null = null

function compact(value: number): string {
  return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value)
}

function rgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  return `rgba(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(value.slice(4, 6), 16)}, ${alpha})`
}

function measure(): void {
  const stage = stageRef.value
  const canvas = canvasRef.value
  if (!stage || !canvas) return
  const rect = stage.getBoundingClientRect()
  const dpr = window.devicePixelRatio || 1
  canvas.width = Math.round(rect.width * dpr)
  canvas.height = Math.round(rect.height * dpr)
  ctx = canvas.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  const left = stage.querySelector<HTMLElement>('.efa-node-source')
  const right = stage.querySelectorAll<HTMLElement>('.efa-node-workshop')
  // 画布边界取自两侧节点的实际位置，窄屏列宽变化时不用改坐标公式
  leftEdge = (left?.getBoundingClientRect().right ?? rect.left) - rect.left + 4
  rightEdge = (right[right.length - 1]?.getBoundingClientRect().left ?? rect.right) - rect.left - 4
}

function bandPath(c: CanvasRenderingContext2D, band: Band): void {
  const span = rightEdge - leftEdge
  const cp1 = leftEdge + span * 0.38
  const cp2 = leftEdge + span * 0.62
  c.beginPath()
  c.moveTo(leftEdge, band.y0)
  c.bezierCurveTo(cp1, band.y0, cp2, band.y1, rightEdge, band.y1)
  c.lineTo(rightEdge, band.y1 + band.h1)
  c.bezierCurveTo(cp2, band.y1 + band.h1, cp1, band.y0 + band.h0, leftEdge, band.y0 + band.h0)
  c.closePath()
}

function draw(now: number): void {
  const stage = stageRef.value
  if (!ctx || !stage || !rightEdge) return
  const c = ctx
  c.clearRect(0, 0, stage.clientWidth, stage.clientHeight)

  // 先画带宽得出层次，再叠一条亮芯勾出走向；颜色按能源聚类，避免全蓝乱麻
  layout.value.bands.forEach((band) => {
    const focus = !hovered.value || hovered.value.name === band.source || hovered.value.name === band.target
    const weight = focus ? 1 : 0.12
    const gradient = c.createLinearGradient(leftEdge, 0, rightEdge, 0)
    gradient.addColorStop(0, rgba(band.color, 0.46 * weight))
    gradient.addColorStop(1, rgba(band.color, 0.24 * weight))
    bandPath(c, band)
    c.fillStyle = gradient
    c.fill()

    c.beginPath()
    c.moveTo(leftEdge, band.y0)
    c.bezierCurveTo(
      leftEdge + (rightEdge - leftEdge) * 0.38, band.y0,
      leftEdge + (rightEdge - leftEdge) * 0.62, band.y1,
      rightEdge, band.y1,
    )
    c.strokeStyle = rgba(band.color, 0.42 * weight)
    c.lineWidth = 0.8
    c.stroke()

    // 每条带子一个慢速微光，周期 15 秒，只做轻微呼吸感
    if (focus) {
      const head = (now / 15000 + band.phase) % 1
      const cp1 = leftEdge + (rightEdge - leftEdge) * 0.38
      const cp2 = leftEdge + (rightEdge - leftEdge) * 0.62
      const u = 1 - head
      const y0 = band.y0 + band.h0 / 2
      const y1 = band.y1 + band.h1 / 2
      const x = u ** 3 * leftEdge + 3 * u * u * head * cp1 + 3 * u * head * head * cp2 + head ** 3 * rightEdge
      const y = u ** 3 * y0 + 3 * u * u * head * y0 + 3 * u * head * head * y1 + head ** 3 * y1
      c.beginPath()
      c.arc(x, y, 1.6, 0, Math.PI * 2)
      c.fillStyle = rgba(band.color, 0.3)
      c.fill()
    }
  })
  frame = requestAnimationFrame(draw)
}

onMounted(async () => {
  await Promise.resolve()
  measure()
  observer = new ResizeObserver(() => measure())
  if (stageRef.value) observer.observe(stageRef.value)
  frame = requestAnimationFrame(draw)
})

watch(() => props.flow, async () => {
  await Promise.resolve()
  measure()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
})
</script>

<style scoped lang="scss">
.efa-panel { padding: 16px 22px 14px; }

.efa-head {
  display: flex; align-items: flex-end; justify-content: space-between;
  padding-bottom: 12px; border-bottom: 1px solid var(--line);
  .efa-head-main { display: flex; align-items: baseline; gap: 10px; }
  .efa-title { font-size: 15px; font-weight: 600; color: var(--text); }
  .efa-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .efa-head-stat { display: flex; align-items: baseline; gap: 12px; }
  .efa-total {
    font-family: var(--font-num); font-size: 18px; font-weight: 700; color: var(--cyan);
    em { margin-left: 4px; font-size: 11px; font-style: normal; font-weight: 400; opacity: 0.75; }
  }
  .efa-hint { font-size: 11px; color: var(--text-dim); }
}

.efa-stage {
  position: relative; height: 260px; padding-top: 0;
  background:
    linear-gradient(to right, transparent calc(50% - 1px), rgba(56, 148, 198, 0.08) 50%, transparent calc(50% + 1px));
}

.efa-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }

.efa-node {
  position: absolute; z-index: 1; display: flex; align-items: center; gap: 8px;
  padding: 0 10px; border-radius: 4px; cursor: default; overflow: hidden;
  transition: opacity 0.2s, filter 0.2s;
  .efa-node-name { flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 11px; color: var(--text); }
  .efa-node-value { flex: 0 0 auto; font-family: var(--font-num); font-size: 11px; color: var(--text-dim); }
  &.is-active { filter: brightness(1.3); }
  &.is-dim { opacity: 0.4; }
}
.efa-node-source {
  left: 0; width: 112px;
  border-left: 3px solid var(--node-color);
  background: linear-gradient(90deg, color-mix(in srgb, var(--node-color) 22%, transparent), transparent);
}
.efa-node-workshop {
  right: 0; width: 116px; justify-content: flex-end;
  border-right: 3px solid var(--cyan);
  background: linear-gradient(270deg, color-mix(in srgb, var(--cyan) 16%, transparent), transparent);
}

.efa-empty {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: 12px; color: var(--text-faint);
}

@media (max-width: 1280px) {
  .efa-node { gap: 5px; padding: 0 7px; .efa-node-name, .efa-node-value { font-size: 10px; } }
  .efa-node-source { width: 96px; }
  .efa-node-workshop { width: 98px; }
}
</style>
