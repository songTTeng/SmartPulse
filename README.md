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
| 网络请求 | Axios 1.22 | 分层封装 + 拦截器，支持 mock / 真实接口切换 |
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
| axios | 1.22.0 |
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

## 五、请求层与 Mock

项目所有数据均通过 API 请求获取，当前由内置 mock 提供，无需后端即可运行。

- 开关：`.env.development` / `.env.production` 中的 `VITE_USE_MOCK`
  - `true`（默认）：走 `src/api/mock/` 的 mock 适配器，返回动态模拟数据
  - `false`：走真实后端，地址取 `VITE_API_BASE_URL`
- 目录结构：
  ```
  src/api/
  ├── index.ts        # 统一出口，页面从这里引入接口
  ├── request.ts      # axios 实例 + 拦截器（token 注入、响应解包、401 跳转）
  ├── types.ts        # 通用响应结构与所有业务数据类型
  ├── mock/
  │   ├── data.ts     # mock 数据生成（保留原有动态波动逻辑）
  │   └── adapter.ts  # mock 适配器，按 URL 分发
  ```
- 已有接口：`getDashboard`、`getHomeRealtime`、`getProductionOverview`、`getWorkOrders`、`loginApi`
- 计划看板与任务派发接口：

  | 方法 | 接口 | 说明 |
  | --- | --- | --- |
  | `getPlanBoard()` | GET `/plan-board` | 计划列表，含当前有效派发任务编号 |
  | `getDispatchTasks()` | GET `/tasks` | 派发任务列表 |
  | `createTaskApi(payload)` | POST `/tasks/create` | 新建派发（计划已被占用会拒绝） |
  | `updateTaskApi(payload)` | POST `/tasks/update` | 编辑未结束任务的负责人 / 优先级 / 截止日期 / 备注 |
  | `updateTaskStatusApi(payload)` | POST `/tasks/status` | 状态流转：待接单 → 执行中 → 已完成，可撤销 / 恢复 |

- 设备 / 维保 / 能耗接口：

  | 方法 | 接口 | 说明 |
  | --- | --- | --- |
  | `getDevices(params?)` | GET `/devices` | 设备台账列表 |
  | `getDeviceMonitor()` | GET `/devices/monitor` | 运行监控快照（读数每次请求推进） |
  | `createDeviceApi(payload)` | POST `/devices/create` | 新增设备 |
  | `updateDeviceApi(payload)` | POST `/devices/update` | 编辑设备 |
  | `changeDeviceStatusApi(payload)` | POST `/devices/status` | 启停 / 故障状态变更 |
  | `getMaintenanceOrders(params?)` | GET `/maintenance` | 维保工单列表 |
  | `createMaintenanceApi(payload)` | POST `/maintenance/create` | 新建维保工单 |
  | `updateMaintenanceApi(payload)` | POST `/maintenance/update` | 编辑未结束工单 |
  | `changeMaintenanceStatusApi(payload)` | POST `/maintenance/status` | 工单状态流转 |
  | `getEnergyOverview()` | GET `/energy/overview` | 能耗总览（近 14 天） |
  | `getEnergyAnalysis(params?)` | GET `/energy/analysis` | 按条件聚合的能耗分析 |

- 菜单管理接口：

  | 方法 | 接口 | 说明 |
  | --- | --- | --- |
  | `getMenus()` | GET `/menus` | 菜单列表（扁平化，含层级） |
  | `updateMenuApi(payload)` | POST `/menus/update` | 编辑标题 / 排序 / 启用状态；带 `parentKey` 时移动菜单 |
  | `reorderMenus(keys)` | POST `/menus/reorder` | 同级排序 |
  | `createMenuApi(payload)` | POST `/menus/create` | 新增菜单（key 唯一，父级需存在） |
  | `resetMenus()` | POST `/menus/reset` | 恢复默认配置（同时清除新增项） |

