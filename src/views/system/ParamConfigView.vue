<template>
  <PageContainer class="pc-page">
    <div class="pc-hero panel">
      <div class="pc-hero-main">
        <div class="pc-hello">SYSTEM / PARAMETER CONFIG</div>
        <div class="pc-title">参数配置</div>
        <div class="pc-desc">集中维护生产、质量、设备与系统运行参数，修改后立即生效并持久化。</div>
        <div class="pc-hero-actions">
          <a-button size="small" :loading="loading" @click="loadData">
            <template #icon><IconRefresh /></template>
            刷新
          </a-button>
          <a-button type="primary" size="small" @click="openCreate">
            <template #icon><IconPlus /></template>
            新增参数
          </a-button>
        </div>
      </div>
      <div class="pc-hero-stats">
        <div class="pc-stat"><span class="pc-stat-label">参数总数</span><span class="pc-stat-value">{{ allParams.length }}</span></div>
        <div v-for="g in groups" :key="g" class="pc-stat"><span class="pc-stat-label">{{ g }}组</span><span class="pc-stat-value">{{ groupCount(g) }}</span></div>
      </div>
    </div>

    <div class="pc-tabs panel">
      <a-radio-group v-model="activeGroup" type="button" size="small">
        <a-radio value="">全部参数</a-radio>
        <a-radio v-for="g in groups" :key="g" :value="g">{{ g }}</a-radio>
      </a-radio-group>
      <span class="pc-tabs-tip">共 {{ filtered.length }} 项参数</span>
    </div>

    <div class="pc-list panel">
      <a-table :columns="columns" :data="filtered" :pagination="false" row-key="key" size="small">
        <template #group="{ record }">
          <a-tag size="small" color="arcoblue">{{ record.group }}</a-tag>
        </template>
        <template #value="{ record }">
          <div class="pc-value-cell">
            <a-input
              v-if="record.valueType === 'string'"
              :model-value="record.value"
              size="small"
              @change="(v: string) => onValueChange(record, v)"
            />
            <a-input-number
              v-else-if="record.valueType === 'number'"
              :model-value="Number(record.value)"
              size="small"
              @change="(v: unknown) => onValueChange(record, String(v ?? 0))"
            />
            <a-switch
              v-else
              :model-value="record.value === 'true'"
              size="small"
              @change="(v: unknown) => onValueChange(record, String(v))"
            />
          </div>
        </template>
        <template #valueType="{ record }">
          <span class="pc-type">{{ valueTypeText(record.valueType) }}</span>
        </template>
        <template #action="{ record }">
          <a-button type="text" size="small" @click="openEdit(record)">编辑</a-button>
          <a-button type="text" size="small" status="danger" @click="onDelete(record)">删除</a-button>
        </template>
      </a-table>
    </div>

    <a-modal
      v-model:visible="formVisible"
      :title="editingKey ? '编辑参数' : '新增参数'"
      @ok="onSubmit"
      :confirm-loading="submitting"
    >
      <a-form :model="form" layout="vertical">
        <a-form-item label="参数键" required extra="唯一标识，创建后不可修改">
          <a-input v-model="form.key" :disabled="Boolean(editingKey)" placeholder="如 production.shiftHours" />
        </a-form-item>
        <a-form-item label="参数名称" required>
          <a-input v-model="form.name" placeholder="输入参数名称" />
        </a-form-item>
        <a-form-item label="所属分组">
          <a-select v-model="form.group" placeholder="选择分组">
            <a-option v-for="g in groups" :key="g" :value="g">{{ g }}</a-option>
          </a-select>
        </a-form-item>
        <a-form-item label="值类型">
          <a-select v-model="form.valueType" placeholder="选择类型">
            <a-option value="string">文本</a-option>
            <a-option value="number">数值</a-option>
            <a-option value="boolean">布尔</a-option>
          </a-select>
        </a-form-item>
        <a-form-item label="参数值" required>
          <a-input v-model="form.value" placeholder="输入参数值" />
        </a-form-item>
        <a-form-item label="说明">
          <a-textarea v-model="form.description" :rows="2" placeholder="参数用途说明，可留空" />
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
import { getParams, saveParamApi, deleteParamApi } from '@/api'
import type { SysParam, ParamPayload, ParamGroup, ParamValueType } from '@/api'

