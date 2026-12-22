<template>
  <div ref="screenRoot" class="cockpit-root">
    <div class="screen-viewport">
      <div
        class="screen-canvas"
        :style="{
          transform: `translateX(${offsetX}px) scale(${scale})`,
          height: `${canvasHeight}px`,
        }"
      >
        <header class="screen-header">
          <div class="header-side">
            <div class="side-item">
              <span class="side-label">SYSTEM STATUS</span>
              <span class="side-value"><i class="status-dot" />运行正常</span>
            </div>
            <div class="side-item">
              <span class="side-label">DATA LATENCY</span>
              <span class="side-value">0.8 s</span>
            </div>
          </div>

          <div class="header-center">
            <h1 class="header-title">智造脉搏</h1>
            <div class="header-subtitle">SMART PULSE · DIGITAL TWIN COCKPIT</div>
          </div>

          <div class="header-side right">
            <div class="side-item">
              <span class="side-label">DATE</span>
              <span class="side-value">{{ dateText }}</span>
            </div>
            <div class="side-item">
              <span class="side-label">TIME</span>
              <span class="side-value">{{ timeText }}</span>
            </div>
          </div>
        </header>

        <main class="screen-body">
          <aside class="screen-column">
            <PanelBox class="panel-metrics" title="核心生产指标" en="Key Metrics" code="01 / KPI">
              <div class="metric-grid">
                <div v-for="metric in data.metrics" :key="metric.label" class="metric-card">
                  <span class="metric-label">{{ metric.label }}</span>
                  <span class="metric-value">{{ formatMetric(metric) }}<small>{{ metric.unit }}</small></span>
                  <span class="metric-trend" :class="metric.direction">
                    {{ metric.direction === 'up' ? '▲' : '▼' }} {{ metric.change }} 较昨日
                  </span>
                </div>
              </div>
            </PanelBox>

            <PanelBox class="panel-trend" title="24 小时产能趋势" en="Output Trend" code="02 / TREND">
              <EChart :option="trendOption" />
            </PanelBox>

            <PanelBox class="panel-workshop" title="各车间产量分布" en="Workshop Output" code="03 / UNIT">
              <EChart :option="workshopOption" />
            </PanelBox>

            <PanelBox class="panel-rank" title="产线效率排行" en="Line Efficiency" code="04 / RANK">
              <div class="rank-list">
                <div v-for="(item, index) in data.rank" :key="item.name" class="rank-item">
                  <span class="rank-index">{{ String(index + 1).padStart(2, '0') }}</span>
                  <span class="rank-name">{{ item.name }}</span>
                  <div class="rank-track"><div class="rank-fill" :style="{ width: `${item.value}%` }" /></div>
                  <span class="rank-value">{{ item.value.toFixed(0) }}%</span>
                </div>
              </div>
            </PanelBox>
          </aside>

          <section class="screen-center">
            <div class="stage-wrap">
              <ThreeScene :view="viewMode" :show-top-data="showTopData" />
              <div class="stage-hud">
                <div class="stage-caption">
                  <div class="caption-title">车间产线数字孪生 · 实时态势</div>
                  <div class="caption-sub">FACTORY FLOOR DIGITAL TWIN / LIVE OVERVIEW</div>
                </div>
                <div class="stage-metrics">
                  <div v-for="stat in data.stageStats" :key="stat.label" class="stage-metric">
                    <div class="num">{{ stat.value }}</div>
                    <div class="label">{{ stat.label }}</div>
                  </div>
                </div>
                <div class="stage-legend">
                  <span><i class="legend-dot" style="background: #2ce3ff; box-shadow: 0 0 8px #2ce3ff" />运行机台</span>
                  <span><i class="legend-dot" style="background: #ffb547; box-shadow: 0 0 8px #ffb547" />告警机台</span>
                  <span><i class="legend-dot" style="background: #3d7dff; box-shadow: 0 0 8px #3d7dff" />待机 / AGV 物流</span>
                </div>
                <div class="stage-tip">移动鼠标切换视角 · 数据每 2.6 秒刷新</div>
              </div>
              <StageControls
                v-model:view="viewMode"
                v-model:showTopData="showTopData"
                v-model:position="controlsPosition"
              />
            </div>

            <div class="ticker">
              <span class="ticker-label">实时播报</span>
              <div class="ticker-viewport">
                <div class="ticker-track">
                  <template v-for="copy in 2" :key="copy">
                    <span v-for="(item, index) in data.ticker" :key="`${copy}-${index}`" v-html="item" />
                  </template>
                </div>
              </div>
            </div>
          </section>

          <aside class="screen-column">
            <PanelBox class="panel-energy" title="能源消耗结构" en="Energy Mix" code="05 / ENERGY">
              <EChart :option="energyOption" />
            </PanelBox>
            <PanelBox class="panel-radar" title="设备健康度评估" en="Equipment Health" code="06 / HEALTH">
              <EChart :option="radarOption" />
            </PanelBox>
            <PanelBox class="panel-alert" title="实时告警事件" en="Live Alerts" code="07 / ALERT">
              <div class="alert-list">
                <div v-for="(alert, index) in data.alerts" :key="`${alert.time}-${index}`" class="alert-item" :class="alert.level">
                  <span class="alert-time">{{ alert.time }}</span>
                  <span class="alert-text">{{ alert.text }}</span>
                  <span class="alert-level">{{ levelLabel(alert.level) }}</span>
                </div>
              </div>
            </PanelBox>
          </aside>
        </main>

        <footer class="screen-footer">
          <span>INDUSTRIAL IOT PLATFORM · V2.4.0</span>
          <span>数据来源：MES / SCADA / WMS / EMS</span>
          <span>© 2026 SMART FACTORY · ALL RIGHTS RESERVED</span>
        </footer>
      </div>
    </div>

    <!-- 四角点击热区：全屏时退出，非全屏时进入；默认透明，悬停才显示角标提示 -->
    <button
      v-for="corner in CORNERS"
      :key="corner"
      class="corner-exit"
      :class="`corner-${corner}`"
      type="button"
      :title="isFullscreen ? '点击退出全屏' : '点击进入全屏'"
      :aria-label="isFullscreen ? '退出全屏' : '全屏展示'"
      @click="toggleFullscreen"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PanelBox from '@/components/PanelBox.vue'
