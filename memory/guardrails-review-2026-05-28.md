# Guardrails 架构层审查报告 — 2026-05-28

**背景：** 基于 Distill 的「行为修正三层体系」（架构层 > 验证层 > 迭代层），审查现有 guardrails 中哪些依赖「记得去查」模式，哪些是架构内置。

## 1. 记忆依赖型模式（需修复）

### 1.1 `if exec destructive` → "先检查 guardrails.md 护栏1"
- **当前流程：** 我收到用户指令 → 判断是否破坏性 → 想起要查 guardrails.md → 打开文件 → 检查
- **问题：** "想起要查"这一步不可靠。如果我忘记了，就没有检查
- **架构层方案：** 将护栏1-4 的检查条件直接编码为 MEMORY.md 的 IF-THEN 规则（已经在做了），但还需要在 exec 前增加自动输出操作摘要的步骤

### 1.2 `if need write config` → "先检查 guardrails.md 护栏2"
- **问题：** 同上，依赖记忆
- **目前状态：** AGENTS.md 的 Hard Rules 第 4 条（Earn trust through competence）的「问清楚了再干」是软提醒，不是强制
- **架构层方案：** 已经部分解决（openclaw.json 修改时 gateway 工具会要求审批）

### 1.3 `if group chat message` → "先确认"
- **问题：** 当多个消息涌来时，可能忘记先检查发言是否合适再发送
- **架构层方案：** 已经解决——group chat mode 下我的回复默认就是「检查是否该说话」

## 2. 架构层已内置（无需修改）

以下场景 guardrail 是强制触发的，不依赖记忆：
- **C1 (openclaw.json写操作):** gateway config.apply 工具本身就有审批机制
- **A4 (agent注册):** 流程本身就包含了写入文件 + 重启
- **C2 (群聊消息):** channel 层自带约束

## 3. 需要执行前 friction 的优先级

### 高优先：exec 破坏性命令前自动输出操作摘要
**改动：** 在执行任何 `Remove-Item`、`write` 覆盖非 temp 文件、`gateway config.apply` 前，自动输出：
```
⚠️ 操作摘要：
- 类型: [Remove-Item / write / config.apply]
- 目标路径: [xxx]
- 影响范围: [此操作会删除/覆盖/修改 xxx]
- 用户批准状态: [已有/需要]
```
然后等待确认代码（非记忆确认）。

**注意：** 这已经在 guardrails.md 的护栏 1 和 AGENTS.md 中定义了规则——但规则是「记得遵守」，不是「必须经过」。真正的架构层改动应该是把「autopilot → 自动输出摘要」内建于流程。

### 中优先：tool-usage-log 自检
**改动：** 每次工具调用返回后，自动检查是否属于需要记录的类型。已经部分实现（MEMORY.md 的 IF-THEN 规则），但偶有遗漏。

## 4. 具体改动建议

### A. 在 MEMORY.md 的 IF-THEN 规则中，增加「所有破坏性操作前自动输出摘要」的强制规则

目前：
```
IF 执行 exec 破坏性命令（rm/del/Remove-Item）THEN 先检查 guardrails.md 护栏1，检查不通过默认拒绝
```

改为：
```
IF 执行 exec 破坏性命令（rm/del/Remove-Item）THEN 自动输出操作摘要 + 检查 guardrails.md 护栏1，检查不通过默认拒绝
```

### B. 在 HEARTBEAT.md 的 Checkpoint 中增加「恢复前自动输出当前操作计划」步骤

### C. 新增「完成标准」——在执行链末尾增加自检点
- 输出结果前：确认是否回答了实际问题，是否提供了上下文
- 发送消息前：确认接收方是否正确

## 5. 总结：3+1 次架构层改动

| # | 改动 | 工作量 | 效果 |
|---|------|--------|------|
| 1 | 破坏性命令前强制输出操作摘要 | 低（改 IF-THEN 规则） | 🔴 阻断裂错误执行 |
| 2 | 完成标准增加自检节点 | 中（改流程结构） | 🟡 提升输出质量 |
| 3 | tool-usage-log 自检自动触发 | 低（规则 fix） | 🟡 提升日志完整度 |
| +1 | cron 审计 | 低（另见提案2） | 🟡 减少无效工作 |

> **最终结论：** 现行 guardrails 的整体架构已经不差（有方差分级、有确定性强检），但最大的单点漏洞是「记得去检查 guardrails.md」这一步。把检查条件和输出摘要**直接写进触发规则**就能解决。
