import type { Component } from 'vue'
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
    key: 'System',
    title: '系统管理',
    icon: IconSettings,
    type: 'group',
    children: [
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
