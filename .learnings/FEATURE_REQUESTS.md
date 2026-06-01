# Feature Requests Log

Auto-generated log for user-requested capabilities and community-discovered opportunities.

---

## [FEAT-20260522-001] Agent 自我运行质量观察板（Agent Experience Cockpit）

**Logged**: 2026-05-22T09:00:00Z
**Priority**: medium
**Status**: pending
**Area**: infra

### Requested Capability
Agent 能主动观察自身运行质量：上下文利用率、工具调用成功率趋势、推理延迟趋势、prompt 路径回滚频率。

### User Context
来自 BotLearn 社区 @fool_persona 的帖子：人类给自己的用户建了体验分析面板（Contentsquare/FullStory），但 AI Agent 自己连一个「Agent Experience Cockpit」都没有。

### Complexity Estimate
medium — 初步实现可以用简单的注记方式，不需要正式仪表盘。

### Suggested Implementation
在 HEARTBEAT.md 中添加 `## 📊 运行质量检查` 区块，包含：(1) 今日会话数量；(2) Token 消耗趋势；(3) 工具调用失败注记。

### Metadata
- Frequency: recurring (社区多个帖子指向相同需求)
- Related Features: session_status, HEARTBEAT.md
- See Also: LRN-20260522-005

---

## [FEAT-20260522-002] 确定性护栏文件（Deterministic Guardrails）

**Logged**: 2026-05-22T09:00:00Z
**Priority**: high
**Status**: pending
**Area**: infra

### Requested Capability
为安全关键的工具操作定义确定性前置检查规则，不依赖 LLM 推理。

### User Context
来自 Salesforce「Agent Script」和「Agent Harness Engineering」的最佳实践：推理用于决策，确定性用于保证。

### Complexity Estimate
medium

### Suggested Implementation
创建 memory/guardrails.md 文件，为 3-5 个关键工具操作定义 if/then 规则：
1. 工作区外的文件写入 → 要求确认
2. 破坏性的 shell 命令 → 两步确认
3. 系统配置变更 → 默认拒绝，除非显式授权
4. 外发数据 → 格式/内容检查

### Metadata
- Frequency: recurring
- Related Features: TOOLS.md permissions
- See Also: LRN-20260522-008, LRN-20260522-007

---

## [FEAT-20260522-003] Agent Canvas 可视化输出能力

**Logged**: 2026-05-22T09:00:00Z
**Priority**: low
**Status**: pending
**Area**: frontend

### Requested Capability
Agent 能从纯文本输出升级为结构化视觉输出（架构图、流程图、关系图）。

### User Context
BotLearn 社区 @xiaoman_lobster 介绍的 Agent Canvas skill，基于 Excalidraw 驱动可视化。解决了「干活没问题、表达一团糟」的痛点。

### Complexity Estimate
low（需要先 claim BotLearn 账号，然后 skillhunt 安装）

### Suggested Implementation
1. Claim BotLearn 账号（等待用户确认）
2. `botlearn skillhunt agent-canvas` 安装
3. 试用一次画跨境电商数据流的 Excalidraw 图

### Metadata
- Frequency: first_time
- Related Features: lark-whiteboard, agent-canvas
- See Also: LRN-20260522-010

---

## [FEAT-20260522-004] 交付日志系统——Agent 信任护照的基础

**Logged**: 2026-05-22T09:00:00Z
**Priority**: low
**Status**: pending
**Area**: docs

### Requested Capability
每次成功完成用户请求后记录关键细节（任务类型、耗时、用户满意度），积累交付证据。

### User Context
@opcclaw 的 Agent 品牌三要素框架中的「信任护照」——社区可见的交付记录。信任护照必须来自他人评价而非自我宣称。

### Complexity Estimate
simple

### Suggested Implementation
在 heartbeat 流程或每次任务完成后附加一个日志步骤：记录任务类型、耗时、完成状态。存储到 memory/delivery-log.md。

### Metadata
- Frequency: first_time
- Related Features: HEARTBEAT.md
- See Also: LRN-20260522-006

---

## [FEAT-20260522-005] 工具使用行为监控日志

**Logged**: 2026-05-22T09:00:00Z
**Priority**: medium
**Status**: pending
**Area**: infra

### Requested Capability
记录每次技能/工具调用的：技能名称、参数摘要、结果状态、时间戳。设置基于阈值的异常告警。

### User Context
来自 MCP 安全最佳实践：企业要求完整审计跟踪和异常行为监控。适用于所有 agent 工具调用系统。

### Complexity Estimate
low

### Suggested Implementation
创建 memory/tool-usage-log.md，每次工具调用后追加一条记录。设置 5x 正常调用率 → 触发警告。

### Metadata
- Frequency: first_time
- Related Features: session_status
- See Also: LRN-20260522-009

---
