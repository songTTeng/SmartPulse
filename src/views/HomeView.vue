<template>
  <div class="home-page">
    <div class="home-hero">
      <div class="home-hero-text">
        <div class="home-hello">欢迎回来，管理员</div>
        <div class="home-title">智能制造数字孪生监控中心</div>
        <div class="home-desc">实时掌握产线运行、设备健康与能耗态势，让数据驱动每一次决策。</div>
        <a-button type="primary" size="large" @click="router.push({ name: 'Cockpit' })">
          <template #icon><IconDashboard /></template>
          进入数据驾驶舱
        </a-button>
      </div>
      <div class="home-hero-deco">
        <div class="home-ring home-ring-a" />
        <div class="home-ring home-ring-b" />
        <div class="home-ring home-ring-c" />
        <div class="home-ring-core" />
      </div>
    </div>

    <div class="home-cards">
      <a-card v-for="card in cards" :key="card.title" class="home-card" :bordered="false">
        <div class="home-card-inner">
          <div class="home-card-icon" :style="{ color: card.color, borderColor: card.color }">
            <component :is="card.icon" />
          </div>
          <div class="home-card-body">
            <div class="home-card-label">{{ card.title }}</div>
            <div class="home-card-value" :style="{ color: card.color }">{{ card.value }}</div>
            <div class="home-card-trend">{{ card.trend }}</div>
          </div>
        </div>
      </a-card>
    </div>

    <a-card class="home-overview" :bordered="false" title="系统概览">
      <a-row :gutter="16">
        <a-col :span="8" v-for="item in overview" :key="item.label">
          <div class="home-overview-item">
            <div class="home-overview-label">{{ item.label }}</div>
            <div class="home-overview-value">{{ item.value }}</div>
            <div class="home-overview-desc">{{ item.desc }}</div>
          </div>
        </a-col>
      </a-row>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { markRaw } from 'vue'
import { IconDashboard, IconApps, IconBarChart, IconHeart, IconSettings } from '@arco-design/web-vue/es/icon'

const router = useRouter()

const cards = [
  { title: '今日产量', value: '12,846', trend: '较昨日 +8.2%', color: '#2ce3ff', icon: markRaw(IconApps) },
  { title: '一次良品率', value: '98.6%', trend: '较昨日 +0.4%', color: '#36e0a8', icon: markRaw(IconHeart) },
  { title: '设备在线率', value: '96.2%', trend: '较昨日 +1.1%', color: '#3d7dff', icon: markRaw(IconSettings) },
  { title: '综合能耗', value: '2,748', trend: '较昨日 -2.7%', color: '#ffb547', icon: markRaw(IconBarChart) },
]

const overview = [
  { label: '接入设备', value: '295 台', desc: '覆盖 6 大生产车间' },
  { label: '实时数据流', value: '1,842 /s', desc: 'MES / SCADA / WMS / EMS' },
  { label: '待处理告警', value: '3 项', desc: '其中严重告警 1 项' },
]
</script>
