<template>
  <PageContainer class="dm-page">
    <div class="dm-hero panel">
      <div class="dm-hero-main">
        <div class="dm-hello">DEVICE / REALTIME MONITOR</div>
        <div class="dm-title">运行监控</div>
        <div class="dm-desc">负载、温度与振动随刷新实时变化；设备状态来自台账，异常数据自动进入告警列表。</div>
        <div class="dm-hero-actions">
          <a-button type="primary" size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新数据
          </a-button>
        </div>
      </div>
      <div class="dm-hero-stats">
        <div v-for="s in monitor.summary" :key="s.label" class="dm-stat">
          <span class="dm-stat-label">{{ s.label }}</span>
          <span class="dm-stat-value" :style="{ color: s.color }">{{ s.value }}</span>
        </div>
      </div>
    </div>

    <div class="dm-query panel">
      <div class="dm-section-head">
        <span class="dm-section-title">监控筛选</span>
        <span class="dm-section-en">MONITOR FILTER</span>
        <span class="dm-query-tip">共 {{ filtered.length }} 台在线设备</span>
      </div>
      <div class="dm-query-grid">
        <div class="dm-field">
          <label class="dm-field-label">关键词</label>
          <a-input v-model="keyword" allow-clear placeholder="设备名称 / 编号" @press-enter="onSearch" />
        </div>
        <div class="dm-field">
          <label class="dm-field-label">所属车间</label>
          <a-select v-model="query.workshop" allow-clear placeholder="全部车间">
            <a-option v-for="w in workshops" :key="w" :value="w">{{ w }}</a-option>
          </a-select>
        </div>
        <div class="dm-field">
          <label class="dm-field-label">运行状态</label>
          <a-select v-model="query.status" allow-clear placeholder="全部状态">
            <a-option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</a-option>
          </a-select>
        </div>
        <div class="dm-query-actions">
          <a-button type="primary" @click="onSearch">
            <template #icon><IconSearch /></template>
            查询
          </a-button>
          <a-button @click="onReset">
            <template #icon><IconRefresh /></template>
            重置
          </a-button>
        </div>
      </div>
    </div>

    <div class="dm-body">
      <div class="dm-cards">
        <article
          v-for="item in filtered"
          :key="item.id"
          class="dm-card panel"
          :class="{ 'is-alarm': item.status === '故障' }"
        >
          <div class="dm-card-head">
            <div>
              <div class="dm-card-name">{{ item.name }}</div>
              <div class="dm-card-code">{{ item.code }} · {{ item.workshop }}</div>
            </div>
            <a-tag size="small" :color="statusColor(item.status)">{{ item.status }}</a-tag>
          </div>
          <div class="dm-card-load">
            <div class="dm-card-label"><span>当前负载</span><b>{{ item.load }}%</b></div>
            <div class="dm-track"><div :style="{ width: item.load + '%', background: loadColor(item.load) }" /></div>
          </div>
          <div class="dm-card-metrics">
            <div><span>温度</span><b :class="{ 'is-danger': item.temperature > 75 }">{{ item.temperature }}℃</b></div>
            <div><span>振动</span><b :class="{ 'is-danger': item.vibration > 2.4 }">{{ item.vibration }} mm/s</b></div>
            <div><span>健康度</span><b>{{ item.health }}%</b></div>
            <div><span>运行时长</span><b>{{ item.runtimeHours }} h</b></div>
          </div>
          <div class="dm-card-foot">
            <span>更新于 {{ item.updatedAt }}</span>
            <a-button type="text" size="small" @click="onMaintenance(item)">派维保</a-button>
          </div>
        </article>
        <div v-if="!filtered.length" class="dm-empty panel">没有符合条件的设备</div>
      </div>

      <aside class="dm-side">
        <div class="dm-chart panel">
          <div class="dm-section-head">
            <span class="dm-section-title">车间平均负载</span>
            <span class="dm-section-en">WORKSHOP LOAD</span>
          </div>
          <div class="dm-chart-body"><EChart :option="loadOption" /></div>
        </div>
        <div class="dm-alerts panel">
          <div class="dm-section-head">
            <span class="dm-section-title">实时告警</span>
            <span class="dm-section-en">ALERTS</span>
          </div>
          <div v-for="alert in monitor.alerts" :key="alert.id" class="dm-alert" :class="alert.level">
            <div class="dm-alert-head"><span>{{ alert.device }}</span><em>{{ alert.time }}</em></div>
            <div class="dm-alert-text">{{ alert.text }}</div>
          </div>
          <div v-if="!monitor.alerts.length" class="dm-empty-text">暂无告警</div>
        </div>
      </aside>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IconRefresh, IconSearch } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import EChart from '@/components/EChart.vue'
import { getDeviceMonitor } from '@/api'
import { buildWorkshopOption } from '@/utils/chartOptions'
import type { DeviceMonitor, DeviceState } from '@/api/types'

const router = useRouter()
const workshops = ['冲压车间', '焊装车间', '涂装车间', '总装车间', '机加车间', '包装车间']
const statusOptions: DeviceState[] = ['运行', '待机', '故障']
const monitor = ref<DeviceMonitor>({ summary: [], items: [], alerts: [] })
const loading = ref(false)
const keyword = ref('')

