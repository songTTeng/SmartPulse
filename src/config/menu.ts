import type { Component } from 'vue'
import { getAllowedMenuKeys } from './permission'
import {
  IconHome,
  IconApps,
  IconBarChart,
  IconStorage,
  IconTool,
  IconSettings,
  IconUser,
  IconEye,
  IconCalendar,
  IconBulb,
  IconBranch,
  IconSafe,
  IconBook,
  IconCode,
  IconExperiment,
  IconCodeSandbox,
  IconNotification,
  IconMenu,
  IconRobot,
} from '@arco-design/web-vue/es/icon'

/**
 * 菜单项配置（整个后台菜单的唯一数据源）
 * ------------------------------------------------------------------
 * 后期新增/调整菜单，只需要改这个文件：
 *   1. key    —— 唯一标识，同时作为路由 name（不可重复）
 *   2. title  —— 菜单显示文字，同时作为页面标题/面包屑
 *   3. icon   —— 菜单图标，分组可省略
 *   4. type   —— 'group' 分组（仅展开子菜单、自身不跳转）/'item' 页面
 *   5. children —— 子菜单，可无限层级嵌套
 * 路由由 buildRoutes() 从这份配置自动生成，无需再手动维护路由表。
 */
export interface MenuItem {
  key: string
  title: string
  icon?: Component
  type?: 'group' | 'item'
  children?: MenuItem[]
}

export const menuConfig: MenuItem[] = [
  { key: 'Home', title: '首页', icon: IconHome, type: 'item' },
  // 数据驾驶舱不放进菜单：由顶栏右侧图标 / 首页按钮进入，路由在 router 中单独声明
  {
    key: 'Production',
    title: '生产管理',
    icon: IconApps,
    type: 'group',
    children: [
      { key: 'ProductionOverview', title: '产线总览', icon: IconBarChart, type: 'item' },
      { key: 'WorkOrder', title: '工单管理', icon: IconBook, type: 'item' },
      // 新增工单录入页不作为菜单项：由工单管理页的新增/编辑/查看按钮跳转进入，路由在 router 中单独声明
      {
        key: 'Scheduling',
        title: '排程调度',
        icon: IconCalendar,
        type: 'group',
        children: [
          { key: 'PlanBoard', title: '计划看板', icon: IconCalendar, type: 'item' },
          { key: 'Dispatch', title: '任务派发', icon: IconBranch, type: 'item' },
        ],
      },
    ],
  },
  {
    key: 'Device',
    title: '设备管理',
    icon: IconStorage,
    type: 'group',
    children: [
      { key: 'DeviceList', title: '设备台账', icon: IconStorage, type: 'item' },
      { key: 'DeviceMonitor', title: '运行监控', icon: IconEye, type: 'item' },
      { key: 'Maintenance', title: '维保工单', icon: IconTool, type: 'item' },
    ],
  },
  {
    key: 'Energy',
    title: '能源管理',
    icon: IconBulb,
    type: 'group',
    children: [
      { key: 'EnergyOverview', title: '能耗总览', icon: IconBarChart, type: 'item' },
      { key: 'EnergyAnalysis', title: '能耗分析', icon: IconCodeSandbox, type: 'item' },
    ],
  },
  {
    key: 'Quality',
    title: '质量管理',
    icon: IconSafe,
    type: 'group',
    children: [
      { key: 'QualityCheck', title: '质检记录', icon: IconSafe, type: 'item' },
      { key: 'Traceability', title: '质量追溯', icon: IconBranch, type: 'item' },
    ],
  },
  {
    key: 'Agent',
    title: '智能体',
    icon: IconRobot,
    type: 'group',
    children: [
      { key: 'AgentChat', title: 'AI 助手', icon: IconRobot, type: 'item' },
    ],
  },
  {
    key: 'System',
    title: '系统管理',
    icon: IconSettings,
    type: 'group',
    children: [
      { key: 'MenuManage', title: '菜单管理', icon: IconMenu, type: 'item' },
      { key: 'UserManage', title: '用户管理', icon: IconUser, type: 'item' },
      { key: 'RoleManage', title: '角色权限', icon: IconSafe, type: 'item' },
      {
        key: 'Config',
        title: '配置中心',
        icon: IconTool,
        type: 'group',
        children: [
          { key: 'ParamConfig', title: '参数配置', icon: IconCode, type: 'item' },
          { key: 'DictConfig', title: '数据字典', icon: IconExperiment, type: 'item' },
          { key: 'NoticeConfig', title: '通知设置', icon: IconNotification, type: 'item' },
        ],
      },
    ],
  },
]

/** 深度优先遍历所有菜单项 */
export function flattenMenu(items: MenuItem[] = menuConfig): MenuItem[] {
  const result: MenuItem[] = []
  const walk = (list: MenuItem[]) => {
    list.forEach((item) => {
      result.push(item)
      if (item.children?.length) walk(item.children)
    })
  }
  walk(items)
  return result
}

/** 只取可跳转的页面节点（type === 'item'），用于生成路由 */
export function getPageItems(items: MenuItem[] = menuConfig): MenuItem[] {
  return flattenMenu(items).filter((item) => item.type !== 'group')
}

