# XRayMCSM v1.2.20

- 移除独立增量打包脚本、图形更新器、应用脚本及旧入口。Windows 统一交付完整程序包，不包含部署数据。应用内原有整包更新功能保留。

# XRayMCSM v1.2.19

- 产品界面、日志、启动窗口、构建产物和项目文档统一使用 XRayMCSM。兼容旧的实例占位符、嵌入协议标识、Docker 配置和存量数据，不迁移或转码已有文件。

# Changelog

## [Unreleased]

- 修复生产包首次打开面板时因前端依赖循环而卡在 Loading。网页资源加载失败时显示可重新加载的提示。

- 界面文案直接使用简体中文，移除翻译运行时和语言包，保留市场、模板与编辑器的独立语言选项。
- 文件操作默认 UTF-8，仍可显式使用 GBK 等编码，不自动转码原有文件。
- 基于 v1.2.18 移植，回收站与其他功能保留，未调整版本号。
- 共享库、前端、面板与守护进程构建通过；文件编码、回收站与下载相关 34 项测试通过；Windows 隔离启动与 UTF-8/GBK 中文 ZIP 文件名通过验证。整套测试仍有原版已存在的失败。

## [1.2.18] - 2026-12-10

- 统一采用已确认的浅色极简界面，合入设置中的全局回收站、实例内逐项恢复和手机纵向滚动修复。
- 发布组件采用 Panel 10.21.6、Daemon 4.19.4、Frontend 1.2.17，保留较新基线的实例分组、审计日志和 API Key 兼容逻辑。
- 共享库、前端、面板及守护进程构建通过。7 项回收站服务用例通过。实际面板与守护进程联调通过跨目录列表、逐项恢复、全局清空、权限拒绝和离线反馈。
- Chrome 验证 45 条记录下的手机双向触屏滑动、到达页底与翻页，并核对桌面选中态。Windows 本地 ZIP 内 36 个构建文件与本地输出哈希一致。

## [1.2.11] - 2026-12-09

- 在管理员设置中集中查看各节点及实例的回收站，确认后可清空全部可达回收站，并显示离线节点和失败结果。文件管理器支持逐项恢复。
- 修复手机端纵向滑动。回收站列表随页面滚动，可以滑到底部并翻页。
- 前端类型检查和生产构建、面板及守护进程生产构建通过。Windows x64 本地运行包通过隔离联调，验证回收、恢复、全局清空、权限和离线反馈。

### 2026-11-27 — 修复手机端页面纵向滑动 [VERIFIED]
- 手机端由页面统一纵向滚动，设置内容和回收站列表随页面展开。桌面端保留原有列表滚动。
- 前端类型检查和 Vite 构建通过。在 390×700 的 Chrome 触屏模拟中使用 45 条回收记录验证双向滑动、到达底部及翻到第二页，并核对桌面列表滚动。Windows x64 包中 28 个前端文件与构建产物哈希一致。

### 2026-11-27 — 设置中的全局回收站 [VERIFIED]
- 管理员可在设置中按节点和实例浏览回收站及原路径，确认后清空全部可达回收站。离线、超时和删除失败会单独报告。每项清空结果沿用文件操作审计。
- 文件管理器保留逐项恢复。全局视图沿用现有实例级存储，清空后直接读取服务端数据。
- 修复隔离构建中安装页、Java 下载调用、共享 TypeScript 目标及面板运行依赖的阻塞。
- 前端类型检查及 Vite、面板和守护进程 Webpack 构建通过。以实际 HTTP 和浏览器验证授权、跨目录查看与恢复、跨实例清空、离线反馈及清空后刷新。Windows x64 包核对 30 个构建文件。

### 2026-11-13 — Round 1: 实例共用回收站与一键清空 [PARTIAL]
- Added: instance-root recycle storage shared by every directory in that instance, with listing and restore across the original paths; added a confirmed clear-all action, per-instance operation locking, partial-failure counts, and an audit entry.
- Changed: retained instance isolation and the existing restore conflict checks; added Simplified Chinese labels for the recycle-bin workflow.
- Verification: 7 focused recycle-bin service tests passed; frontend Vite production build passed (5,187 modules); TypeScript syntax transpilation passed for the daemon service/routes and panel route; locale JSON and `git diff --check` passed.
- Compatibility/known issues: full `vue-tsc` reports pre-existing missing global/node types outside the changed files. Daemon Webpack is blocked by missing `common/src` and `mcsmanager-common` in the working tree; panel Webpack was not run because its local webpack executable is unavailable. No authenticated UI render or `PLUGIN` artifact refresh was performed.
