<template>
  <div class="login-page">
    <div class="bg-layer" aria-hidden="true">
      <div class="bg-grid" />
      <div class="bg-scan" />
      <div class="bg-glow bg-glow-a" />
      <div class="bg-glow bg-glow-b" />
      <div class="bg-bokeh">
        <i v-for="n in 7" :key="n" :class="`bokeh-${n}`" />
      </div>
    </div>

    <div class="globe-layer">
      <LoginGlobe />
    </div>

    <div class="bg-vignette" aria-hidden="true" />

    <div class="corner-frame corner-tl" aria-hidden="true" />
    <div class="corner-frame corner-br" aria-hidden="true" />

    <div class="city-silhouette" aria-hidden="true">
      <svg viewBox="0 0 1600 150" preserveAspectRatio="none">
        <defs>
          <linearGradient id="cityGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3bb6f0" stop-opacity="0.55" />
            <stop offset="100%" stop-color="#062542" stop-opacity="0.04" />
          </linearGradient>
          <linearGradient id="cityLine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#7ce9ff" stop-opacity="0.7" />
            <stop offset="100%" stop-color="#2f6bff" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 150V112h28V92h22v20h26V72h20v40h32V96h24v16h30V80h24v32h30V60h18v52h28V88h32v24h28V70h20v42h36V98h28v14h26V76h22v36h34V92h30v20h28V64h18v48h32V86h28v26h30V72h24v40h34V94h28v18h26V80h20v32h36V96h30v16h28V68h18v44h32V90h28v22h30V74h24v38h34V98h28v14h26V82h20v30h34V94h28v18h28V70h18v42h32V88h30v24h28V76h22v36h34V96h28v16h26V80h20v32h34V92h28v20h30V72h18v40h32V88h28v24h30V78h22v34h34V96h28v16h26V84h20v28h34V94h28v18h28V74h18v38h32V90h30v22h28V80h22v32h34V96h28v16h24V150Z" fill="url(#cityGrad)" />
        <g class="city-windows">
          <rect x="40" y="100" width="3" height="5" /><rect x="58" y="100" width="3" height="5" />
          <rect x="128" y="82" width="3" height="5" /><rect x="146" y="82" width="3" height="5" />
          <rect x="252" y="70" width="3" height="5" /><rect x="270" y="70" width="3" height="5" />
          <rect x="372" y="96" width="3" height="5" /><rect x="390" y="96" width="3" height="5" />
          <rect x="470" y="106" width="3" height="5" /><rect x="488" y="106" width="3" height="5" />
          <rect x="604" y="76" width="3" height="5" /><rect x="622" y="76" width="3" height="5" />
          <rect x="742" y="102" width="3" height="5" /><rect x="760" y="102" width="3" height="5" />
          <rect x="884" y="86" width="3" height="5" /><rect x="902" y="86" width="3" height="5" />
          <rect x="1010" y="112" width="3" height="5" /><rect x="1028" y="112" width="3" height="5" />
          <rect x="1170" y="78" width="3" height="5" /><rect x="1188" y="78" width="3" height="5" />
          <rect x="1310" y="96" width="3" height="5" /><rect x="1328" y="96" width="3" height="5" />
          <rect x="1452" y="110" width="3" height="5" /><rect x="1470" y="110" width="3" height="5" />
        </g>
        <path d="M0 150V112h28V92h22v20h26V72h20v40h32V96h24v16h30V80h24v32h30V60h18v52h28V88h32v24h28V70h20v42h36V98h28v14h26V76h22v36h34V92h30v20h28V64h18v48h32V86h28v26h30V72h24v40h34V94h28v18h26V80h20v32h36V96h30v16h28V68h18v44h32V90h28v22h30V74h24v38h34V98h28v14h26V82h20v30h34V94h28v18h28V70h18v42h32V88h30v24h28V76h22v36h34V96h28v16h26V80h20v32h34V92h28v20h30V72h18v40h32V88h28v24h30V78h22v34h34V96h28v16h26V84h20v28h34V94h28v18h28V74h18v38h32V90h30v22h28V80h22v32h34V96h28v16h24V150" fill="none" stroke="url(#cityLine)" stroke-width="0.6" />
      </svg>
    </div>

    <div class="login-shell">
      <div class="brand-lockup">
        <div class="brand-hex">
          <svg viewBox="0 0 40 44" aria-hidden="true">
            <defs>
              <linearGradient id="logoGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#7ce9ff" />
                <stop offset="100%" stop-color="#2f6bff" />
              </linearGradient>
            </defs>
            <path d="M20 1.5 37 11v22L20 42.5 3 33V11Z" fill="url(#logoGrad)" opacity="0.3" />
            <path d="M20 1.5 37 11v22L20 42.5 3 33V11Z" fill="none" stroke="#35dcff" stroke-width="1.8" />
            <path d="m20 9 10 6v14l-10 6-10-6V15Z" fill="none" stroke="#8ceeff" stroke-width="1.2" opacity="0.9" />
            <path d="m20 14 5 3v10l-5 3-5-3V17Z" fill="#35dcff" opacity="0.6" />
          </svg>
        </div>
        <div class="brand-text">
          <strong>智造脉搏</strong>
          <span>SMART PULSE</span>
        </div>
      </div>

      <section class="hero-copy">
        <h1 class="hero-title">
          构建更智能的<br />
          <em>企业数字未来</em>
        </h1>
        <div class="hero-accent" />
        <p class="hero-en">
          BUILD A SMARTER<br />ENTERPRISE DIGITAL FUTURE
        </p>
        <div class="hero-tags">
          <span>数据驱动</span><i /><span>智能决策</span><i /><span>高效协同</span>
        </div>
        <div class="hero-tags hero-tags-sub">
          <span>更开放</span><i /><span>更智能</span><i /><span>更安全</span>
        </div>
      </section>

      <div class="brand-foot">
        <span>TECHNOLOGY EMPOWERS BUSINESS</span>
        <span class="foot-dot" />
        <span>AI × CLOUD × DATA × SECURITY</span>
      </div>

      <section class="card-zone">
        <div class="login-card">
          <div class="card-shield">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <defs>
                <linearGradient id="shieldGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#8ceeff" />
                  <stop offset="55%" stop-color="#35dcff" />
                  <stop offset="100%" stop-color="#2f6bff" />
                </linearGradient>
              </defs>
              <path d="M32 3 55 13v19c0 14-10 24-23 29C19 56 9 46 9 32V13Z" fill="url(#shieldGrad)" opacity="0.24" />
              <path d="M32 3 55 13v19c0 14-10 24-23 29C19 56 9 46 9 32V13Z" fill="none" stroke="url(#shieldGrad)" stroke-width="2" />
              <path d="m35 15-13 21h9l-3 14 14-23h-9Z" fill="url(#shieldGrad)" />
            </svg>
          </div>

          <h2 class="card-title">管理后台 <span>Admin Console</span></h2>
          <div class="card-rule"><i /><b /><i /></div>

          <div class="card-form">
            <div class="field" :class="{ 'is-focused': focusField === 'username' }">
              <a-input
                v-model="form.username"
                size="large"
                placeholder="请输入账号"
                allow-clear
                autocomplete="username"
                @focus="focusField = 'username'"
                @blur="focusField = ''"
                @press-enter="doLogin"
              >
                <template #prefix>
                  <svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6" />
                    <path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                  </svg>
                </template>
              </a-input>
            </div>

            <div class="field" :class="{ 'is-focused': focusField === 'password' }">
              <a-input-password
                v-model="form.password"
                size="large"
                placeholder="请输入密码"
                autocomplete="current-password"
                @focus="focusField = 'password'"
                @blur="focusField = ''"
                @press-enter="doLogin"
              >
                <template #prefix>
                  <svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                    <circle cx="12" cy="15" r="1.2" fill="currentColor" />
                  </svg>
                </template>
              </a-input-password>
            </div>

            <Transition name="err">
              <div v-if="errorText" class="error-text">{{ errorText }}</div>
            </Transition>

            <div class="field-row">
              <a-checkbox v-model="remember">记住我</a-checkbox>
              <a-link class="forgot-link" @click="onForgot">忘记密码?</a-link>
            </div>

            <a-button class="submit-btn" type="primary" size="large" long :loading="loading" @click="doLogin">
              <span class="btn-inner">
                <span class="btn-arrow">‹</span>
                <span class="btn-label">登 录</span>
                <span class="btn-arrow">›</span>
              </span>
            </a-button>

            <button class="demo-account-btn" type="button" @click="fillDemoAccount">
              <span class="demo-dot" />
              使用测试账号（admin / 123456）
            </button>

            <p class="agreement">
              登录代表同意 <a>《用户协议》</a> 和 <a>《隐私政策》</a>
            </p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import LoginGlobe from '@/components/LoginGlobe.vue'
import { loginApi } from '@/api'
import { setToken } from '@/utils/auth'

const router = useRouter()
const route = useRoute()

const form = reactive({ username: '', password: '' })
const remember = ref(true)
const loading = ref(false)
const focusField = ref('')
const errorText = ref('')

async function doLogin() {
  if (loading.value) return
  if (!form.username.trim()) {
    errorText.value = '请输入账号'
    return
  }
  if (!form.password.trim()) {
    errorText.value = '请输入密码'
    return
  }

  loading.value = true
  errorText.value = ''
  try {
    const result = await loginApi({ username: form.username.trim(), password: form.password.trim() })
    setToken(result.token)
    if (remember.value) localStorage.setItem('sp_remember', form.username.trim())
    Message.success('登录成功')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/home'
    router.push(redirect)
  } catch {
    errorText.value = '账号或密码错误，请重试'
  } finally {
    loading.value = false
  }
}

function onForgot() {
  Message.info('请联系系统管理员重置密码')
}

function fillDemoAccount() {
  form.username = 'admin'
  form.password = '123456'
  errorText.value = ''
  Message.success('已填入测试账号')
}
</script>

<style scoped lang="scss">
.login-page {
  position: relative;
  width: 100vw;
  height: 100vh;
  min-height: 620px;
  overflow: hidden;
  background:
    radial-gradient(ellipse 58% 62% at 28% 42%, rgba(20, 108, 178, 0.46), transparent 72%),
    radial-gradient(ellipse 46% 52% at 82% 62%, rgba(14, 80, 154, 0.3), transparent 76%),
    linear-gradient(160deg, #071d36 0%, #041329 48%, #020a16 100%);
  color: #e6f7ff;
  font-family: 'Inter', 'PingFang SC', 'Microsoft YaHei', sans-serif;

  .bg-layer {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;

    .bg-grid {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(rgba(64, 152, 206, 0.055) 1px, transparent 1px),
        linear-gradient(90deg, rgba(64, 152, 206, 0.055) 1px, transparent 1px);
      background-size: 58px 58px;
      mask-image: radial-gradient(ellipse 75% 80% at 40% 45%, #000 20%, transparent 88%);
      animation: grid-drift 22s linear infinite;
    }

    .bg-scan {
      position: absolute;
      inset: 0;
      background: repeating-linear-gradient(
        0deg,
        rgba(120, 210, 255, 0.035) 0,
        rgba(120, 210, 255, 0.035) 1px,
        transparent 1px,
        transparent 4px
      );
      opacity: 0.5;
      animation: scan-breathe 6s ease-in-out infinite;
    }

    .bg-glow {
      position: absolute;
      border-radius: 50%;
      filter: blur(60px);

      &.bg-glow-a {
        top: -16%;
        left: 6%;
        width: 46vw;
        height: 46vw;
        background: radial-gradient(circle, rgba(28, 130, 214, 0.26), transparent 66%);
        animation: glow-breathe 9s ease-in-out infinite;
      }

      &.bg-glow-b {
        right: -10%;
        bottom: -22%;
        width: 42vw;
        height: 42vw;
        background: radial-gradient(circle, rgba(30, 92, 210, 0.2), transparent 66%);
        animation: glow-breathe 11s ease-in-out infinite reverse;
      }
    }

    .bg-bokeh {
      position: absolute;
      inset: 0;

      i {
        position: absolute;
        display: block;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(120, 226, 255, 0.24), rgba(60, 170, 240, 0.04) 60%, transparent 72%);
        filter: blur(3px);
        animation: bokeh-float 12s ease-in-out infinite;

        &.bokeh-1 { top: 18%; left: 12%; width: 74px; height: 74px; animation-delay: -1s; }
        &.bokeh-2 { top: 62%; left: 24%; width: 46px; height: 46px; animation-delay: -4s; }
        &.bokeh-3 { top: 30%; left: 48%; width: 92px; height: 92px; animation-delay: -7s; opacity: 0.6; }
        &.bokeh-4 { top: 72%; left: 62%; width: 58px; height: 58px; animation-delay: -2s; }
        &.bokeh-5 { top: 12%; left: 76%; width: 64px; height: 64px; animation-delay: -9s; opacity: 0.7; }
        &.bokeh-6 { top: 84%; left: 86%; width: 40px; height: 40px; animation-delay: -5s; }
        &.bokeh-7 { top: 44%; left: 6%; width: 36px; height: 36px; animation-delay: -11s; }
      }
    }
  }

  .globe-layer {
    position: absolute;
    inset: 0;
    z-index: 1;
  }

  .bg-vignette {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    background: radial-gradient(ellipse 88% 88% at 45% 48%, transparent 50%, rgba(2, 7, 15, 0.58) 100%);
  }

  .corner-frame {
    position: absolute;
    z-index: 3;
    width: 74px;
    height: 74px;
    opacity: 0.5;
    pointer-events: none;

    &.corner-tl {
      top: 22px;
      left: 22px;
      border-top: 1px solid rgba(71, 200, 255, 0.65);
      border-left: 1px solid rgba(71, 200, 255, 0.65);
    }

    &.corner-br {
      right: 22px;
      bottom: 22px;
      border-right: 1px solid rgba(71, 200, 255, 0.65);
      border-bottom: 1px solid rgba(71, 200, 255, 0.65);
    }
  }

  .city-silhouette {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 2;
    height: 150px;
    opacity: 0.9;
    pointer-events: none;

    svg {
      width: 100%;
      height: 100%;
    }

    .city-windows {
      rect {
        fill: #7ce9ff;
        opacity: 0.8;
        animation: window-blink 3.4s ease-in-out infinite;

        &:nth-child(3n) { animation-delay: -1.1s; }
        &:nth-child(3n + 1) { animation-delay: -2.3s; }
      }
    }
  }

  .login-shell {
    position: relative;
    z-index: 3;
    width: 100%;
    height: 100%;
    pointer-events: none;

    .brand-lockup {
      position: absolute;
      top: 4.5%;
      left: 3.8%;
      display: flex;
      align-items: center;
      gap: 13px;
      animation: fade-up 0.8s ease-out both;

      .brand-hex {
        width: 46px;
        height: 50px;
        filter: drop-shadow(0 0 14px rgba(53, 220, 255, 0.7));
        animation: logo-breathe 4s ease-in-out infinite;

        svg {
          width: 100%;
          height: 100%;
        }
      }

      .brand-text {
        display: flex;
        flex-direction: column;
        gap: 3px;

        strong {
          font-size: 22px;
          font-weight: 700;
          letter-spacing: 5px;
          color: #f2fbff;
          text-shadow: 0 0 18px rgba(53, 220, 255, 0.35);
        }

        span {
          font-size: 9px;
          letter-spacing: 2.4px;
          color: #7ab1cd;
        }
      }
    }

    .hero-copy {
      position: absolute;
      top: 22%;
      left: 3.8%;
      animation: fade-up 0.9s ease-out 0.12s both;

      .hero-title {
        margin: 0;
        font-size: clamp(34px, 3.4vw, 56px);
        font-weight: 800;
        line-height: 1.24;
        letter-spacing: 1px;
        color: #ffffff;
        text-shadow: 0 3px 26px rgba(2, 10, 22, 0.65), 0 0 34px rgba(40, 150, 220, 0.22);

        em {
          font-style: normal;
          color: #a6ecff;
          text-shadow: 0 0 26px rgba(70, 210, 255, 0.42);
        }
      }

      .hero-accent {
        position: relative;
        width: 40px;
        height: 3px;
        margin: 18px 0 16px;
        border-radius: 2px;
        background: linear-gradient(90deg, #35dcff, #3ce0a8);
        box-shadow: 0 0 12px rgba(60, 224, 168, 0.55);

        &::after {
          content: '';
          position: absolute;
          top: -2px;
          left: 0;
          width: 12px;
          height: 7px;
          border-radius: 3px;
          background: rgba(255, 255, 255, 0.75);
          filter: blur(2px);
          animation: accent-run 3.2s ease-in-out infinite;
        }
      }

      .hero-en {
        margin: 0;
        font-size: 11px;
        font-weight: 500;
        line-height: 1.7;
        letter-spacing: 2.2px;
        color: #c6dce8;
      }

      .hero-tags {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-top: 40px;
        font-size: 11px;
        letter-spacing: 1px;
        color: #9dc5db;

        i {
          width: 3px;
          height: 3px;
          border-radius: 50%;
          background: #35dcff;
          box-shadow: 0 0 8px #35dcff;
        }

        &.hero-tags-sub {
          margin-top: 10px;
          color: #7cabca;
        }
      }
    }

    .brand-foot {
      position: absolute;
      bottom: 3.6%;
      left: 3.8%;
      display: flex;
      align-items: center;
      gap: 11px;
      font-size: 9px;
      letter-spacing: 1.4px;
      color: #6592ae;

      .foot-dot {
        width: 3px;
        height: 3px;
        border-radius: 50%;
        background: #35dcff;
        box-shadow: 0 0 8px #35dcff;
      }
    }

    .card-zone {
      position: absolute;
      top: 50%;
      right: 10%;
      transform: translateY(-50%);
      width: 344px;
      pointer-events: auto;
      animation: card-rise 0.9s ease-out 0.2s both;

      .login-card {
        position: relative;
        padding: 32px 32px 26px;
        border: 1px solid rgba(96, 190, 236, 0.26);
        border-radius: 22px;
        background: linear-gradient(155deg, rgba(18, 50, 88, 0.72), rgba(6, 20, 42, 0.82));
        box-shadow:
          0 26px 80px rgba(0, 0, 0, 0.5),
          0 0 80px rgba(26, 112, 196, 0.24),
          inset 0 1px 0 rgba(170, 236, 255, 0.16),
          inset 0 0 40px rgba(30, 110, 180, 0.1);
        backdrop-filter: blur(22px) saturate(140%);

        &::before {
          content: '';
          position: absolute;
          top: 0;
          left: 12%;
          right: 12%;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(112, 230, 255, 0.85), transparent);
          box-shadow: 0 0 14px rgba(53, 220, 255, 0.6);
        }

        .card-shield {
          position: relative;
          width: 62px;
          height: 62px;
          margin: 0 auto 16px;
          filter: drop-shadow(0 0 16px rgba(53, 220, 255, 0.6));
          animation: shield-pulse 4.5s ease-in-out infinite;

          svg {
            width: 100%;
            height: 100%;
          }
        }

        .card-title {
          margin: 0;
          text-align: center;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: 2px;
          color: #f5fcff;

          span {
            display: block;
            margin-top: 8px;
            font-size: 10px;
            font-weight: 400;
            letter-spacing: 3px;
            color: #8cc4e2;
          }
        }

        .card-rule {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          margin: 18px 0 22px;

          i {
            width: 36px;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(53, 220, 255, 0.65));
          }

          &:has(i:last-child) i:last-child {
            background: linear-gradient(90deg, rgba(53, 220, 255, 0.65), transparent);
          }

          b {
            width: 4px;
            height: 4px;
            transform: rotate(45deg);
            background: #35dcff;
            box-shadow: 0 0 10px #35dcff;
          }
        }

        .card-form {
          :deep(.arco-input-wrapper) {
            height: 42px;
            border: 1px solid rgba(78, 154, 198, 0.36);
            border-radius: 20px;
            background: rgba(4, 18, 36, 0.62);
            transition: border-color 0.25s ease, box-shadow 0.25s ease;

            .arco-input-prefix {
              color: #6aaecd;
              padding-right: 9px;
            }

            .arco-input {
              color: #e6f7ff;
              font-size: 12px;

              &::placeholder {
                color: #5a88a4;
              }
            }
          }

          .field {
            margin-bottom: 16px;

            &.is-focused {
              :deep(.arco-input-wrapper) {
                border-color: #35dcff;
                box-shadow: 0 0 0 3px rgba(53, 220, 255, 0.14), 0 0 18px rgba(53, 220, 255, 0.18);
              }
            }

            .field-icon {
              width: 16px;
              height: 16px;
            }
          }

          .error-text {
            margin: -8px 0 12px;
            color: #ff8a8a;
            font-size: 12px;
          }

          .field-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin: 0 0 18px;
            font-size: 11px;
            color: #9dc5db;

            :deep(.arco-checkbox-label) {
              font-size: 11px;
              color: #9dc5db;
            }

            .forgot-link {
              font-size: 11px;
              color: #35dcff;
            }
          }

          .submit-btn {
            position: relative;
            height: 44px;
            overflow: hidden;
            border: none;
            border-radius: 22px;
            background: linear-gradient(96deg, #16c9e6 0%, #1a9cf0 52%, #3d6bff 100%);
            box-shadow: 0 8px 26px rgba(31, 159, 232, 0.42), 0 0 22px rgba(53, 220, 255, 0.24);
            transition: transform 0.2s ease, box-shadow 0.2s ease;

            &:hover {
              transform: translateY(-1px);
              box-shadow: 0 12px 34px rgba(31, 159, 232, 0.55), 0 0 30px rgba(53, 220, 255, 0.34);
            }

            &::after {
              content: '';
              position: absolute;
              top: 0;
              bottom: 0;
              left: -70%;
              width: 45%;
              transform: skewX(-22deg);
              background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.42), transparent);
              animation: btn-shine 4.5s ease-in-out infinite;
            }

            .btn-inner {
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 14px;
              color: #fff;
              font-size: 15px;
              font-weight: 700;

              .btn-label {
                letter-spacing: 5px;
              }

              .btn-arrow {
                font-size: 19px;
                font-weight: 400;
                opacity: 0.9;
              }
            }
          }

          .demo-account-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            width: 100%;
            height: 32px;
            margin-top: 12px;
            border: 1px dashed rgba(53, 220, 255, 0.38);
            border-radius: 16px;
            background: rgba(53, 220, 255, 0.05);
            color: #8fd6f2;
            font-size: 11px;
            letter-spacing: 0.5px;
            cursor: pointer;
            transition: all 0.2s ease;

            &:hover {
              border-color: #35dcff;
              background: rgba(53, 220, 255, 0.14);
              color: #d9f6ff;
            }

            .demo-dot {
              width: 6px;
              height: 6px;
              border-radius: 50%;
              background: #3ce0a8;
              box-shadow: 0 0 8px #3ce0a8;
            }
          }

          .agreement {
            margin: 16px 0 0;
            text-align: center;
            font-size: 9px;
            color: #7ca4bf;

            a {
              color: #35dcff;
              cursor: pointer;
            }
          }
        }
      }
    }
  }
}