- 角色与用户权限接口：

  | 方法 | 接口 | 说明 |
  | --- | --- | --- |
  | `getRoles()` | GET `/roles` | 角色列表（含授权的菜单 key） |
  | `getUsers()` | GET `/users` | 用户列表 |
  | `getCurrentUser()` | GET `/user/current` | 当前用户（含角色名） |
  | `updateRoleMenus(payload)` | POST `/roles/menus` | 保存角色的菜单授权 |
  | `updateUserRole(payload)` | POST `/users/role` | 变更用户角色 |
  | `switchUser(id)` | POST `/user/switch` | 切换当前用户 |
  | `resetAccess()` | POST `/access/reset` | 恢复默认角色与用户 |
  | `createRoleApi(payload)` | POST `/roles/create` | 新增角色 |
  | `updateRoleApi(payload)` | POST `/roles/update` | 编辑角色名称 / 描述 |
  | `deleteRoleApi(id)` | POST `/roles/delete` | 删除角色（内置 / 仍被引用不可删） |

- 质检 / 配置类接口：

  | 方法 | 接口 | 说明 |
  | --- | --- | --- |
  | `getChecks(params?)` | GET `/quality/checks` | 质检记录列表 |
  | `getTraceability(batch)` | GET `/quality/trace` | 按批次追溯工序链与检验记录 |
  | `createCheckApi(payload)` | POST `/quality/checks/create` | 新增质检记录 |
  | `updateCheckApi(payload)` | POST `/quality/checks/update` | 编辑质检记录 |
  | `changeCheckResultApi(payload)` | POST `/quality/checks/result` | 判定流转（合格 / 返工 / 报废） |
  | `getParams(group?)` | GET `/params` | 参数列表 |
  | `saveParamApi(payload)` | POST `/params/save` | 新增 / 编辑参数（按 key upsert） |
  | `deleteParamApi(key)` | POST `/params/delete` | 删除参数 |
  | `getDicts(type?)` | GET `/dicts` | 字典项列表 |
  | `createDictApi(payload)` | POST `/dicts/create` | 新增字典项 |
  | `updateDictApi(payload)` | POST `/dicts/update` | 编辑字典项 |
  | `deleteDictApi(id)` | POST `/dicts/delete` | 删除字典项 |
  | `getNotices()` | GET `/notices` | 通知设置列表 |
  | `createNoticeApi(payload)` | POST `/notices/create` | 新增通知配置 |
  | `updateNoticeApi(payload)` | POST `/notices/update` | 编辑通知配置 |
  | `deleteNoticeApi(id)` | POST `/notices/delete` | 删除通知配置 |

- 文件类接口：

  | 方法 | 接口 | 说明 |
  | --- | --- | --- |
  | `exportWorkOrders(params?)` | GET `/export/workorders` | 按当前筛选条件导出工单 CSV |
  | `exportProductionReport()` | GET `/export/production` | 导出产线总览 CSV |
  | `downloadWorkOrderTemplate()` | GET `/download/template` | 下载工单导入模板 |
  | `importWorkOrders(file, onProgress?)` | POST `/upload/workorders` | 上传并导入工单，支持进度回调 |
  | `exportPlanBoard(params?)` | GET `/export/plans` | 按当前筛选条件导出计划看板 CSV |
  | `exportDispatchTasks(params?)` | GET `/export/tasks` | 按当前筛选条件导出派发任务 CSV |
  | `exportDevices(params?)` | GET `/export/devices` | 导出设备台账 CSV |
  | `exportMaintenance(params?)` | GET `/export/maintenance` | 导出维保工单 CSV |
  | `exportEnergy(params?)` | GET `/export/energy` | 导出能耗明细 CSV |
  | `exportChecks(params?)` | GET `/export/checks` | 导出质检记录 CSV |

- 文件请求通道：`downloadFile()` 返回 `{ blob, filename }`，`exportFile()` 在此基础上自动触发浏览器保存，`parseFilename()` 为底层工具。文件名从 `Content-Disposition` 解析，兼容 `filename*=UTF-8''`。
- 接入真实后端时：把 `VITE_USE_MOCK` 改为 `false`、配置 `VITE_API_BASE_URL`，页面代码无需改动（接口路径与 mock 保持一致）。
  - 下载 / 导出接口需在响应头返回 `Content-Disposition`，否则使用调用方传入的默认文件名。
  - 上传接口字段名固定为 `file`，返回 `{ code, message, data }`，`data` 为导入统计。
  - 文件请求超时 60 秒，普通 JSON 请求 10 秒。
