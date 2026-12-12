/**
 * Mock 数据来源
 * ------------------------------------------------------------------
 * 把原先散落在各页面里的本地数据生成逻辑集中到这里。
 * 每个 fetch 函数在被调用时基于内部状态推进一次，模拟真实接口的"数据更新"，
 * 这样页面只要定时请求，就能得到和之前一致的动态波动效果。
 */
import type {
  DashboardData, HomeRealtime, ProductionOverview,
  WorkOrder, WorkOrderQuery, OrderStatus, OrderPriority,
  ProductionPlan, PlanStatus, PlanQuery,
  DispatchTask, TaskStatus, TaskQuery, TaskDispatchPayload, TaskUpdatePayload, TaskStatusPayload,
  LoginPayload, LoginResult, WorkOrderImportResult,
  MenuManageItem, MenuUpdatePayload, MenuCreatePayload,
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
const owners = ['张伟', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']
const lines4 = ['一号产线', '二号产线', '三号产线', '四号产线', '五号产线', '六号产线']

let seed = 20261209
function rnd(): number {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}
function pick<T>(arr: T[]): T { return arr[Math.floor(rnd() * arr.length)] }
function pad4(n: number) { return String(n).padStart(4, '0') }

let orderList: WorkOrder[] | null = null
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
    })
  }
  return list
}

export function fetchWorkOrders(): WorkOrder[] {
  if (!orderList) orderList = buildOrders()
  return structuredClone(orderList)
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
    [['WO-2026-0001', '示例工单', '智能控制盒 A2', '一号产线', 1000, '张伟', '2026-12-31']],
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
