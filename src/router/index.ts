import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { getToken } from '@/utils/auth'
import { getEffectiveMenuConfig, getPageItems, type MenuItem } from '@/config/menu'
import { getAllowedMenuKeys } from '@/config/permission'

/**
 * 路由由菜单配置自动生成，新增菜单只需改 src/config/menu.ts：
 *   - 默认指向通用占位页 ModulePlaceholderView
 *   - 有特殊页面的菜单，在 SPECIAL_VIEWS 里按 key 指定组件即可
 *   - 新增普通页面请用 PageContainer 包裹，保持和首页一致的四周留白
 *
 * views 目录按菜单业务域分组，新增页面请放入对应文件夹：
 *   login/      登录页            home/       首页
 *   cockpit/    数据驾驶舱        production/ 生产管理
 *   device/     设备管理          energy/     能源管理
 *   quality/    质量管理          system/     系统管理
 *   common/     通用占位页（无专属页面的菜单自动使用它）
 */
const SPECIAL_VIEWS: Record<string, RouteRecordRaw['component']> = {
  Home: () => import('@/views/home/HomeView.vue'),
  ProductionOverview: () => import('@/views/production/ProductionOverviewView.vue'),
  WorkOrder: () => import('@/views/production/WorkOrderView.vue'),
  PlanBoard: () => import('@/views/production/PlanBoardView.vue'),
  Dispatch: () => import('@/views/production/TaskDispatchView.vue'),
  DeviceList: () => import('@/views/device/DeviceListView.vue'),
  DeviceMonitor: () => import('@/views/device/DeviceMonitorView.vue'),
  Maintenance: () => import('@/views/device/MaintenanceView.vue'),
  EnergyOverview: () => import('@/views/energy/EnergyOverviewView.vue'),
  EnergyAnalysis: () => import('@/views/energy/EnergyAnalysisView.vue'),
  MenuManage: () => import('@/views/system/MenuManageView.vue'),
  UserManage: () => import('@/views/system/UserManageView.vue'),
  RoleManage: () => import('@/views/system/RoleManageView.vue'),
  ParamConfig: () => import('@/views/system/ParamConfigView.vue'),
  DictConfig: () => import('@/views/system/DictConfigView.vue'),
  NoticeConfig: () => import('@/views/system/NoticeConfigView.vue'),
  QualityCheck: () => import('@/views/quality/QualityCheckView.vue'),
  Traceability: () => import('@/views/quality/TraceabilityView.vue'),
  AgentChat: () => import('@/views/agent/AgentChatView.vue'),
}

const PlaceholderView = () => import('@/views/common/ModulePlaceholderView.vue')

// 路由 path 用 key 的小写形式（如 Home -> /home），兼容既有地址
const toPath = (key: string) => key.toLowerCase()

function buildMenuRoutes(items: MenuItem[]): RouteRecordRaw[] {
  return items.map((item) => ({
    path: toPath(item.key),
    name: item.key,
    component: SPECIAL_VIEWS[item.key] ?? PlaceholderView,
    meta: { title: item.title },
  }))
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/LoginFactoryView.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/login-factory',
    name: 'LoginFactory',
    component: () => import('@/views/login/LoginFactoryView.vue'),
    meta: { title: '数字工厂登录', public: true },
  },
  {
    path: '/',
    name: 'Layout',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/home',
    children: [
      // 数据驾驶舱为独立入口，不参与菜单生成；地址仍为 /cockpit
      {
        path: 'cockpit',
        name: 'Cockpit',
        component: () => import('@/views/cockpit/CockpitView.vue'),
        meta: { title: '数据驾驶舱' },
      },
      // 工单录入页为独立入口：不在左侧菜单显示，由工单管理页的新增/编辑/查看按钮跳转进入
      {
        path: 'workorderform',
        name: 'WorkOrderForm',
        component: () => import('@/views/production/WorkOrderFormView.vue'),
        meta: { title: '新增工单' },
      },
      ...buildMenuRoutes(getPageItems(getEffectiveMenuConfig())),
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const hasToken = Boolean(getToken())
  if (!to.meta.public && !hasToken) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }
  if (to.name === 'Login' && hasToken) {
    return { name: 'Home' }
  }
  // 切换用户后路由表不会重建，直接输入地址仍要按角色拦截
  const allowed = getAllowedMenuKeys()
  if (allowed && to.name) {
    const name = String(to.name)
    // 录入页不设独立权限，跟随父级「工单管理」；驾驶舱与首页为公共入口
    const required = name === 'WorkOrderForm' ? 'WorkOrder' : name
    if (!['Home', 'Cockpit'].includes(name) && !allowed.includes(required)) {
      return { name: 'Home' }
    }
  }
  return true
})

export default router
