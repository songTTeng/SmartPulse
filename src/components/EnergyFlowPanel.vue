<template>
  <div class="ef-panel panel">
    <div class="ef-head">
      <div class="ef-head-main">
        <span class="ef-title">能源流向</span>
        <span class="ef-en">ENERGY FLOW</span>
      </div>
      <span class="ef-hint">{{ hint }}</span>
    </div>

    <div ref="stageRef" class="ef-stage">
      <canvas ref="canvasRef" class="ef-canvas" />

      <div ref="coreRef" class="ef-core">
        <span class="ef-core-value">{{ compact(flow.total) }}</span>
        <span class="ef-core-unit">kWh · 总能耗</span>
      </div>

      <div class="ef-column ef-sources">
        <div
          v-for="(item, index) in sources"
          :key="item.name"
          class="ef-node"
          :class="{ 'is-active': hovered?.name === item.name, 'is-dim': hovered && hovered.name !== item.name }"
          :style="{ '--node-color': palette[index] }"
          @mouseenter="hovered = { kind: 'source', name: item.name }"
          @mouseleave="hovered = null"
        >
          <i class="ef-node-dot" />
          <span class="ef-node-name">{{ item.name }}</span>
          <span class="ef-node-value">{{ compact(item.value) }}</span>
        </div>
      </div>

      <div class="ef-column ef-workshops">
        <div
          v-for="item in workshops"
          :key="item.name"
          class="ef-node"
          :class="{ 'is-active': hovered?.name === item.name, 'is-dim': hovered && hovered.name !== item.name }"
          @mouseenter="hovered = { kind: 'workshop', name: item.name }"
          @mouseleave="hovered = null"
        >
          <span class="ef-node-value">{{ compact(item.value) }}</span>
          <span class="ef-node-name">{{ item.name }}</span>
          <i class="ef-node-dot" />
        </div>
      </div>

      <div v-if="!flow.links.length" class="ef-empty">当前区间暂无能耗流向数据</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ENERGY_FLOW_TYPES, energyFlowPalette } from '@/utils/chartOptions'
import type { EnergyFlow } from '@/api/types'

const props = defineProps<{
  flow: EnergyFlow
  hint: string
}>()

interface Point { x: number; y: number }
interface Anchor extends Point { name: string }
type Hover = { kind: 'source' | 'workshop'; name: string } | null

const stageRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const coreRef = ref<HTMLDivElement | null>(null)
const hovered = ref<Hover>(null)

const palette = computed(() => energyFlowPalette())
const sources = computed(() =>
  [...props.flow.sources].sort((a, b) => ENERGY_FLOW_TYPES.indexOf(a.name) - ENERGY_FLOW_TYPES.indexOf(b.name)),
)
const workshops = computed(() => [...props.flow.workshops].sort((a, b) => b.value - a.value))

let ctx: CanvasRenderingContext2D | null = null
let sourceAnchors: Anchor[] = []
let targetAnchors: Anchor[] = []
let coreIn: Point | null = null
let coreOut: Point | null = null
let frame = 0
let observer: ResizeObserver | null = null

function compact(value: number): string {
  return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value)
}

/** 调色板是 #rrggbb，Canvas 需要带透明度的色值 */
function rgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  return `rgba(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(value.slice(4, 6), 16)}, ${alpha})`
}

/** 节点卡片是 DOM，直接从布局取锚点，窄屏和主题切换都不用重算坐标公式 */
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

  const read = (selector: string, names: string[], align: 'left' | 'right'): Anchor[] => {
    const nodes = stage.querySelectorAll<HTMLElement>(selector)
    return [...nodes].map((node, index) => {
      const box = node.getBoundingClientRect()
      return {
        x: (align === 'left' ? box.right : box.left) - rect.left + (align === 'left' ? 2 : -2),
        y: box.top + box.height / 2 - rect.top,
        name: names[index],
      }
    })
  }
  sourceAnchors = read('.ef-sources .ef-node', sources.value.map((item) => item.name), 'left')
  targetAnchors = read('.ef-workshops .ef-node', workshops.value.map((item) => item.name), 'right')
  const core = coreRef.value?.getBoundingClientRect()
  if (core) {
    const y = core.top + core.height / 2 - rect.top
    coreIn = { x: core.left - rect.left - 2, y }
    coreOut = { x: core.right - rect.left + 2, y }
  }
}

