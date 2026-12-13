import { computed, ref } from 'vue'

// 升版 key：旧版本保存的自定义色不再覆盖新默认色，用户仍可在面板里随时切换
const STORAGE_KEY = 'app-bg-color-v3'
/** 默认雾灰蓝：低饱和中性冷色，白色面板与深色文字压在上面层次清晰 */
export const DEFAULT_BG = '#eef2f6'

/** 当前背景是否为浅色，供菜单、顶栏主题联动 */
export const isLightBg = ref<boolean>(false)

/** 数据驾驶舱为固定深色大屏，进入页面时置 true、离开时复位 */
export const isCockpitActive = ref(false)

/** 图表 / 3D 场景实际采用的主题明暗：驾驶舱内始终按深色渲染，不受全局背景色控制 */
export const isSceneLight = computed(() => !isCockpitActive.value && isLightBg.value)

export interface BgPreset {
  name: string
  color: string
}

/** 预置背景色：同一冷色系由浅到深，第一项为默认；自定义取色器仍保留 */
export const bgPresets: BgPreset[] = [
  { name: '雾灰蓝', color: '#eef2f6' },
  { name: '云白', color: '#f7f9fb' },
  { name: '岩灰', color: '#dfe5ec' },
  { name: '钢青', color: '#0a2029' },
  { name: '深空蓝', color: '#0b1a2b' },
  { name: '曜石黑', color: '#10141a' },
]

function loadColor(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved && /^#[0-9a-fA-F]{6}$/.test(saved) ? saved : DEFAULT_BG
  } catch {
    return DEFAULT_BG
  }
}

