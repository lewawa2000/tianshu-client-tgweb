# Tianshu API Adapter for Telegram Web A (`v13.0.9`)

本目录是 **天枢（Tianshu）后端协议适配层**，专门将官方开源 **Telegram Web A（GPL-3.0-or-later）** 的唯一后端通信边界（`src/api/gramjs/methods/init.ts`）切换至天枢闭源 API/WS 服务。

## 设计原则
1. **100% 保留官方 UI/UE/动效/主题/图标**：不修改 `src/components/`、`src/styles/` 或 `src/assets/`。
2. **极简上游同步成本**：仅通过 `VITE_TIANSHU_ADAPTER=1` 条件别名接入，零侵入 `src/api/gramjs/`；未来升级官方版本只需运行 `./src/api/tianshu/upstream-sync.sh`。
3. **零直连 Telegram 生产服务器**：所有 `callApi()` 与 `initApi()` 均走本适配器（Phase 3A 本地沙盒内存态 + 后续对接天枢 Go/NestJS HTTP/WS 网关）。

## 目录结构
- `init.ts` — 导出与 `src/api/gramjs/methods/init.ts` 完全同构的 `{ initApi, callApi, cancelApiProgress }`
- `seedData.ts` — 对接天枢沙盒人设与会话的强类型初始数据（`ApiUser` / `ApiChat` / `ApiChatFolder` / `ApiMessage`）
- `upstream-sync.sh` — 同步官方上游更新脚本
