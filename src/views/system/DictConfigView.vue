<template>
  <PageContainer class="dc-page">
    <div class="dc-hero panel">
      <div class="dc-hero-main">
        <div class="dc-hello">SYSTEM / DATA DICTIONARY</div>
        <div class="dc-title">数据字典</div>
        <div class="dc-desc">维护系统中枚举项的显示名称与值，供表单下拉与业务判定统一引用。</div>
        <div class="dc-hero-actions">
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button type="primary" size="small" @click="openCreate()">
            <template #icon><IconPlus /></template>
            新增字典项
          </a-button>
        </div>
      </div>
      <div class="dc-hero-stats">
        <div class="dc-stat"><span class="dc-stat-label">字典项总数</span><span class="dc-stat-value">{{ allItems.length }}</span></div>
        <div class="dc-stat"><span class="dc-stat-label">字典类型</span><span class="dc-stat-value">{{ typeCount }}</span></div>
        <div class="dc-stat"><span class="dc-stat-label">已启用</span><span class="dc-stat-value is-good">{{ enabledCount }}</span></div>
        <div class="dc-stat"><span class="dc-stat-label">已停用</span><span class="dc-stat-value is-off">{{ allItems.length - enabledCount }}</span></div>
      </div>
    </div>

    <div class="dc-body">
      <div class="dc-types panel">
        <div class="dc-section-head">
          <span class="dc-section-title">字典类型</span>
          <span class="dc-section-en">DICT TYPES</span>
        </div>
        <div
          class="dc-type"
          :class="{ active: activeType === '' }"
          @click="activeType = ''"
        >
          <span>全部类型</span><em>{{ allItems.length }}</em>
        </div>
        <div
          v-for="t in types"
          :key="t"
          class="dc-type"
          :class="{ active: activeType === t }"
          @click="activeType = t"
        >
          <span>{{ typeLabel(t) }}</span><em>{{ typeCountOf(t) }}</em>
        </div>
      </div>

      <div class="dc-list panel">
        <div class="dc-section-head">
          <span class="dc-section-title">{{ activeType ? typeLabel(activeType) : '全部字典项' }}</span>
          <span class="dc-section-en">DICT ITEMS</span>
          <a-button size="small" @click="openCreate(activeType)">
            <template #icon><IconPlus /></template>
            新增
          </a-button>
        </div>
        <a-table :columns="columns" :data="filtered" :pagination="false" row-key="id" size="small">
          <template #type="{ record }"><span class="dc-type-tag">{{ typeLabel(record.type) }}</span></template>
          <template #enabled="{ record }">
            <a-switch :model-value="record.enabled" size="small" @change="(v: unknown) => onToggle(record, Boolean(v))" />
          </template>
          <template #action="{ record }">
            <a-button type="text" size="small" @click="openEdit(record)">编辑</a-button>
            <a-button type="text" size="small" status="danger" @click="onDelete(record)">删除</a-button>
          </template>
        </a-table>
      </div>
    </div>

    <a-modal
      v-model:visible="formVisible"
      :title="editingId ? '编辑字典项' : '新增字典项'"
      @ok="onSubmit"
      :confirm-loading="submitting"
    >
      <a-form :model="form" layout="vertical">
        <a-form-item label="字典类型" required extra="如 defect_type，同一类型下的值不可重复">
          <a-input v-model="form.type" :disabled="Boolean(editingId)" placeholder="输入类型标识" />
        </a-form-item>
        <a-form-item label="显示名称" required>
          <a-input v-model="form.label" placeholder="输入显示名称" />
        </a-form-item>
        <a-form-item label="字典值" required>
          <a-input v-model="form.value" placeholder="输入字典值" />
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-model="form.sortOrder" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="状态">
          <a-switch v-model="form.enabled" /> <span class="dc-form-hint">开启后可在下拉选项中使用</span>
        </a-form-item>
        <a-form-item label="备注">
          <a-input v-model="form.remark" placeholder="可留空" />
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
import { getDicts, createDictApi, updateDictApi, deleteDictApi } from '@/api'
import type { DictItem, DictPayload } from '@/api'

const TYPE_LABELS: Record<string, string> = {
  defect_type: '不良类型',
  device_type: '设备类型',
  maintain_type: '维保类型',
}
const columns = [
  { title: '类型', slotName: 'type', width: 120 },
  { title: '显示名称', dataIndex: 'label', width: 140 },
  { title: '字典值', dataIndex: 'value', width: 140 },
  { title: '排序', dataIndex: 'sortOrder', width: 80 },
  { title: '状态', slotName: 'enabled', width: 80 },
  { title: '备注', dataIndex: 'remark' },
  { title: '操作', slotName: 'action', width: 110 },
]