/** 按 amount 比例向白色提亮（保留原有派生方式，用于面板/光晕） */
function lighten(hex: string, amount: number): string {
  const h = hex.replace('#', '')
  const channels = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  const lifted = channels.map((c) => Math.round(c + (255 - c) * amount))
  return `#${lifted.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

/**
 * 在背景色的 HSL 色相上提亮 dl、可选透明度 da，派生同色系的层次色。
 * 这样侧边栏、顶栏、主区、面板会跟随背景色色相一起变化，而不是停留在固定的蓝。
 */
function derive(hex: string, dl: number, da?: number): string {
  const h = hex.replace('#', '')
  const channels = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  const d = mx - mn
  let hue = 0
  let sat = 0
  const lig = (mx + mn) / 2
  if (d) {
    sat = d / (1 - Math.abs(2 * lig - 1))
    if (mx === r) hue = (g - b) / d + (g < b ? 6 : 0)
    else if (mx === g) hue = (b - r) / d + 2
    else hue = (r - g) / d + 4
    hue /= 6
  }
  const l = Math.min(1, Math.max(0, lig + dl))
  const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat
  const p = 2 * l - q
  const f = (t: number): number => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  const rgb = [f(hue + 1 / 3) * 255, f(hue) * 255, f(hue - 1 / 3) * 255].map((v) => Math.round(v))
  if (da === undefined) return `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`
  return `rgba(${rgb.join(', ')}, ${da})`
}

/** 深色背景下的前景色：浅字 + 青蓝描边 */
const DARK_FOREGROUND: Record<string, string> = {
  '--text': '#d9ecff',
  '--text-dim': '#7fa3c4',
  '--text-faint': '#4e7192',
  '--line': 'rgba(56, 148, 198, 0.26)',
  '--line-strong': 'rgba(64, 196, 255, 0.55)',
  '--cyan': '#2ce3ff',
  '--blue': '#3d7dff',
  '--green': '#36e0a8',
  '--amber': '#ffb547',
  '--orange': '#ffb547',
  '--red': '#ff5470',
  // 告警条目底色
  '--bg-alert': 'rgba(15, 45, 74, 0.42)',
  '--bg-alert-danger': 'rgba(80, 22, 40, 0.28)',
  // 侧边栏菜单：深色底上用高对比文字 + 青蓝高亮，保证在任何深色配置下都清晰
  '--menu-text': '#e6f3ff',
  '--menu-text-dim': '#a7c4de',
  '--menu-icon': '#9db9d2',
  '--menu-hover-bg': 'rgba(56, 189, 248, 0.14)',
  '--menu-hover-text': '#ffffff',
  '--menu-active-bg': 'rgba(44, 227, 255, 0.2)',
  '--menu-active-text': '#ffffff',
  '--menu-active-bar': '#2ce3ff',
  '--menu-open-text': '#d9ecff',
}

/**
 * 浅色背景下的前景色：统一为「石板蓝灰文字 + 青蓝主色」单一色族，
 * 绿收敛为同族 teal，橙/红只作为语义色，避免强调色铺满色环显得杂乱。
 */
const LIGHT_FOREGROUND: Record<string, string> = {
  '--text': '#16283a',
  '--text-dim': '#52697f',
  '--text-faint': '#8698a9',
  '--line': 'rgba(30, 74, 110, 0.14)',
  '--line-strong': 'rgba(14, 116, 144, 0.42)',
  '--cyan': '#0e7490',
  '--blue': '#2563eb',
  '--green': '#0d9488',
  '--amber': '#b45309',
  '--orange': '#b45309',
  '--red': '#dc2626',
  '--bg-alert': 'rgba(14, 116, 144, 0.06)',
  '--bg-alert-danger': 'rgba(220, 38, 38, 0.07)',
  // 侧边栏菜单：浅色底上用深字 + 青蓝高亮，保证在任何浅色配置下都清晰
  '--menu-text': '#1c3045',
  '--menu-text-dim': '#52697f',
  '--menu-icon': '#607c94',
  '--menu-hover-bg': 'rgba(14, 116, 144, 0.09)',
  '--menu-hover-text': '#0e7490',
  '--menu-active-bg': 'rgba(14, 116, 144, 0.14)',
  '--menu-active-text': '#0e7490',
  '--menu-active-bar': '#0e7490',
  '--menu-open-text': '#16283a',
}

/** WCAG 相对亮度，>0.45 判定为浅色背景 */
function isLightColor(hex: string): boolean {
  const h = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const linear = (c: number): number => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) > 0.45
}

/** 把当前背景色及全部派生色写入根 CSS 变量 */
export function applyBackground(color: string): void {
  const root = document.documentElement
  // 先判断明暗：浅色主题改用近白面板，和略深的大背景拉开层次，内容更清晰
  const light = isLightColor(color)
  root.style.setProperty('--bg-deep', color)
  root.style.setProperty('--bg-panel', light ? '#ffffff' : lighten(color, 0.055))
  // 柔光与主色同色族，避免浅底上残留深色主题的灰白光斑
  root.style.setProperty('--bg-glow', light ? 'color-mix(in srgb, var(--cyan) 7%, #ffffff)' : lighten(color, 0.17))
  root.style.setProperty('--bg-panel-solid', light ? '#ffffff' : derive(color, 0.03))
  // 浅色档：侧栏略深、主区略亮、白色卡片最上层，形成稳定的三级明度层次
  root.style.setProperty('--bg-sider-top', derive(color, light ? -0.022 : 0.06))
  root.style.setProperty('--bg-sider-bottom', derive(color, light ? -0.045 : 0.012))
  root.style.setProperty('--bg-main', derive(color, light ? 0.012 : 0.01))
  root.style.setProperty('--bg-header', light ? 'rgba(255, 255, 255, 0.88)' : derive(color, 0.055, 0.88))
  root.style.setProperty('--bg-glow-quiet', light ? 'color-mix(in srgb, var(--cyan) 9%, transparent)' : derive(color, 0.17, 0.22))
  // 面板 / 舞台 / 全屏按钮
  root.style.setProperty('--bg-panel-a', light ? 'rgba(255, 255, 255, 0.97)' : derive(color, 0.085, 0.86))
  root.style.setProperty('--bg-panel-b', light ? 'rgba(247, 250, 253, 0.94)' : derive(color, 0.03, 0.72))
  root.style.setProperty('--bg-stage', light ? 'rgba(255, 255, 255, 0.72)' : derive(color, 0.01, 0.32))
  root.style.setProperty('--bg-toggle', light ? 'rgba(255, 255, 255, 0.92)' : derive(color, 0.055, 0.85))

  // 按背景明暗切换整套前景色，浅底配深字、深底配浅字
  isLightBg.value = light
  const foreground = light ? LIGHT_FOREGROUND : DARK_FOREGROUND
  Object.entries(foreground).forEach(([key, value]) => root.style.setProperty(key, value))

  // Arco 组件（菜单、下拉、弹窗）跟随明暗切换，并留一个全局 class 供 SCSS 覆盖
  document.body.setAttribute('arco-theme', light ? 'light' : 'dark')
  root.classList.toggle('theme-light', light)
}

export const bgColor = ref<string>(loadColor())

export function setBackgroundColor(color: string): void {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return
  bgColor.value = color
  applyBackground(color)
  try {
    localStorage.setItem(STORAGE_KEY, color)
  } catch {
    /* 隐私模式下忽略存储失败 */
  }
}

export function resetBackground(): void {
  setBackgroundColor(DEFAULT_BG)
}

// 模块加载即应用已保存的背景色，避免刷新后闪一下默认色
applyBackground(bgColor.value)