/** 根据路由 name 找到从根到该节点的完整路径（用于面包屑） */
export function findMenuPath(key: string, items: MenuItem[] = menuConfig): MenuItem[] {
  const walk = (list: MenuItem[], trail: MenuItem[]): MenuItem[] | null => {
    for (const item of list) {
      const next = [...trail, item]
      if (item.key === key) return next
      if (item.children?.length) {
        const found = walk(item.children, next)
        if (found) return found
      }
    }
    return null
  }
  return walk(items, []) ?? []
}

// ============ 菜单可配置项（本地持久化） ============
// 菜单管理的编辑结果存到这里，左侧菜单与路由都读取应用后的配置。
// key 是路由标识，不允许修改；只允许改标题、排序和启用状态。
export interface MenuOverride {
  key: string
  title?: string
  order?: number
  enabled?: boolean
}

const OVERRIDE_KEY = 'smartpulse-menu-overrides'

/** 新增菜单项：存 key / 标题 / 父级 / 类型，图标由渲染端按需处理 */
export interface CustomMenuItem {
  key: string
  title: string
  parentKey: string
  type: 'group' | 'item'
}

const CUSTOM_KEY = 'smartpulse-custom-menus'

export function loadCustomMenus(): CustomMenuItem[] {
  return JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]') as CustomMenuItem[]
}

export function saveCustomMenus(list: CustomMenuItem[]): void {
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(list))
}

/** 父级覆盖：移动菜单时只记录 key -> 新 parentKey，不改静态配置 */
export interface MenuParentOverride {
  key: string
  parentKey: string
}

const PARENT_KEY = 'smartpulse-menu-parents'

export function loadParentOverrides(): MenuParentOverride[] {
  return JSON.parse(localStorage.getItem(PARENT_KEY) || '[]') as MenuParentOverride[]
}

export function saveParentOverrides(list: MenuParentOverride[]): void {
  localStorage.setItem(PARENT_KEY, JSON.stringify(list))
}

/** 扁平节点：保留原始菜单项（含图标），并记录当前父级与同级顺序 */
interface BaseNode {
  key: string
  item: MenuItem
  parentKey: string
  order: number
}

/** 静态配置 + 新增项 + 父级覆盖，组成路由与管理的统一基础树（不施加标题/启用覆盖与权限） */
export function getBaseMenuConfig(): MenuItem[] {
  const nodes: BaseNode[] = []
  const flatten = (list: MenuItem[], parentKey: string) => {
    list.forEach((item, index) => {
      nodes.push({ key: item.key, item, parentKey, order: index })
      if (item.children?.length) flatten(item.children, item.key)
    })
  }
  flatten(menuConfig, '')
  loadCustomMenus().forEach((item, index) => {
    nodes.push({
      key: item.key,
      item: { key: item.key, title: item.title, type: item.type },
      parentKey: item.parentKey,
      order: 1000 + index, // 新增项排在同级静态项之后
    })
  })

  // 应用移动结果：改写的父级覆盖原始父子关系
  const parents = new Map(loadParentOverrides().map((o) => [o.key, o.parentKey]))
  nodes.forEach((node) => {
    const moved = parents.get(node.key)
    if (moved !== undefined) node.parentKey = moved
  })

  const build = (parentKey: string): MenuItem[] =>
    nodes
      .filter((node) => node.parentKey === parentKey)
      .sort((a, b) => a.order - b.order)
      .map((node) => {
        const children = build(node.key)
        const item = { ...node.item }
        if (children.length) item.children = children
        else delete item.children
        return item
      })
  return build('')
}

export function loadMenuOverrides(): MenuOverride[] {
  return JSON.parse(localStorage.getItem(OVERRIDE_KEY) || '[]') as MenuOverride[]
}

export function saveMenuOverrides(list: MenuOverride[]): void {
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(list))
}

export function resetMenuOverrides(): void {
  localStorage.removeItem(OVERRIDE_KEY)
  localStorage.removeItem(CUSTOM_KEY)
  localStorage.removeItem(PARENT_KEY)
}

/** 应用本地配置与角色权限：隐藏停用/无权项、按 order 排序、覆盖标题 */
export function getEffectiveMenuConfig(): MenuItem[] {
  const overrides = new Map(loadMenuOverrides().map((o) => [o.key, o]))
  const allowed = getAllowedMenuKeys()
  const apply = (list: MenuItem[]): MenuItem[] => {
    const sorted = list
      .filter((item) => overrides.get(item.key)?.enabled !== false)
      .map((item, index) => ({ item, index }))
      .sort((a, b) => (overrides.get(a.item.key)?.order ?? a.index) - (overrides.get(b.item.key)?.order ?? b.index))
      .map(({ item }) => item)
    const result: MenuItem[] = []
    for (const item of sorted) {
      const children = item.children ? apply(item.children) : undefined
      // 分组自身未勾选时，只要还有授权的子项就保留，否则子页面无处可达
      if (allowed !== null && !allowed.includes(item.key) && !children?.length) continue
      result.push({
        ...item,
        title: overrides.get(item.key)?.title ?? item.title,
        children,
      })
    }
    return result
  }
  return apply(getBaseMenuConfig())
}
