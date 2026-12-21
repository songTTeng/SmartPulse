<template>
  <PageContainer class="wof-page">
    <!-- 页头：模式切换与返回 -->
    <div class="wof-hero panel">
      <div class="wof-hero-main">
        <div class="wof-hello">PRODUCTION / WORK ORDER FORM</div>
        <div class="wof-title">{{ pageTitle }}</div>
        <div class="wof-desc">{{ pageDesc }}</div>
        <div class="wof-hero-actions">
          <a-button size="small" @click="goBack">
            <template #icon><IconLeft /></template>
            返回列表
          </a-button>
          <a-button v-if="mode === 'view'" type="primary" size="small" @click="goEdit">
            <template #icon><IconEdit /></template>
            编辑工单
          </a-button>
        </div>
      </div>
      <div class="wof-hero-meta">
        <div class="wof-meta-item">
          <span class="wof-meta-label">当前模式</span>
          <a-tag :color="modeColor">{{ modeLabel }}</a-tag>
        </div>
        <div v-if="form.id" class="wof-meta-item">
          <span class="wof-meta-label">工单编号</span>
          <span class="wof-meta-value num">{{ form.id }}</span>
        </div>
      </div>
    </div>

    <!-- 工单不存在（详情接口返回空） -->
    <div v-if="notFound" class="wof-empty panel">
      <span class="wof-empty-title">未找到该工单</span>
      <span class="wof-empty-desc">工单可能已被删除，请返回列表重新选择。</span>
      <a-button type="primary" size="small" @click="goBack">返回工单列表</a-button>
    </div>

    <!-- 录入表单 -->
    <div v-else class="wof-form-panel panel" :class="{ 'is-loading': loading }">
      <div class="wof-section-head">
        <span class="wof-section-title">工单信息</span>
        <span class="wof-section-en">WORK ORDER INFO</span>
        <span class="wof-section-tip">{{ modeConfig[mode].tip }}</span>
      </div>

      <a-form :model="form" layout="vertical" :disabled="mode === 'view'">
        <div class="wof-grid">
          <a-form-item label="工单名称" required class="wof-span-2">
            <a-input v-model="form.name" allow-clear placeholder="输入工单名称" />
          </a-form-item>
          <a-form-item label="产品型号" required>
            <a-input v-model="form.product" allow-clear placeholder="如 智能控制盒 A2" />
          </a-form-item>
          <a-form-item label="所属产线" required>
            <a-select v-model="form.line" placeholder="选择产线">
              <a-option v-for="line in lineOptions" :key="line" :value="line">{{ line }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="计划数量" required>
            <a-input-number v-model="form.qty" :min="1" :precision="0" style="width: 100%" placeholder="请输入计划数量" />
          </a-form-item>
          <a-form-item label="已完成数量">
            <a-input-number v-model="form.done" :min="0" :max="form.qty" :precision="0" style="width: 100%" />
          </a-form-item>
          <a-form-item label="工单状态" required>
            <a-select v-model="form.status" placeholder="选择状态">
              <a-option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="优先级" required>
            <a-select v-model="form.priority" placeholder="选择优先级">
              <a-option v-for="p in priorityOptions" :key="p" :value="p">{{ p }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="负责人" required>
            <a-select v-model="form.owner" placeholder="选择负责人">
              <a-option v-for="name in owners" :key="name" :value="name">{{ name }}</a-option>
            </a-select>
          </a-form-item>
          <a-form-item label="计划完工日期" required>
            <input v-model="form.planEnd" type="date" class="wof-date" />
          </a-form-item>
          <a-form-item label="附件资料" class="wof-span-2">
            <FileUploader v-model="form.attachments" :disabled="mode === 'view'" />
          </a-form-item>
        </div>
      </a-form>

      <div class="wof-form-actions">
        <a-button @click="goBack">{{ mode === 'view' ? '关闭' : '取消' }}</a-button>
        <a-button v-if="mode !== 'view'" type="primary" :loading="saving" @click="onSubmit">
          {{ mode === 'create' ? '确认新增' : '保存修改' }}
        </a-button>
      </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { IconLeft, IconEdit } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'
import FileUploader from '@/components/FileUploader.vue'
import { getWorkOrderApi, createWorkOrderApi, updateWorkOrderApi } from '@/api'
import type { OrderStatus, OrderPriority, WorkOrderPayload } from '@/api/types'

type Mode = 'create' | 'edit' | 'view'

const route = useRoute()
const router = useRouter()

const lineOptions = ['一号产线', '二号产线', '三号产线', '四号产线', '五号产线', '六号产线']
const statusOptions: OrderStatus[] = ['生产中', '待排产', '已完工', '已暂停', '已取消']
const priorityOptions: OrderPriority[] = ['紧急', '高', '中', '低']
const owners = ['宋腾', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']

const today = (() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})()

const mode = ref<Mode>('create')
const loading = ref(false)
const saving = ref(false)
const notFound = ref(false)

/** 表单携带编号与进度：新增时编号为空、进度固定 0，编辑/查看时由详情填充 */
const form = reactive<WorkOrderPayload & { id: string; done: number }>({
  id: '',
  name: '',
  product: '',
  line: '',
  qty: 1,
  done: 0,
  status: '待排产',
  priority: '中',
  owner: '',
  planEnd: today,
  attachments: [],
})

function resetForm(): void {
  Object.assign(form, {
    id: '', name: '', product: '', line: '', qty: 1, done: 0,
    status: '待排产', priority: '中', owner: '', planEnd: today, attachments: [],
  })
}

/** 监听 query 而非只在 onMounted 读取：同组件内从查看切编辑时仍能重新加载 */
watch(
  () => route.query,
  async (query) => {
    const id = typeof query.id === 'string' ? query.id : ''
    notFound.value = false
    if (!id) {
      mode.value = 'create'
      resetForm()
      return
    }
    mode.value = query.mode === 'view' ? 'view' : 'edit'
    loading.value = true
    try {
      const order = await getWorkOrderApi(id)
      if (!order) {
        notFound.value = true
        return
      }
      Object.assign(form, order, { attachments: order.attachments ?? [] })
    } catch {
      notFound.value = true
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)

/** 三种模式的文案与标签集中声明，模板与各 computed 共用一份 */
const modeConfig = {
  create: {
    title: '新增工单', label: '新增', color: 'arcoblue',
    desc: '创建生产工单，填写产品、产线、数量与计划完工日期，保存后自动分配工单编号。',
    tip: '编号将在保存后自动生成',
  },
  edit: {
    title: '编辑工单', label: '编辑中', color: 'orange',
    desc: '维护工单信息与生产进度，工单编号创建后不可修改。',
    tip: '编号创建后不可修改',
  },
  view: {
    title: '工单详情', label: '只读', color: 'gray',
    desc: '查看工单的完整信息与生产进度，可在需要时切换到编辑模式。',
    tip: '只读模式，点击右上角可编辑',
  },
} as const

const pageTitle = computed(() => modeConfig[mode.value].title)
const pageDesc = computed(() => modeConfig[mode.value].desc)
const modeLabel = computed(() => modeConfig[mode.value].label)
const modeColor = computed(() => modeConfig[mode.value].color)

function goBack(): void {
  void router.push({ name: 'WorkOrder' })
}

function goEdit(): void {
  void router.push({ name: 'WorkOrderForm', query: { id: form.id, mode: 'edit' } })
}

async function onSubmit(): Promise<void> {
  if (!form.name.trim()) { Message.warning('请填写工单名称'); return }
  if (!form.product.trim()) { Message.warning('请填写产品型号'); return }
  if (!form.line) { Message.warning('请选择所属产线'); return }
  if (!form.qty || form.qty < 1) { Message.warning('计划数量必须大于 0'); return }
  if (form.done > form.qty) { Message.warning('已完成数量不能大于计划数量'); return }
  if (!form.status) { Message.warning('请选择工单状态'); return }
  if (!form.priority) { Message.warning('请选择优先级'); return }
  if (!form.owner) { Message.warning('请选择负责人'); return }
  if (!form.planEnd) { Message.warning('请选择计划完工日期'); return }

  saving.value = true
  try {
    if (mode.value === 'create') {
      const created = await createWorkOrderApi({
        name: form.name, product: form.product, line: form.line, qty: form.qty,
        status: form.status, priority: form.priority, owner: form.owner, planEnd: form.planEnd,
        attachments: form.attachments,
      })
      Message.success(`工单已创建：${created.id}`)
    } else {
      await updateWorkOrderApi({
        id: form.id, name: form.name, product: form.product, line: form.line,
        qty: form.qty, done: form.done, status: form.status, priority: form.priority,
        owner: form.owner, planEnd: form.planEnd,
        attachments: form.attachments,
      })
      Message.success('工单已更新')
    }
    void router.push({ name: 'WorkOrder' })
  } catch {
    // 错误提示由请求层统一处理
  } finally {
    saving.value = false
  }
}
</script>

<style scoped lang="scss">
.wof-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  > .panel {
    flex: 0 0 auto;
  }
}

.wof-hero {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  gap: 24px;

  .wof-hello {
    font-size: 11px;
    letter-spacing: 2px;
    color: var(--cyan);
    opacity: 0.85;
  }
  .wof-title {
    margin-top: 4px;
    font-size: 24px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: 1px;
  }
  .wof-desc {
    margin-top: 6px;
    font-size: 13px;
    color: var(--text-dim);
  }
  .wof-hero-actions {
    display: flex;
    gap: 10px;
    margin-top: 14px;

    :deep(.arco-btn-primary) {
      background: var(--cyan);
      border-color: var(--cyan);
      color: var(--bg-deep);
      font-weight: 600;
    }
    :deep(.arco-btn:not(.arco-btn-primary)) {
      border-color: var(--line);
      background: var(--bg-stage);
      color: var(--text-dim);
    }
  }
  .wof-hero-meta {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex-shrink: 0;
    min-width: 150px;
    padding: 14px 18px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--bg-stage);

    .wof-meta-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .wof-meta-label {
      font-size: 12px;
      color: var(--text-dim);
    }
    .wof-meta-value {
      font-size: 13px;
      color: var(--cyan);
    }
  }
}

.wof-section-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 18px;
  border-bottom: 1px solid var(--line);

  .wof-section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
  }
  .wof-section-en {
    font-size: 11px;
    letter-spacing: 1px;
    color: var(--text-faint);
  }
  .wof-section-tip {
    margin-left: auto;
    font-size: 12px;
    color: var(--text-dim);
  }
}