.err-enter-active,
.err-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.err-enter-from,
.err-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes fade-up {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes card-rise {
  from { opacity: 0; transform: translateY(calc(-50% + 22px)) scale(0.98); }
  to { opacity: 1; transform: translateY(-50%) scale(1); }
}

@keyframes logo-breathe {
  0%, 100% { filter: drop-shadow(0 0 10px rgba(53, 220, 255, 0.55)); }
  50% { filter: drop-shadow(0 0 22px rgba(53, 220, 255, 0.95)); }
}

@keyframes glow-breathe {
  0%, 100% { opacity: 0.75; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.08); }
}

@keyframes scan-breathe {
  0%, 100% { opacity: 0.32; }
  50% { opacity: 0.62; }
}

@keyframes grid-drift {
  to { background-position: 58px 58px; }
}

@keyframes bokeh-float {
  0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.55; }
  50% { transform: translate3d(14px, -22px, 0); opacity: 1; }
}

@keyframes accent-run {
  0%, 100% { left: 0; opacity: 0.35; }
  50% { left: 26px; opacity: 1; }
}

@keyframes shield-pulse {
  0%, 100% { filter: drop-shadow(0 0 12px rgba(53, 220, 255, 0.5)); }
  50% { filter: drop-shadow(0 0 24px rgba(53, 220, 255, 0.9)); }
}

@keyframes btn-shine {
  0%, 55% { left: -70%; }
  85%, 100% { left: 130%; }
}

@keyframes window-blink {
  0%, 100% { opacity: 0.25; }
  50% { opacity: 0.9; }
}

@media (max-width: 1000px) {
  .login-page {
    min-height: 100vh;

    .bg-layer .bg-bokeh,
    .corner-frame {
      display: none;
    }

    .login-shell {
      .hero-copy {
        top: 20%;
      }

      .card-zone {
        right: 6%;
        width: 292px;
      }
    }
  }
}
</style>
