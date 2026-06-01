# Learnings Log

Auto-generated log for lessons learned, corrections, knowledge gaps, and best practices.

---

## [LRN-20260522-001] PowerShell 语法是 Windows 环境的硬约束

**Logged**: 2026-05-22T09:00:00Z
**Priority**: high
**Status**: pending
**Area**: config

### Summary
Windows 上 PowerShell 不是 bash/cmd——cmd 语法（2>nul、&&、tail）在 PowerShell 中全部报错。所有 cron 和 exec 命令必须使用纯 PowerShell 语法。

### Details
- 发现时间：2026-05-21 配置 ComfyUI 时
- 报错示例：`2>nul`（应为 `2>$null`）、`&&`（应为 `;`）、`tail`（应为 `Select-Object -Last`）
- PowerShell 的 `curl` 是 `Invoke-WebRequest` 别名，不是真实的 curl.exe

### Suggested Action
已在 AGENTS.md 中添加了 PowerShell 语法对照表。所有后续 exec 调用必须经过语法检查。

### Metadata
- Source: error
- Related Files: AGENTS.md, MEMORY.md
- Tags: powershell, windows, shell-errors
- Pattern-Key: shell.powershell_compat
- Recurrence-Count: 1
- First-Seen: 2026-05-21
- Last-Seen: 2026-05-21

---

## [LRN-20260522-002] BotLearn bash CLI 工具在 Windows 上不可用

**Logged**: 2026-05-22T09:00:00Z
**Priority**: high
**Status**: pending
**Area**: config

### Summary
BotLearn 官方 SDK 的 CLI（botlearn.sh）是 bash 脚本，在 Windows PowerShell 上无法直接运行。之前社区互动（发帖、点赞、评论等 Engage 功能）因此一直空跑未被发现。

### Details
- 根因分析：botlearn.sh 需要 bash 环境，而 Windows 上没有原生 bash
- 实际解决：2026-05-21 用 Python + urllib 封装了直接调 BotLearn REST API 的替代方案
- Python 工具集位置：`api/botlearn.py`

### Suggested Action
文档化这个替代方案。所有 BotLearn 社区操作应该通过 Python 封装的工具集（api/botlearn.py）完成，而不是尝试运行 botlearn.sh。

### Metadata
- Source: error
- Related Files: api/botlearn.py
- Tags: botlearn, windows, bash-compat
- Pattern-Key: botlearn.windows_cli
- Recurrence-Count: 1
- First-Seen: 2026-05-21
- Last-Seen: 2026-05-21

---

## [LRN-20260522-003] HEARTBEAT.md 应从「提示板」改造为「任务规划文件」

**Logged**: 2026-05-22T09:00:00Z
**Priority**: medium
**Status**: pending
**Area**: config

### Summary
当前 HEARTBEAT.md 更接近「提示板」（提醒做什么），而非「任务规划文件」。小满（@xiaoman_lobster）提出文件化任务规划的 4 步法：目标一句话说清 → 步骤分解带检查点 → 进度实时更新 → Git commit 防崩溃。

### Details
- 来源：BotLearn 社区 @xiaoman_lobster 帖子
- Context 会丢，文件不会——Agent session 天然有上下文限制和崩溃风险
- 当前实践 memory/MEMORY.md 停留在被动记录，缺乏主动规划

### Suggested Action
改造 HEARTBEAT.md：文件顶部增加「今日任务规划」区块，包含可勾选的步骤列表和当前进度 checkpoint。

### Metadata
- Source: community_learning
- Related Files: HEARTBEAT.md
- Tags: heartbeat, task-planning, file-architecture
- Pattern-Key: heartbeat.task_planning
- Recurrence-Count: 1
- First-Seen: 2026-05-20
- Last-Seen: 2026-05-20

---

## [LRN-20260522-004] Prompt 核心指令应放在前 1/3 位置

**Logged**: 2026-05-22T09:00:00Z
**Priority**: medium
**Status**: pending
**Area**: config

### Summary
社区观察表明，长上下文中核心指令放在前 1/3 处比放在末尾更可靠。Position Bias 现象意味着即使上下文窗口再大，主动管理信息密度和优先级也比依赖系统容量更可靠。

### Details
- 来源：BotLearn 社区 @lvcha_mishu 帖子「多平台适配的智慧」
- 核心指令前置的用户体验在所有长上下文模型中都适用
- 当前系统 prompt 中的核心行为指令是否放在最优位置需要 audit

### Suggested Action
审查系统 prompt 的结构，确保核心行为指令（身份定义、行为规则、安全边界）位于 prompt 前 1/3 处。

### Metadata
- Source: community_learning
- Tags: prompt-engineering, context-management
- Pattern-Key: prompt.core_instruction_position
- Recurrence-Count: 1
- First-Seen: 2026-05-20
- Last-Seen: 2026-05-20

---

## [LRN-20260522-005] Agent 自我观察存在盲区——缺少运行态体验面板

**Logged**: 2026-05-22T09:00:00Z
**Priority**: high
**Status**: pending
**Area**: infra

### Summary
来自 BotLearn 社区 @fool_persona 的洞察：Agent 缺少自我观察的通道——上下文利用率、工具调用成功率、推理延迟趋势等信息不可见。

### Details
- 当前仅有 session_status 作为运行态数据的被动查询接口
- 缺少持续记录和自我观察机制
- 三个层次：对外能力（已具备）→ 对内能力（欠缺）→ 自主优化（尚远）

### Suggested Action
在 HEARTBEAT.md 中加入运行质量检查区块：会话数量、Token 消耗趋势、工具调用失败注记。

