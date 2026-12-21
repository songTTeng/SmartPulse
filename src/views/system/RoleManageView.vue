<template>
  <PageContainer class="rm-page">
    <div class="rm-hero panel">
      <div class="rm-hero-main">
        <div class="rm-hello">SYSTEM / ROLE & PERMISSION</div>
        <div class="rm-title">角色权限</div>
        <div class="rm-desc">管理角色并勾选可访问的菜单，用户绑定角色后按权限显示导航与路由。</div>
        <div class="rm-hero-actions">
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button type="primary" size="small" @click="openCreate">
            <template #icon><IconPlus /></template>
            新增角色
          </a-button>
        </div>
      </div>
      <div class="rm-hero-stats">
        <div class="rm-stat"><span class="rm-stat-label">角色总数</span><span class="rm-stat-value">{{ roles.length }}</span></div>
        <div class="rm-stat"><span class="rm-stat-label">内置角色</span><span class="rm-stat-value is-builtin">{{ builtinCount }}</span></div>
        <div class="rm-stat"><span class="rm-stat-label">自定义角色</span><span class="rm-stat-value">{{ roles.length - builtinCount }}</span></div>
        <div class="rm-stat"><span class="rm-stat-label">菜单节点</span><span class="rm-stat-value">{{ menuCount }}</span></div>
      </div>
    </div>

    <div class="rm-body">
      <div class="rm-roles panel">
        <div class="rm-section-head">
          <span class="rm-section-title">角色列表</span>
          <span class="rm-section-en">ROLE LIST</span>
        </div>
        <div class="rm-role-list">
          <div
            v-for="role in roles"
            :key="role.id"
            class="rm-role"
            :class="{ active: role.id === selectedRoleId }"
            @click="onSelectRole(role)"
          >
            <div class="rm-role-head">
              <b>{{ role.name }}</b>
              <a-tag v-if="role.builtin" size="small" color="gray">内置</a-tag>
            </div>
            <div class="rm-role-desc">{{ role.desc || '暂无描述' }}</div>
            <div class="rm-role-foot">{{ role.menuKeys.length }} 个菜单权限</div>
          </div>
        </div>
      </div>

      <div class="rm-permission panel">
        <div class="rm-section-head">
          <span class="rm-section-title">菜单权限</span>
          <span class="rm-section-en">MENU PERMISSION</span>
          <span class="rm-permission-hint">
            {{ selectedRole?.builtin ? '内置管理员拥有全部菜单，不可修改' : '勾选角色可访问的菜单' }}
          </span>
          <a-button
            type="primary"
            size="small"
            :loading="saving"
            :disabled="!selectedRole || selectedRole.builtin"
            @click="onSave"
          >
            保存权限
          </a-button>
        </div>
        <div v-if="selectedRole" class="rm-role-actions">
          <span>当前角色：<b>{{ selectedRole.name }}</b></span>
          <template v-if="!selectedRole.builtin">
            <a-button size="small" @click="openEdit(selectedRole)">编辑资料</a-button>
            <a-button size="small" status="danger" @click="onDelete(selectedRole)">删除</a-button>
          </template>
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

    <a-modal
      v-model:visible="formVisible"
      :title="editingId ? '编辑角色' : '新增角色'"
      @ok="onSubmit"
      :confirm-loading="submitting"
    >
      <a-form :model="form" layout="vertical">
        <a-form-item label="角色名称" required>
          <a-input v-model="form.name" placeholder="输入角色名称" />
        </a-form-item>
        <a-form-item label="角色描述">
          <a-textarea v-model="form.desc" :rows="3" placeholder="说明该角色的职责，可留空" />
        </a-form-item>
      </a-form>
    </a-modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Message } from '@arco-design/web-vue'
import { IconRefresh, IconPlus } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import {
  getRoles, getMenus, updateRoleMenus, createRoleApi, updateRoleApi, deleteRoleApi,
} from '@/api'
import type { SysRole, MenuManageItem } from '@/api'

interface TreeNode { key: string; title: string; children?: TreeNode[] }

const loading = ref(false)
const saving = ref(false)
const roles = ref<SysRole[]>([])
const menuTree = ref<TreeNode[]>([])
const selectedRoleId = ref('')
const checkedKeys = ref<string[]>([])

const selectedRole = computed(() => roles.value.find((r) => r.id === selectedRoleId.value))
const builtinCount = computed(() => roles.value.filter((r) => r.builtin).length)
const menuCount = computed(() => menuTree.value.length)

