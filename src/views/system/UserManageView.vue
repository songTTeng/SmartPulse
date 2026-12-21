<template>
  <PageContainer>
    <div class="um-page">
      <!-- 页头 -->
      <div class="um-hero panel">
        <div class="um-hero-main">
          <div class="um-hello">SYSTEM / USER CONFIG</div>
          <div class="um-title">用户管理</div>
          <div class="um-desc">
            为用户绑定角色，再按角色勾选可访问的菜单。切换当前用户并刷新后，左侧导航按该角色显示。
          </div>
        </div>
        <div class="um-hero-stats">
          <div class="um-stat">
            <span class="um-stat-label">用户数</span>
            <span class="um-stat-value" style="color: var(--cyan)">{{ users.length }}</span>
          </div>
          <div class="um-stat">
            <span class="um-stat-label">角色数</span>
            <span class="um-stat-value" style="color: var(--blue)">{{ roles.length }}</span>
          </div>
          <div class="um-stat">
            <span class="um-stat-label">当前用户</span>
            <span class="um-stat-value um-stat-text">{{ currentUser.name }}</span>
          </div>
          <div class="um-stat">
            <span class="um-stat-label">当前角色</span>
            <span class="um-stat-value um-stat-text">{{ currentUser.roleName }}</span>
          </div>
        </div>
      </div>

      <!-- 用户列表 -->
      <div class="um-users panel">
        <div class="um-section-head">
          <span class="um-section-title">用户列表</span>
          <a-input v-model="keyword" allow-clear placeholder="搜索姓名 / 账号" class="um-search" />
          <a-button :loading="resetting" @click="onReset">恢复默认</a-button>
        </div>
        <a-table :columns="columns" :data="filteredUsers" :loading="loading" :pagination="false" row-key="id">
          <template #roleId="{ record }">
            <a-select
              :model-value="record.roleId"
              size="small"
              class="um-role-select"
              @change="(value) => onChangeRole(record, String(value))"
            >
              <a-option v-for="role in roles" :key="role.id" :value="role.id">{{ role.name }}</a-option>
            </a-select>
          </template>
          <template #status="{ record }">
            <a-tag size="small" :color="record.status === 'active' ? 'green' : 'gray'">
              {{ record.status === 'active' ? '正常' : '停用' }}
            </a-tag>
          </template>
          <template #current="{ record }">
            <a-tag v-if="record.id === currentUser.id" size="small" color="arcoblue">当前</a-tag>
          </template>
          <template #action="{ record }">
            <a-button type="text" size="small" :disabled="record.id === currentUser.id" @click="onSwitchUser(record)">
              切换为当前用户
            </a-button>
          </template>
        </a-table>
      </div>

      <!-- 角色菜单权限 -->
      <div class="um-roles panel">
        <div class="um-role-list">
          <div class="um-role-list-title">角色列表</div>
          <div class="um-role-cards">
            <div
              v-for="role in roles"
              :key="role.id"
              class="um-role-item"
              :class="{ active: role.id === selectedRoleId }"
              @click="onSelectRole(role)"
            >
              <div class="um-role-item-head">
                <span>{{ role.name }}</span>
                <a-tag v-if="role.builtin" size="small" color="gray">内置</a-tag>
              </div>
              <div class="um-role-item-desc">{{ role.desc }}</div>
            </div>
          </div>
        </div>

        <div class="um-permission">
          <div class="um-section-head">
            <span class="um-section-title">菜单权限</span>
            <span class="um-permission-hint">
              {{ selectedRole?.builtin ? '内置管理员拥有全部菜单，不可修改' : '勾选角色可访问的菜单，分组下勾选子项即可' }}
            </span>
            <a-button
              type="primary"
              :loading="saving"
              :disabled="selectedRole?.builtin"
              @click="onSave"
            >
              保存权限
            </a-button>
          </div>
          <a-tree
            v-if="menuTree.length"
            v-model:checkedKeys="checkedKeys"
            :data="menuTree"
            :disabled="Boolean(selectedRole?.builtin)"
            checkable
            :defaultExpandAll="true"
          />
        </div>
      </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Message } from '@arco-design/web-vue'
import PageContainer from '@/components/PageContainer.vue'
import {
  getUsers, getRoles, getCurrentUser, getMenus,
  updateRoleMenus, updateUserRole, switchUser, resetAccess,
} from '@/api'
import type { SysRole, SysUser, CurrentUserView, MenuManageItem } from '@/api/types'

interface MenuTreeNode {
  key: string
  title: string
  disabled?: boolean
  children?: MenuTreeNode[]
}

const users = ref<SysUser[]>([])
const roles = ref<SysRole[]>([])
const currentUser = ref<CurrentUserView>({
  id: '', name: '-', account: '', roleId: '', roleName: '-', status: 'active',
})
const allMenus = ref<MenuManageItem[]>([])
const menuTree = ref<MenuTreeNode[]>([])
const loading = ref(false)
const saving = ref(false)
const resetting = ref(false)
const keyword = ref('')

const selectedRoleId = ref('')
const checkedKeys = ref<string[]>([])
const selectedRole = computed(() => roles.value.find((r) => r.id === selectedRoleId.value))

const filteredUsers = computed(() => {
  const text = keyword.value.trim().toLowerCase()
  if (!text) return users.value
  return users.value.filter(
    (u) => u.name.toLowerCase().includes(text) || u.account.toLowerCase().includes(text),
  )
})

