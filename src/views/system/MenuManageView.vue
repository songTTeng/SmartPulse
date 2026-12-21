<template>
  <PageContainer>
    <div class="mm-page">
      <!-- 页头 -->
      <div class="mm-hero panel">
        <div class="mm-hero-main">
          <div class="mm-hello">SYSTEM / MENU CONFIG</div>
          <div class="mm-title">菜单管理</div>
          <div class="mm-desc">
            配置菜单名称、排序与启用状态，保存后刷新页面生效。菜单标识是路由标识，不可修改。
          </div>
        </div>
        <div class="mm-hero-stats">
          <div v-for="stat in heroStats" :key="stat.label" class="mm-stat">
            <span class="mm-stat-label">{{ stat.label }}</span>
            <span class="mm-stat-value" :style="{ color: stat.color }">{{ stat.value }}</span>
          </div>
        </div>
      </div>

      <!-- 查询 -->
      <div class="mm-query panel">
        <div class="mm-section-head">
          <span class="mm-section-title">菜单查询</span>
          <span class="mm-section-en">MENU FILTER</span>
          <span class="mm-query-tip">共 {{ filtered.length }} 条菜单</span>
        </div>
        <div class="mm-query-grid">
          <div class="mm-field">
            <label class="mm-field-label">菜单名称 / 标识</label>
            <a-input v-model="query.keyword" allow-clear placeholder="搜索菜单" />
          </div>
          <div class="mm-field">
            <label class="mm-field-label">菜单类型</label>
            <a-select v-model="query.type" allow-clear placeholder="全部类型">
              <a-option value="group">分组</a-option>
              <a-option value="item">页面</a-option>
            </a-select>
          </div>
          <div class="mm-field">
            <label class="mm-field-label">状态</label>
            <a-select v-model="query.enabled" allow-clear placeholder="全部状态">
              <a-option :value="true">启用</a-option>
              <a-option :value="false">停用</a-option>
            </a-select>
          </div>
          <div class="mm-query-actions">
            <a-button type="primary" @click="onSearch">
              <template #icon><IconSearch /></template>
              查询
            </a-button>
            <a-button @click="onReset">
              <template #icon><IconRefresh /></template>
              重置
            </a-button>
            <a-button type="outline" @click="onCreate">新增菜单</a-button>
            <a-button :loading="resetting" @click="onResetDefault">恢复默认配置</a-button>
          </div>
        </div>
      </div>

      <!-- 列表 -->
      <div class="mm-list panel">
        <div class="mm-list-head">
          <span class="mm-list-title">菜单列表</span>
          <span class="mm-list-hint">点击分组名称可展开 / 收起子菜单</span>
          <span class="mm-list-total">共 <b>{{ filtered.length }}</b> 项</span>
        </div>
        <a-table
          :columns="columns"
          :data="visibleMenus"
          :loading="loading"
          :pagination="false"
          row-key="key"
        >
          <template #title="{ record }">
            <span class="mm-name" :style="{ paddingLeft: record.level * 18 + 'px' }">
              <button
                v-if="hasChildren(record)"
                class="mm-toggle"
                :title="isCollapsed(record.key) ? '展开子菜单' : '收起子菜单'"
                @click="toggleGroup(record.key)"
              >
                <IconDown v-if="!isCollapsed(record.key)" />
                <IconRight v-else />
              </button>
              <span v-else class="mm-toggle-placeholder" />
              <span class="mm-title-text" @click="hasChildren(record) && toggleGroup(record.key)">
                <a-tag v-if="record.type === 'group'" size="small" color="arcoblue">分组</a-tag>
                {{ record.title }}
              </span>
            </span>
          </template>
          <template #order="{ record }">
            <span class="mm-order">{{ record.order + 1 }}</span>
          </template>
          <template #enabled="{ record }">
            <a-switch
              :model-value="record.enabled"
              :disabled="record.key === 'MenuManage'"
              @change="(v) => onToggle(record, Boolean(v))"
            />
          </template>
          <template #action="{ record }">
            <a-button type="text" size="small" :disabled="!canMove(record, -1)" @click="onMove(record, -1)">
              上移
            </a-button>
            <a-button type="text" size="small" :disabled="!canMove(record, 1)" @click="onMove(record, 1)">
              下移
            </a-button>
            <a-button type="text" size="small" @click="onEdit(record)">编辑</a-button>
          </template>
        </a-table>
      </div>
    </div>

    <!-- 新增弹窗 -->
    <a-modal
      v-model:visible="createVisible"
      title="新增菜单"
      :mask-closable="false"
      @before-ok="onSaveCreate"
    >
      <a-form :model="createForm" layout="vertical">
        <a-form-item label="菜单名称" required>
          <a-input v-model="createForm.title" placeholder="请输入菜单名称" />
        </a-form-item>
        <a-form-item label="菜单标识" required>
          <a-input v-model="createForm.key" placeholder="字母开头，仅字母和数字，如 ReportCenter" />
          <span class="mm-form-hint">作为路由标识与角色授权 key，创建后不可修改</span>
        </a-form-item>
        <a-form-item label="菜单类型">
          <a-radio-group v-model="createForm.type">
            <a-radio value="group">分组</a-radio>
            <a-radio value="item">页面</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="上级菜单">
          <a-select v-model="createForm.parentKey" allow-clear placeholder="留空则作为顶级菜单">
            <a-option v-for="item in groupOptions" :key="item.key" :value="item.key">
              {{ item.title }}
            </a-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 编辑弹窗 -->
    <a-modal
      v-model:visible="editVisible"
      title="编辑菜单"
      :mask-closable="false"
      @before-ok="onSave"
    >
      <a-form :model="editForm" layout="vertical">
        <a-form-item label="菜单名称">
          <a-input v-model="editForm.title" placeholder="请输入菜单名称" />
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-model="editForm.order" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="上级菜单">
          <a-select v-model="editForm.parentKey">
            <a-option value="">顶级菜单</a-option>
            <a-option v-for="item in editGroupOptions" :key="item.key" :value="item.key">
              {{ item.title }}
            </a-option>
          </a-select>
          <span class="mm-form-hint">改选其他分组即可把该菜单移动过去，保存后生效</span>
        </a-form-item>
        <a-form-item label="状态">
          <a-switch v-model="editForm.enabled" />
          <span class="mm-form-hint">停用后该菜单从左侧导航中隐藏</span>
        </a-form-item>
        <a-form-item label="菜单标识">
          <a-input :model-value="editForm.key" disabled />
        </a-form-item>
      </a-form>
    </a-modal>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Message } from '@arco-design/web-vue'
