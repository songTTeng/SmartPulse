<template>
  <a-layout class="app-layout">
    <a-layout-sider
      class="app-sider"
      :collapsed="collapsed"
      :width="220"
      :collapsed-width="64"
      collapsible
      hide-trigger
    >
      <div class="sider-logo">
        <img
          class="sider-logo-mark"
          :class="{ 'is-full': !collapsed }"
          :src="collapsed ? logoMark : isLightBg ? logoFullLight : logoFull"
          alt="智造脉搏 Logo"
        />
      </div>

      <!-- 菜单由配置递归渲染，支持无限层级；open-keys 控制父级展开 -->
      <a-menu
        class="sider-menu"
        :mode="collapsed ? 'pop' : 'vertical'"
        :theme="isLightBg ? 'light' : 'dark'"
        :selected-keys="[String(route.name)]"
        v-model:open-keys="openKeys"
        @menu-item-click="onMenuClick"
      >
        <MenuTree v-for="item in effectiveMenu" :key="item.key" :item="item" />
      </a-menu>

      <div v-if="!collapsed" class="sider-footer">V2.4.0 · INDUSTRIAL IOT</div>
    </a-layout-sider>

    <a-layout class="app-main">
      <a-layout-header class="app-header">
        <button class="header-collapse" @click="collapsed = !collapsed">
          <IconMenuFold v-if="!collapsed" />
          <IconMenuUnfold v-else />
        </button>

        <div class="header-crumb">
          <span class="header-crumb-root">智造脉搏</span>
          <template v-for="crumb in breadcrumbs" :key="crumb.key">
            <span class="header-crumb-sep">/</span>
            <span :class="crumb.isLast ? 'header-crumb-current' : 'header-crumb-parent'">
              {{ crumb.title }}
            </span>
          </template>
        </div>

        <div class="header-right">
          <!-- 数据驾驶舱独立入口：不占菜单，右上角图标一键全屏进入 -->
          <a-tooltip content="数据驾驶舱 · 全屏展示" position="br">
            <button
              class="header-cockpit"
              :class="{ 'is-active': route.name === 'Cockpit' }"
              title="数据驾驶舱 · 全屏展示"
              @mouseenter="preloadCockpit"
              @click="goCockpit"
            >
              <IconFullscreen />
            </button>
          </a-tooltip>
          <a-popover trigger="click" position="br" :width="264">
            <button class="header-theme" title="全局背景色设置">
              <span class="theme-swatch" :style="{ background: bgColor }" />
              <span>背景色</span>
              <IconDown class="theme-arrow" />
            </button>
            <template #content>
              <div class="theme-popover">
                <div class="theme-popover-title">全局背景色</div>
                <div class="theme-presets">
                  <button
                    v-for="preset in bgPresets"
                    :key="preset.color"
                    class="theme-preset"
                    :class="{ 'is-active': bgColor === preset.color }"
                    :title="preset.name"
                    :style="{ background: preset.color }"
                    @click="setBackgroundColor(preset.color)"
                  >
                    <IconCheck v-if="bgColor === preset.color" />
                  </button>
                </div>
                <div class="theme-custom">
                  <span>自定义</span>
                  <input type="color" :value="bgColor" @input="onCustomColor" />
                  <code>{{ bgColor }}</code>
                </div>
                <button class="theme-reset" @click="resetBackground">恢复默认</button>
              </div>
            </template>
          </a-popover>
          <span class="header-status"><i class="status-dot" />系统运行正常</span>
          <!-- 顶部可直接切换用户，避免角色收紧菜单后无法回到用户管理页 -->
          <a-popover trigger="click" position="br" title="切换用户">
            <button class="header-user">
              {{ currentUser.name }}
              <span class="header-user-role">{{ currentUser.roleName }}</span>
            </button>
            <template #content>
              <div class="header-user-menu">
                <button
                  v-for="u in userOptions"
                  :key="u.id"
                  class="header-user-option"
                  @click="onSwitchUser(u.id)"
                >
                  <span>{{ u.name }}</span>
                  <span class="header-user-option-role">{{ roleNameOf(u.roleId) }}</span>
                </button>
              </div>
            </template>
          </a-popover>
          <a-button size="mini" type="text" @click="logout">
            <template #icon><IconExport /></template>
            退出登录
          </a-button>
        </div>
      </a-layout-header>

      <a-layout-content class="app-content">
        <router-view />
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { IconMenuFold, IconMenuUnfold, IconExport, IconDown, IconCheck, IconFullscreen } from '@arco-design/web-vue/es/icon'
import { removeToken } from '@/utils/auth'
import { bgColor, bgPresets, isLightBg, setBackgroundColor, resetBackground } from '@/composables/useAppBackground'
import { getEffectiveMenuConfig, findMenuPath } from '@/config/menu'
import { setCockpitReturnPath } from '@/composables/useCockpitReturn'
import { getRoles, getUsers, getCurrentUser, switchUser } from '@/api'
import type { SysRole, SysUser, CurrentUserView } from '@/api/types'
import MenuTree from '@/components/MenuTree.vue'
import logoMark from '@/assets/logo-mark.svg'
import logoFull from '@/assets/logo-full.svg'
import logoFullLight from '@/assets/logo-full-light.svg'

