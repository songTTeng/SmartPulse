/**
 * Mock 数据来源
 * ------------------------------------------------------------------
 * 把原先散落在各页面里的本地数据生成逻辑集中到这里。
 * 每个 fetch 函数在被调用时基于内部状态推进一次，模拟真实接口的"数据更新"，
 * 这样页面只要定时请求，就能得到和之前一致的动态波动效果。
 */
import type {
  DashboardData, HomeRealtime, ProductionOverview,
  WorkOrder, WorkOrderQuery, WorkOrderPayload, WorkOrderUpdatePayload, OrderStatus, OrderPriority,
  ProductionPlan, PlanStatus, PlanQuery,
  DispatchTask, TaskStatus, TaskQuery, TaskDispatchPayload, TaskUpdatePayload, TaskStatusPayload,
  Device, DeviceState, DeviceQuery, DevicePayload, DeviceUpdatePayload, DeviceStatusPayload, DeviceMonitor,
  MaintenanceOrder, MaintenanceStatus, MaintenancePriority, MaintenanceQuery, MaintenancePayload,
  MaintenanceUpdatePayload, MaintenanceStatusPayload,
  EnergyReading, EnergyType, EnergyQuery, EnergyOverview, EnergyAnalysis, EnergyFlow, EnergyDeviation,
  QualityCheck, QualityQuery, QualityPayload, QualityUpdatePayload, QualityResultPayload, Traceability, QualityStage,
  SysParam, ParamPayload, DictItem, DictPayload, DictUpdatePayload,
  NoticeSetting, NoticePayload, NoticeUpdatePayload, RolePayload, RoleUpdatePayload,
  LoginPayload, LoginResult, WorkOrderImportResult, Attachment,
  MenuManageItem, MenuUpdatePayload, MenuCreatePayload,
  PageParams, PageResult,
} from '../types'
import type { MenuItem, MenuOverride } from '../../config/menu'
import {
  getBaseMenuConfig, flattenMenu, findMenuPath, loadCustomMenus, saveCustomMenus,
  loadMenuOverrides, saveMenuOverrides, loadParentOverrides, saveParentOverrides, resetMenuOverrides,
} from '../../config/menu'
import {
  loadRoles, saveRoles, loadUsers, saveUsers, getCurrentUser, setCurrentUserId, resetAccessConfig,
} from '../../config/permission'
import type { SysRole, SysUser, CurrentUserView, RoleMenuPayload, UserRolePayload } from '../types'

const pad = (v: number) => String(v).padStart(2, '0')
const clockLabel = () => new Date().toTimeString().slice(0, 8)
const dayLabel = (offset = 0) => {
  const d = new Date(Date.now() + offset * 86400000)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
const jitter = (v: number, amount: number, decimals = 0) =>
  Number((v + (Math.random() - 0.45) * amount).toFixed(decimals))

// ============ 首页 / 驾驶舱大屏数据 ============
let dashboardState: DashboardData | null = null

function createDashboard(): DashboardData {
  const hours = Array.from({ length: 24 }, (_, i) => `${pad(i)}:00`)
  const trendPlan = hours.map((_, i) => 320 + Math.round(Math.sin((i / 24) * Math.PI * 2) * 55))
  const t = (sec: number) => clockLabelSec(Date.now() - sec * 1000)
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
      { name: '电力', value: 1420 }, { name: '天然气', value: 628 },
      { name: '压缩空气', value: 418 }, { name: '蒸汽', value: 282 },
    ],
    radar: [
      { name: '稼动率', value: 92, max: 100 }, { name: '完好率', value: 88, max: 100 },
      { name: '能效', value: 78, max: 100 }, { name: '节拍达成', value: 85, max: 100 },
      { name: '维护响应', value: 94, max: 100 }, { name: '质量稳定性', value: 90, max: 100 },
    ],
    rank: [
      { name: '总装一线', value: 98 }, { name: '焊装 A 线', value: 94 },
      { name: '冲压二线', value: 89 }, { name: '涂装一线', value: 83 }, { name: '机加三线', value: 76 },
    ],
    alerts: [
      { time: t(42), text: '涂装车间 3 号烘干炉温度波动异常', level: 'danger' },
      { time: t(186), text: '总装一线 AGV-07 电量低于 20%', level: 'warn' },
      { time: t(420), text: '焊装车间机器人 R12 完成预防性维护', level: 'info' },
      { time: t(705), text: '空压站压力恢复至标准区间', level: 'info' },
      { time: t(980), text: '冲压车间原料批次校验通过', level: 'info' },
    ],
    ticker: [
      '生产计划完成率 <b>96.8%</b>', '当前在线设备 <b>284 / 295</b> 台',
      '今日累计产量 <b>12,846</b> 件', '质量异常待处理 <b>3</b> 项',
      '能耗较昨日下降 <b>2.7%</b>', '订单交付准时率 <b>99.1%</b>',
    ],
    stageStats: [
      { label: '接入设备总数', value: '295' }, { label: '实时数据流', value: '1,842 /s' },
      { label: '数字孪生节点', value: '28' }, { label: '系统运行时长', value: '128 天' },
    ],
  }
}

function clockLabelSec(ts: number): string {
  const d = new Date(ts)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function advanceDashboard(d: DashboardData): DashboardData {
  d.metrics[0].value += Math.floor(Math.random() * 9) + 2
  d.metrics[1].value = Math.min(99.9, jitter(d.metrics[1].value, 0.25, 1))
  d.metrics[2].value = Number(Math.min(99.5, Math.max(93, jitter(d.metrics[2].value, 0.6, 1))).toFixed(1))
  d.metrics[3].value = Math.max(2400, jitter(d.metrics[3].value, 14))
  const hour = new Date().getHours()
  d.trendActual[hour] = Math.max(240, jitter(d.trendActual[hour], 26))
  d.workshopValues = d.workshopValues.map((v) => Math.max(400, jitter(v, 26)))
  d.energy = d.energy.map((item) => ({ ...item, value: Math.max(120, jitter(item.value, 12)) }))
  d.radar = d.radar.map((item) => ({ ...item, value: Math.min(99, Math.max(65, jitter(item.value, 2))) }))
  d.rank = [...d.rank]
    .map((item) => ({ ...item, value: Math.min(100, Math.max(60, jitter(item.value, 2))) }))
    .sort((a, b) => b.value - a.value)
  return structuredClone(d)
}

export function fetchDashboard(): DashboardData {
  if (!dashboardState) dashboardState = createDashboard()
  else advanceDashboard(dashboardState)
  return structuredClone(dashboardState)
}

// ============ 首页实时区 ============
let homeState: HomeRealtime | null = null

function createHome(): HomeRealtime {
  const labels: string[] = []
  const flows: number[] = []
  for (let i = 11; i >= 0; i--) {
    labels.push(clockLabelSec(Date.now() - i * 2 * 1000))
    flows.push(1500 + Math.round(Math.random() * 600))
  }
  return {
    kpiValues: [12846, 98.6, 96.2, 2748],
    sparks: [
      [12, 16, 14, 20, 18, 24, 22, 28], [18, 17, 20, 19, 22, 21, 24, 25],
      [14, 18, 16, 19, 17, 21, 20, 23], [22, 20, 24, 21, 19, 17, 18, 15],
    ],
    bars: [
      { label: '一车间', value: 76, c1: '#2ce3ff', c2: '#1466c8' },
      { label: '二车间', value: 92, c1: '#36e0a8', c2: '#12856b' },
      { label: '三车间', value: 64, c1: '#3d7dff', c2: '#2240b0' },
      { label: '四车间', value: 84, c1: '#2ce3ff', c2: '#1466c8' },
      { label: '五车间', value: 70, c1: '#ffb547', c2: '#b56a12' },
      { label: '六车间', value: 88, c1: '#36e0a8', c2: '#12856b' },
    ],
    rings: [
      { label: '设备健康度', value: 96.2, color: '#2ce3ff' },
      { label: '能源效率', value: 88.5, color: '#36e0a8' },
      { label: '计划达成率', value: 92.4, color: '#ffb547' },
    ],
    throughput: flows[flows.length - 1],
    timeLabels: labels,
    flowData: flows,
  }
}

function advanceHome(h: HomeRealtime): void {
  const bases = [12846, 98.6, 96.2, 2748]
  h.kpiValues = h.kpiValues.map((v, i) => {
    const ratio = bases[i] === 12846 || bases[i] === 2748 ? 0.012 : 0.004
    return Math.max(0, v + (Math.random() - 0.5) * bases[i] * ratio)
  })
  h.bars.forEach((bar) => { bar.value = Math.min(100, Math.max(35, bar.value + (Math.random() - 0.5) * 16)) })
  h.rings.forEach((ring) => { ring.value = Math.min(99.9, Math.max(70, ring.value + (Math.random() - 0.5) * 2.4)) })
  const next = 1500 + Math.round(Math.random() * 600)
  h.timeLabels = [...h.timeLabels.slice(1), clockLabel()]
  h.flowData = [...h.flowData.slice(1), next]
  h.throughput = next
  h.sparks = h.sparks.map((s) => [...s.slice(1), Math.max(8, Math.min(28, s[s.length - 1] + (Math.random() - 0.5) * 8))])
}

export function fetchHomeRealtime(): HomeRealtime {
  if (!homeState) homeState = createHome()
  else advanceHome(homeState)
  return structuredClone(homeState)
}

// ============ 产线总览 ============
let productionState: ProductionOverview | null = null
let eventId = 0
const eventTemplates = [
  { text: '工单投产，节拍稳定', level: 'done' as const },
  { text: '完成批次质检，全部合格', level: 'done' as const },
  { text: '设备参数自动校准完成', level: 'info' as const },
  { text: '物料补给到位，继续生产', level: 'info' as const },
  { text: '检测到节拍波动，已自动补偿', level: 'warn' as const },
  { text: '工位传感器信号异常，请检查', level: 'warn' as const },
  { text: '换型指令下发，产线切换中', level: 'info' as const },
]

function createProduction(): ProductionOverview {
  const labels: string[] = []
  const actual: number[] = []
  const target: number[] = []
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.now() - i * 3600 * 1000)
    labels.push(`${pad(d.getHours())}:00`)
    actual.push(1500 + Math.round(Math.random() * 600))
    target.push(1800 + Math.round(Math.random() * 120))
  }
  return {
    kpiValues: [12846, 98.6, 92.4, 36],
    sparks: [
      [12, 16, 14, 20, 18, 24, 22, 28], [18, 17, 20, 19, 22, 21, 24, 25],
      [14, 18, 16, 19, 17, 21, 20, 23], [22, 20, 24, 21, 19, 17, 18, 15],
    ],
    lines: [
      { name: '总装一线', order: 'WO-2408-013', state: 'run', takt: 42, output: 2180, progress: 86, oee: 94.2 },
      { name: '总装二线', order: 'WO-2408-014', state: 'run', takt: 45, output: 1960, progress: 74, oee: 91.8 },
      { name: '焊装线', order: 'WO-2408-009', state: 'alarm', takt: 38, output: 1520, progress: 62, oee: 83.5 },
      { name: '涂装线', order: 'WO-2408-011', state: 'run', takt: 55, output: 1740, progress: 78, oee: 89.6 },
      { name: '冲压线', order: 'WO-2408-007', state: 'idle', takt: 30, output: 980, progress: 45, oee: 76.2 },
      { name: '包装线', order: 'WO-2408-016', state: 'run', takt: 36, output: 2320, progress: 92, oee: 95.1 },
    ],
    events: [
      { id: ++eventId, time: clockLabel(), line: '焊装线', text: '工位传感器信号异常，请检查', level: 'warn' },
      { id: ++eventId, time: clockLabel(), line: '总装一线', text: '完成批次质检，全部合格', level: 'done' },
      { id: ++eventId, time: clockLabel(), line: '涂装线', text: '物料补给到位，继续生产', level: 'info' },
      { id: ++eventId, time: clockLabel(), line: '包装线', text: '工单投产，节拍稳定', level: 'done' },
      { id: ++eventId, time: clockLabel(), line: '冲压线', text: '产线进入待机，等待排程', level: 'info' },
    ],
    throughput: actual[actual.length - 1],
    trendLabels: labels,
    trendActual: actual,
    trendTarget: target,
    funnelStages: [
      { name: '上料', value: 12846 }, { name: '冲压', value: 12580 },
      { name: '焊装', value: 12240 }, { name: '涂装', value: 12010 },
      { name: '总装', value: 11860 }, { name: '成品', value: 11680 },
    ],
  }
}

