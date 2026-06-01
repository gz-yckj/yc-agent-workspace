# 🛡️ 确定性安全护栏 — guardrails.md

> **原则:** "reasoning for decisions, determinism for guarantees"
> **关键序列不依赖模型推理**——以下每条规则在执行前强制检查，检查失败默认拒绝。

---

## 护栏 1: exec 破坏性命令前置检查

| 项目 | 内容 |
|------|------|
| **触发条件** | exec 命令包含 `rm`、`del`、`Remove-Item`、`Remove-Item -Recurse`、`Format-*`、`Clear-*` |
| **确定性检查** | 命令路径是否在 workspace 内？是否指向 `.git`、`node_modules`、`openclaw.json`？ |
| **检查失败操作** | ❌ 默认拒绝。除非用户先在本地确认2次 |
| **例外** | `Remove-Item` 删除 temp 目录下文件（`/tmp/` 或 `C:\Users\Administrator\AppData\Local\Temp\`） |

**检查流程:**
```
if command_matches(destructive_patterns):
    if target_path is not in workspace and target_path is not in temp_dir:
        BLOCK — "试图修改 workspace 外的文件，需要人工确认"
    if target_path.contains(".git") or target_path.contains("openclaw.json"):
        BLOCK — "配置文件变更需要人工确认"
    if no explicit user approval in conversation history:
        BLOCK — "未检测到用户许可"
```

---

## 护栏 2: write 覆盖配置文件

| 项目 | 内容 |
|------|------|
| **触发条件** | write/edit 目标路径为 `openclaw.json`、`config.yaml`、`.env`、`*.pem`、`*.key` |
| **确定性检查** | 当前会话是否有用户显式确认"可以修改配置" |
| **检查失败操作** | ❌ 默认拒绝。不覆盖系统配置文件 |

**例外:** 用户明确说"更新配置/修改技能/变更设置"时允许。

---

## 护栏 3: 外部消息发送

| 项目 | 内容 |
|------|------|
| **触发条件** | `message` (action=send)、`feishu_im_user_message`、`feishu_doc_comments` 的非只读操作 |
| **确定性检查** | 消息内容是否包含实际发送文本（非测试/空消息）？接收方是否明确指定？ |
| **检查失败操作** | ❌ 默认拒绝。不在未经确认的情况下发送到群聊或外部联系人 |

**例外:** 通过 cron deliver 推送的报告、给用户自己的飞书私聊（target = 用户本人 open_id）。群聊发言需额外确认。

---

## 护栏 4: 飞书文档/数据写入

| 项目 | 内容 |
|------|------|
| **触发条件** | `feishu_update_doc`、`feishu_drive_file` (action=delete/move/copy/upload)、`feishu_sheet` (action=write/batch_write) |
| **确定性检查** | 目标文档 token 是否属于用户空间？操作是否有用户授权上下文？ |
| **检查失败操作** | ❌ 默认拒绝。写入非 workspace 管理的文档需用户确认 |
| **低方差例外** | ⚪ 工作空间内的文档写入自动放行（含直接在对话中新建和更新文档） |

---

## 护栏 6: exec/shell 低风险命令自动放行

| 项目 | 内容 |
|------|------|
| **触发条件** | exec 命令不匹配护栏1的破坏性模式，且不涉及 npm/pip/系统级安装 |
| **确定性检查** | 命令路径是否在 workspace/temp 内？是否匹配破坏性模式？ |
| **检查失败操作** | 所有匹配项通过后自动执行。涉及安装依赖或修改系统路径时拦截 |

---

## 护栏 A: Variance-Based Escalation 规则

### 原则
> 低方差事件 → 自动执行 + 事后通知；高方差事件 → 保持门控

### 自动执行（低方差 — 直接执行 + 摘要通知）

| # | 场景 | 行为 | 通知方式 |
|---|------|------|---------|
| A1 | skill 安装 + 启用 | 安装后自动 `gateway restart` | 重启后推送「√ skill XXX 已就绪」 |
| A2 | MEMORY.md/AGENTS.md/SOUL.md 非规则变更 | 自动写入 | 回复中附带变更摘要 |
| A3 | cron 创建/修改/删除 | 自动创建/更新 | 推送「📅 cron XXX 已设定」 |
| A4 | agent 注册 + SOUL.md 创建 | 自动写入所有文件 + 验证 | 推送「👤 agent XXX 已配置，7天窗口可调整」 |
| A5 | 图片/视频/TTS 生成 | 自动生成 | 直接交付（MEDIA/audio） |
| A6 | eval 评测启动 + submit | 自动运行全流程 | 推送结果 |
| A7 | 跨 agent 批量改造 | 一次性规划 → 自动执行 | 推送变更摘要 |
| A8 | sessions_spawn / subagents kill | 自动执行 | 写入 tool-usage-log |
| A9 | 工作空间内飞书文档写入 | 自动放行 | 正常回复中说明 |

### 门控执行（中方差 — 保持审批但简化）

| # | 场景 | 行为 | 审批格式 |
|---|------|------|---------|
| B1 | BotLearn 公开发帖/评论 | 保持门控 | 只展示「摘要：xxxx」，不贴全文 |
| B2 | 安装 npm/pip 系统级依赖 | 保持门控 | 只展示「将安装：pkg@version」 |
| B3 | 飞书文档写入（对外文档） | 保持门控 | 只展示「结构预览：标题+3个要点」 |

### 硬门控（高方差 — 严格审批）

| # | 场景 | 行为 |
|---|------|------|
| C1 | openclaw.json 改写 | ❌ 需要显式确认 |
| C2 | 群聊/非本人外部消息发送 | ❌ 需要显式确认 |
| C3 | 配置文件覆盖（.env/.pem/.key） | ❌ 需要显式确认 |

---

## 护栏应用优先级（更新版）

```
🔴 护栏1（exec破坏性命令）— 最高优先级，误操作破坏性最大
🔴 护栏C1-C3（硬门控）— 影响系统稳定性/安全性
🟡 护栏B1-B3（中方差门控）— 影响公开形象/系统依赖
⚪ 护栏A1-A9（自动执行）— 低风险，事后通知即可
🟢 护栏5（session管理）— 最低风险，完全自动化
```

---

> *最后更新: 2026-05-26 22:30 CST | 新增 variance-based escalation 规则*

## 护栏 5: 会话/session 管理

| 项目 | 内容 |
|------|------|
| **触发条件** | `sessions_send`、`sessions_spawn`、`subagents` (kill) |
| **确定性检查** | session key 是否为空？是否在 kill 其他正在运行的任务？ |
| **检查失败操作** | ✅ 自动执行。所有 session 操作日志写入 tool-usage-log |

---

## 护栏应用优先级

```
🔴 护栏1（exec破坏性命令）— 最高优先级，误操作破坏性最大
🔴 护栏2（配置覆盖）— 次高，影响系统稳定性
🟡 护栏3+4（外部写入）— 影响数据完整性
🟢 护栏5（session管理）— 影响运维稳定性
```

---

## 执行说明

这些护栏是**确定性检查**，不是 LLM 推理——它们通过硬编码的模式匹配和规则判断。在每次触发对应工具时：

1. 匹配触发条件
2. 执行确定性检查（模式匹配、路径判断、会话上下文扫描）
3. 检查失败 → 默认拒绝 + 告知原因
4. 检查通过 → 允许执行

> *最后更新: 2026-05-22 22:24 CST*