const loading = ref(false)
const allItems = ref<DictItem[]>([])
const activeType = ref('')

const types = computed(() => [...new Set(allItems.value.map((d) => d.type))].sort())
const filtered = computed(() => activeType.value
  ? allItems.value.filter((d) => d.type === activeType.value)
  : allItems.value)
const enabledCount = computed(() => allItems.value.filter((d) => d.enabled).length)
const typeCount = computed(() => types.value.length)

function typeLabel(type: string): string { return TYPE_LABELS[type] ?? type }
function typeCountOf(type: string): number { return allItems.value.filter((d) => d.type === type).length }

async function loadData(): Promise<void> {
  loading.value = true
  try {
    allItems.value = await getDicts()
  } finally {
    loading.value = false
  }
}
async function onToggle(row: DictItem, enabled: boolean): Promise<void> {
  await updateDictApi({ ...row, enabled })
  await loadData()
}

const formVisible = ref(false)
const submitting = ref(false)
const editingId = ref(0)
const emptyForm = (): DictPayload => ({
  type: '', label: '', value: '', sortOrder: 0, enabled: true, remark: '',
})
const form = reactive<DictPayload>(emptyForm())

function openCreate(type = ''): void {
  editingId.value = 0
  Object.assign(form, emptyForm(), { type })
  formVisible.value = true
}
function openEdit(row: DictItem): void {
  editingId.value = row.id
  Object.assign(form, {
    type: row.type, label: row.label, value: row.value,
    sortOrder: row.sortOrder, enabled: row.enabled, remark: row.remark,
  })
  formVisible.value = true
}
async function onSubmit(): Promise<void> {
  if (!form.type.trim() || !form.label.trim() || !form.value.trim()) { Message.warning('请填写类型、名称与字典值'); return }
  submitting.value = true
  try {
    if (editingId.value) await updateDictApi({ ...form, id: editingId.value })
    else await createDictApi(form)
    Message.success('已保存')
    formVisible.value = false
    await loadData()
  } catch (e) {
    Message.error(e instanceof Error ? e.message : '保存失败')
  } finally {
    submitting.value = false
  }
}
async function onDelete(row: DictItem): Promise<void> {
  try {
    await deleteDictApi(row.id)
    Message.success('已删除')
    await loadData()
  } catch (e) {
    Message.error(e instanceof Error ? e.message : '删除失败')
  }
}

onMounted(loadData)
</script>

<style scoped lang="scss">
.dc-page { display: flex; flex-direction: column; gap: 16px; > * { flex-shrink: 0; } }
.dc-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .dc-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .dc-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); }
  .dc-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .dc-hero-actions { display: flex; gap: 10px; margin-top: 14px; :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; } }
  .dc-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .dc-stat {
    min-width: 104px; padding: 10px 14px; text-align: center;
    border: 1px solid var(--line); border-radius: 6px; background: var(--bg-stage);
    .dc-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
    .dc-stat-value { display: block; margin-top: 6px; font-family: var(--font-num); font-size: 22px; font-weight: 700; color: var(--cyan); &.is-good { color: var(--green); } &.is-off { color: var(--text-dim); } }
  }
}
.dc-body { display: grid; grid-template-columns: minmax(200px, 260px) minmax(0, 1fr); gap: 16px; align-items: start; }
.dc-types, .dc-list { padding: 16px 20px; }
.dc-section-head { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; margin-bottom: 14px; border-bottom: 1px solid var(--line); .dc-section-title { font-size: 15px; font-weight: 600; color: var(--text); } .dc-section-en { font-size: 11px; letter-spacing: 1px; color: var(--text-faint); } .arco-btn { margin-left: auto; } }
.dc-type { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; margin-bottom: 6px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-stage); cursor: pointer; font-size: 13px; color: var(--text-dim); transition: border-color 0.2s; &:hover, &.active { border-color: var(--cyan); color: var(--text); } em { font-style: normal; font-family: var(--font-num); font-size: 11px; color: var(--text-faint); } }
.dc-type-tag { font-size: 11px; color: var(--text-dim); }
.dc-form-hint { margin-left: 8px; font-size: 11px; color: var(--text-faint); }
@media (max-width: 1280px) { .dc-body { grid-template-columns: minmax(0, 1fr); } .dc-hero { flex-direction: column; align-items: stretch; } }
</style>
