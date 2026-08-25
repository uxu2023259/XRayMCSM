# Errors

Command failures and integration errors.

---

## [ERR-20260605-001] node_npm_path_unavailable

**Logged**: 2026-06-05T00:00:00+08:00
**Priority**: medium
**Status**: pending
**Area**: infra

### Summary
系统 PATH 中的 node/npm 不可用于源码构建验证。

### Error
```text
node.exe from WindowsApps returned access denied; npm was not recognized.
```

### Context
- Attempted `node -v; npm -v` from the MCSManager source directory.
- This blocks direct npm install/build validation unless another Node/npm runtime is located.

### Suggested Fix
Install Node.js and ensure `node`/`npm` are available on PATH, or configure a workspace runtime for Codex.

### Metadata
- Reproducible: yes
- Related Files: package.json

---
## [ERR-20260605-002] apply_patch_language_context_mismatch

**Logged**: 2026-06-05T00:00:00+08:00
**Priority**: low
**Status**: resolved
**Area**: config

### Summary
语言文件补丁因英文原文上下文不匹配而失败。

### Error
```text
apply_patch verification failed: Failed to find expected lines in languages/en_US.json
```

### Context
- Attempted to insert `TXT_CODE_file_router.move` using an expected adjacent translation string.
- The actual translation text differs from the assumed context.

### Suggested Fix
Search exact i18n keys with `C:\ripgrep\rg.exe` before patching language JSON files.

### Metadata
- Reproducible: yes
- Related Files: languages/en_US.json, languages/zh_CN.json, languages/zh_TW.json

### Resolution
- **Resolved**: 2026-06-05T00:00:00+08:00
- **Notes**: Re-read exact key context and apply a narrower patch.

---
## [ERR-20260605-003] node_repl_redeclared_const

**Logged**: 2026-06-05T00:00:00+08:00
**Priority**: low
**Status**: resolved
**Area**: tests

### Summary
浏览器验证脚本在持久 Node 环境中重复声明 `const title` 导致执行失败。

### Error
```text
Identifier 'title' has already been declared
```

### Context
- Node REPL bindings persist across calls.
- Re-running snippets with the same top-level `const` name fails.

### Suggested Fix
Use block scope for temporary variables or `var` names when running repeated Node REPL snippets.

### Metadata
- Reproducible: yes
- Related Files: none

### Resolution
- **Resolved**: 2026-06-05T00:00:00+08:00
- **Notes**: Re-run browser verification inside a block scope.

---

## [ERR-20260606-001] ripgrep 查询正则转义错误

**时间**: 2026-06-06T00:00:00+08:00
**级别**: low
**摘要**: 合并搜索多个 Vue 关键字时，PowerShell 字符串中的正则引号转义不正确，导致 ripgrep 报出 unclosed group。
**处理**: 改为分步简单搜索，避免复杂正则影响后续实现。


## [ERR-20260606-002] 页面级样式补丁上下文不匹配

**时间**: 2026-06-06T00:00:00+08:00
**级别**: low
**摘要**: 对多个 Vue 文件一次性 apply_patch 时，AccessSettings.vue 的 .search-input 样式上下文与预期不一致，补丁被拒绝。
**处理**: 改为先读取真实片段，再分文件应用小补丁，避免误改业务代码。


## [ERR-20260606-003] 多文件样式补丁块不完整

**时间**: 2026-06-06T00:00:00+08:00
**级别**: low
**摘要**: 一次性修改多个样式文件时，IconBtn.vue 的 apply_patch hunk 尾部没有完整变更内容，导致补丁整体被拒绝。
**处理**: 改为逐文件小补丁，避免大补丁语法错误影响实际改动。


## [ERR-20260606-004] 默认 node.exe 被 WindowsApps 拒绝访问

**时间**: 2026-06-06T00:00:00+08:00
**级别**: low
**摘要**: 更新语言文件时直接调用 node，系统解析到 Codex WindowsApps 内的 node.exe 并被拒绝访问。
**处理**: 后续命令显式把 C:\Users\hyx\AppData\Local\Temp\codex-node-toolchain\node-v24.16.0-win-x64 加入 PATH。

## [ERR-20260726-001] update_plan 脚本变量错误

**时间**: 2026-07-26
**级别**: low
**摘要**: 调用任务清单工具后引用了未定义的脚本变量，导致工具包装脚本返回错误。
**处理**: 重新执行任务清单更新并确认状态已写入。

## [ERR-20260726-002] ripgrep 正则查询转义错误

**时间**: 2026-07-26
**级别**: low
**摘要**: PowerShell 中组合多个带括号的搜索词时，字符串转义使 ripgrep 收到不完整正则，查询未执行。
**处理**: 后续改用单个固定词搜索，或将正则以经过验证的 PowerShell 单引号形式传入。

## [ERR-20260726-003] pnpm 自动安装脚本审批失败

**时间**: 2026-07-26
**级别**: low
**摘要**: 使用捆绑 pnpm 执行构建时触发自动安装，因依赖构建脚本未获审批而退出。
**处理**: 改用捆绑 node.exe 直接调用仓库本地 Webpack、Vite 和 Vue TSC，构建已成功。

## [ERR-20260726-004] 交付目录递归清理被安全策略拦截

**时间**: 2026-07-26
**级别**: low
**摘要**: 交付同步命令中的递归强制删除被本机策略拒绝。
**处理**: 改为只覆盖构建引用的程序和静态文件，不删除交付目录内容。

## [ERR-20260726-005] 压缩包校验对象释放方法错误

**时间**: 2026-07-26
**级别**: low
**摘要**: 校验脚本将 ZipArchiveEntry 集合误当作可释放对象，导致校验末尾报告方法不存在。
**处理**: 移除错误的 Dispose 调用后重新校验。

## [ERR-20260726-006] 可选保护状态对象重复属性

**时间**: 2026-07-26
**级别**: low
**摘要**: 将进程保护状态改为可选时，默认对象和更新对象重复声明 `updatedAt`，触发 TypeScript TS1117。
**处理**: 先构造默认状态并通过独立合并对象写入更新时间。

## [ERR-20260726-007] 压缩包校验 Where-Object 简写条件错误

**时间**: 2026-07-26
**级别**: low
**摘要**: PowerShell `Where-Object` 简写在同一命令中使用两个 `-eq` 条件时被解析为重复参数。
**处理**: 改用脚本块显式引用当前对象属性。

## [ERR-20260726-008] 本机 PowerShell 未配置 Node.js 命令

**时间**: 2026-07-26
**级别**: low
**摘要**: 直接调用 `node -e` 时，PowerShell 无法找到 Node.js 命令。
**处理**: 后续 Node 工具使用 Codex 提供的绝对路径 `C:\Users\hyx\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe`。

## [ERR-20260726-009] 前端构建命令使用了错误的依赖目录

**时间**: 2026-07-26
**级别**: low
**摘要**: 从 `frontend` 目录执行构建时误引用仓库根目录的 `node_modules`，导致找不到 `vue-tsc`。
**处理**: 使用 `frontend/node_modules` 中的本地构建工具重新执行，类型检查和构建均通过。

## [ERR-20260726-010] PowerShell LiteralPath 不展开通配符

**时间**: 2026-07-26
**级别**: low
**摘要**: 使用 `Copy-Item -LiteralPath` 复制 `assets\*` 时通配符被当作字面路径。
**处理**: 改用 `Get-ChildItem` 枚举源目录后逐项复制，静态产物已完整同步。

