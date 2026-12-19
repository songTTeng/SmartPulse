<template>
  <div class="file-uploader">
    <!-- 上传入口：点击或拖拽选择文件 -->
    <div
      v-if="!disabled"
      class="fu-dropzone"
      :class="{ 'is-over': dragOver }"
      @click="openPicker"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
    >
      <IconUpload class="fu-drop-icon" />
      <span class="fu-drop-title">点击选择文件，或将文件拖拽到此处</span>
      <span class="fu-drop-tip">
        支持 {{ acceptLabel }}，单个不超过 {{ maxSize }}MB，最多 {{ maxCount }} 个
      </span>
      <input
        ref="inputRef"
        class="fu-input"
        type="file"
        :accept="accept"
        :multiple="multiple"
        @change="onPick"
      />
    </div>

    <!-- 上传中的进度条（逐个串行上传） -->
    <div v-if="currentUpload" class="fu-progress">
      <span class="fu-progress-name">{{ currentUpload.name }}</span>
      <a-progress :percent="currentUpload.percent" :show-text="false" size="small" />
    </div>

    <!-- 附件列表 -->
    <div v-if="items.length" class="fu-list">
      <div v-for="item in items" :key="item.uid" class="fu-item">
        <a
          class="fu-thumb"
          :href="url(item)"
          :download="item.name"
          target="_blank"
          :title="`查看 ${item.name}`"
        >
          <img v-if="isImage(item)" :src="url(item)" :alt="item.name" />
          <IconFile v-else class="fu-file-icon" />
        </a>
        <div class="fu-info">
          <span class="fu-name" :title="item.name">{{ item.name }}</span>
          <span class="fu-meta">{{ formatSize(item.size) }}</span>
        </div>
        <a-button
          v-if="!disabled"
          class="fu-remove"
          type="text"
          size="mini"
          status="danger"
          title="移除"
          @click="remove(item.uid)"
        >
          <template #icon><IconDelete /></template>
        </a-button>
      </div>
    </div>
    <div v-else-if="disabled" class="fu-empty">暂无附件</div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Message } from '@arco-design/web-vue'
import { IconUpload, IconFile, IconDelete } from '@arco-design/web-vue/es/icon'
import { uploadAttachment, resolveFileUrl } from '@/api'
import type { Attachment } from '@/api'

const props = withDefaults(defineProps<{
  modelValue: Attachment[]
  accept?: string
  multiple?: boolean
  maxCount?: number
  maxSize?: number       // 单文件大小上限，单位 MB
  disabled?: boolean
}>(), {
  accept: '.png,.jpg,.jpeg,.gif,.webp,.svg,.pdf,.csv,.txt,.doc,.docx,.xls,.xlsx,.zip',
  multiple: true,
  maxCount: 9,
  maxSize: 20,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: Attachment[]): void
}>()

const inputRef = ref<HTMLInputElement>()
const dragOver = ref(false)
const uploading = ref(false)
const currentUpload = ref<{ name: string; percent: number } | null>(null)

const items = computed(() => props.modelValue ?? [])
const acceptLabel = computed(() =>
  props.accept.split(',').filter(Boolean).slice(0, 4).join(' / ').replace(/^\./gm, '').toUpperCase() || '文件',
)

function url(att: Attachment): string {
  return resolveFileUrl(att.url)
}

function isImage(att: Attachment): boolean {
  return /^image\//i.test(att.mime) || /\.(png|jpe?g|gif|webp|svg)$/i.test(att.name)
}

function formatSize(size: number): string {
  if (!size) return '0 B'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

function openPicker(): void {
  if (props.disabled || uploading.value) return
  inputRef.value?.click()
}

function onDrop(e: DragEvent): void {
  dragOver.value = false
  if (props.disabled) return
  void uploadFiles(Array.from(e.dataTransfer?.files ?? []))
}

function onPick(e: Event): void {
  const files = Array.from((e.target as HTMLInputElement).files ?? [])
  ;(e.target as HTMLInputElement).value = '' // 允许重复选择同一文件
  void uploadFiles(files)
}

/** 校验数量与大小后串行上传，进度复用一条消息，成功即回写 v-model */
async function uploadFiles(files: File[]): Promise<void> {
  if (!files.length || uploading.value) return
  const room = props.maxCount - items.value.length
  if (room <= 0) { Message.warning(`最多上传 ${props.maxCount} 个附件`); return }

  const accepted = files.filter((file) => {
    if (file.size > props.maxSize * 1024 * 1024) {
      Message.warning(`${file.name} 超过 ${props.maxSize}MB，已跳过`)
      return false
    }
    return true
  }).slice(0, room)
  if (accepted.length < files.length) {
    Message.warning(`数量已达上限，本次最多上传 ${room} 个`)
  }

  uploading.value = true
  const next = [...items.value]
  try {
    for (const file of accepted) {
      currentUpload.value = { name: file.name, percent: 0 }
      const att = await uploadAttachment(file, (event) => {
        if (currentUpload.value && typeof event.progress === 'number') {
          currentUpload.value.percent = Math.min(99, Math.round(event.progress * 100))
        }
      })
      next.push(att)
      emit('update:modelValue', [...next])
      currentUpload.value.percent = 100
    }
    Message.success(`已上传 ${accepted.length} 个附件`)
  } catch {
    // 错误提示由请求层统一处理，保留已成功上传的部分
  } finally {
    uploading.value = false
    currentUpload.value = null
  }
}

function remove(uid: string): void {
  emit('update:modelValue', items.value.filter((item) => item.uid !== uid))
}
</script>

<style scoped lang="scss">
.file-uploader {
  display: flex;
  flex-direction: column;
  gap: 10px;

  .fu-dropzone {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 96px;
    padding: 14px;
    border: 1px dashed var(--line-strong);
    border-radius: 6px;
    background: var(--bg-stage);
    cursor: pointer;
    transition: border-color 0.2s ease, background 0.2s ease;

    &:hover,
    &.is-over {
      border-color: var(--cyan);
      background: rgba(0, 200, 220, 0.05);
    }

    .fu-drop-icon {
      font-size: 22px;
      color: var(--cyan);
    }
    .fu-drop-title {
      font-size: 13px;
      color: var(--text);
    }
    .fu-drop-tip {
      font-size: 11px;
      color: var(--text-dim);
    }
    .fu-input {
      display: none;
    }
  }

  .fu-progress {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: 4px;

    .fu-progress-name {
      font-size: 12px;
      color: var(--text-dim);
    }
  }

  .fu-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 8px;

    .fu-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 8px;
      border: 1px solid var(--line);
      border-radius: 5px;
      background: var(--bg-stage);

      .fu-thumb {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        width: 40px;
        height: 40px;
        border-radius: 4px;
        overflow: hidden;
        background: rgba(0, 0, 0, 0.15);

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .fu-file-icon {
          font-size: 20px;
          color: var(--text-dim);
        }
      }
      .fu-info {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;

        .fu-name {
          font-size: 12px;
          color: var(--text);
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }
        .fu-meta {
          font-size: 11px;
          color: var(--text-faint);
        }
      }
      .fu-remove {
        flex: 0 0 auto;
      }
    }
  }

  .fu-empty {
    padding: 16px;
    border: 1px solid var(--line);
    border-radius: 5px;
    background: var(--bg-stage);
    text-align: center;
    font-size: 12px;
    color: var(--text-faint);
  }
}
</style>
