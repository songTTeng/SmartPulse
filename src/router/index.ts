import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { getToken } from '@/utils/auth'
import { getPageItems, type MenuItem } from '@/config/menu'

/**
 * 路由由菜单配置自动生成，新增菜单只需改 src/config/menu.ts：
 *   - 默认指向通用占位页 ModulePlaceholderView
 *   - 有特殊页面的菜单，在 SPECIAL_VIEWS 里按 key 指定组件即可
 *   - 新增普通页面请用 PageContainer 包裹，保持和首页一致的四周留白
 */
const SPECIAL_VIEWS: Record<string, RouteRecordRaw['component']> = {
  Home: () => import('@/views/HomeView.vue'),
  ProductionOverview: () => import('@/views/ProductionOverviewView.vue'),
}

const PlaceholderView = () => import('@/views/ModulePlaceholderView.vue')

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
    component: () => import('@/views/LoginFactoryView.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/login-factory',
    name: 'LoginFactory',
    component: () => import('@/views/LoginFactoryView.vue'),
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
        component: () => import('@/views/CockpitView.vue'),
        meta: { title: '数据驾驶舱' },
      },
      ...buildMenuRoutes(getPageItems()),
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
  return true
})

export default router
