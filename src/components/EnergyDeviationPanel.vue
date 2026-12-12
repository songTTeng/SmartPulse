<template>
  <div class="ed-panel panel">
    <div class="ed-head">
      <div class="ed-head-main">
        <span class="ed-title">能耗基准偏离</span>
        <span class="ed-en">DEVIATION HEATMAP</span>
      </div>
      <div class="ed-head-side">
        <div class="ed-legend">
          <span>节能</span>
          <i class="ed-legend-bar" />
          <span>超标</span>
        </div>
        <span class="ed-summary">{{ hovered ? hoveredText : summaryText }}</span>
      </div>
    </div>

    <div class="ed-stage">
      <div class="ed-grid" :style="{ gridTemplateColumns: `108px repeat(${dates.length}, minmax(0, 1fr))` }">
        <div class="ed-cell ed-corner">车间 / 日期</div>
        <div v-for="date in dates" :key="date" class="ed-cell ed-col-head">{{ date.slice(5) }}</div>

        <template v-for="workshop in workshops" :key="workshop">
          <div class="ed-cell ed-row-head">{{ workshop }}</div>
          <div
            v-for="date in dates"
            :key="`${workshop}-${date}`"
            class="ed-cell ed-data"
            :class="{ 'ed-hot': Math.abs(rateOf(workshop, date)) >= 10 }"
            :style="cellStyle(workshop, date)"
            @mouseenter="hovered = cellOf(workshop, date)"
            @mouseleave="hovered = null"
          >
            {{ formatRate(rateOf(workshop, date)) }}
          </div>
        </template>
      </div>
      <div v-if="!rows.length" class="ed-empty">当前筛选区间暂无能耗数据</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { isSceneLight } from '@/composables/useAppBackground'
import type { EnergyDeviation } from '@/api/types'

const props = defineProps<{
  rows: EnergyDeviation[]
}>()

const hovered = ref<EnergyDeviation | null>(null)

const dates = computed(() => [...new Set(props.rows.map((item) => item.date))].sort())
const workshops = computed(() => [...new Set(props.rows.map((item) => item.workshop))])
const cells = computed(() => new Map(props.rows.map((item) => [`${item.date}|${item.workshop}`, item])))

function cellOf(workshop: string, date: string): EnergyDeviation | null {
  return cells.value.get(`${date}|${workshop}`) ?? null
}

function rateOf(workshop: string, date: string): number {
  return cellOf(workshop, date)?.rate ?? 0
}

function formatRate(value: number): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(0)}%`
}

function rgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  return `rgba(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(value.slice(4, 6), 16)}, ${alpha})`
}

/** 偏离越大颜色越饱和，正负分用红绿：一眼定位超标格 */
function cellStyle(workshop: string, date: string): Record<string, string> {
  const rate = rateOf(workshop, date)
  const ratio = Math.min(1, Math.abs(rate) / 16)
  const light = isSceneLight.value
  const color = rate > 0
    ? (light ? '#d92d3c' : '#ff5470')
    : (light ? '#0f9d76' : '#36e0a8')
  return {
    background: rgba(color, 0.1 + ratio * 0.6),
    color: rate > 0 && ratio > 0.6 ? '#ffffff' : 'var(--text)',
    fontWeight: ratio > 0.6 ? '600' : '400',
  }
}

const summaryText = computed(() => {
  const over = props.rows.filter((item) => item.rate > 10).length
  const peak = props.rows.reduce((max, item) => Math.max(max, item.rate), 0)
  return `超标 ${over} 格 · 最大偏离 +${peak.toFixed(1)}%`
})

const hoveredText = computed(() => {
  const item = hovered.value
  if (!item) return ''
  return `${item.date} · ${item.workshop}　实际 ${item.actual.toLocaleString()} / 基准 ${item.baseline.toLocaleString()} kWh　${item.rate > 0 ? '+' : ''}${item.rate.toFixed(1)}%`
})
</script>

<style scoped lang="scss">
.ed-panel { padding: 16px 22px 14px; }

.ed-head {
  display: flex; align-items: flex-end; justify-content: space-between;
  padding-bottom: 12px; border-bottom: 1px solid var(--line);
  .ed-head-main { display: flex; align-items: baseline; gap: 10px; }
  .ed-title { font-size: 15px; font-weight: 600; color: var(--text); }
  .ed-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .ed-head-side { display: flex; align-items: center; gap: 16px; }
  .ed-legend {
    display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-dim);
    .ed-legend-bar {
      width: 88px; height: 6px; border-radius: 3px;
      background: linear-gradient(90deg, #0f9d76, rgba(120, 140, 150, 0.3), #d92d3c);
    }
  }
  .ed-summary { font-size: 11px; color: var(--text-dim); font-variant-numeric: tabular-nums; }
}

.ed-stage { position: relative; padding-top: 12px; }

.ed-grid { display: grid; gap: 4px; }

.ed-cell {
  display: flex; align-items: center; justify-content: center;
  min-width: 0; height: 30px; border-radius: 3px;
  font-family: var(--font-num); font-size: 11px; color: var(--text-dim);
}
.ed-corner { font-size: 10px; color: var(--text-faint); }
.ed-col-head { font-size: 10px; color: var(--text-dim); }
.ed-row-head { justify-content: flex-start; padding-left: 4px; font-size: 11px; color: var(--text); }

.ed-data {
  border: 1px solid transparent; cursor: default;
  transition: border-color 0.15s, transform 0.15s;
  &.ed-hot { font-weight: 600; }
  &:hover { border-color: var(--cyan); transform: scale(1.06); z-index: 1; }
}

.ed-empty {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: 12px; color: var(--text-faint);
}

@media (max-width: 1280px) {
  .ed-grid { gap: 2px; }
  .ed-cell { height: 26px; font-size: 10px; }
}
</style>
