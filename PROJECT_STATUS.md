# SmartPulse（智造脉搏）项目进度与交接

> 这份文档用于在另一台电脑上快速接手本项目。代码以 Git 仓库为准，本文件记录进度、约定和续接步骤。

## 一、项目概况

- 类型：Vue 3 + TypeScript + Vite 智能制造后台 / 数字孪生大屏
- 唯一代码目录：`E:\project\SmartPulse.git`（dev 分支）
- 远程仓库：`https://github.com/songTTeng/SmartPulse.git`（origin，dev 分支）
- 旧目录 `C:\Users\zzry021\WorkBuddy\2026-11-20-15-06-00` 只是历史副本，不再改代码
- 实测版本：Vue 3.5.45、vue-router 4.6.5、Vite 6.4.6、TS 5.7.3、Three 0.170.0、ECharts 5.6.0、Arco 2.59.0、Sass 1.108.2、axios 1.22.0、Node v22.23.4，开发端口 5177

常用命令（注意必须带 `--prefix`，否则会跑在错误的目录）：
```bash
npm --prefix "E:/project/SmartPulse.git" run dev      # 启动开发服务
npm --prefix "E:/project/SmartPulse.git" run build    # 类型检查 + 生产构建
git -C "E:/project/SmartPulse.git" status --short     # 查看改动
```

## 二、编码约定（开发规范）

- 逻辑清晰简洁，一个函数只做一件事；不过度兼容，只处理已知数据形态。
- 注释解释“为什么”而不是“做什么”；删除 TODO 和占位文字。
- 页面放 `src/views/<业务域>/`，用 `PageContainer` 包裹，样式用 CSS 变量。
- 所有数据走 `@/api`，页面不直接依赖 request 或 mock 实现。
- 路由由 `src/config/menu.ts` 生成，特殊页面在 `router/index.ts` 的 `SPECIAL_VIEWS` 注册。
- 验证只做构建 + DOM / 逻辑检查，**不生成截图**；临时调试浏览器放系统临时目录并删除。
- 深浅主题覆盖统一放 `src/styles/main.scss`，不要写在组件 scoped 样式里。

## 三、已完成功能

1. **登录页**：科技风数字工厂登录、测试账号一键填充（密码 `590541`）。
2. **首页**：3D 立体柱图 / 环图、实时数据动态刷新（可见性节流）。
3. **数据驾驶舱**：顶栏图标进入全屏，Esc / 按钮退出返回来源页，背景锁定深色不受全局配色影响。
4. **全局背景配置**：浅色默认背景 `#e9eef5`，localStorage 持久化，普通页面四周留白。
5. **多级菜单**：配置驱动、可配置展开收起，深浅背景自适应。
6. **产线总览**：KPI、产线卡、趋势、负荷、事件流、漏斗，数据全部走 API。
7. **工单管理**：查询 + 列表分页；导出当前结果、下载模板、上传导入（带进度）。
8. **请求层与 Mock**：axios 实例、token 注入、401 跳转；`.env` 的 `VITE_USE_MOCK` 切换 mock / 真实接口；文件请求独立通道（Blob 下载、FormData 上传、Content-Disposition 文件名解析）。
9. **菜单管理**：查询、配置（启用 / 排序）、编辑、**新增菜单**、分组展开收起、**编辑弹窗改上级目录实现移动**（跨分组 / 移到顶级，防成环校验）。配置写入 localStorage，刷新后左侧菜单与路由联动。
10. **用户管理 + 角色权限**：4 个角色、4 个用户；角色勾选菜单权限 → 用户绑定角色 → 当前用户决定可见菜单与可达路由；顶栏可快速切换用户避免锁死。
11. **计划看板**：四状态看板（待排产 / 已排产 / 生产中 / 已完成）、组合查询、导出 CSV、计划详情；卡片一键派发会带 `planId` 跳转到任务派发页。
12. **任务派发**：新建 / 编辑派发、待接单 → 执行中 → 已完成状态流转（可撤销 / 恢复）、组合查询与导出、人员负载统计与点击筛选、逾期高亮；任务数据存 localStorage，撤销后计划可重新派发。
13. **设备台账**：查询、新增、编辑、启停 / 故障状态变更、导出；台账存 `smartpulse-devices`。
14. **运行监控**：设备状态取台账，负载 / 温度 / 振动每次请求生成快照；车间平均负载图、实时告警，告警设备可带 `deviceId` 跳到维保工单页。
15. **维保工单**：开单、编辑、受理 → 完成 → 关闭 / 重开，完成写入实际日期；组合查询、详情、导出；存 `smartpulse-maintenance`。
16. **能耗总览**：近 14 天 KPI、实际 / 基准趋势、能源类型占比、车间排名与能耗告警。
17. **能耗分析**：日期区间 / 车间 / 能源类型筛选，趋势对比、车间对比、类型占比、异常读数，明细导出。
18. **服务端同步**：`E:/project/SmartPulse-Server` 已新增 Device / MaintenanceOrder / EnergyReading 三张表与 14 个接口（设备 5、维保 4、能耗 2、导出 3），mock 与真实接口路径一致。
19. **质检记录**：来料 / 首件 / 巡检 / 终检记录的新增、编辑、判定流转、查询、导出；详情可跳追溯。存 `smartpulse-quality-checks`。
20. **质量追溯**：按批次聚合工序链与检验记录，不良工序后节点标记待处理；支持批次下拉、从质检记录带 `batch` 跳转。
21. **角色权限**：独立页面管理角色增删改 + 菜单树授权；内置角色不可改权限 / 不可删，仍被用户引用的角色拒绝删除。
22. **参数配置**：生产 / 质量 / 设备 / 系统四组参数，表格内直接改值（文本 / 数值 / 布尔），按 key upsert，存 `smartpulse-params`。
23. **数据字典**：按类型分组管理枚举项，增删改 + 启停，存 `smartpulse-dicts`。
24. **通知设置**：事件 × 渠道的通知规则，开关 / 接收角色 / 消息模板，存 `smartpulse-notices`。
25. **服务端二次同步**：新增 QualityCheck / SysParam / DictItem / NoticeSetting 四张表与迁移 `20261212070447_add_quality_config`，seed 补 36 条质检 + 10 参数 + 10 字典 + 5 通知；新增接口 18 个（质检 5 + 追溯已在内、参数 3、字典 4、通知 4、角色 CRUD 3、导出 1），mock 与真实接口路径一致。