function curveOf(from: Point, to: Point): [Point, Point, Point, Point] {
  const span = to.x - from.x
  return [from, { x: from.x + span * 0.42, y: from.y }, { x: to.x - span * 0.42, y: to.y }, to]
}

function pointOn(curve: [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t
  return {
    x: u ** 3 * curve[0].x + 3 * u * u * t * curve[1].x + 3 * u * t * t * curve[2].x + t ** 3 * curve[3].x,
    y: u ** 3 * curve[0].y + 3 * u * u * t * curve[1].y + 3 * u * t * t * curve[2].y + t ** 3 * curve[3].y,
  }
}

function draw(now: number): void {
  const stage = stageRef.value
  if (!ctx || !stage || !coreIn || !coreOut) return
  const c = ctx
  const inbound = coreIn
  const outbound = coreOut
  c.clearRect(0, 0, stage.clientWidth, stage.clientHeight)

  // 先汇聚到中心、再分配到车间：10 条流带替代 24 条交叉连线，避免密集缠绕
  const paint = (from: Point, to: Point, color: string, ratio: number, weight: number, phase: number): void => {
    const curve = curveOf(from, to)
    c.beginPath()
    c.moveTo(curve[0].x, curve[0].y)
    c.bezierCurveTo(curve[1].x, curve[1].y, curve[2].x, curve[2].y, curve[3].x, curve[3].y)
    c.lineCap = 'round'
    c.lineWidth = 2 + ratio * 6
    c.strokeStyle = rgba(color, (0.06 + ratio * 0.1) * weight)
    c.stroke()
    c.lineWidth = 0.8
    c.strokeStyle = rgba(color, (0.16 + ratio * 0.2) * weight)
    c.stroke()

    // 每条流带只放一个慢速光点，拖尾压到四段，不再密集闪烁
    const head = (now / 8000 + phase) % 1
    for (let tail = 3; tail >= 0; tail--) {
      const point = pointOn(curve, (head - tail * 0.009 + 1) % 1)
      c.beginPath()
      c.arc(point.x, point.y, tail === 0 ? 1.9 : 1.3, 0, Math.PI * 2)
      c.fillStyle = rgba(color, (1 - tail / 4) * 0.5 * weight)
      c.fill()
    }
  }

  const maxSource = Math.max(1, ...sources.value.map((item) => item.value))
  const maxWorkshop = Math.max(1, ...workshops.value.map((item) => item.value))

  sourceAnchors.forEach((anchor, index) => {
    const weight = !hovered.value ? 1 : hovered.value.kind === 'source' && hovered.value.name === anchor.name ? 1.5 : 0.15
    paint(anchor, inbound, palette.value[index] ?? palette.value[0], sources.value[index].value / maxSource, weight, index * 0.21)
  })
  targetAnchors.forEach((anchor, index) => {
    const weight = !hovered.value ? 1 : hovered.value.kind === 'workshop' && hovered.value.name === anchor.name ? 1.5 : 0.15
    paint(outbound, anchor, palette.value[1], workshops.value[index].value / maxWorkshop, weight, index * 0.19)
  })
  frame = requestAnimationFrame(draw)
}

onMounted(async () => {
  await nextTick()
  measure()
  observer = new ResizeObserver(() => measure())
  if (stageRef.value) observer.observe(stageRef.value)
  frame = requestAnimationFrame(draw)
})

watch(() => props.flow, async () => {
  await nextTick()
  measure()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
})
</script>

<style scoped lang="scss">
.ef-panel { padding: 16px 22px 14px; }

.ef-head {
  display: flex; align-items: flex-end; justify-content: space-between;
  padding-bottom: 12px; border-bottom: 1px solid var(--line);
  .ef-head-main { display: flex; align-items: baseline; gap: 10px; }
  .ef-title { font-size: 15px; font-weight: 600; color: var(--text); }
  .ef-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .ef-hint { margin-left: auto; font-size: 11px; color: var(--text-dim); }
}

.ef-stage {
  position: relative; display: grid; grid-template-columns: 126px minmax(0, 1fr) 126px;
  grid-template-rows: minmax(0, 1fr); height: 210px; padding: 14px 0;
  // 两端极淡的呼吸光晕，给静态面板一点环境感，不抢数据注意力
  &::before {
    content: ''; position: absolute; inset: 0; pointer-events: none;
    background: radial-gradient(ellipse at 0% 50%, rgba(8, 145, 178, 0.1), transparent 45%),
                radial-gradient(ellipse at 100% 50%, rgba(37, 99, 235, 0.1), transparent 45%);
    animation: ef-breathe 12s ease-in-out infinite alternate;
  }
}
@keyframes ef-breathe { from { opacity: 0.35; } to { opacity: 0.75; } }

.ef-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }

