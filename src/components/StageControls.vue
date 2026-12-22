<template>
  <div class="stage-controls" :data-pos="position" role="group" aria-label="三维场景控制">
    <div class="ctrl-group" role="group" aria-label="视角控制">
      <span class="group-title">视角控制</span>
      <button
        v-for="opt in VIEW_OPTIONS"
        :key="opt.key"
        type="button"
        class="ctrl"
        :class="{ on: view === opt.key }"
        :aria-pressed="view === opt.key"
        :title="opt.label"
        @click="emit('update:view', opt.key)"
      >
        <span class="icon" v-html="opt.icon" aria-hidden="true" />
        <span class="lab">{{ opt.label }}</span>
        <span class="en">{{ opt.en }}</span>
      </button>
    </div>

    <i class="ctrl-div" aria-hidden="true" />

    <div class="ctrl-group" role="group" aria-label="显示控制">
      <span class="group-title">显示</span>
      <button
        type="button"
        class="ctrl ctrl-data"
        :class="{ on: showTopData }"
        :aria-pressed="showTopData"
        :title="showTopData ? '隐藏顶部数据' : '显示顶部数据'"
        @click="emit('update:showTopData', !showTopData)"
      >
        <span class="icon" v-html="ICON_DATA" aria-hidden="true" />
        <span class="tx">
          <span class="lab">顶部数据</span>
          <span class="state">{{ showTopData ? 'ON' : 'OFF' }}</span>
        </span>
        <i class="sw" aria-hidden="true" />
      </button>
    </div>

    <i class="ctrl-div" aria-hidden="true" />

    <div class="ctrl-group" role="group" aria-label="布局控制">
      <span class="group-title">布局</span>
      <button
        type="button"
        class="ctrl ctrl-position"
        :title="positionTitle"
        :aria-label="positionTitle"
        @click="togglePosition"
      >
        <span class="icon" v-html="ICON_POSITION" aria-hidden="true" />
        <span class="lab">位置</span>
        <span class="en">{{ position === 'bottom' ? '→ 右侧' : '→ 底部' }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ControlsPosition, ViewMode } from '@/types/stage'

const props = defineProps<{
  view: ViewMode
  showTopData: boolean
  position: ControlsPosition
}>()

const emit = defineEmits<{
  'update:view': [value: ViewMode]
  'update:showTopData': [value: boolean]
  'update:position': [value: ControlsPosition]
}>()

const VIEW_OPTIONS = [
  {
    key: 'orbit', label: '自动环绕', en: 'ORBIT',
    icon: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="10" ry="4.6"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><path d="M19.6 8.4l1.9-1.1-.5 2.2"/></svg>',
  },
  {
    key: 'overview', label: '全景', en: 'OVERVIEW',
    icon: '<svg viewBox="0 0 24 24"><path d="M3 8V4h4M21 8V4h-4M3 16v4h4M21 16v4h-4"/><rect x="7.5" y="8.5" width="9" height="7" rx="1"/><path d="M12 8.5v7M7.5 12h9"/></svg>',
  },
  {
    key: 'low', label: '低视角', en: 'LOW ANGLE',
    icon: '<svg viewBox="0 0 24 24"><path d="M2 18h20M4 18l6-9h4l6 9"/><circle cx="12" cy="6.5" r="2"/><path d="M8 21h8"/></svg>',
  },
] as const

const ICON_DATA = '<svg viewBox="0 0 24 24"><path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/></svg>'
const ICON_POSITION = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 15.5h18"/><rect x="6.5" y="16.4" width="11" height="2.2" rx="1" fill="currentColor" stroke="none"/><path d="M8 8h8M8 11h5"/></svg>'

const positionTitle = computed(() => props.position === 'bottom'
  ? '当前：底部控制条 · 点击移至右侧'
  : '当前：右侧图标坞 · 点击移回底部')

function togglePosition() {
  emit('update:position', props.position === 'bottom' ? 'right' : 'bottom')
}
</script>