- 菜单管理：标题/排序/启用存 localStorage（`smartpulse-menu-overrides`），新增项存 `smartpulse-custom-menus`，移动记录存 `smartpulse-menu-parents`（key → 新 parentKey）；左侧菜单与路由读取应用后的配置，保存后生效。菜单标识 `key` 是路由标识，不可修改。列表点击分组可展开 / 收起子菜单，查询时自动展开命中项。
- 移动菜单：在「编辑」弹窗的「上级菜单」里改选即可移动（跨分组或移到顶级）；候选排除自身与自身后代以防成环，服务端再校验目标存在、必须是分组、不能移入自身子树；「恢复默认配置」同时清除移动记录。
- 计划看板：按待排产 / 已排产 / 生产中 / 已完成四栏展示，支持组合查询与导出；卡片「派发任务」跳转到任务派发页并预填关联计划。任务改动存 localStorage（`smartpulse-dispatch-tasks`），撤销后计划重新可派发。
- 任务派发：支持新建、编辑、开始 / 完成 / 撤销 / 恢复的状态流转；右侧人员负载按待处理任务数统计，点击负责人可筛选；逾期任务截止时间标红。
- 设备台账：查询、新增、编辑、启停、导出；数据存 localStorage（`smartpulse-devices`），台账状态直接供运行监控使用。
- 运行监控：负载 / 温度 / 振动随刷新变化，车间平均负载图表与实时告警列表；告警设备可带 `deviceId` 跳转到维保工单页。
- 维保工单：开单、编辑、受理 / 完成 / 关闭 / 重开，完成写入实际日期；数据存 localStorage（`smartpulse-maintenance`）。
- 能耗总览 / 能耗分析：总览固定近 14 天窗口，分析按日期 / 车间 / 能源类型筛选；趋势、类型占比、车间对比、异常读数均可查看，明细可导出。读数存内存 `src/api/mock/data.ts`，服务端对应 `EnergyReading` 表。
- 趋势图 Y 轴按数据区间自适应并留白（读数集中在窄幅区间时避免被压成直线），图例与 tooltip 带出占比 / 单位；总览页 KPI 卡、车间排名（前三高亮）、能耗告警卡片化展示。
- 角色权限：角色与用户存 localStorage（`smartpulse-roles` / `smartpulse-users` / `smartpulse-current-user`）。角色勾选菜单 key，用户绑定角色，当前用户的角色决定左侧菜单与可达路由，切换用户后刷新生效。内置管理员固定拥有全部菜单且不可编辑；首页对所有角色开放；顶栏可随时切回管理员。「角色权限」页独立管理角色增删改 + 菜单授权，与「用户管理」的分工是前者管角色本身、后者管用户绑定。
- 质检记录：来料 / 首件 / 巡检 / 终检记录的新增、编辑、判定流转与导出；数据存 localStorage（`smartpulse-quality-checks`）。详情可跳质量追溯。
- 质量追溯：按批次聚合质检记录推导工序链，任一不良工序之后的节点标记为待处理；支持批次下拉选择与从质检记录带 `batch` 跳转。
- 参数配置：生产 / 质量 / 设备 / 系统四组参数，表格内直接改值（文本 / 数值 / 布尔），按 key upsert 存 localStorage（`smartpulse-params`）。
- 数据字典：按类型分组管理枚举项（不良类型 / 设备类型 / 维保类型），支持增删改与启停，存 localStorage（`smartpulse-dicts`）。
- 通知设置：事件 × 渠道的通知规则，控制开关、接收角色与消息模板，存 localStorage（`smartpulse-notices`）。
- 约定：后端统一响应格式为 `{ code, message, data }`，`code === 0` 表示成功。

## 六、仓库信息

- 远程仓库：https://github.com/songTTeng/SmartPulse.git
- 当前分支：`dev`