import EChart from '@/components/EChart.vue'
import ThreeScene from '@/components/ThreeScene.vue'
import StageControls from '@/components/StageControls.vue'
import type { ControlsPosition, ViewMode } from '@/types/stage'
import { useScreenScale } from '@/composables/useScreenScale'
import { useDashboardData } from '@/composables/useDashboardData'
import type { Metric } from '@/composables/useDashboardData'
import { buildEnergyOption, buildRadarOption, buildTrendOption, buildWorkshopOption } from '@/utils/chartOptions'
import { isCockpitActive } from '@/composables/useAppBackground'
import { ensureCockpitReturnPath, takeCockpitReturnPath } from '@/composables/useCockpitReturn'

const router = useRouter()

// 在 setup 阶段标记驾驶舱：子组件（EChart / ThreeScene）挂载时即可读到固定深色主题
isCockpitActive.value = true

const screenRoot = ref<HTMLElement | null>(null)
const isFullscreen = ref(false)
const CORNERS = ['tl', 'tr', 'bl', 'br']

const { scale, offsetX, canvasHeight } = useScreenScale(screenRoot, 1920, 1080)
const { data, now } = useDashboardData()

// 中间 3D 区域的单一状态源：机位、顶部数据显隐、控制条停靠位置
const viewMode = ref<ViewMode>('overview')
const showTopData = ref(true)
const controlsPosition = ref<ControlsPosition>('bottom')

const dateText = computed(() => {
  const value = now.value
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
})
const timeText = computed(() => now.value.toLocaleTimeString('zh-CN', { hour12: false }))

const trendOption = computed(() => buildTrendOption(data.trendHours, data.trendActual, data.trendPlan))
const workshopOption = computed(() => buildWorkshopOption(data.workshops, data.workshopValues))
const energyOption = computed(() => buildEnergyOption(data.energy))
const radarOption = computed(() => buildRadarOption(data.radar))

function formatMetric(metric: Metric): string {
  if (metric.unit === '%') return metric.value.toFixed(1)
  return Math.round(metric.value).toLocaleString('zh-CN')
}

function levelLabel(level: 'info' | 'warn' | 'danger'): string {
  return level === 'danger' ? '严重' : level === 'warn' ? '警告' : '通知'
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else {
      // 从驾驶舱内点全屏时，用浏览器历史兜底记录来源页
      ensureCockpitReturnPath()
      await screenRoot.value?.requestFullscreen()
    }
  } catch {
    // 浏览器拒绝全屏时静默处理
  }
}

function onFullscreenChange() {
  const wasFullscreen = isFullscreen.value
  isFullscreen.value = document.fullscreenElement === screenRoot.value
  // 退出全屏（按钮或 Esc）后回到进入前的页面
  if (wasFullscreen && !isFullscreen.value) {
    router.push(takeCockpitReturnPath())
  }
}

onMounted(() => document.addEventListener('fullscreenchange', onFullscreenChange))
onBeforeUnmount(() => {
  isCockpitActive.value = false
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (document.fullscreenElement === screenRoot.value) {
    document.exitFullscreen().catch(() => {})
  }
})
</script>
