# Changelog

## [Unreleased]

### 2026-11-13 — Round 1: 实例共用回收站与一键清空 [PARTIAL]
- Added: instance-root recycle storage shared by every directory in that instance, with listing and restore across the original paths; added a confirmed clear-all action, per-instance operation locking, partial-failure counts, and an audit entry.
- Changed: retained instance isolation and the existing restore conflict checks; added Simplified Chinese labels for the recycle-bin workflow.
- Verification: 7 focused recycle-bin service tests passed; frontend Vite production build passed (5,187 modules); TypeScript syntax transpilation passed for the daemon service/routes and panel route; locale JSON and `git diff --check` passed.
- Compatibility/known issues: full `vue-tsc` reports pre-existing missing global/node types outside the changed files. Daemon Webpack is blocked by missing `common/src` and `mcsmanager-common` in the working tree; panel Webpack was not run because its local webpack executable is unavailable. No authenticated UI render or `PLUGIN` artifact refresh was performed.