/** 从扁平菜单按 parentKey 重建树，供 Arco Tree 使用 */
function buildTree(items: MenuManageItem[]): TreeNode[] {
  const byParent = new Map<string, TreeNode[]>()
  items.filter((m) => m.enabled).forEach((m) => {
    const node: TreeNode = { key: m.key, title: m.title }
    const list = byParent.get(m.parentKey) ?? []
    list.push(node)
    byParent.set(m.parentKey, list)
  })
  const build = (parentKey: string): TreeNode[] => (byParent.get(parentKey) ?? []).map((node) => {
    const children = build(node.key)
    return children.length ? { ...node, children } : node
  })
  return build('')
}

async function loadData(): Promise<void> {
  loading.value = true
  try {
    const [roleList, menuList] = await Promise.all([getRoles(), getMenus()])
    roles.value = roleList
    menuTree.value = buildTree(menuList)
    const keep = roleList.find((r) => r.id === selectedRoleId.value)
    onSelectRole(keep ?? roleList[0])
  } finally {
    loading.value = false
  }
}

function onSelectRole(role: SysRole | undefined): void {
  if (!role) return
  selectedRoleId.value = role.id
  checkedKeys.value = [...role.menuKeys]
}

async function onSave(): Promise<void> {
  if (!selectedRole.value || selectedRole.value.builtin) return
  saving.value = true
  try {
    roles.value = await updateRoleMenus({ id: selectedRole.value.id, menuKeys: checkedKeys.value })
    Message.success('权限已保存')
  } finally {
    saving.value = false
  }
}

const formVisible = ref(false)
const submitting = ref(false)
const editingId = ref('')
const form = reactive({ name: '', desc: '' })

function openCreate(): void {
  editingId.value = ''
  Object.assign(form, { name: '', desc: '' })
  formVisible.value = true
}
function openEdit(role: SysRole): void {
  editingId.value = role.id
  Object.assign(form, { name: role.name, desc: role.desc })
  formVisible.value = true
}
async function onSubmit(): Promise<void> {
  if (!form.name.trim()) { Message.warning('请填写角色名称'); return }
  submitting.value = true
  try {
    if (editingId.value) await updateRoleApi({ id: editingId.value, ...form })
    else await createRoleApi(form)
    Message.success(editingId.value ? '已保存' : '已新增')
    formVisible.value = false
    await loadData()
  } finally {
    submitting.value = false
  }
}
async function onDelete(role: SysRole): Promise<void> {
  try {
    await deleteRoleApi(role.id)
    Message.success('已删除')
    await loadData()
  } catch (e) {
    Message.error(e instanceof Error ? e.message : '删除失败')
  }
}

onMounted(loadData)
</script>

<style scoped lang="scss">
.rm-page { display: flex; flex-direction: column; gap: 16px; > * { flex-shrink: 0; } }
.rm-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .rm-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .rm-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); }
  .rm-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .rm-hero-actions { display: flex; gap: 10px; margin-top: 14px; :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; } }
  .rm-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .rm-stat {
    min-width: 104px; padding: 10px 14px; text-align: center;
    border: 1px solid var(--line); border-radius: 6px; background: var(--bg-stage);
    .rm-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
    .rm-stat-value { display: block; margin-top: 6px; font-family: var(--font-num); font-size: 22px; font-weight: 700; color: var(--cyan); &.is-builtin { color: var(--text-dim); } }
  }
}
.rm-body { display: flex; flex-direction: column; gap: 16px; }
.rm-roles, .rm-permission { padding: 16px 20px; }
.rm-section-head { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; margin-bottom: 14px; border-bottom: 1px solid var(--line); .rm-section-title { font-size: 15px; font-weight: 600; color: var(--text); } .rm-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); } .rm-permission-hint { margin-left: auto; font-size: 11px; color: var(--text-dim); } }
.rm-role-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.rm-role { padding: 12px 14px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-stage); cursor: pointer; transition: border-color 0.2s; &:hover, &.active { border-color: var(--cyan); } .rm-role-head { display: flex; align-items: center; gap: 8px; b { font-size: 14px; color: var(--text); } } .rm-role-desc { margin-top: 6px; font-size: 11px; color: var(--text-dim); } .rm-role-foot { margin-top: 8px; font-size: 10px; color: var(--text-faint); } }
.rm-role-actions { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; font-size: 12px; color: var(--text-dim); b { color: var(--text); } }
@media (max-width: 1280px) { .rm-hero { flex-direction: column; align-items: stretch; } }
</style>
