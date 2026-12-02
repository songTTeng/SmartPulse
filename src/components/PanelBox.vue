<template>
  <section class="panel">
    <i class="panel-corner tl" />
    <i class="panel-corner tr" />
    <i class="panel-corner bl" />
    <i class="panel-corner br" />
    <header class="panel-head">
      <span class="panel-head-mark" />
      <span class="panel-head-title">{{ title }}</span>
      <span v-if="en" class="panel-head-en">{{ en }}</span>
      <span v-if="code" class="panel-head-code">{{ code }}</span>
    </header>
    <div class="panel-content">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  en?: string
  code?: string
}>()
</script>