const groups: ParamGroup[] = ['生产', '质量', '设备', '系统']
const columns = [
  { title: '参数键', dataIndex: 'key', width: 220 },
  { title: '参数名称', dataIndex: 'name', width: 160 },
  { title: '分组', slotName: 'group', width: 80 },
  { title: '值类型', slotName: 'valueType', width: 90 },
  { title: '参数值', slotName: 'value' },
  { title: '说明', dataIndex: 'description' },
  { title: '更新时间', dataIndex: 'updatedAt', width: 150 },
  { title: '操作', slotName: 'action', width: 110 },
]

const loading = ref(false)
const allParams = ref<SysParam[]>([])
const activeGroup = ref('')
const filtered = computed(() => activeGroup.value
  ? allParams.value.filter((p) => p.group === activeGroup.value)
  : allParams.value)

function groupCount(group: ParamGroup): number {
  return allParams.value.filter((p) => p.group === group).length
}
function valueTypeText(type: ParamValueType): string {
  return { string: '文本', number: '数值', boolean: '布尔' }[type]
}

async function loadData(): Promise<void> {
  loading.value = true
  try {
    allParams.value = await getParams()
  } finally {
    loading.value = false
  }
}

async function onValueChange(row: SysParam, value: string): Promise<void> {
  if (row.value === value) return
  try {
    await saveParamApi({ ...row, value })
    await loadData()
    Message.success('参数已更新')
  } catch (e) {
    Message.error(e instanceof Error ? e.message : '更新失败')
    await loadData()
  }
}

const formVisible = ref(false)
const submitting = ref(false)
const editingKey = ref('')
const emptyForm = (): ParamPayload => ({
  key: '', name: '', group: '生产', value: '', valueType: 'string', description: '',
})
const form = reactive<ParamPayload>(emptyForm())

function openCreate(): void {
  editingKey.value = ''
  Object.assign(form, emptyForm())
  formVisible.value = true
}
function openEdit(row: SysParam): void {
  editingKey.value = row.key
  Object.assign(form, {
    key: row.key, name: row.name, group: row.group, value: row.value,
    valueType: row.valueType, description: row.description,
  })
  formVisible.value = true
}
async function onSubmit(): Promise<void> {
  if (!form.key.trim()) { Message.warning('请填写参数键'); return }
  if (!form.name.trim()) { Message.warning('请填写参数名称'); return }
  submitting.value = true
  try {
    await saveParamApi(form)
    Message.success('已保存')
    formVisible.value = false
    await loadData()
  } finally {
    submitting.value = false
  }
}
async function onDelete(row: SysParam): Promise<void> {
  try {
    await deleteParamApi(row.key)
    Message.success('已删除')
    await loadData()
  } catch (e) {
    Message.error(e instanceof Error ? e.message : '删除失败')
  }
}

onMounted(loadData)
</script>

<style scoped lang="scss">
.pc-page { display: flex; flex-direction: column; gap: 16px; > * { flex-shrink: 0; } }
.pc-hero {
  flex-direction: row; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 24px;
  .pc-hello { font-size: 11px; letter-spacing: 2px; color: var(--cyan); opacity: 0.85; }
  .pc-title { margin-top: 4px; font-size: 24px; font-weight: 700; color: var(--text); }
  .pc-desc { margin-top: 6px; font-size: 13px; color: var(--text-dim); }
  .pc-hero-actions { display: flex; gap: 10px; margin-top: 14px; :deep(.arco-btn-primary) { background: var(--cyan); border-color: var(--cyan); color: var(--bg-deep); font-weight: 600; } }
  .pc-hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
  .pc-stat {
    min-width: 92px; padding: 10px 14px; text-align: center;
    border: 1px solid var(--line); border-radius: 6px; background: var(--bg-stage);
    .pc-stat-label { display: block; font-size: 12px; color: var(--text-dim); }
    .pc-stat-value { display: block; margin-top: 6px; font-family: var(--font-num); font-size: 22px; font-weight: 700; color: var(--cyan); }
  }
}
.pc-tabs { display: flex; align-items: center; gap: 20px; padding: 12px 20px; .pc-tabs-tip { margin-left: auto; font-size: 11px; color: var(--text-dim); } }
.pc-list { padding: 16px 20px; }
.pc-value-cell { display: flex; align-items: center; gap: 8px; max-width: 240px; }
.pc-type { font-size: 11px; color: var(--text-dim); }
@media (max-width: 1280px) { .pc-hero { flex-direction: column; align-items: stretch; } }
</style>
