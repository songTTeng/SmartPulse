<template>
  <div class="login-page">
    <div class="login-bg" />
    <div class="login-panel">
      <div class="login-brand">
        <span class="login-brand-mark" />
        <div class="login-brand-title">智造中控平台</div>
        <div class="login-brand-sub">SMART MANUFACTURING · DIGITAL TWIN</div>
      </div>

      <div class="login-form-wrap">
        <div class="login-form-title">账号登录</div>
        <div class="login-form-tip">请输入账号与密码以进入监控中心</div>

        <a-form :model="form" layout="vertical" @submit-success="handleLogin">
          <a-form-item field="username" label="账号">
            <a-input
              v-model="form.username"
              size="large"
              placeholder="请输入账号"
              allow-clear
            >
              <template #prefix><IconUser /></template>
            </a-input>
          </a-form-item>

          <a-form-item field="password" label="密码">
            <a-input-password
              v-model="form.password"
              size="large"
              placeholder="请输入密码"
              allow-clear
            >
              <template #prefix><IconLock /></template>
            </a-input-password>
          </a-form-item>

          <a-alert v-if="errorMsg" class="login-error" type="error" :show-icon="false">
            {{ errorMsg }}
          </a-alert>

          <a-button class="login-submit" type="primary" size="large" html-type="submit" long :loading="loading">
            登录
          </a-button>
        </a-form>

        <div class="login-hint">演示账号：admin　密码：123456</div>
      </div>

      <div class="login-footer">© 2026 SMART FACTORY · ALL RIGHTS RESERVED</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { IconUser, IconLock } from '@arco-design/web-vue/es/icon'
import { login } from '@/utils/auth'

const router = useRouter()
const route = useRoute()
const form = reactive({ username: 'admin', password: '123456' })
const loading = ref(false)
const errorMsg = ref('')

function handleLogin() {
  errorMsg.value = ''
  if (!form.username.trim()) {
    errorMsg.value = '请输入账号'
    return
  }
  loading.value = true
  window.setTimeout(() => {
    const ok = login(form.username, form.password)
    loading.value = false
    if (!ok) {
      errorMsg.value = '密码错误，演示密码为 123456'
      return
    }
    Message.success('登录成功')
    const redirect = (route.query.redirect as string) || '/home'
    router.push(redirect)
  }, 450)
}
</script>
