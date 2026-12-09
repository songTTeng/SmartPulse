<template>
  <div class="page-container">
    <slot />
  </div>
</template>

<script setup lang="ts">
/**
 * 普通业务页的统一容器：四周留白 + 内容超出时可滚动，和首页保持一致。
 * 新增页面请直接包裹此组件；数据驾驶舱是 1920×1080 大屏，不使用该容器。
 */
</script>

<style scoped lang="scss">
.page-container {
  width: 100%;
  height: 100%;
  overflow: auto;
  padding: 28px 32px;
}
</style>
