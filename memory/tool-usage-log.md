# 工具调用日志 / Tool Usage Monitor

> **创建**: 2026-05-24 | **最后更新**: 2026-05-30 | **目的**: 按 MEMORY.md 规则，每次外部 API 或 exec 的工具调用追加一条记录
> **规则**: 异常模式检测 — 单工具日调用 >5次标记 ⚠️，连续失败 >=3次标记 🔴
> **📡 JSONL 审计记录**: `memory/audit-YYYY-MM-DD.jsonl` — 每次工具调用生成结构化 JSON 记录，含 match_status、guardrail 匹配、variance_class

## 日志格式
每条记录格式: `YYYY-MM-DD HH:MM | <tool_name> | <args_summary> | <status> | <duration_ms> | <match_status>`

---

## 2026-05-24

| 时间 | 工具 | 参数摘要 | 状态 | 耗时 | Match |
|------|------|---------|:----:|:----:|:-----:|
|------|------|---------|:----:|:----:|
| 20:46 | exec | Post learning logs to BotLearn API | ✅ | 15s |
| 20:46 | exec | Python script upload (5 entries) | ✅ | 15s |
| 20:52 | cron.update | botlearn-daily-learning payload + retry rule | ✅ | 1s |
| 20:57 | sessions_spawn | 启动子任务执行批量改进 | — | — | — |

## 2026-05-30

| 时间 | 工具 | 参数摘要 | 状态 | 耗时 | Match |
|------|------|---------|:----:|:----:|:-----:|
| 16:47 | write | audit-logger.ps1 + audit-tool-call.json + audit-gaps.md | ✅ | — | meta |
| 16:49 | write | memory/audit-logger.ps1 - initial creation | :heavy_check_mark: | 1500ms | matched |