import { IconDown, IconRight, IconSearch, IconRefresh } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import { getMenus, updateMenuApi, reorderMenus, resetMenus, createMenuApi } from '@/api'
import type { MenuManageItem, MenuUpdatePayload, MenuCreatePayload } from '@/api/types'

const allMenus = ref<MenuManageItem[]>([])
const loading = ref(false)
const resetting = ref(false)

async function loadMenus(): Promise<void> {
  loading.value = true
  try {
    allMenus.value = await getMenus()
  } catch {
    // 保留旧值，错误提示由请求层统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => { void loadMenus() })

// 查询条件点「查询」才生效
const query = reactive({ keyword: '', type: '', enabled: undefined as boolean | undefined })
const applied = ref({ ...query })

function onSearch(): void {
  applied.value = { ...query }
}

function onReset(): void {
  query.keyword = ''
  query.type = ''
  query.enabled = undefined
  onSearch()
}

const filtered = computed(() => {
  const q = applied.value
  const keyword = q.keyword.trim().toLowerCase()
  return allMenus.value.filter((item) => {
    if (keyword && !item.title.toLowerCase().includes(keyword) && !item.key.toLowerCase().includes(keyword)) return false
    if (q.type && item.type !== q.type) return false
    if (q.enabled !== undefined && item.enabled !== q.enabled) return false
    return true
  })
})

// 折叠只影响展示：收起分组时隐藏其所有后代，查询命中时强制展开
const collapsedKeys = ref<string[]>([])
const hasChildren = (item: MenuManageItem): boolean =>
  allMenus.value.some((m) => m.parentKey === item.key)
const isCollapsed = (key: string): boolean => collapsedKeys.value.includes(key)
function toggleGroup(key: string): void {
  collapsedKeys.value = isCollapsed(key)
    ? collapsedKeys.value.filter((k) => k !== key)
    : [...collapsedKeys.value, key]
}

const visibleMenus = computed(() => {
  const searching = Boolean(applied.value.keyword.trim())
  if (searching) return filtered.value
  return filtered.value.filter((item) => {
    let parentKey = item.parentKey
    while (parentKey) {
      if (collapsedKeys.value.includes(parentKey)) return false
      parentKey = allMenus.value.find((m) => m.key === parentKey)?.parentKey ?? ''
    }
    return true
  })
})

const heroStats = computed(() => [
  { label: '菜单总数', value: allMenus.value.length, color: 'var(--cyan)' },
  { label: '分组', value: allMenus.value.filter((i) => i.type === 'group').length, color: 'var(--blue)' },
  { label: '页面', value: allMenus.value.filter((i) => i.type === 'item').length, color: 'var(--green)' },
  { label: '已停用', value: allMenus.value.filter((i) => !i.enabled).length, color: 'var(--amber)' },
])

/** 同级菜单按当前顺序排列，用于上移/下移 */
function siblingsOf(item: MenuManageItem): MenuManageItem[] {
  return allMenus.value
    .filter((m) => m.parentKey === item.parentKey)
    .sort((a, b) => a.order - b.order)
}

function canMove(item: MenuManageItem, delta: number): boolean {
  const list = siblingsOf(item)
  const index = list.findIndex((m) => m.key === item.key)
  return index >= 0 && index + delta >= 0 && index + delta < list.length
}

async function onMove(item: MenuManageItem, delta: number): Promise<void> {
  const list = siblingsOf(item)
  const index = list.findIndex((m) => m.key === item.key)
  const target = index + delta
  if (target < 0 || target >= list.length) return
  ;[list[index], list[target]] = [list[target], list[index]]
  try {
    allMenus.value = await reorderMenus(list.map((m) => m.key))
    Message.success('排序已保存，刷新页面后生效')
  } catch {
    void loadMenus()
  }
}

async function onToggle(item: MenuManageItem, enabled: boolean): Promise<void> {
  try {
    await updateMenuApi({ key: item.key, title: item.title, order: item.order, enabled })
    Message.success('状态已保存，刷新页面后生效')
  } catch {
    void loadMenus()
  }
}

// 新增菜单
const createVisible = ref(false)
const createForm = reactive<MenuCreatePayload>({ key: '', title: '', parentKey: '', type: 'item' })
const groupOptions = computed(() => allMenus.value.filter((m) => m.type === 'group'))

function onCreate(): void {
  Object.assign(createForm, { key: '', title: '', parentKey: '', type: 'item' })
  createVisible.value = true
}

async function onSaveCreate(): Promise<boolean> {
  try {
    allMenus.value = await createMenuApi({ ...createForm, key: createForm.key.trim(), title: createForm.title.trim() })
    Message.success('菜单已新增，刷新页面后生效')
    return true
  } catch {
    // 保留弹窗让用户修正
    return false
  }
}

// 编辑弹窗
const editVisible = ref(false)
const editForm = reactive<MenuUpdatePayload>({ key: '', title: '', order: 0, enabled: true, parentKey: '' })

// 上级菜单候选：分组，且排除自身与自身后代（避免移动后成环）
const editGroupOptions = computed(() => {
  const selfKey = editForm.key
  const isSelfOrDescendant = (key: string): boolean => {
    let cur: string | undefined = key
    while (cur) {
      if (cur === selfKey) return true
      cur = allMenus.value.find((m) => m.key === cur)?.parentKey
    }
    return false
  }
  return allMenus.value.filter((m) => m.type === 'group' && !isSelfOrDescendant(m.key))
})

function onEdit(item: MenuManageItem): void {
  Object.assign(editForm, {
    key: item.key,
    title: item.title,
    order: item.order,
    enabled: item.enabled,
    parentKey: item.parentKey ?? '',
  })
  editVisible.value = true
}

async function onSave(): Promise<boolean> {
  try {
    await updateMenuApi({ ...editForm })
    Message.success('菜单已保存，刷新页面后生效')
    void loadMenus()
    return true
  } catch {
    // 保留弹窗让用户修正
    return false
  }
}

async function onResetDefault(): Promise<void> {
  resetting.value = true
  try {
    allMenus.value = await resetMenus()
    Message.success('已恢复默认配置')
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    resetting.value = false
  }
}

const columns = [
  { title: '菜单名称', slotName: 'title', width: 260 },
  { title: '标识', dataIndex: 'key', width: 180 },
  { title: '排序', slotName: 'order', width: 80 },
  { title: '启用', slotName: 'enabled', width: 90 },
  { title: '操作', slotName: 'action', width: 210 },
]
</script>

<style scoped lang="scss">
.mm-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  > .panel { flex: 0 0 auto; }
}

.mm-hero {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  gap: 24px;

  .mm-hello {
    font-size: 11px;
    letter-spacing: 2px;
    color: var(--cyan);
    opacity: 0.85;
  }
  .mm-title {
    margin-top: 4px;
    font-size: 24px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: 1px;
  }
  .mm-desc {
    margin-top: 6px;
    font-size: 13px;
    color: var(--text-dim);
  }
  .mm-hero-stats {
    display: flex;
    gap: 10px;
    flex-shrink: 0;

    .mm-stat {
      min-width: 84px;
      padding: 10px 14px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--bg-stage);
      text-align: center;
    }
    .mm-stat-label {
      display: block;
      font-size: 12px;
      color: var(--text-dim);
    }
    .mm-stat-value {
      display: block;
      margin-top: 4px;
      font-family: var(--font-num);
      font-size: 22px;
      font-weight: 700;
    }
  }
}

