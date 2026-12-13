<template>
  <PageContainer class="module-page">
    <div class="module-hero panel">
      <div class="module-hero-main">
        <div class="module-hello">MODULE / {{ moduleCode }}</div>
        <div class="module-title">{{ title }}</div>
        <div class="module-desc">
          该模块已接入菜单与路由体系，可在此继续扩展业务功能。当前展示为通用占位视图。
        </div>
      </div>
      <div class="module-hero-deco">
        <span class="deco-ring" />
        <span class="deco-ring deco-ring-inner" />
        <span class="deco-core">{{ moduleCode }}</span>
      </div>
    </div>

    <div class="module-stats">
      <div v-for="stat in stats" :key="stat.label" class="module-stat panel">
        <div class="stat-label">{{ stat.label }}</div>
        <div class="stat-value">{{ stat.value }}<small>{{ stat.unit }}</small></div>
        <div class="stat-trend" :class="stat.up ? 'is-up' : 'is-down'">
          {{ stat.up ? '▲' : '▼' }} {{ Math.abs(stat.delta).toFixed(1) }}% 较昨日
        </div>
      </div>
    </div>

    <div class="module-placeholder panel">
      <div class="placeholder-icon">
        <IconExperiment />
      </div>
      <div class="placeholder-title">{{ title }} · 功能建设中</div>
      <div class="placeholder-desc">
        菜单路径：<code>{{ route.path }}</code> ／ 路由名称：<code>{{ String(route.name) }}</code>
      </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconExperiment } from '@arco-design/web-vue/es/icon'
import PageContainer from '@/components/PageContainer.vue'

const route = useRoute()
const title = computed(() => String(route.meta.title ?? '模块'))
const moduleCode = computed(() => String(route.name ?? 'MODULE').toUpperCase().slice(0, 8))

// 用路由名做稳定伪随机，保证同一模块每次进入数值一致
const seed = computed(() => {
  const name = String(route.name ?? '')
  return [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
})

const stats = computed(() => {
  const s = seed.value
  return [
    { label: '今日处理量', value: (1200 + (s % 800)).toLocaleString(), unit: ' 条', up: true, delta: 3.2 },
    { label: '运行达标率', value: (94 + (s % 50) / 10).toFixed(1), unit: '%', up: true, delta: 1.4 },
    { label: '待处理事项', value: s % 30, unit: ' 项', up: false, delta: 2.1 },
    { label: '今日告警', value: s % 9, unit: ' 次', up: false, delta: 0.8 },
  ]
})
</script>

<style scoped lang="scss">
.module-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.module-hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 180px;
  padding: 28px 32px;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 85% 50%, color-mix(in srgb, var(--cyan) 12%, transparent), transparent 55%);
    pointer-events: none;
  }

  .module-hero-main {
    position: relative;
    z-index: 1;
  }

  .module-hello {
    margin-bottom: 10px;
    font-family: var(--font-num);
    font-size: 11px;
    letter-spacing: 2px;
    color: var(--cyan);
  }

  .module-title {
    font-size: 30px;
    font-weight: 600;
    letter-spacing: 2px;
    color: var(--text);
  }

  .module-desc {
    margin-top: 12px;
    max-width: 520px;
    font-size: 13px;
    line-height: 1.7;
    color: var(--text-dim);
  }

  .module-hero-deco {
    position: relative;
    width: 130px;
    height: 130px;
    flex: 0 0 130px;

    .deco-ring {
      position: absolute;
      inset: 0;
      border: 1px solid color-mix(in srgb, var(--cyan) 35%, transparent);
      border-radius: 50%;
      box-shadow: 0 0 24px color-mix(in srgb, var(--cyan) 12%, transparent), inset 0 0 24px color-mix(in srgb, var(--cyan) 8%, transparent);
    }

    .deco-ring-inner {
      inset: 22px;
      border-style: dashed;
      border-color: color-mix(in srgb, var(--cyan) 25%, transparent);
      animation: ring-spin 18s linear infinite;
    }

    .deco-core {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--font-num);
      font-size: 12px;
      letter-spacing: 1px;
      color: var(--cyan);
    }
  }
}

@keyframes ring-spin {
  to { transform: rotate(360deg); }
}

.module-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;

  .module-stat {
    padding: 18px 20px;

    .stat-label {
      font-size: 12px;
      color: var(--text-dim);
    }

    .stat-value {
      margin: 10px 0 6px;
      font-family: var(--font-num);
      font-size: 26px;
      font-weight: 600;
      color: var(--text);

      small {
        margin-left: 4px;
        font-size: 12px;
        font-weight: 400;
        color: var(--text-dim);
      }
    }

    .stat-trend {
      font-size: 11px;
      &.is-up { color: var(--green); }
      &.is-down { color: var(--orange, #ffb648); }
    }
  }
}

.module-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 220px;
  gap: 12px;

  .placeholder-icon {
    width: 52px;
    height: 52px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid color-mix(in srgb, var(--cyan) 40%, transparent);
    border-radius: 50%;
    color: var(--cyan);
    font-size: 24px;
    box-shadow: 0 0 18px color-mix(in srgb, var(--cyan) 15%, transparent);
  }

  .placeholder-title {
    font-size: 16px;
    color: var(--text);
  }

  .placeholder-desc {
    font-size: 12px;
    color: var(--text-dim);

    code {
      margin: 0 4px;
      padding: 2px 6px;
      border-radius: 3px;
      background: color-mix(in srgb, var(--cyan) 8%, transparent);
      color: var(--cyan);
      font-family: var(--font-num);
    }
  }
}

@media (max-width: 1200px) {
  .module-stats { grid-template-columns: repeat(2, 1fr); }
}
</style>