## 四、目录结构（src）

```
src/
├── api/            # 请求层：index.ts 出口、request.ts 实例、types.ts 类型、mock/
├── components/     # PageContainer、MenuTree 等
├── config/         # menu.ts 菜单配置、permission.ts 角色权限
├── composables/    # 背景主题、驾驶舱返回等
├── layouts/        # MainLayout.vue
├── router/         # 路由与守卫
├── styles/         # main.scss 全局样式与主题覆盖
└── views/
    ├── login/  home/  cockpit/  production/  system/  common/
```

## 五、关键机制（接手必读）

- **菜单配置链路**：`menu.ts` 的 `getBaseMenuConfig()` 把静态配置和新增项拉平后按 parentKey 重建树，并应用 `smartpulse-menu-parents` 的移动记录；`getEffectiveMenuConfig()` 再应用标题/排序/启用覆盖和角色权限。左侧菜单与路由都读它，保存后刷新生效。
- **localStorage 键**：
  - `smartpulse-menu-overrides`：标题 / 排序 / 启用
  - `smartpulse-custom-menus`：新增菜单
  - `smartpulse-menu-parents`：菜单移动（key → parentKey）
  - `smartpulse-roles` / `smartpulse-users` / 当前用户键：角色权限
  - `smartpulse-dispatch-tasks`：任务派发列表（新建 / 编辑 / 状态流转后持久化）
  - `smartpulse-devices`：设备台账（新增 / 编辑 / 状态变更后持久化）
  - `smartpulse-maintenance`：维保工单（开单 / 编辑 / 状态流转后持久化）
  - `smartpulse-quality-checks`：质检记录（新增 / 编辑 / 判定后持久化）
  - `smartpulse-params` / `smartpulse-dicts` / `smartpulse-notices`：参数 / 字典 / 通知配置
  - `app-bg-color-v2`：背景色
- **恢复默认**：菜单管理的“恢复默认配置”会清掉上述三项菜单配置；权限恢复在用户管理页。
- **已知陷阱**：
  - Arco Tree 的数据属性名是 `data`，不是 `treeData`；异步数据要等就绪后再创建组件才能默认展开。
  - Arco `Message.clear(id)` 不接受 id，要保存 handle 后 `close()`。
  - scoped 样式里 `:global(html.theme-light)` 嵌套会编译成 `html{display:none}` 导致白屏，主题覆盖放 `main.scss`。
  - 构建命令必须带 `--prefix`，否则跑在旧目录，错误难排查。

## 六、当前状态与续接步骤

- 当前 dev 分支工作区有未提交改动（菜单移动、角色权限、文件接口等），**尚未 commit / push**。
- 换电脑续接：
  1. `git clone -b dev https://github.com/songTTeng/SmartPulse.git`
  2. `npm install`
  3. 让 WorkBuddy 先读这份文档，再按需求继续开发。
  4. 开发规范 skill 不会跨设备同步，但本文件已包含核心约定，足以接手。

## 七、登录说明

- 开发服务启动后访问 `http://127.0.0.1:5177`。
- 默认账号密码统一为 `590541`。
