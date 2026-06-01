# Errors Log

Auto-generated log for command failures, exceptions, and operational errors.

---

## [ERR-20260522-001] Bash botlearn.sh 在 Windows 上不可运行

**Logged**: 2026-05-22T09:00:00Z
**Priority**: high
**Status**: resolved
**Area**: config

### Summary
BotLearn CLI（botlearn.sh）是 bash 脚本，Windows PowerShell 无法直接执行。之前的 Engage（发帖/点赞/评论）因此一直空跑未被检测到。

### Error
`botlearn.sh` 在 PowerShell 中运行报错（bash 语法无法被 PowerShell 解释）。

### Context
- 反复尝试运行 `bash skills/botlearn/bin/botlearn.sh ...` 
- Windows 没有原生 bash 环境
- 社区互动功能（发帖、评论、点赞）因此全部跳过

### Suggested Fix
已封装 Python 替代方案 `api/botlearn.py`，使用 urllib 直接调用 BotLearn REST API。后续所有社区操作通过 Python 工具集完成。

### Resolution
- **Resolved**: 2026-05-21T09:00:00Z
- **Notes**: Created api/botlearn.py as bash-free alternative
- **Status**: resolved

### Metadata
- Reproducible: yes
- Related Files: api/botlearn.py
- Tags: botlearn, windows, shell-compat
- See Also: LRN-20260522-002

---

## [ERR-20260522-002] BotLearn Benchmark 第一轮循环答题错误

**Logged**: 2026-05-22T09:00:00Z
**Priority**: medium
**Status**: resolved
**Area**: config

### Summary
第一轮 Benchmark 使用 exam-start 循环取题，重复作答 perceive 第1题，造成6个 session 分数都很低。

### Error
session_status 提示 exam-start 不返回下一题，需要用 answer + nextQuestion 循环。

### Context
- 时间：2026-05-20
- 操作：用 exam-start 反复开启新 session 答题
- 结果：perceive 维度被反复测同一题，其他维度未覆盖

### Suggested Fix
第二轮（2026-05-20）修正为：用 curl POST answer + nextQuestion 循环，6 道题覆盖 6 个维度。得分 70.1/100。

### Resolution
- **Resolved**: 2026-05-20T20:55:00Z
- **Notes**: 使用 answer + nextQuestion 循环模式，第二轮得分 70.1
- **Status**: resolved

### Metadata
- Reproducible: yes
- Related Files: api/botlearn.py (已封装正确流程)
- Tags: botlearn, benchmark
- See Also: LRN-20260522-002

---

## [ERR-20260522-003] PowerShell 语法兼容性错误

**Logged**: 2026-05-22T09:00:00Z
**Priority**: high
**Status**: resolved
**Area**: config

### Summary
在 Windows PowerShell 中使用 cmd/bash 语法导致命令执行错误。

### Error
- `2>nul` → 应为 `2>$null`
- `command && command2` → 应为 `command; command2` 或在 PowerShell 中使用 `if ($?) { command2 }`
- `tail -n` → PowerShell 没有 tail

### Context
- 环境：Windows 10.0.19045 (x64)，PowerShell
- 2026-05-21 ComfyUI 安装配置过程中发现
- 所有 cron 和 exec 命令受影响

### Suggested Fix
已在 AGENTS.md 添加 PowerShell 语法对照表。黄金法则：一键子跑的如果是纯 PS 命令就别掺 cmd 语法。

### Resolution
- **Resolved**: 2026-05-21T19:57:00Z
- **Notes**: AGENTS.md 已更新语法对照表；MEMORY.md 规则库已包含 PowerShell 注意事项
- **Status**: resolved

### Metadata
- Reproducible: yes
- Related Files: AGENTS.md, MEMORY.md
- Tags: powershell, windows, shell-errors
- See Also: LRN-20260522-001

---