async function loadData(): Promise<void> {
  loading.value = true
  try {
    monitor.value = await getDeviceMonitor()
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => { void loadData() })

const query = reactive({ workshop: '', status: '' })
const applied = ref({ ...query })
const filterText = ref('')

function onSearch(): void {
  applied.value = { ...query }
  filterText.value = keyword.value.trim().toLowerCase()
}
function onReset(): void {
  query.workshop = ''
  query.status = ''
  keyword.value = ''
  onSearch()
}

const filtered = computed(() => monitor.value.items.filter((item) => {
  if (filterText.value && !`${item.name} ${item.code}`.toLowerCase().includes(filterText.value)) return false
  if (applied.value.workshop && item.workshop !== applied.value.workshop) return false
  if (applied.value.status && item.status !== applied.value.status) return false
  return true
}))

const loadOption = computed(() => {
  const names = workshops.filter((w) => monitor.value.items.some((i) => i.workshop === w))
  const values = names.map((w) => {
    const rows = monitor.value.items.filter((i) => i.workshop === w)
    return Math.round(rows.reduce((sum, i) => sum + i.load, 0) / rows.length)
  })
  return buildWorkshopOption(names, values)
})

function statusColor(status: DeviceState): string {
  const map: Record<DeviceState, string> = { 运行: 'green', 待机: 'arcoblue', 故障: 'red', 停用: 'gray' }
  return map[status]
}
function loadColor(load: number): string {
  return load > 85 ? 'var(--red)' : load > 65 ? 'var(--amber)' : 'var(--cyan)'
}
function onMaintenance(item: DeviceMonitor['items'][number]): void {
  void router.push({ name: 'Maintenance', query: { deviceId: item.id } })
}
</script>

<style scoped lang="scss">
.dm-page { display: flex; flex-direction: column; gap: 16px; > .panel { flex: 0 0 auto; } }

.dm-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .dm-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .dm-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); letter-spacing: 1px; }
  .dm-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .dm-hero-actions { margin-top: 14px; :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; } }
  .dm-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .dm-stat {
    min-width: 92px; padding: 10px 14px; border: 1px solid var(--line);
    border-radius: 6px; background: var(--bg-stage); text-align: center;
  }
  .dm-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
  .dm-stat-value { display: block; margin-top: 4px; font-family: var(--font-num); font-size: 22px; font-weight: 700; }
}

.dm-section-head {
  display: flex; align-items: center; gap: 12px; padding-bottom: 12px;
  margin-bottom: 14px; border-bottom: 1px solid var(--line);
  .dm-section-title { font-size: 15px; font-weight: 600; color: var(--text); }
  .dm-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .dm-query-tip { margin-left: auto; font-size: 12px; color: var(--text-dim); }
}

.dm-query {
  padding: 20px 24px 22px;
  .dm-query-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 20px; }
  .dm-field { display: flex; flex-direction: column; gap: 8px; min-width: 0; .dm-field-label { font-size: 12px; color: var(--text-dim); } }
  .dm-query-actions { grid-column: 1 / -1; display: flex; gap: 12px; padding-top: 2px; }
  :deep(.arco-input-wrapper), :deep(.arco-select-view) {
    background: var(--bg-stage) !important; border-color: var(--line) !important; color: var(--text) !important;
    &:hover { border-color: var(--line-strong) !important; }
  }
  :deep(.arco-input), :deep(.arco-select-view-value) { color: var(--text) !important; }
  :deep(.arco-input::placeholder) { color: var(--text-faint) !important; }
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
}

.dm-body { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
.dm-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.dm-card {
  padding: 14px 16px;
  &.is-alarm { border-color: var(--red); }
  .dm-card-head { display: flex; justify-content: space-between; gap: 10px; }
  .dm-card-name { font-size: 14px; font-weight: 600; color: var(--text); }
  .dm-card-code { margin-top: 4px; font-size: 11px; color: var(--text-faint); }
  .dm-card-load { margin-top: 14px; }
  .dm-card-label { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-dim); b { font-family: var(--font-num); color: var(--text); } }
  .dm-track { height: 6px; margin-top: 6px; border-radius: 3px; background: var(--bg-glow); overflow: hidden; div { height: 100%; border-radius: 3px; transition: width 0.4s ease; } }
  .dm-card-metrics {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 14px;
    div { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-faint); }
    b { font-family: var(--font-num); font-weight: 500; color: var(--text-dim); }
    .is-danger { color: var(--red); }
  }
  .dm-card-foot {
    display: flex; justify-content: space-between; align-items: center;
    margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--line);
    font-size: 11px; color: var(--text-faint);
    :deep(.arco-btn-text) { color: var(--cyan); font-size: 12px; }
  }
}

.dm-side { display: flex; flex-direction: column; gap: 16px; }
.dm-chart, .dm-alerts { padding: 18px 20px; }
.dm-chart-body { height: 240px; }
.dm-alert {
  padding: 10px; margin-bottom: 8px; border-radius: 6px;
  border-left: 3px solid var(--amber); background: var(--bg-stage);
  &.danger { border-left-color: var(--red); }
  .dm-alert-head { display: flex; justify-content: space-between; font-size: 12px; color: var(--text); em { font-style: normal; font-family: var(--font-num); color: var(--text-faint); } }
  .dm-alert-text { margin-top: 4px; font-size: 11px; color: var(--text-dim); }
}
.dm-empty, .dm-empty-text { padding: 40px 0; text-align: center; font-size: 12px; color: var(--text-faint); }

@media (max-width: 1280px) { .dm-body { grid-template-columns: minmax(0, 1fr); } }
</style>
