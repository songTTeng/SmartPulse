<template>
  <!-- 分组节点：渲染为可展开的子菜单，递归渲染其子节点 -->
  <a-sub-menu v-if="isGroup" :key="item.key">
    <template v-if="item.icon" #icon>
      <component :is="item.icon" />
    </template>
    <template #title>{{ item.title }}</template>
    <MenuTree
      v-for="child in item.children"
      :key="child.key"
      :item="child"
    />
  </a-sub-menu>

  <!-- 页面节点：渲染为可点击的菜单项 -->
  <a-menu-item v-else :key="item.key">
    <template v-if="item.icon" #icon>
      <component :is="item.icon" />
    </template>
    {{ item.title }}
  </a-menu-item>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { MenuItem } from '@/config/menu'

const props = defineProps<{ item: MenuItem }>()

// 带子节点或显式标记为 group 的，作为可展开分组
const isGroup = computed(() => props.item.type === 'group' || Boolean(props.item.children?.length))
</script>