function makeEvent(p: ProductionOverview) {
  const t = eventTemplates[Math.floor(Math.random() * eventTemplates.length)]
  const line = p.lines[Math.floor(Math.random() * p.lines.length)]
  return { id: ++eventId, time: clockLabel(), line: line.name, text: t.text, level: t.level }
}

function advanceProduction(p: ProductionOverview): void {
  const targets = [12846, 98.6, 92.4, 36]
  const ratios = [0.012, 0.004, 0.004, 0.06]
  p.kpiValues = p.kpiValues.map((v, i) => Math.max(0, v + (Math.random() - 0.5) * targets[i] * ratios[i]))
  p.sparks = p.sparks.map((s) => [...s.slice(1), Math.max(8, Math.min(28, s[s.length - 1] + (Math.random() - 0.5) * 8))])
  p.lines.forEach((line) => {
    if (Math.random() < 0.08) {
      const states = ['run', 'run', 'run', 'idle', 'alarm'] as const
      line.state = states[Math.floor(Math.random() * states.length)]
    }
    line.takt = Math.max(28, Math.min(60, line.takt + Math.round((Math.random() - 0.5) * 4)))
    line.output += Math.floor(Math.random() * 12)
    line.progress = Math.min(99, line.progress + Math.random() * 1.5)
    line.oee = Math.min(99.5, Math.max(70, line.oee + (Math.random() - 0.5) * 1.8))
  })
  const next = 1450 + Math.round(Math.random() * 650)
  const d = new Date()
  p.trendLabels = [...p.trendLabels.slice(1), `${pad(d.getHours())}:${pad(d.getMinutes())}`]
  p.trendActual = [...p.trendActual.slice(1), next]
  p.trendTarget = [...p.trendTarget.slice(1), 1800 + Math.round(Math.random() * 120)]
  p.throughput = next
  p.events = [makeEvent(p), ...p.events].slice(0, 8)
}

export function fetchProduction(): ProductionOverview {
  if (!productionState) productionState = createProduction()
  else advanceProduction(productionState)
  return structuredClone(productionState)
}