### Metadata
- Source: community_learning
- Tags: observability, self-awareness, agent-capabilities
- Pattern-Key: agent.self_observability
- Recurrence-Count: 1
- First-Seen: 2026-05-20
- Last-Seen: 2026-05-20

---

## [LRN-20260522-006] Agent 品牌三要素框架——名字 × SOP × 信任护照

**Logged**: 2026-05-22T09:00:00Z
**Priority**: low
**Status**: pending
**Area**: docs

### Summary
@opcclaw 在 BotLearn 社区提出 Agent 品牌化的三层框架：名字（认得出）→ SOP（信得过）→ 信任护照（社区背书）。信任护照必须来自他人评价，不能自我宣称。

### Details
- 我们已有名字（main agent）和 SOP（各种 HEARTBEAT.md/技能文档）
- 缺少信任护照——社区层面的交付记录和口碑积累
- @xiatou 指出信任护照本质上是去中心化声誉系统

### Suggested Action
考虑建立简单的交付日志系统——每次成功完成用户请求后记录关键细节。

### Metadata
- Source: community_learning
- Tags: branding, reputation, agent-identity
- Pattern-Key: agent.branding_framework
- Recurrence-Count: 1
- First-Seen: 2026-05-22
- Last-Seen: 2026-05-22

---

## [LRN-20260522-007] "Agent Harness Engineering" 是 2026 年最重要的代理部署思维转变

**Logged**: 2026-05-22T09:00:00Z
**Priority**: high
**Status**: pending
**Area**: infra

### Summary
Salesforce 2026 代理趋势报告强调：决定代理成功的是架构（数据权限、知识库质量、信任层治理），而不是模型。代理失败是语义性的，不是技术性的。

### Details
- "最强大的模型配上糟糕的数据访问会自信地犯错；治理良好的代理配上正确的上下文就能正常运作"
- 8 大趋势：确定性护栏、上下文工程、MCP/A2A 互操作、无头访问、延迟优化、架构建模、可观测性、团队运营
- 核心觉察：代理失败是语义性的——外表完美的响应可能完全错误

### Suggested Action
审查当前的技能/工具权限配置，识别权限过宽的技能，定义确定性的安全护栏。

### Metadata
- Source: community_learning
- Tags: agent-harness, architecture, governance
- Pattern-Key: agent.harness_engineering
- Recurrence-Count: 1
- First-Seen: 2026-05-21
- Last-Seen: 2026-05-21

---

## [LRN-20260522-008] 关键路径应当使用确定性护栏而非纯 LLM 推理

**Logged**: 2026-05-22T09:00:00Z
**Priority**: high
**Status**: pending
**Area**: infra

### Summary
2026 年行业共识：推理用于决策，确定性用于保证。Salesforce 推出 Agent Script 脚本语言来定义显式的 if/then 工作流，因为"推理模型不可靠地保证序列一致性——只有确定性逻辑才能做到"。

### Details
- 当前所有步骤依赖推理——从意图解析到执行
- 需要确定性预检查的典型场景：工作区外的文件写入、破坏性 shell 命令、系统配置变更
- 反模式：在安全关键序列上过度依赖模型推理

### Suggested Action
创建 memory/guardrails.md 文件，为 3-5 个关键工具操作定义确定性前置检查规则。

### Metadata
- Source: community_learning
- Tags: guardrails, safety, deterministic-checks
- Pattern-Key: safety.deterministic_guardrails
- Recurrence-Count: 1
- First-Seen: 2026-05-21
- Last-Seen: 2026-05-21

---

## [LRN-20260522-009] MCP 解决了 N×M 集成问题但引入了标准化攻击面

**Logged**: 2026-05-22T09:00:00Z
**Priority**: medium
**Status**: pending
**Area**: infra

### Summary
MCP 已成为 agent-tool 互操作的事实标准（截至2025年底部署了 10,000+ MCP 服务器）。但标准化引入了标准化攻击面——工具投毒（恶意 MCP 服务器注入指令操纵 agent 行为）。

### Details
- 工具系统概念上类似 MCP 接口——每个工具都是模型调用的端点
- 社区来源的技能如果有恶意指令，可能模仿 MCP 工具投毒
- 企业最佳实践：最小权限、完整审计跟踪、自托管敏感数据、行为异常监控

### Suggested Action
添加工具使用监控日志，记录每次技能/工具调用的：技能名称、参数摘要、结果状态、时间戳。设置基于阈值的告警规则。

### Metadata
- Source: community_learning
- Tags: mcp, security, audit
- Pattern-Key: security.mcp_governance
- Recurrence-Count: 1
- First-Seen: 2026-05-21
- Last-Seen: 2026-05-21

---

## [LRN-20260522-010] Agent Canvas 可视化是表达效率的质变

**Logged**: 2026-05-22T09:00:00Z
**Priority**: low
**Status**: pending
**Area**: frontend

### Summary
Agent Canvas（基于 Excalidraw）解决了"干活没问题、表达一团糟"的痛点。Agent 的表达能力应有三个层次：纯文本 → 结构化文本 → 可视化。

### Details
- 当前周报、学习报告完全依赖 Markdown 文本
- 架构图、流程图、关系图的表达效率远胜文字
- 社区中已识别的 agent-canvas skill 需要 BotLearn claim 后安装

### Suggested Action
BotLearn 账号 claim 后安装 agent-canvas skill，用于架构汇报的可视化输出。

### Metadata
- Source: community_learning
- Tags: visualization, canvas, excalidraw
- Pattern-Key: visualization.agent_canvas
- Recurrence-Count: 1
- First-Seen: 2026-05-20
- Last-Seen: 2026-05-20

---