const route = useRoute()
const router = useRouter()
const collapsed = ref(false)
// 菜单配置在模块初始化时应用一次，菜单管理页保存后刷新页面生效
const effectiveMenu = getEffectiveMenuConfig()

// 顶栏可快速切回管理员，避免角色收紧菜单后无法回到用户管理页
const currentUser = ref<CurrentUserView>({
  id: '', name: '-', account: '', roleId: '', roleName: '-', status: 'active',
})
const userOptions = ref<SysUser[]>([])
const roles = ref<SysRole[]>([])
onMounted(async () => {
  try {
    const [me, list, roleList] = await Promise.all([getCurrentUser(), getUsers(), getRoles()])
    currentUser.value = me
    userOptions.value = list
    roles.value = roleList
  } catch {
    // 加载失败时保留默认显示
  }
})

function roleNameOf(id: string): string {
  return roles.value.find((r) => r.id === id)?.name ?? id
}

async function onSwitchUser(id: string): Promise<void> {
  try {
    await switchUser(id)
    Message.success('已切换用户，正在刷新')
    window.setTimeout(() => location.reload(), 300)
  } catch {
    // 错误提示由请求层统一处理
  }
}

// 面包屑：按菜单配置的层级链路生成（如 生产管理 / 排程调度 / 计划看板）
const breadcrumbs = computed(() => {
  const path = findMenuPath(String(route.name), effectiveMenu)
  if (path.length) {
    return path.map((item, index) => ({
      key: item.key,
      title: item.title,
      isLast: index === path.length - 1,
    }))
  }
  // 驾驶舱不在菜单配置中，用路由 meta 兜底面包屑
  const title = route.meta.title
  return title ? [{ key: String(route.name), title: String(title), isLast: true }] : []
})

// 展开的分组 key：默认展开当前路由的所有父级分组
const openKeys = ref<string[]>([])
function syncOpenKeys() {
  const parentKeys = findMenuPath(String(route.name))
    .slice(0, -1) // 去掉自身，只保留父级
    .map((item) => item.key)
  openKeys.value = [...new Set([...openKeys.value, ...parentKeys])]
}
syncOpenKeys()
watch(() => route.name, syncOpenKeys)

function onCustomColor(event: Event) {
  setBackgroundColor((event.target as HTMLInputElement).value)
}

function onMenuClick(key: string | number) {
  router.push({ name: String(key) })
}

// 悬浮时预加载驾驶舱 chunk，点击到全屏之间不会因为动态导入耗时而丢失用户手势
function preloadCockpit() {
  import('@/views/cockpit/CockpitView.vue')
}

