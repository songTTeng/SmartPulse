# 智造脉搏（SmartPulse）

## 一、项目类型

工业数字孪生 / 智能制造数据可视化后台管理系统（Web 端单页应用 SPA）。

涵盖登录页、系统首页、数据驾驶舱（大屏）、生产管理、设备管理、能源管理、质量管理、系统管理等模块，支持多级可配置菜单、全局背景色主题切换、深浅主题自适应。

## 二、技术栈

| 分类 | 技术 | 说明 |
| --- | --- | --- |
| 核心框架 | Vue 3 | 前端响应式框架，Composition API + `<script setup>` |
| 开发语言 | TypeScript | 强类型约束，开启 `strict` 严格模式 |
| 构建工具 | Vite 6 | 开发服务器与生产打包，端口固定 5177 |
| 路由 | Vue Router 4 | 由菜单配置自动生成路由，含登录鉴权守卫 |
| UI 组件库 | Arco Design Vue | 布局、菜单、表格、表单、分页、弹层等 |
| 3D 可视化 | Three.js | 数据驾驶舱 3D 地球、科技场景 |
| 图表 | ECharts 5 | 折线、柱状、雷达、漏斗等动态图表 |
| 样式 | SCSS / CSS 变量 | 嵌套写法，主题色通过 CSS 变量全局联动 |

## 三、程序版本

### 依赖版本（node_modules 实际安装）

**运行依赖**

| 依赖 | 版本 |
| --- | --- |
| vue | 3.5.45 |
| vue-router | 4.6.5 |
| vite | 6.4.6（构建依赖） |
| typescript | 5.7.3（构建依赖） |
| three | 0.170.0 |
| echarts | 5.6.0 |
| @arco-design/web-vue | 2.59.0 |
| sass | 1.108.2 |

**开发依赖**

| 依赖 | 版本 |
| --- | --- |
| @vitejs/plugin-vue | 5.2.4 |
| vue-tsc | 2.2.12 |
| @types/three | 0.170.0 |

### 环境版本

| 项目 | 版本 |
| --- | --- |
| Node.js | v22.23.4 |
| 项目版本 | 1.0.0 |
| 开发端口 | 5177（strictPort） |
| 构建目标 | ES2020 |

## 四、常用命令

```bash
npm install      # 安装依赖
npm run dev      # 启动开发服务（http://localhost:5177）
npm run build    # 类型检查 + 生产打包
npm run preview  # 预览打包产物
npm run typecheck # 仅类型检查
```

## 五、仓库信息

- 远程仓库：https://github.com/songTTeng/SmartPulse.git
- 当前分支：`dev`