.wof-form-panel {
  padding: 20px 24px 24px;
  transition: opacity 0.2s ease;

  &.is-loading {
    opacity: 0.6;
    pointer-events: none;
  }

  .wof-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px 20px;
  }
  .wof-span-2 {
    grid-column: 1 / -1;
  }

  :deep(.arco-form-item-label) {
    color: var(--text-dim);
    font-size: 12px;
  }
  :deep(.arco-input-wrapper),
  :deep(.arco-select-view),
  :deep(.arco-input-number) {
    background: var(--bg-stage) !important;
    border-color: var(--line) !important;
    color: var(--text) !important;
  }
  :deep(.arco-input),
  :deep(.arco-select-view-value),
  :deep(.arco-input-number-input) {
    color: var(--text) !important;
  }
  :deep(.arco-input::placeholder) {
    color: var(--text-faint) !important;
  }

  .wof-date {
    width: 100%;
    height: 32px;
    padding: 0 10px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--bg-stage);
    color: var(--text);
    outline: none;

    &:focus {
      border-color: var(--line-strong);
    }
  }

  .wof-form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding-top: 18px;
    margin-top: 6px;
    border-top: 1px solid var(--line);

    :deep(.arco-btn-primary) {
      background: var(--cyan);
      border-color: var(--cyan);
      color: var(--bg-deep);
      font-weight: 600;
    }
    :deep(.arco-btn:not(.arco-btn-primary)) {
      border-color: var(--line);
      background: var(--bg-stage);
      color: var(--text-dim);
    }
  }
}

.wof-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 80px 24px;

  .wof-empty-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--text);
  }
  .wof-empty-desc {
    font-size: 13px;
    color: var(--text-dim);
  }
}

@media (max-width: 900px) {
  .wof-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