.ef-core {
  position: relative; z-index: 1; grid-column: 2; grid-row: 1; justify-self: center;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  width: 116px; height: 116px; border: 1px solid var(--cyan); border-radius: 50%;
  background: radial-gradient(circle, var(--bg-stage) 40%, rgba(8, 145, 178, 0.08) 100%);
  box-shadow: 0 0 0 6px color-mix(in srgb, var(--cyan) 5%, transparent), inset 0 0 18px color-mix(in srgb, var(--cyan) 12%, transparent);
  animation: ef-core-pulse 6s ease-in-out infinite;
  .ef-core-value { font-family: var(--font-num); font-size: 22px; font-weight: 700; color: var(--cyan); }
  .ef-core-unit { margin-top: 3px; font-size: 10px; color: var(--text-dim); }
}
@keyframes ef-core-pulse {
  0%, 100% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--cyan) 4%, transparent), inset 0 0 18px color-mix(in srgb, var(--cyan) 10%, transparent); }
  50% { box-shadow: 0 0 0 10px color-mix(in srgb, var(--cyan) 8%, transparent), inset 0 0 24px color-mix(in srgb, var(--cyan) 20%, transparent); }
}

.ef-column {
  position: relative; z-index: 1; display: flex; flex-direction: column;
  justify-content: space-around; align-self: stretch; min-height: 0;
}
.ef-sources { grid-column: 1; grid-row: 1; }
.ef-workshops { grid-column: 3; grid-row: 1; }

.ef-node {
  flex: 0 0 28px; display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 11px;
  border: 1px solid var(--line); border-left: 2px solid var(--node-color, var(--cyan));
  border-radius: 4px; background: var(--bg-stage); cursor: default;
  transition: transform 0.2s, box-shadow 0.2s, opacity 0.2s;
  .ef-node-dot { flex: 0 0 auto; width: 5px; height: 5px; border-radius: 50%; background: var(--node-color, var(--cyan)); box-shadow: 0 0 6px var(--node-color, var(--cyan)); }
  .ef-node-name { flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; color: var(--text); }
  .ef-node-value { flex: 0 0 auto; font-family: var(--font-num); font-size: 12px; color: var(--text-dim); }
  &.is-active { transform: translateX(2px); border-color: var(--node-color, var(--cyan)); box-shadow: 0 0 12px color-mix(in srgb, var(--cyan) 18%, transparent); }
  &.is-dim { opacity: 0.35; }
}
.ef-workshops .ef-node { flex-direction: row; justify-content: flex-end; }

.ef-empty {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: 12px; color: var(--text-faint);
}

@media (max-width: 1280px) {
  .ef-stage { grid-template-columns: 108px minmax(0, 1fr) 108px; }
  .ef-core { width: 96px; height: 96px; .ef-core-value { font-size: 18px; } }
  .ef-node { gap: 6px; padding: 0 8px; .ef-node-name, .ef-node-value { font-size: 11px; } }
}
</style>