.mm-section-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--line);

  .mm-section-title { font-size: 16px; font-weight: 600; color: var(--text); }
  .mm-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); }
  .mm-query-tip, .mm-list-total {
    margin-left: auto;
    font-size: 12px;
    color: var(--text-dim);
    b { color: var(--cyan); font-family: var(--font-num); }
  }
}

.mm-query {
  padding: 20px 24px 22px;

  .mm-query-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px 20px;
  }
  .mm-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;

    .mm-field-label { font-size: 12px; color: var(--text-dim); }
  }
  .mm-query-actions {
    grid-column: 1 / -1;
    display: flex;
    gap: 12px;
  }
  :deep(.arco-input-wrapper),
  :deep(.arco-select-view) {
    background: var(--bg-stage) !important;
    border-color: var(--line) !important;
    color: var(--text) !important;
    &:hover { border-color: var(--line-strong) !important; }
  }
  :deep(.arco-input),
  :deep(.arco-select-view-value) { color: var(--text) !important; }
  :deep(.arco-input::placeholder) { color: var(--text-faint) !important; }
  :deep(.arco-btn-primary) {
    background: var(--cyan);
    border-color: var(--cyan);
    color: var(--bg-deep);
    font-weight: 600;
  }
}

.mm-list {
  padding: 20px 24px 16px;

  .mm-list-head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 14px;
    margin-bottom: 16px;
    border-bottom: 1px solid var(--line);
  }
  .mm-list-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
  }
  .mm-list-hint {
    margin-left: 12px;
    font-size: 12px;
    color: var(--text-dim);
  }
  .mm-list-total {
    margin-left: auto;
    font-size: 12px;
    color: var(--text-dim);

    b { color: var(--cyan); font-family: var(--font-num); }
  }

  .mm-name {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--text);
  }
  .mm-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    padding: 0;
    border: none;
    border-radius: 3px;
    background: transparent;
    color: var(--text-dim);
    font-size: 12px;
    cursor: pointer;

    &:hover { color: var(--cyan); }
  }
  .mm-toggle-placeholder { display: inline-block; width: 18px; flex-shrink: 0; }
  .mm-title-text { display: inline-flex; align-items: center; gap: 8px; cursor: default; }
  .mm-order {
    font-family: var(--font-num);
    color: var(--text-dim);
  }

  :deep(.arco-table) {
    background: transparent;
    color: var(--text);
    border-color: var(--line);
  }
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
  :deep(.arco-table-tr:hover .arco-table-td) {
    background: var(--menu-hover-bg) !important;
  }
  :deep(.arco-table-container),
  :deep(.arco-table-container) { border-color: var(--line); }
}

.mm-form-hint {
  margin-left: 12px;
  font-size: 12px;
  color: var(--text-dim);
}
</style>