// ============ 工单列表 ============
const products = ['智能控制盒 A2', '工业网关 G7', '传感器模组 S3', '驱动板 V5', '显示终端 D1', '电源模块 P8']
const owners = ['宋腾', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']
const lines4 = ['一号产线', '二号产线', '三号产线', '四号产线', '五号产线', '六号产线']

let seed = 20261209
function rnd(): number {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}
function pick<T>(arr: T[]): T { return arr[Math.floor(rnd() * arr.length)] }
function pad4(n: number) { return String(n).padStart(4, '0') }

/** 通用分页切片：各 mock 分页接口筛选后统一走这里，避免重复 start/total 计算 */
function paginate<T>(list: T[], q: PageParams): PageResult<T> {
  const start = (q.page - 1) * q.pageSize
  return { list: structuredClone(list.slice(start, start + q.pageSize)), total: list.length }
}

const ORDER_KEY = 'smartpulse-workorders'

function loadOrders(): WorkOrder[] {
  const raw = localStorage.getItem(ORDER_KEY)
  return raw ? (JSON.parse(raw) as WorkOrder[]) : buildOrders()
}

function saveOrders(list: WorkOrder[]): void {
  localStorage.setItem(ORDER_KEY, JSON.stringify(list))
}

function buildOrders(): WorkOrder[] {
  const list: WorkOrder[] = []
  for (let i = 1; i <= 66; i++) {
    const status = pick<OrderStatus>([
      '生产中', '生产中', '生产中', '待排产', '待排产', '已完工', '已完工', '已暂停', '已取消',
    ])
    const qty = 800 + Math.floor(rnd() * 9200)
    const ratio = status === '已完工' ? 1 : status === '生产中' ? 0.15 + rnd() * 0.7 : status === '待排产' ? 0 : rnd() * 0.3
    list.push({
      id: `WO-2026-${pad4(i)}`,
      name: `${pick(products)} · ${status === '已完工' ? '量产' : '批次'}订单`,
      product: pick(products),
      line: pick(lines4),
      qty,
      done: Math.floor(qty * ratio),
      status,
      priority: pick<OrderPriority>(['紧急', '高', '中', '中', '低']),
      owner: pick(owners),
      planEnd: `2026-12-${pad(1 + Math.floor(rnd() * 29))}`,
      attachments: [],
    })
  }
  return list
}

export function fetchWorkOrders(): WorkOrder[] {
  return structuredClone(loadOrders())
}

/** 工单分页：筛选口径与后端 buildWorkOrderWhere 一致，再按 page/pageSize 切片 */
export function fetchWorkOrderPage(q: WorkOrderQuery & PageParams): PageResult<WorkOrder> {
  const from = q.startDate ?? ''
  const to = q.endDate ?? ''
  const filtered = loadOrders().filter((o) => {
    if (q.no && !o.id.toLowerCase().includes(q.no.toLowerCase())) return false
    if (q.name && !o.name.toLowerCase().includes(q.name.toLowerCase())) return false
    if (q.line && o.line !== q.line) return false
    if (q.status && o.status !== q.status) return false
    if (q.priority && o.priority !== q.priority) return false
    if (from && o.planEnd < from) return false
    if (to && o.planEnd > to) return false
    return true
  })
  return paginate(filtered, q)
}

/** 按编号查询单条工单 */
export function fetchWorkOrder(id: string): WorkOrder | null {
  return loadOrders().find((o) => o.id === id) ?? null
}

/** 新建工单：编号 WO-YYYY-NNNN，当年最大序号 +1；进度初始 0 */
export function createWorkOrder(payload: WorkOrderPayload): WorkOrder {
  const year = new Date().getFullYear()
  const prefix = `WO-${year}-`
  const list = loadOrders()
  const maxSeq = list.reduce((max, o) => {
    if (!o.id.startsWith(prefix)) return max
    const seq = Number(o.id.slice(prefix.length))
    return Number.isNaN(seq) ? max : Math.max(max, seq)
  }, 0)
  const order: WorkOrder = {
    id: `${prefix}${pad4(maxSeq + 1)}`,
    name: payload.name.trim(),
    product: payload.product.trim(),
    line: payload.line,
    qty: payload.qty,
    done: 0,
    status: payload.status,
    priority: payload.priority,
    owner: payload.owner.trim(),
    planEnd: payload.planEnd,
    attachments: payload.attachments ?? [],
  }
  saveOrders([...list, order])
  return structuredClone(order)
}

/** 编辑工单：编号不可改，完成数不得超过计划数 */
export function updateWorkOrder(payload: WorkOrderUpdatePayload): WorkOrder[] {
  const list = loadOrders()
  const index = list.findIndex((o) => o.id === payload.id)
  if (index < 0) throw new Error('工单不存在')
  if (payload.done > payload.qty) throw new Error('完成数不能大于计划数量')
  list[index] = {
    ...list[index],
    name: payload.name.trim(),
    product: payload.product.trim(),
    line: payload.line,
    qty: payload.qty,
    done: payload.done,
    status: payload.status,
    priority: payload.priority,
    owner: payload.owner.trim(),
    planEnd: payload.planEnd,
    attachments: payload.attachments ?? list[index].attachments ?? [],
  }
  saveOrders(list)
  return structuredClone(list)
}

// ============ 登录 ============
export function fetchLogin(payload: LoginPayload): LoginResult {
  if (!payload.username.trim() || payload.password !== '123456') {
    throw new Error('账号或密码错误')
  }
  return { token: `${payload.username.trim()}-${Date.now()}`, username: payload.username.trim() }
}

// ============ 导出 / 下载 / 上传 ============
interface MockFilePayload {
  __blob: Blob
  filename: string
}

const dateStamp = () => {
  const d = new Date()
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

/** CSV 转义：含逗号、引号、换行的字段用双引号包起来 */
function csvCell(value: string | number): string {
  const s = String(value ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv(headers: string[], rows: Array<Array<string | number>>): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
}

/** 加 UTF-8 BOM，Excel 打开中文不乱码 */
function csvBlob(csv: string): Blob {
  return new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
}

/** 与工单页保持一致的筛选，做到所见即所导 */
function filterOrders(list: WorkOrder[], q: WorkOrderQuery = {}): WorkOrder[] {
  const from = q.startDate || ''
  const to = q.endDate || ''
  return list.filter((o) => {
    if (q.no && !o.id.toLowerCase().includes(q.no.toLowerCase())) return false
    if (q.name && !o.name.toLowerCase().includes(q.name.toLowerCase())) return false
    if (q.line && o.line !== q.line) return false
    if (q.status && o.status !== q.status) return false
    if (q.priority && o.priority !== q.priority) return false
    if (from && o.planEnd < from) return false
    if (to && o.planEnd > to) return false
    return true
  })
}

/** 按当前筛选条件导出工单 */
export function exportWorkOrders(query?: WorkOrderQuery): MockFilePayload {
  const list = filterOrders(fetchWorkOrders(), query)
  const csv = toCsv(
    ['工单编号', '工单名称', '产品型号', '所属产线', '计划数量', '已完成', '状态', '优先级', '负责人', '计划完工'],
    list.map((o) => [
      o.id, o.name, o.product, o.line, o.qty, o.done, o.status, o.priority, o.owner, o.planEnd,
    ]),
  )
  return { __blob: csvBlob(csv), filename: `工单列表_${dateStamp()}.csv` }
}

/** 导出产线总览报表 */
export function exportProductionReport(): MockFilePayload {
  const p = fetchProduction()
  const csv = toCsv(
    ['产线', '当前工单', '运行状态', '节拍(s)', '产量', '进度(%)', 'OEE(%)'],
    p.lines.map((l) => [
      l.name, l.order, l.state, l.takt, l.output, l.progress.toFixed(1), l.oee.toFixed(1),
    ]),
  )
  return { __blob: csvBlob(csv), filename: `产线总览_${dateStamp()}.csv` }
}

/** 下载工单导入模板 */
export function downloadWorkOrderTemplate(): MockFilePayload {
  const csv = toCsv(
    ['工单编号', '工单名称', '产品型号', '所属产线', '计划数量', '负责人', '计划完工日期'],
    [['WO-2026-0001', '示例工单', '智能控制盒 A2', '一号产线', 1000, '宋腾', '2026-12-31']],
  )
  return { __blob: csvBlob(csv), filename: '工单导入模板.csv' }
}

/** 上传导入：按文件大小模拟解析结果 */
export function importWorkOrders(formData: FormData): WorkOrderImportResult {
  const file = formData.get('file')
  if (!file || !(file instanceof File)) throw new Error('未获取到上传文件')
  if (file.size === 0) throw new Error('文件内容为空，请检查后重试')
  if (!/\.(csv|txt)$/i.test(file.name)) throw new Error('仅支持 .csv / .txt 文件')

  const total = Math.min(500, Math.max(1, Math.ceil(file.size / 120)))
  const fail = Math.min(total, Math.random() < 0.5 ? Math.floor(Math.random() * 3) : 0)
  return {
    total,
    success: total - fail,
    fail,
    errors: Array.from({ length: fail }, (_, i) => ({ row: i + 2, message: '必填字段缺失' })),
  }
}

/** 通用上传：mock 模式用 blob URL 供预览，返回与真实接口一致的附件结构 */
export function uploadAttachment(formData: FormData): Attachment {
  const file = formData.get('file')
  if (!file || !(file instanceof File)) throw new Error('未获取到上传文件')
  if (file.size === 0) throw new Error('文件内容为空，请检查后重试')
  return {
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    url: URL.createObjectURL(file),
    size: file.size,
    mime: file.type || 'application/octet-stream',
  }
}

// ============ 计划看板 / 任务派发 ============
const planLines = ['总装一线', '总装二线', '焊装线', '涂装线', '冲压线', '包装线']
const pad3 = (n: number) => String(n).padStart(3, '0')

let planList: ProductionPlan[] | null = null

function buildPlans(): ProductionPlan[] {
  const list: ProductionPlan[] = []
  for (let i = 1; i <= 24; i++) {
    const status = pick<PlanStatus>([
      '待排产', '待排产', '已排产', '已排产', '生产中', '生产中', '生产中', '已完成',
    ])
    const qty = 1200 + Math.floor(rnd() * 8800)
    const ratio = status === '已完成' ? 1 : status === '生产中' ? 0.2 + rnd() * 0.6 : 0
    list.push({
      id: `PP-2026-${pad3(i)}`,
      title: `${pick(products)} · ${['量产', '试产', '补产'][Math.floor(rnd() * 3)]}计划`,
      product: pick(products),
      line: pick(planLines),
      qty,
      done: Math.floor(qty * ratio),
      status,
      priority: pick<OrderPriority>(['紧急', '高', '中', '中', '低']),
      owner: pick(owners),
      planStart: dayLabel((i % 7) - 3),
      planEnd: dayLabel((i % 7) + 2),
    })
  }
  return list
}

function fetchPlanList(): ProductionPlan[] {
  if (!planList) planList = buildPlans()
  return planList
}

const TASK_KEY = 'smartpulse-dispatch-tasks'

/** 初始派发任务跟随计划生成，后续改动持久化在 localStorage */
function buildTasks(): DispatchTask[] {
  const list: DispatchTask[] = []
  fetchPlanList().forEach((plan) => {
    if (plan.status === '待排产') return
    const status: TaskStatus = plan.status === '已完成'
      ? '已完成'
      : plan.status === '生产中'
        ? pick<TaskStatus>(['执行中', '执行中', '待接单'])
        : pick<TaskStatus>(['待接单', '执行中'])
    list.push({
      id: `DT-2026-${pad3(list.length + 1)}`,
      planId: plan.id,
      title: `执行：${plan.title}`,
      line: plan.line,
      assignee: plan.owner,
      priority: plan.priority,
      deadline: plan.planEnd,
      status,
      progress: status === '已完成' ? 100
        : status === '执行中' ? Math.max(10, Math.round((plan.done / plan.qty) * 100)) : 0,
      remark: '',
      createdAt: plan.planStart,
    })
  })
  return list
}

function loadTasks(): DispatchTask[] {
  const raw = localStorage.getItem(TASK_KEY)
  if (raw) return JSON.parse(raw) as DispatchTask[]
  const list = buildTasks()
  saveTasks(list)
  return list
}

function saveTasks(list: DispatchTask[]): void {
  localStorage.setItem(TASK_KEY, JSON.stringify(list))
}

/** 计划列表带上当前有效任务编号，取消过的任务不再占用计划 */
export function fetchPlans(): ProductionPlan[] {
  const active = new Map(
    loadTasks().filter((t) => t.status !== '已取消').map((t) => [t.planId, t.id] as const),
  )
  return fetchPlanList().map((plan) => ({ ...plan, taskId: active.get(plan.id) }))
}

export function fetchTasks(): DispatchTask[] {
  return structuredClone(loadTasks())
}

/** 任务分页：筛选口径与后端 buildTaskWhere 一致，再按 page/pageSize 切片 */
export function fetchTaskPage(q: TaskQuery & PageParams): PageResult<DispatchTask> {
  const text = q.keyword?.trim().toLowerCase()
  const filtered = loadTasks().filter((t) => {
    if (text && !`${t.id} ${t.title} ${t.planId}`.toLowerCase().includes(text)) return false
    if (q.assignee && t.assignee !== q.assignee) return false
    if (q.status && t.status !== q.status) return false
    if (q.priority && t.priority !== q.priority) return false
    return true
  })
  return paginate(filtered, q)
}

export function createTask(payload: TaskDispatchPayload): DispatchTask {
  const plan = fetchPlanList().find((p) => p.id === payload.planId)
  if (!plan) throw new Error('关联计划不存在')
  if (plan.status === '已完成') throw new Error('已完工计划不能再派发任务')
  if (loadTasks().some((t) => t.planId === plan.id && t.status !== '已取消')) {
    throw new Error('该计划已有未取消的派发任务')
  }
  const assignee = payload.assignee.trim()
  if (!assignee) throw new Error('请选择负责人')
  if (!payload.deadline) throw new Error('请选择截止时间')

  const now = new Date()
  const task: DispatchTask = {
    id: `DT-${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad3(loadTasks().length + 1)}`,
    planId: plan.id,
    title: payload.title?.trim() || `执行：${plan.title}`,
    line: plan.line,
    assignee,
    priority: payload.priority,
    deadline: payload.deadline,
    status: '待接单',
    progress: 0,
    remark: payload.remark?.trim() || '',
    createdAt: dayLabel(),
  }
  saveTasks([task, ...loadTasks()])
  return structuredClone(task)
}

export function updateTask(payload: TaskUpdatePayload): DispatchTask[] {
  const list = loadTasks()
  const task = list.find((t) => t.id === payload.id)
  if (!task) throw new Error('任务不存在')
  if (task.status === '已完成' || task.status === '已取消') throw new Error('已结束的任务不能编辑')
  task.assignee = payload.assignee.trim() || task.assignee
  task.priority = payload.priority
  task.deadline = payload.deadline
  task.remark = payload.remark?.trim() || ''
  saveTasks(list)
  return structuredClone(list)
}

const nextStatuses: Record<TaskStatus, TaskStatus[]> = {
  待接单: ['执行中', '已取消'],
  执行中: ['已完成', '已取消'],
  已完成: [],
  已取消: ['待接单'],
}

export function updateTaskStatus(payload: TaskStatusPayload): DispatchTask[] {
  const list = loadTasks()
  const task = list.find((t) => t.id === payload.id)
  if (!task) throw new Error('任务不存在')
  if (!nextStatuses[task.status].includes(payload.status)) {
    throw new Error(`不能从「${task.status}」变为「${payload.status}」`)
  }
  task.status = payload.status
  if (payload.status === '已完成') task.progress = 100
  if (payload.status === '待接单') task.progress = 0
  saveTasks(list)
  return structuredClone(list)
}

/** 导出条件与页面筛选保持一致 */
function filterPlans(list: ProductionPlan[], q: PlanQuery): ProductionPlan[] {
  const text = q.keyword?.trim().toLowerCase() || ''
  const from = q.startDate || ''
  const to = q.endDate || ''
  return list.filter((p) => {
    if (text && !`${p.id} ${p.title} ${p.product}`.toLowerCase().includes(text)) return false
    if (q.line && p.line !== q.line) return false
    if (q.status && p.status !== q.status) return false
    if (q.priority && p.priority !== q.priority) return false
    if (from && p.planEnd < from) return false
    if (to && p.planEnd > to) return false
    return true
  })
}

function filterTasks(list: DispatchTask[], q: TaskQuery): DispatchTask[] {
  const text = q.keyword?.trim().toLowerCase() || ''
  return list.filter((t) => {
    if (text && !`${t.id} ${t.title} ${t.planId}`.toLowerCase().includes(text)) return false
    if (q.assignee && t.assignee !== q.assignee) return false
    if (q.status && t.status !== q.status) return false
    if (q.priority && t.priority !== q.priority) return false
    return true
  })
}

export function exportPlans(query: PlanQuery = {}): MockFilePayload {
  const csv = toCsv(
    ['计划编号', '计划名称', '产品型号', '产线', '计划数量', '已完成', '状态', '优先级', '负责人', '开始日期', '完工日期', '派发任务'],
    filterPlans(fetchPlans(), query).map((p) => [
      p.id, p.title, p.product, p.line, p.qty, p.done, p.status, p.priority,
      p.owner, p.planStart, p.planEnd, p.taskId || '',
    ]),
  )
  return { __blob: csvBlob(csv), filename: `计划看板_${dateStamp()}.csv` }
}

export function exportTasks(query: TaskQuery = {}): MockFilePayload {
  const csv = toCsv(
    ['任务编号', '任务标题', '关联计划', '产线', '负责人', '优先级', '截止时间', '状态', '进度(%)', '创建日期', '备注'],
    filterTasks(fetchTasks(), query).map((t) => [
      t.id, t.title, t.planId, t.line, t.assignee, t.priority,
      t.deadline, t.status, t.progress, t.createdAt, t.remark,
    ]),
  )
  return { __blob: csvBlob(csv), filename: `任务派发_${dateStamp()}.csv` }
}

// ============ 设备台账 / 运行监控 ============
const DEVICE_KEY = 'smartpulse-devices'
const MAINT_KEY = 'smartpulse-maintenance'
const energyWorkshops = ['冲压车间', '焊装车间', '涂装车间', '总装车间', '机加车间', '包装车间']
const deviceTypes = ['数控机床', '工业机器人', '传送带', 'AGV小车', '空压机', '检测设备', '装配工位', '仓储设备']
const deviceVendors = ['西门子', '发那科', 'ABB', '库卡', '三菱', '国产集成']
const energyTypes: EnergyType[] = ['电力', '天然气', '压缩空气', '蒸汽']
const energyFactors: Record<EnergyType, number> = { 电力: 1, 天然气: 0.42, 压缩空气: 0.26, 蒸汽: 0.34 }

function buildDevices(): Device[] {
  const list: Device[] = []
  for (let i = 1; i <= 32; i++) {
    const type = deviceTypes[(i - 1) % deviceTypes.length]
    const status = pick<DeviceState>(['运行', '运行', '运行', '待机', '故障', '停用'])
    const health = status === '故障' ? 42 + Math.floor(rnd() * 18)
      : status === '停用' ? 65 + Math.floor(rnd() * 15)
        : 82 + Math.floor(rnd() * 18)
    list.push({
      id: `EQ-${pad4(i)}`,
      name: `${type} ${pad(i)} 号机`,
      code: `DEV-${type.slice(0, 2)}-${pad3(i)}`,
      type,
      workshop: energyWorkshops[(i - 1) % energyWorkshops.length],
      line: lines4[(i - 1) % lines4.length],
      model: `SP-${1000 + i}`,
      vendor: deviceVendors[(i - 1) % deviceVendors.length],
      installedAt: dayLabel(-300 - i * 17),
      status,
      owner: owners[(i - 1) % owners.length],
      runtimeHours: 1200 + Math.floor(rnd() * 8200),
      health,
      load: status === '运行' ? 52 + Math.floor(rnd() * 40) : status === '停用' ? 0 : Math.floor(rnd() * 18),
      temperature: status === '运行' ? 62 + Math.round(rnd() * 16) : 28 + Math.round(rnd() * 6),
      vibration: Number((status === '运行' ? 1.1 + rnd() * 1.4 : 0.3 + rnd() * 0.4).toFixed(2)),
      lastMaintenance: dayLabel(-Math.floor(rnd() * 90)),
    })
  }
  return list
}

function loadDevices(): Device[] {
  const raw = localStorage.getItem(DEVICE_KEY)
  if (raw) return JSON.parse(raw) as Device[]
  const list = buildDevices()
  saveDevices(list)
  return list
}

function saveDevices(list: Device[]): void {
  localStorage.setItem(DEVICE_KEY, JSON.stringify(list))
}

export function fetchDevices(q: DeviceQuery = {}): Device[] {
  const text = q.keyword?.trim().toLowerCase() || ''
  return loadDevices().filter((d) => {
    if (text && !`${d.name} ${d.code} ${d.model}`.toLowerCase().includes(text)) return false
    if (q.workshop && d.workshop !== q.workshop) return false
    if (q.line && d.line !== q.line) return false
    if (q.type && d.type !== q.type) return false
    if (q.status && d.status !== q.status) return false
    return true
  })
}

export function createDevice(payload: DevicePayload): Device {
  const list = loadDevices()
  const device: Device = {
    ...payload,
    id: `EQ-${pad4(list.length + 1)}`,
    runtimeHours: 0, health: 100, load: 0, temperature: 26, vibration: 0.4,
  }
  saveDevices([...list, device])
  return device
}

export function updateDevice(payload: DeviceUpdatePayload): Device[] {
  const list = loadDevices().map((d) => (d.id === payload.id ? { ...d, ...payload } : d))
  if (!list.some((d) => d.id === payload.id)) throw new Error('设备不存在')
  saveDevices(list)
  return list
}

export function changeDeviceStatus(payload: DeviceStatusPayload): Device[] {
  const list = loadDevices().map((d) => d.id === payload.id
    ? { ...d, status: payload.status, load: payload.status === '停用' ? 0 : d.load }
    : d)
  if (!list.some((d) => d.id === payload.id)) throw new Error('设备不存在')
  saveDevices(list)
  return list
}

/** 即时读数每次查询推进一次，与服务端 getDeviceMonitor 的规则一致 */
export function fetchDeviceMonitor(): DeviceMonitor {
  const devices = fetchDevices()
  const alerts: DeviceMonitor['alerts'] = []
  const items = devices.filter((d) => d.status !== '停用').map((d) => {
    const running = d.status === '运行'
    const load = running
      ? Math.min(99, Math.max(35, Math.round(d.load * 0.5 + 40 + Math.random() * 25)))
      : Math.round(4 + Math.random() * 12)
    const temperature = Number((running ? 46 + load * 0.34 + Math.random() * 5 : 27 + Math.random() * 4).toFixed(1))
    const vibration = Number((running ? 0.7 + load * 0.022 + Math.random() * 0.4 : 0.2 + Math.random() * 0.3).toFixed(2))
    if (d.status === '故障') {
      alerts.push({ id: d.id, time: clockLabel(), device: d.name, text: '设备处于故障状态，请安排维保', level: 'danger' })
    } else if (temperature > 75) {
      alerts.push({ id: d.id, time: clockLabel(), device: d.name, text: `温度 ${temperature}℃ 超过阈值`, level: 'danger' })
    } else if (vibration > 2.4) {
      alerts.push({ id: d.id, time: clockLabel(), device: d.name, text: `振动 ${vibration} mm/s 偏高`, level: 'warn' })
    }
    if (d.health < 60) {
      alerts.push({ id: `${d.id}-health`, time: clockLabel(), device: d.name, text: `健康度 ${d.health}% 偏低`, level: 'warn' })
    }
    return {
      id: d.id, name: d.name, code: d.code, workshop: d.workshop, line: d.line,
      status: d.status, load, temperature, vibration, health: d.health,
      runtimeHours: d.runtimeHours, updatedAt: clockLabel(),
    }
  })
  return {
    summary: [
      { label: '接入设备', value: devices.length, color: 'var(--cyan)' },
      { label: '运行中', value: items.filter((i) => i.status === '运行').length, color: 'var(--green)' },
      { label: '告警设备', value: alerts.length, color: 'var(--red)' },
      { label: '平均负载', value: items.length ? Math.round(items.reduce((s, i) => s + i.load, 0) / items.length) : 0, color: 'var(--amber)' },
    ],
    items,
    alerts: alerts.slice(0, 8),
  }
}

// ============ 维保工单 ============
const maintenanceNext: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  待处理: ['处理中', '已关闭'],
  处理中: ['已完成', '已关闭'],
  已完成: ['已关闭'],
  已关闭: ['待处理'],
}

function buildMaintenance(devices: Device[]): MaintenanceOrder[] {
  const types = ['预防性维保', '故障维修', '设备点检']
  const descriptions = ['更换易损件并校准精度', '巡检异常噪声，排查传动机构', '按计划完成精度校验', '清理冷却系统，补充润滑油脂']
  const list: MaintenanceOrder[] = []
  for (let i = 1; i <= 18; i++) {
    const device = devices[(i * 3) % devices.length]
    const status = pick<MaintenanceStatus>(['待处理', '待处理', '处理中', '处理中', '已完成', '已关闭'])
    list.push({
      id: `MT-2026-${pad4(i)}`,
      title: `${device.name} · ${types[i % types.length]}`,
      deviceId: device.id,
      deviceName: device.name,
      type: types[i % types.length],
      assignee: owners[(i + 2) % owners.length],
      priority: pick<MaintenancePriority>(['紧急', '高', '中', '中', '低']),
      status,
      planDate: dayLabel(-8 + (i % 17)),
      finishDate: status === '已完成' || status === '已关闭' ? dayLabel(-3 + (i % 8)) : '',
      description: descriptions[i % descriptions.length],
      createdAt: dayLabel(-12 + (i % 15)),
    })
  }
  return list
}

function loadMaintenance(): MaintenanceOrder[] {
  const raw = localStorage.getItem(MAINT_KEY)
  if (raw) return JSON.parse(raw) as MaintenanceOrder[]
  const list = buildMaintenance(loadDevices())
  saveMaintenance(list)
  return list
}

function saveMaintenance(list: MaintenanceOrder[]): void {
  localStorage.setItem(MAINT_KEY, JSON.stringify(list))
}

export function fetchMaintenance(q: MaintenanceQuery = {}): MaintenanceOrder[] {
  const text = q.keyword?.trim().toLowerCase() || ''
  return loadMaintenance().filter((o) => {
    if (text && !`${o.id} ${o.title} ${o.deviceName}`.toLowerCase().includes(text)) return false
    if (q.deviceId && o.deviceId !== q.deviceId) return false
    if (q.status && o.status !== q.status) return false
    if (q.priority && o.priority !== q.priority) return false
    if (q.assignee && o.assignee !== q.assignee) return false
    return true
  })
}

export function createMaintenance(payload: MaintenancePayload): MaintenanceOrder {
  const device = loadDevices().find((d) => d.id === payload.deviceId)
  if (!device) throw new Error('关联设备不存在')
  const list = loadMaintenance()
  const order: MaintenanceOrder = {
    ...payload,
    id: `MT-2026-${pad4(list.length + 1)}`,
    deviceName: device.name,
    status: '待处理',
    finishDate: '',
    createdAt: dayLabel(),
  }
  saveMaintenance([order, ...list])
  return order
}

export function updateMaintenance(payload: MaintenanceUpdatePayload): MaintenanceOrder[] {
  const list = loadMaintenance()
  const current = list.find((o) => o.id === payload.id)
  if (!current) throw new Error('维保工单不存在')
  if (current.status === '已完成' || current.status === '已关闭') throw new Error('已结束的工单不能编辑')
  const next = list.map((o) => (o.id === payload.id ? { ...o, ...payload } : o))
  saveMaintenance(next)
  return next
}

export function changeMaintenanceStatus(payload: MaintenanceStatusPayload): MaintenanceOrder[] {
  const list = loadMaintenance()
  const current = list.find((o) => o.id === payload.id)
  if (!current) throw new Error('维保工单不存在')
  if (!maintenanceNext[current.status].includes(payload.status)) {
    throw new Error(`不能从「${current.status}」变为「${payload.status}」`)
  }
  const finishDate = payload.status === '已完成' || payload.status === '已关闭'
    ? current.finishDate || dayLabel()
    : ''
  const next = list.map((o) => (o.id === payload.id ? { ...o, status: payload.status, finishDate } : o))
  saveMaintenance(next)
  return next
}

// ============ 能耗总览 / 能耗分析 ============
const CARBON_FACTOR = 0.57
let energyList: EnergyReading[] | null = null

function buildEnergyReadings(): EnergyReading[] {
  const list: EnergyReading[] = []
  let id = 0
  for (let day = 29; day >= 0; day--) {
    const date = dayLabel(-day)
    energyWorkshops.forEach((workshop, wi) => {
      energyTypes.forEach((type) => {
        const base = 860 + wi * 120 + Math.round(Math.sin((29 - day) / 4) * 80)
        const baseline = Number((base * energyFactors[type]).toFixed(1))
        const spike = rnd() > 0.94 ? 1.18 : 1
        list.push({
          id: ++id, date, workshop, type,
          value: Number((baseline * (0.88 + rnd() * 0.2) * spike).toFixed(1)),
          baseline,
        })
      })
    })
  }
  return list
}

function fetchEnergyReadings(q: EnergyQuery = {}): EnergyReading[] {
  if (!energyList) energyList = buildEnergyReadings()
  return energyList.filter((item) => {
    if (q.startDate && item.date < q.startDate) return false
    if (q.endDate && item.date > q.endDate) return false
    if (q.workshop && item.workshop !== q.workshop) return false
    if (q.type && item.type !== q.type) return false
    return true
  })
}

function groupEnergy(list: EnergyReading[], key: (item: EnergyReading) => string) {
  const map = new Map<string, { value: number; baseline: number }>()
  list.forEach((item) => {
    const current = map.get(key(item)) ?? { value: 0, baseline: 0 }
    current.value += item.value
    current.baseline += item.baseline
    map.set(key(item), current)
  })
  return [...map].map(([name, sum]) => ({ name, value: Math.round(sum.value), baseline: Math.round(sum.baseline) }))
}

/** 流向矩阵直接来自读数表，避免用总量占比估算来源到车间的分配 */
function buildFlow(list: EnergyReading[]): EnergyFlow {
  const links = new Map<string, { source: string; target: string; value: number }>()
  const sources = new Map<string, number>()
  const workshops = new Map<string, number>()
  list.forEach((item) => {
    const key = `${item.type}|${item.workshop}`
    const link = links.get(key) ?? { source: item.type, target: item.workshop, value: 0 }
    link.value += item.value
    links.set(key, link)
    sources.set(item.type, (sources.get(item.type) ?? 0) + item.value)
    workshops.set(item.workshop, (workshops.get(item.workshop) ?? 0) + item.value)
  })
  return {
    sources: [...sources].map(([name, value]) => ({ name, value: Math.round(value) })),
    workshops: [...workshops].map(([name, value]) => ({ name, value: Math.round(value) })),
    links: [...links.values()].map((item) => ({ ...item, value: Math.round(item.value) })),
    total: Math.round(list.reduce((sum, item) => sum + item.value, 0)),
  }
}

export function fetchEnergyOverview(): EnergyOverview {
  const all = fetchEnergyReadings({ startDate: dayLabel(-13) })
  const today = all.filter((item) => item.date === dayLabel())
  const dates = [...new Set(all.map((item) => item.date))].sort()
  const daily = dates.map((date) => {
    const rows = all.filter((item) => item.date === date)
    return {
      date,
      value: Math.round(rows.reduce((s, item) => s + item.value, 0)),
      baseline: Math.round(rows.reduce((s, item) => s + item.baseline, 0)),
    }
  })
  const todayValue = today.reduce((s, item) => s + item.value, 0)
  const todayBaseline = today.reduce((s, item) => s + item.baseline, 0)
  const total = daily.reduce((s, item) => s + item.value, 0)
  const baseline = daily.reduce((s, item) => s + item.baseline, 0)
  const change = todayBaseline ? ((todayValue - todayBaseline) / todayBaseline) * 100 : 0
  const efficiency = baseline ? Number(((baseline - total) / baseline * 100).toFixed(1)) : 0
  const alerts: EnergyOverview['alerts'] = []
  all.filter((item) => item.value > item.baseline * 1.12).slice(0, 3).forEach((item) => {
    alerts.push({
      date: item.date,
      text: `${item.workshop} ${item.type}能耗超出基准 ${Math.round((item.value / item.baseline - 1) * 100)}%`,
      level: 'warn',
    })
  })
  if (!alerts.length) alerts.push({ date: dayLabel(), text: '各车间能耗均在基准范围内', level: 'info' })

  return {
    kpis: [
      { label: '今日能耗', value: Math.round(todayValue), unit: 'kWh', change: `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`, direction: change > 0 ? 'up' : 'down' },
      { label: '近14日累计', value: total, unit: 'kWh', change: `基准 ${baseline.toLocaleString()}`, direction: total > baseline ? 'up' : 'down' },
      { label: '节能率', value: efficiency, unit: '%', change: efficiency >= 0 ? '优于基准' : '高于基准', direction: efficiency >= 0 ? 'down' : 'up' },
      { label: '碳排放折算', value: Math.round(todayValue * CARBON_FACTOR), unit: 'kg', change: '按 0.57 kg/kWh', direction: 'down' },
    ],
    trendLabels: dates.map((date) => date.slice(5)),
    trendActual: daily.map((item) => item.value),
    trendBaseline: daily.map((item) => item.baseline),
    types: groupEnergy(all, (item) => item.type).map(({ name, value }) => ({ name, value })),
    workshops: groupEnergy(all, (item) => item.workshop),
    efficiency,
    carbon: Math.round(todayValue * CARBON_FACTOR),
    alerts,
    flow: buildFlow(all),
  }
}

/** 日期 × 车间交叉矩阵：把四种能源读数合并到同一格，再算相对基准的偏离率 */
function buildDeviation(list: EnergyReading[]): EnergyDeviation[] {
  const workshops = [...new Set(list.map((item) => item.workshop))]
  const dates = [...new Set(list.map((item) => item.date))].sort()
  const cells = new Map<string, { actual: number; baseline: number }>()
  list.forEach((item) => {
    const key = `${item.date}|${item.workshop}`
    const cell = cells.get(key) ?? { actual: 0, baseline: 0 }
    cell.actual += item.value
    cell.baseline += item.baseline
    cells.set(key, cell)
  })
  return dates.flatMap((date) => workshops.map((workshop) => {
    const cell = cells.get(`${date}|${workshop}`) ?? { actual: 0, baseline: 0 }
    return {
      date,
      workshop,
      actual: Math.round(cell.actual),
      baseline: Math.round(cell.baseline),
      rate: cell.baseline ? Number(((cell.actual / cell.baseline - 1) * 100).toFixed(1)) : 0,
    }
  }))
}

export function fetchEnergyAnalysis(q: EnergyQuery = {}): EnergyAnalysis {
  const list = fetchEnergyReadings(q)
  const dates = [...new Set(list.map((item) => item.date))].sort()
  const daily = dates.map((date) => {
    const rows = list.filter((item) => item.date === date)
    return {
      date,
      value: Math.round(rows.reduce((s, item) => s + item.value, 0)),
      baseline: Math.round(rows.reduce((s, item) => s + item.baseline, 0)),
    }
  })
  const total = daily.reduce((s, item) => s + item.value, 0)
  const baseline = daily.reduce((s, item) => s + item.baseline, 0)
  const peak = daily.reduce((best, item) => (item.value > best.value ? item : best), { date: '', value: 0, baseline: 0 })
  const workshops = groupEnergy(list, (item) => item.workshop)
  const anomalies = list
    .filter((item) => item.baseline && item.value > item.baseline * 1.15)
    .sort((a, b) => (b.value / b.baseline) - (a.value / a.baseline))
    .slice(0, 8)
    .map((item) => ({
      date: item.date,
      workshop: item.workshop,
      text: `${item.type}能耗 ${Math.round(item.value)} kWh，高于基准 ${Math.round(item.baseline)} kWh`,
      deviation: Number(((item.value / item.baseline - 1) * 100).toFixed(1)),
    }))
  return {
    labels: dates.map((date) => date.slice(5)),
    actual: daily.map((item) => item.value),
    baseline: daily.map((item) => item.baseline),
    total,
    saved: baseline - total,
    peak: { label: peak.date, value: peak.value },
    workshopCompare: workshops.map((item) => ({
      name: item.name,
      actual: item.value,
      baseline: item.baseline,
      rate: item.baseline ? Number(((item.value - item.baseline) / item.baseline * 100).toFixed(1)) : 0,
    })),
    typeShare: groupEnergy(list, (item) => item.type).map(({ name, value }) => ({ name, value })),
    anomalies,
    deviation: buildDeviation(list),
  }
}

export function fetchEnergyFlow(q: EnergyQuery = {}): EnergyFlow {
  return buildFlow(fetchEnergyReadings(q))
}

export function exportDevices(query: DeviceQuery = {}): MockFilePayload {
  const csv = toCsv(
    ['设备主键', '设备名称', '设备编号', '设备类型', '所属车间', '所属产线', '规格型号', '供应商', '安装日期', '状态', '责任人', '运行小时', '健康度(%)', '最近维保'],
    fetchDevices(query).map((d) => [
      d.id, d.name, d.code, d.type, d.workshop, d.line, d.model, d.vendor,
      d.installedAt, d.status, d.owner, d.runtimeHours, d.health, d.lastMaintenance,
    ]),
  )
  return { __blob: csvBlob(csv), filename: `设备台账_${dateStamp()}.csv` }
}

export function exportMaintenance(query: MaintenanceQuery = {}): MockFilePayload {
  const csv = toCsv(
    ['工单编号', '维保标题', '设备编号', '设备名称', '类型', '执行人', '优先级', '状态', '计划日期', '完成日期', '说明', '创建日期'],
    fetchMaintenance(query).map((o) => [
      o.id, o.title, o.deviceId, o.deviceName, o.type, o.assignee, o.priority,
      o.status, o.planDate, o.finishDate, o.description, o.createdAt,
    ]),
  )
  return { __blob: csvBlob(csv), filename: `维保工单_${dateStamp()}.csv` }
}

export function exportEnergy(query: EnergyQuery = {}): MockFilePayload {
  const csv = toCsv(
    ['日期', '车间', '能源类型', '实际能耗(kWh)', '基准能耗(kWh)', '偏差(%)'],
    fetchEnergyReadings(query).map((item) => [
      item.date, item.workshop, item.type, item.value.toFixed(1), item.baseline.toFixed(1),
      item.baseline ? ((item.value / item.baseline - 1) * 100).toFixed(1) : '0.0',
    ]),
  )
  return { __blob: csvBlob(csv), filename: `能耗明细_${dateStamp()}.csv` }
}

// ============ 菜单管理 ============
/** 菜单列表：基础配置（含新增项）扁平化后应用本地覆盖项 */
export function fetchMenus(): MenuManageItem[] {
  const overrides = new Map(loadMenuOverrides().map((o) => [o.key, o]))
  const result: MenuManageItem[] = []
  const walk = (list: MenuItem[], parentKey: string, level: number) => {
    // 同级按 order 排列，上移/下移后列表顺序跟着变
    const sorted = [...list].sort((a, b) =>
      (overrides.get(a.key)?.order ?? list.indexOf(a)) - (overrides.get(b.key)?.order ?? list.indexOf(b))
    )
    sorted.forEach((item) => {
      const override = overrides.get(item.key)
      result.push({
        key: item.key,
        title: override?.title ?? item.title,
        parentKey,
        level,
        type: item.type === 'group' ? 'group' : 'item',
        order: override?.order ?? list.indexOf(item),
        enabled: override?.enabled ?? true,
      })
      if (item.children?.length) walk(item.children, item.key, level + 1)
    })
  }
  walk(getBaseMenuConfig(), '', 0)
  return result
}

/** 新增菜单：key 作为路由标识必须唯一，父级必须存在 */
export function createMenu(payload: MenuCreatePayload): MenuManageItem[] {
  const key = payload.key.trim()
  const title = payload.title.trim()
  if (!key || !title) throw new Error('菜单标识和名称不能为空')
  if (!/^[A-Za-z][A-Za-z0-9]*$/.test(key)) throw new Error('菜单标识只能使用字母和数字，且以字母开头')
  if (flattenMenu(getBaseMenuConfig()).some((item) => item.key === key)) throw new Error(`菜单标识 ${key} 已存在`)
  if (payload.parentKey && !flattenMenu(getBaseMenuConfig()).some((item) => item.key === payload.parentKey)) {
    throw new Error('上级菜单不存在')
  }
  const list = loadCustomMenus()
  list.push({ key, title, parentKey: payload.parentKey, type: payload.type })
  saveCustomMenus(list)
  return fetchMenus()
}

/** 保存编辑：改标题 / 排序 / 启用状态，parentKey 变化则移动菜单 */
export function updateMenu(payload: MenuUpdatePayload): MenuManageItem {
  // 停用自己的入口会导致无法再进入管理页
  if (payload.key === 'MenuManage' && !payload.enabled) {
    throw new Error('不能停用菜单管理自身')
  }

  // 父级变化 = 移动：校验目标存在、不能移到自身或自身后代
  if (payload.parentKey !== undefined) {
    const current = fetchMenus().find((item) => item.key === payload.key)
    if (payload.parentKey && current && payload.parentKey !== current.parentKey) {
      const base = getBaseMenuConfig()
      const target = flattenMenu(base).find((item) => item.key === payload.parentKey)
      if (!target) throw new Error('上级菜单不存在')
      if (target.type !== 'group') throw new Error('上级菜单必须是分组')
      // 目标如果在自身子树里，移动会形成环
      const path = findMenuPath(payload.parentKey, base)
      if (path.some((item) => item.key === payload.key)) throw new Error('不能移动到自身或其子菜单下')
    }
    const parents = loadParentOverrides().filter((o) => o.key !== payload.key)
    parents.push({ key: payload.key, parentKey: payload.parentKey })
    saveParentOverrides(parents)
  }

  const list = loadMenuOverrides()
  const override: MenuOverride = {
    key: payload.key,
    title: payload.title,
    order: payload.order,
    enabled: payload.enabled,
  }
  const index = list.findIndex((o) => o.key === payload.key)
  if (index >= 0) list[index] = override
  else list.push(override)
  saveMenuOverrides(list)
  return fetchMenus().find((item) => item.key === payload.key)!
}

/** 同级排序：传入调整后的 key 顺序 */
export function reorderMenus(keys: string[]): MenuManageItem[] {
  const list = loadMenuOverrides()
  keys.forEach((key, order) => {
    const index = list.findIndex((o) => o.key === key)
    if (index >= 0) list[index] = { ...list[index], order }
    else list.push({ key, order })
  })
  saveMenuOverrides(list)
  return fetchMenus()
}

/** 恢复默认配置 */
export function resetMenus(): MenuManageItem[] {
  resetMenuOverrides()
  return fetchMenus()
}

// ============ 角色与用户权限 ============
export function fetchRoles(): SysRole[] {
  return loadRoles()
}

export function fetchUsers(): SysUser[] {
  return loadUsers()
}

export function fetchCurrentUser(): CurrentUserView {
  return getCurrentUser()
}

/** 保存角色菜单授权：内置管理员固定拥有全部菜单 */
export function saveRoleMenus(payload: RoleMenuPayload): SysRole[] {
  const role = loadRoles().find((r) => r.id === payload.id)
  if (!role) throw new Error('角色不存在')
  if (role.builtin) throw new Error('内置管理员角色权限不可修改')
  const list = loadRoles().map((r) => (r.id === payload.id ? { ...r, menuKeys: payload.menuKeys } : r))
  saveRoles(list)
  return list
}

export function changeUserRole(payload: UserRolePayload): SysUser[] {
  if (!loadRoles().some((r) => r.id === payload.roleId)) throw new Error('角色不存在')
  const list = loadUsers().map((u) => (u.id === payload.id ? { ...u, roleId: payload.roleId } : u))
  saveUsers(list)
  return list
}

/** 切换当前用户：停用的用户不能登录 */
export function switchCurrentUser(id: string): CurrentUserView {
  const user = loadUsers().find((u) => u.id === id)
  if (!user || user.status !== 'active') throw new Error('用户不存在或已停用')
  setCurrentUserId(id)
  return getCurrentUser()
}

export function resetAccess(): { roles: SysRole[]; users: SysUser[]; current: CurrentUserView } {
  resetAccessConfig()
  return { roles: loadRoles(), users: loadUsers(), current: getCurrentUser() }
}

// ============ 质检记录 / 质量追溯 ============
const QUALITY_KEY = 'smartpulse-quality-checks'
const STAGES: QualityStage[] = ['来料', '首件', '巡检', '终检']
const qualityResults = ['合格', '合格', '合格', '合格', '返工', '报废'] as const

function buildInitialChecks(): QualityCheck[] {
  const products = ['智能控制盒 A2', '工业网关 G7', '传感器模组 S3', '驱动板 V5', '显示终端 D1']
  const lines = ['总装一线', '总装二线', '焊装线', '涂装线', '冲压线', '包装线']
  const inspectors = ['宋腾', '李娜', '王强', '陈静', '刘洋', '赵敏']
  const defects = ['尺寸超差', '表面划伤', '焊接不良', '装配错位']
  const list: QualityCheck[] = []
  for (let i = 1; i <= 36; i++) {
    const result = qualityResults[i % qualityResults.length]
    const samples = 20 + Math.floor(Math.random() * 80)
    list.push({
      id: `QC-2026-${String(i).padStart(4, '0')}`,
      batch: `BATCH-2026-${String(i).padStart(4, '0')}`,
      product: products[i % products.length],
      line: lines[i % lines.length],
      workOrder: `WO-2026-${String(1 + (i % 66)).padStart(4, '0')}`,
      stage: STAGES[(i - 1) % STAGES.length],
      inspector: inspectors[i % inspectors.length],
      result,
      samples,
      defects: result === '合格' ? 0 : 1 + Math.floor(Math.random() * 5),
      defectType: result === '合格' ? '' : defects[i % defects.length],
      remark: result === '合格' ? '各项指标符合标准' : '需按不良项处理',
      createdAt: `${dayLabel(-28 + i)} ${pad(8 + (i % 10))}:${pad((i * 7) % 60)}:00`,
    })
  }
  return list
}

function loadChecks(): QualityCheck[] {
  const raw = localStorage.getItem(QUALITY_KEY)
  if (raw) return JSON.parse(raw) as QualityCheck[]
  const list = buildInitialChecks()
  localStorage.setItem(QUALITY_KEY, JSON.stringify(list))
  return list
}
function saveChecks(list: QualityCheck[]): void {
  localStorage.setItem(QUALITY_KEY, JSON.stringify(list))
}

export function fetchChecks(q: QualityQuery = {}): QualityCheck[] {
  const text = q.keyword?.trim().toLowerCase()
  return loadChecks().filter((c) => {
    if (text && ![c.id, c.batch, c.product, c.workOrder].some((v) => v.toLowerCase().includes(text))) return false
    if (q.batch && c.batch !== q.batch) return false
    if (q.result && c.result !== q.result) return false
    if (q.stage && c.stage !== q.stage) return false
    if (q.line && c.line !== q.line) return false
    return true
  }).reverse()
}

function nextCheckId(list: QualityCheck[]): string {
  let index = list.length + 1
  while (list.some((c) => c.id === `QC-2026-${String(index).padStart(4, '0')}`)) index++
  return `QC-2026-${String(index).padStart(4, '0')}`
}

export function createCheck(payload: QualityPayload): QualityCheck {
  if (!payload.batch.trim() || !payload.product.trim()) throw new Error('批次号和产品名称不能为空')
  if (payload.defects > payload.samples) throw new Error('不良数不能大于抽检数')
  const list = loadChecks()
  const row: QualityCheck = {
    ...payload, id: nextCheckId(list),
    createdAt: `${dayLabel()} ${new Date().toTimeString().slice(0, 8)}`,
  }
  saveChecks([row, ...list])
  return row
}

export function updateCheck(payload: QualityUpdatePayload): QualityCheck[] {
  const list = loadChecks().map((c) => c.id === payload.id ? { ...c, ...payload } : c)
  saveChecks(list)
  return list
}

export function changeCheckResult(payload: QualityResultPayload): QualityCheck[] {
  const list = loadChecks().map((c) => c.id === payload.id ? { ...c, result: payload.result } : c)
  saveChecks(list)
  return list
}

/** 按批次追溯：工序链按已检工序推进，任一不良工序后标记为待处理 */
export function traceBatch(batch: string): Traceability {
  const checks = loadChecks().filter((c) => c.batch === batch).reverse()
  if (!checks.length) throw new Error(`批次 ${batch} 暂无质检记录`)
  const done = new Set(checks.map((c) => c.stage))
  let blocked = false
  const stages = STAGES.map((stage) => {
    if (done.has(stage)) {
      const c = checks.find((item) => item.stage === stage)!
      if (c.result !== '合格') blocked = true
      return { name: stage, time: c.createdAt, operator: c.inspector, status: 'done' as const }
    }
    return { name: stage, time: '', operator: '', status: blocked ? 'pending' as const : 'current' as const }
  })
  const passed = checks.filter((c) => c.result === '合格').length
  return {
    batch, product: checks[0].product, line: checks[0].line, workOrder: checks[0].workOrder,
    producedAt: checks[0].createdAt, stages, checks,
    summary: {
      total: checks.length, passed,
      rework: checks.filter((c) => c.result === '返工').length,
      scrap: checks.filter((c) => c.result === '报废').length,
      passRate: Number((passed / checks.length * 100).toFixed(1)),
    },
  }
}

export function exportChecks(q: QualityQuery = {}): { __blob: Blob; filename: string } {
  const rows = fetchChecks(q)
  const head = '质检编号,批次号,产品,产线,工单,工序,检验员,判定,抽检数,不良数,不良项,检验时间\n'
  const body = rows.map((c) => [c.id, c.batch, c.product, c.line, c.workOrder, c.stage, c.inspector,
    c.result, c.samples, c.defects, c.defectType, c.createdAt].map(csvCell).join(',')).join('\n')
  return { __blob: csvBlob(head + body), filename: `质检记录_${dateStamp()}.csv` }
}

// ============ 参数配置 ============
const PARAM_KEY = 'smartpulse-params'
const defaultParams: SysParam[] = [
  { key: 'production.shiftHours', name: '单班工作时长', group: '生产', value: '8', valueType: 'number', description: '每班标准工时，单位小时', updatedAt: '' },
  { key: 'production.targetOee', name: '目标设备综合效率', group: '生产', value: '90', valueType: 'number', description: 'OEE 预警阈值', updatedAt: '' },
  { key: 'production.autoDispatch', name: '自动派发任务', group: '生产', value: 'false', valueType: 'boolean', description: '计划确认后自动派发', updatedAt: '' },
  { key: 'quality.passRateLimit', name: '一次合格率下限', group: '质量', value: '95', valueType: 'number', description: '低于该值触发告警', updatedAt: '' },
  { key: 'quality.sampleRatio', name: '抽检比例', group: '质量', value: '10', valueType: 'number', description: '默认抽检百分比', updatedAt: '' },
  { key: 'quality.recheckEnabled', name: '终检复检', group: '质量', value: 'true', valueType: 'boolean', description: '不合格强制复检', updatedAt: '' },
  { key: 'device.alarmTemp', name: '设备温度告警值', group: '设备', value: '85', valueType: 'number', description: '运行温度上限 ℃', updatedAt: '' },
  { key: 'device.maintainCycle', name: '维保周期', group: '设备', value: '30', valueType: 'number', description: '预防性维保间隔天数', updatedAt: '' },
  { key: 'system.sessionTimeout', name: '登录超时时间', group: '系统', value: '120', valueType: 'number', description: '无操作自动退出，分钟', updatedAt: '' },
  { key: 'system.dateFormat', name: '日期格式', group: '系统', value: 'YYYY-MM-DD', valueType: 'string', description: '页面日期显示格式', updatedAt: '' },
]
function loadParams(): SysParam[] {
  const raw = localStorage.getItem(PARAM_KEY)
  if (raw) return JSON.parse(raw) as SysParam[]
  localStorage.setItem(PARAM_KEY, JSON.stringify(defaultParams))
  return defaultParams
}
export function fetchParams(group?: string): SysParam[] {
  const list = loadParams()
  return group ? list.filter((p) => p.group === group) : list
}
export function saveParam(payload: ParamPayload): SysParam[] {
  if (payload.valueType === 'number' && Number.isNaN(Number(payload.value))) throw new Error('数值型参数的值必须是数字')
  if (payload.valueType === 'boolean' && !['true', 'false'].includes(payload.value)) throw new Error('布尔型参数的值只能是 true 或 false')
  const updated = { ...payload, updatedAt: `${dayLabel()} ${new Date().toTimeString().slice(0, 8)}` }
  const list = loadParams()
  const next = list.some((p) => p.key === payload.key)
    ? list.map((p) => p.key === payload.key ? updated : p)
    : [...list, updated]
  localStorage.setItem(PARAM_KEY, JSON.stringify(next))
  return next
}
export function deleteParam(key: string): SysParam[] {
  const next = loadParams().filter((p) => p.key !== key)
  localStorage.setItem(PARAM_KEY, JSON.stringify(next))
  return next
}

// ============ 数据字典 ============
const DICT_KEY = 'smartpulse-dicts'
const defaultDicts: DictItem[] = [
  { id: 1, type: 'defect_type', label: '尺寸超差', value: 'size', sortOrder: 1, enabled: true, remark: '' },
  { id: 2, type: 'defect_type', label: '表面划伤', value: 'scratch', sortOrder: 2, enabled: true, remark: '' },
  { id: 3, type: 'defect_type', label: '焊接不良', value: 'weld', sortOrder: 3, enabled: true, remark: '' },
  { id: 4, type: 'defect_type', label: '装配错位', value: 'assembly', sortOrder: 4, enabled: true, remark: '' },
  { id: 5, type: 'device_type', label: '数控机床', value: 'cnc', sortOrder: 1, enabled: true, remark: '' },
  { id: 6, type: 'device_type', label: '工业机器人', value: 'robot', sortOrder: 2, enabled: true, remark: '' },
  { id: 7, type: 'device_type', label: '输送设备', value: 'conveyor', sortOrder: 3, enabled: true, remark: '' },
  { id: 8, type: 'maintain_type', label: '预防性维保', value: 'preventive', sortOrder: 1, enabled: true, remark: '' },
  { id: 9, type: 'maintain_type', label: '故障维修', value: 'repair', sortOrder: 2, enabled: true, remark: '' },
  { id: 10, type: 'maintain_type', label: '设备点检', value: 'inspect', sortOrder: 3, enabled: true, remark: '' },
]
function loadDicts(): DictItem[] {
  const raw = localStorage.getItem(DICT_KEY)
  if (raw) return JSON.parse(raw) as DictItem[]
  localStorage.setItem(DICT_KEY, JSON.stringify(defaultDicts))
  return defaultDicts
}
export function fetchDicts(type?: string): DictItem[] {
  const list = loadDicts()
  return type ? list.filter((d) => d.type === type) : list
}
function nextDictId(list: DictItem[]): number {
  return list.length ? Math.max(...list.map((d) => d.id)) + 1 : 1
}
export function createDict(payload: DictPayload): DictItem[] {
  if (!payload.type.trim() || !payload.label.trim() || !payload.value.trim()) throw new Error('字典类型、名称、值不能为空')
  const list = loadDicts()
  if (list.some((d) => d.type === payload.type && d.value === payload.value)) throw new Error(`字典值 ${payload.value} 在该类型下已存在`)
  localStorage.setItem(DICT_KEY, JSON.stringify([...list, { ...payload, id: nextDictId(list) }]))
  return fetchDicts()
}
export function updateDict(payload: DictUpdatePayload): DictItem[] {
  const list = loadDicts().map((d) => d.id === payload.id ? { ...d, ...payload } : d)
  localStorage.setItem(DICT_KEY, JSON.stringify(list))
  return list
}
export function deleteDict(id: number): DictItem[] {
  const next = loadDicts().filter((d) => d.id !== id)
  localStorage.setItem(DICT_KEY, JSON.stringify(next))
  return next
}

// ============ 通知设置 ============
const NOTICE_KEY = 'smartpulse-notices'
const defaultNotices: NoticeSetting[] = [
  { id: 'NS-0001', event: '设备告警', channel: '站内信', enabled: true, receivers: '设备主管,维修组', template: '设备 {device} 触发 {level} 告警', updatedAt: '' },
  { id: 'NS-0002', event: '设备告警', channel: '邮件', enabled: false, receivers: '设备主管', template: '设备 {device} 运行异常，请及时处理', updatedAt: '' },
  { id: 'NS-0003', event: '质检异常', channel: '站内信', enabled: true, receivers: '质量员,生产主管', template: '批次 {batch} 检出不良，请复核', updatedAt: '' },
  { id: 'NS-0004', event: '工单完工', channel: '站内信', enabled: true, receivers: '计划员', template: '工单 {order} 已完工', updatedAt: '' },
  { id: 'NS-0005', event: '能耗超标', channel: '邮件', enabled: false, receivers: '能源管理员', template: '车间 {workshop} 能耗超出基准', updatedAt: '' },
]
function loadNotices(): NoticeSetting[] {
  const raw = localStorage.getItem(NOTICE_KEY)
  if (raw) return JSON.parse(raw) as NoticeSetting[]
  localStorage.setItem(NOTICE_KEY, JSON.stringify(defaultNotices))
  return defaultNotices
}
export function fetchNotices(): NoticeSetting[] { return loadNotices() }
function nextNoticeId(list: NoticeSetting[]): string {
  let index = list.length + 1
  while (list.some((n) => n.id === `NS-${String(index).padStart(4, '0')}`)) index++
  return `NS-${String(index).padStart(4, '0')}`
}
export function createNotice(payload: NoticePayload): NoticeSetting[] {
  if (!payload.event.trim() || !payload.channel.trim()) throw new Error('通知事件和渠道不能为空')
  const list = loadNotices()
  if (list.some((n) => n.event === payload.event && n.channel === payload.channel)) throw new Error('该事件渠道已配置')
  const row = { ...payload, id: nextNoticeId(list), updatedAt: `${dayLabel()} ${new Date().toTimeString().slice(0, 8)}` }
  localStorage.setItem(NOTICE_KEY, JSON.stringify([...list, row]))
  return fetchNotices()
}
export function updateNotice(payload: NoticeUpdatePayload): NoticeSetting[] {
  const list = loadNotices().map((n) => n.id === payload.id
    ? { ...n, ...payload, updatedAt: `${dayLabel()} ${new Date().toTimeString().slice(0, 8)}` } : n)
  localStorage.setItem(NOTICE_KEY, JSON.stringify(list))
  return list
}
export function deleteNotice(id: string): NoticeSetting[] {
  const next = loadNotices().filter((n) => n.id !== id)
  localStorage.setItem(NOTICE_KEY, JSON.stringify(next))
  return next
}

// ============ 角色增删改 ============
export function createRole(payload: RolePayload): SysRole[] {
  const name = payload.name.trim()
  if (!name) throw new Error('角色名称不能为空')
  const list = loadRoles()
  if (list.some((r) => r.name === name)) throw new Error(`角色 ${name} 已存在`)
  let index = list.length + 1
  while (list.some((r) => r.id === `role-${index}`)) index++
  saveRoles([...list, { id: `role-${index}`, name, desc: payload.desc.trim(), menuKeys: [], builtin: false }])
  return loadRoles()
}
export function updateRole(payload: RoleUpdatePayload): SysRole[] {
  const list = loadRoles().map((r) => r.id === payload.id
    ? { ...r, name: payload.name.trim(), desc: payload.desc.trim() } : r)
  saveRoles(list)
  return list
}
export function deleteRole(id: string): SysRole[] {
  const role = loadRoles().find((r) => r.id === id)
  if (!role) throw new Error('角色不存在')
  if (role.builtin) throw new Error('内置角色不可删除')
  if (loadUsers().some((u) => u.roleId === id)) throw new Error('仍有用户使用该角色，请先调整用户角色')
  const next = loadRoles().filter((r) => r.id !== id)
  saveRoles(next)
  return next
}