/** 等待驾驶舱根节点挂载：路由 push 完成后组件可能还没渲染完 */
function waitForCockpitRoot(timeout = 1500): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const start = performance.now()
    const check = () => {
      const el = document.querySelector<HTMLElement>('.cockpit-root')
      if (el) return resolve(el)
      // 用 setTimeout 而非 rAF：后台/无头环境 rAF 会被节流
      if (performance.now() - start >= timeout) return resolve(null)
      setTimeout(check, 30)
    }
    check()
  })
}

/** 右上角图标：进入驾驶舱并请求全屏；已在驾驶舱时直接全屏 */
async function goCockpit() {
  try {
    if (route.name !== 'Cockpit') {
      // 记下来源页，退出全屏时回到这里
      setCockpitReturnPath(route.fullPath)
      await router.push({ name: 'Cockpit' })
    }
    const el = await waitForCockpitRoot()
    if (el && !document.fullscreenElement) await el.requestFullscreen()
  } catch {
    // 浏览器拒绝全屏时静默降级为普通页面，驾驶舱仍可查看
  }
}

function logout() {
  removeToken()
  router.push({ name: 'Login' })
}
</script>

<style scoped lang="scss">
.header-cockpit {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 30px;
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  background: color-mix(in srgb, var(--cyan) 5%, transparent);
  color: var(--cyan);
  font-size: 17px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover,
  &.is-active {
    border-color: var(--cyan);
    background: color-mix(in srgb, var(--cyan) 16%, transparent);
    box-shadow: 0 0 10px color-mix(in srgb, var(--cyan) 35%, transparent);
  }
}

.header-theme {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  padding: 0 11px;
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  background: color-mix(in srgb, var(--cyan) 5%, transparent);
  color: var(--text-dim);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--cyan);
    background: color-mix(in srgb, var(--cyan) 12%, transparent);
    color: var(--text);
  }

  .theme-swatch {
    width: 14px;
    height: 14px;
    border-radius: 3px;
    border: 1px solid color-mix(in srgb, var(--cyan) 60%, transparent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--cyan) 35%, transparent);
  }

  .theme-arrow {
    font-size: 12px;
    opacity: 0.7;
  }
}

.theme-popover {
  .theme-popover-title {
    margin-bottom: 12px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text);
    letter-spacing: 1px;
  }

  .theme-presets {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 8px;
    margin-bottom: 14px;

    .theme-preset {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: 1px solid var(--line-strong);
      border-radius: 5px;
      color: var(--cyan);
      font-size: 14px;
      cursor: pointer;
      transition: transform 0.18s, box-shadow 0.18s;

      &:hover {
        transform: translateY(-2px);
      }

      &.is-active {
        border-color: var(--cyan);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--cyan) 20%, transparent), 0 0 12px color-mix(in srgb, var(--cyan) 40%, transparent);
      }
    }
  }

  .theme-custom {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    font-size: 12px;
    color: var(--text-dim);

    input[type='color'] {
      width: 34px;
      height: 26px;
      padding: 0;
      border: 1px solid var(--line-strong);
      border-radius: 4px;
      background: transparent;
      cursor: pointer;
    }

    code {
      font-family: var(--font-num);
      font-size: 12px;
      color: var(--cyan);
      letter-spacing: 1px;
    }
  }

  .theme-reset {
    width: 100%;
    height: 30px;
    margin-top: 12px;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    background: color-mix(in srgb, var(--cyan) 5%, transparent);
    color: var(--text-dim);
    font-size: 12px;
    cursor: pointer;

    &:hover {
      border-color: var(--cyan);
      color: var(--cyan);
    }
  }
}

.header-user {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  cursor: pointer;

  &:hover { border-color: var(--cyan); color: var(--cyan); }
  .header-user-role { color: var(--text-dim); font-size: 11px; }
}

.header-user-menu {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 170px;

  .header-user-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 8px 10px;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--text);
    font-size: 13px;
    cursor: pointer;

    &:hover { background: var(--menu-hover-bg); }
  }
  .header-user-option-role { color: var(--text-dim); font-size: 11px; }
}
</style>
