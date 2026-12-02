<template>
  <a-layout class="app-layout">
    <a-layout-sider
      class="app-sider"
      :collapsed="collapsed"
      :width="220"
      :collapsed-width="64"
      collapsible
      :trigger="null"
    >
      <div class="sider-logo">
        <span class="sider-logo-mark" />
        <span v-if="!collapsed" class="sider-logo-text">智造中控平台</span>
      </div>

      <a-menu
        class="sider-menu"
        mode="pop"
        theme="dark"
        :selected-keys="[String(route.name)]"
        @menu-item-click="onMenuClick"
      >
        <a-menu-item key="Home">
          <template #icon><IconHome /></template>
          首页
        </a-menu-item>
        <a-menu-item key="Cockpit">
          <template #icon><IconDashboard /></template>
          数据驾驶舱
        </a-menu-item>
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
          <span class="header-crumb-root">智造中控平台</span>
          <span class="header-crumb-sep">/</span>
          <span class="header-crumb-current">{{ route.meta.title }}</span>
        </div>

        <div class="header-right">
          <span class="header-status"><i class="status-dot" />系统运行正常</span>
          <span class="header-user">管理员</span>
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
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconHome, IconDashboard, IconMenuFold, IconMenuUnfold, IconExport } from '@arco-design/web-vue/es/icon'
import { removeToken } from '@/utils/auth'

const route = useRoute()
const router = useRouter()
const collapsed = ref(false)

function onMenuClick(key: string | number) {
  router.push({ name: String(key) })
}

function logout() {
  removeToken()
  router.push({ name: 'Login' })
}
</script>
