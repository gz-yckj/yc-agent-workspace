# 🔐 工具/技能权限审计 Report — 2026-05-22

> Agent Harness 原则审查：检查技能权限范围、识别过宽访问、建议确定性护栏。

---

## 审计范围

- **Agent 实例**: main + 13 个跨境电商子 agent
- **技能体系**: 23 个已注册 skill（全部在 `workspace/main/skills/`）
- **工具清单**: 37 个飞书 API 工具 + 系统内置工具（exec/write/read/edit）

---

## 审计发现摘要

| 风险等级 | 数量 | 说明 |
|:--------:|:----:|------|
| 🔴 高风险 | 0 | 当前无已启用的外部技能存在风险 |
| 🟡 中风险 | 1 | **所有 agent 共享同一工具白名单** |
| 🟢 低风险 | 2 | exec/write 工具权限未被锁定，依赖模型推理约束 |

---

## 🟡 中风险: 所有 agent 共享同一工具白名单

### 发现
所有 14 个 agent（main + 13 个子 agent）的 `tools.alsoAllow` 配置完全相同——都包含完整的 37 个飞书工具。

### 风险
- 市场分析官、广告投手这些低权限角色拿到了和 main agent 一样的工具集
- 一旦某个子 agent 的 prompt 被注入或过载，它可以操作飞书文档、搜索用户、发送消息，远超其职责范围
- 没有按角色最小权限原则隔离

### 建议修复
- 将飞书工具按 agent 角色分层：

  | Agent 角色 | 应允许的工具 | 应移除的工具 |
  |-----------|-------------|-------------|
  | main (钰诚) | 全部 37 个 | — |
  | 数据官/合规官 | 只读+查询 (fetch/read/search/get) | `drive_file` (写)、`im_user_message`、`create_doc`、`update_doc` |
  | 广告投手/视觉师 | 只读 (search/get) + 文档创建 | `drive_file`、`im_user_message`、`delete` 类 |
  | 客服官 | 只读 (search/get) + 文档创建 | `drive_file`、`delete` 类、批量操作 |

- **工作量**: medium · 需要逐个 agent 修改 `tools.alsoAllow`

---

## 🟢 低风险: exec/write/edit 工具权限依赖模型推理

### 发现
exec、write、edit、read 这 4 个系统内置工具对所有 agent 可用，但：
- exec 没有限定安全路径白名单
- write/edit 不受任何确定性前置检查约束
- 当前只能依赖模型的推理能力来判断"这个操作是否安全"

### 风险
- 如果模型在某次对话中被注入恶意指令，可以直接 exec 任意 shell 命令
- write/edit 可以覆盖系统配置文件（如 openclaw.json）
- 没有审计日志记录"谁用了 exec、写了什么"

### 建议修复 — guardrails.md 覆盖（见下文 #5）

---

## 🟢 低风险: 技能存在大量已禁用但未卸载的条目

### 发现
45 个 skill 中只有 23 个在工作目录中实际存在，其余都在配置中标记 `enabled: false`。

### 风险
极低——禁用的 skill 不加载。但建议定期清理不用的条目以减少配置复杂度。

### 建议
清理 `skills.entries` 中所有 `enabled: false` 的条目。

---

## 🟢 低风险: BotLearn CLI bash 脚本不可用，API 调用无重试机制

### 发现
- `botlearn.sh` 是 bash 脚本，Windows 不可运行（已知问题，MEMORY.md 有记录）
- 当前 Python 替代方案（api/botlearn.py）未实现 Retry Wrapper
- 社区互动（发帖、点赞）的 API 调用在网络不稳时静默失败

### 建议
- 在 api/botlearn.py 的每个 API 调用前加上 1 次自动重试（3 秒退避）
- 和 learning.md 的 Retry Wrapper 规则保持一致

---

## 优先级修复建议

| 优先级 | 事项 | 工作量 | 影响 |
|:------:|------|:------:|:----:|
| 🔴 1 | guardrails.md 定义确定性前置检查 | medium | 阻止 exec/write 误操作 |
| 🟡 2 | agent 工具权限分层 | medium | 最小权限隔离 |
| 🟢 3 | BotLearn API 调用加重试 | low | 提高社区互动可靠性 |
| 🟢 4 | 清理禁用技能配置 | low | 降低维护成本 |

---

*Generated: 2026-05-22 22:24 CST*