/** 扁平菜单还原成树；首页对所有角色开放，禁止取消勾选 */
function buildTree(list: MenuManageItem[]): MenuTreeNode[] {
  const nodes = new Map<string, MenuTreeNode>(
    list.map((m) => [m.key, { key: m.key, title: `${m.title} · ${m.key}`, disabled: m.key === 'Home' }]),
  )
  const roots: MenuTreeNode[] = []
  list.forEach((m) => {
    const node = nodes.get(m.key)!
    const parent = m.parentKey ? nodes.get(m.parentKey) : undefined
    if (parent) (parent.children ??= []).push(node)
    else roots.push(node)
  })
  return roots
}

function selectRole(role: SysRole): void {
  selectedRoleId.value = role.id
  const keys = role.menuKeys.includes('*') ? allMenus.value.map((m) => m.key) : role.menuKeys
  checkedKeys.value = [...new Set(['Home', ...keys])]
}

async function loadData(): Promise<void> {
  loading.value = true
  try {
    const [userList, roleList, menuList, me] = await Promise.all([
      getUsers(), getRoles(), getMenus(), getCurrentUser(),
    ])
    users.value = userList
    roles.value = roleList
    allMenus.value = menuList
    currentUser.value = me
    menuTree.value = buildTree(menuList)
    const selected = roleList.find((r) => r.id === selectedRoleId.value) ?? roleList[0]
    selectRole(selected)
  } catch {
    // 保留旧值，错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => { void loadData() })

function onSelectRole(role: SysRole): void {
  selectRole(role)
}

async function onChangeRole(user: SysUser, roleId: string): Promise<void> {
  try {
    await updateUserRole({ id: user.id, roleId })
    Message.success('角色已更新')
    if (user.id === currentUser.value.id) {
      Message.info('当前用户角色已变更，正在刷新')
      window.setTimeout(() => location.reload(), 300)
    }
  } catch {
    void loadData()
  }
}

async function onSwitchUser(user: SysUser): Promise<void> {
  try {
    await switchUser(user.id)
    Message.success('已切换用户，正在刷新')
    window.setTimeout(() => location.reload(), 300)
  } catch {
    // 错误提示由请求层统一处理
  }
}

async function onSave(): Promise<void> {
  if (!selectedRole.value || selectedRole.value.builtin) return
  saving.value = true
  try {
    await updateRoleMenus({ id: selectedRole.value.id, menuKeys: checkedKeys.value })
    Message.success('权限已保存')
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    saving.value = false
  }
}

async function onReset(): Promise<void> {
  resetting.value = true
  try {
    const data = await resetAccess()
    users.value = data.users
    roles.value = data.roles
    currentUser.value = data.current
    selectedRoleId.value = ''
    await loadData()
    Message.success('已恢复默认用户与角色')
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    resetting.value = false
  }
}

const columns = [
  { title: '姓名', dataIndex: 'name', width: 110 },
  { title: '账号', dataIndex: 'account', width: 150 },
  { title: '角色', slotName: 'roleId', width: 170 },
  { title: '状态', slotName: 'status', width: 100 },
  { title: '标记', slotName: 'current', width: 90 },
  { title: '操作', slotName: 'action', width: 170 },
]
</script>

<style scoped lang="scss">
.um-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  > .panel { flex: 0 0 auto; }
}

.um-hero {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  gap: 24px;

  .um-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .um-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); letter-spacing: 1px; }
  .um-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .um-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .um-stat {
    min-width: 88px;
    padding: 10px 14px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--bg-stage);
    text-align: center;
  }
  .um-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
  .um-stat-value { display: block; margin-top: 4px; font-family: var(--font-num); font-size: 22px; font-weight: 700; }
  .um-stat-text { font-family: inherit; font-size: 15px; color: var(--text); }
}

.um-section-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--line);
}
.um-section-title { font-size: 16px; font-weight: 600; color: var(--text); }

.um-users {
  padding: 20px 24px 16px;

  .um-search { width: 220px; margin-left: auto; }
  .um-role-select { width: 130px; }

  :deep(.arco-input-wrapper),
  :deep(.arco-select-view),
  :deep(.arco-select-view-single) {
    background: var(--bg-stage) !important;
    border-color: var(--line) !important;
    color: var(--text) !important;
  }
  :deep(.arco-input),
  :deep(.arco-select-view-value) { color: var(--text) !important; }
  :deep(.arco-table) { background: transparent; color: var(--text); border-color: var(--line); }
  :deep(.arco-table-th) {
    background: var(--bg-stage) !important;
    color: var(--text-dim) !important;
    border-color: var(--line) !important;
    font-size: 12px;
  }
  :deep(.arco-table-td) {
    background: transparent !important;
    color: var(--text) !important;
    border-color: var(--line) !important;
    font-size: 13px;
  }
  :deep(.arco-table-tr:hover .arco-table-td) { background: var(--menu-hover-bg) !important; }
}

.um-roles {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px 24px 24px;
}

.um-role-list {
  .um-role-list-title { margin-bottom: 12px; font-size: 13px; color: var(--text-dim); }
  .um-role-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
  .um-role-item {
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--bg-stage);
    cursor: pointer;
    transition: border-color 0.18s, background 0.18s;

    &:hover { border-color: var(--cyan); }
    &.active { border-color: var(--cyan); background: var(--menu-hover-bg); }
  }
  .um-role-item-head { display: flex; align-items: center; gap: 8px; font-size: 14px; color: var(--text); }
  .um-role-item-desc { margin-top: 4px; font-size: 12px; color: var(--text-dim); }
}

.um-permission {
  min-width: 0;

  .um-permission-hint { font-size: 12px; color: var(--text-dim); }
  :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; }
  :deep(.arco-tree-node-title) { color: var(--text); }
  :deep(.arco-tree-node:hover .arco-tree-node-title) { color: var(--cyan); }
  :deep(.arco-tree-node) { color: var(--text); }
}
</style>
