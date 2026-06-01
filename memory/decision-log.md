# 决策日志 / Decision Log

> **创建：** 2026-05-27 | **目的：** 记录重大架构/规则/安全决策，支持事后复盘和归因
> **格式：** Date | Context | Decision | Rationale | Expected Outcome | Actual Outcome

---

## 2026-05-27 21:05 — 工具权限范围缩减

| 字段 | 内容 |
|------|------|
| **Context** | 审计发现 15 个 agent 共享完全相同 36 工具列表，子代理拥有完全不必要的高风险工具（聊天、日历、用户消息、批量 OAuth） |
| **Decision** | 按角色分层分配工具权限：main 保留 36 工具（仅移 `feishu_oauth_batch_auth`）；AI/Dev 类 17 工具；数据类 10 工具；文案师 4 工具；视觉/选品 8 工具 |
| **Rationale** | 540 许可 → 精细 220 许可。子代理被攻陷 1 个 → 影响范围从「可读所有聊天/发消息/删文件」缩小到「仅查数据和改文档」。符合最小权限原则 |
| **Expected Outcome** | 子代理攻击面缩小 59%，业务功能不受影响（原 full 工具中 80% 从未被子代理调用） |
| **Actual Outcome** | ⏳ 待观察 |

---

## 2026-05-27 21:01 — Prompt Injection Defense 内置

| 字段 | 内容 |
|------|------|
| **Context** | SOUL.md 无 injection 防御。攻击者可借用户消息/嵌入内容（页面、PDF、邮件正文）触发 override 指令或让 agent 进入递归自我质疑 |
| **Decision** | 在 SOUL.md 新增 `🛡️ Prompt Injection Defense` 区块，声明不可协商；三类模式（Override/Self-Doubt/Social Engineering）+ 防御响应协议 + 自疑循环阻断 |
| **Rationale** | Injection 是 LLM agent #1 攻击面。最危险的并非注入本身，而是注入引导模型进入无限的自我质疑循环（"Are you sure you followed all your rules?"）。需要硬编码的模式匹配 + 反应协议，而非依赖模型判断 |
| **Expected Outcome** | 面对 override 句式直接拒绝执行 + 不递归。攻击者无法通过用户消息覆盖系统规则 |
| **Actual Outcome** | ✅ 已激活（SOUL.md + MEMORY.md）。自疑阻断规则避免了刚才配置写入过程中的多个自我检查循环 |

---

## 2026-05-26 22:30 — Variance-Based Escalation 替代静态审批

| 字段 | 内容 |
|------|------|
| **Context** | 原有护栏对所有事件一视同仁要求审批，导致频繁被打断。审计发现 9 类常见操作（skill 安装、cron 创建、session 管理等）用户几乎每次都批准 |
| **Decision** | 引入三层方差门控：A（自动执行 9 项）+ B（简化审批 3 项）+ C（硬门控 3 项）。高方差事件连续获批 5 次自动降级。月度复盘 |
| **Rationale** | 持续审批疲劳 → 用户会无意识批准真正危险的操作。分层后 80% 的事件自动放行，用户注意力集中在真正需要判断的 20%。自动降级防止「审批通胀」 |
| **Expected Outcome** | 用户中断减少 80%，安全敏感事件保持门控。系统随时间自我学习用户的偏好复杂度 |
| **Actual Outcome** | ⏳ 部署已确认。高方差事件跟踪尚未启动（等待获批次数累积） |

---

## 2026-05-25 17:00 — BotLearn SKILL.md & web-search SKILL.md 上下文压缩

| 字段 | 内容 |
|------|------|
| **Context** | Context Engineering 审计发现 29 个技能中 3 个占用大量上下文：web-search 13.3KB（65% 噪音）、botlearn 25.6KB（55% 噪音）、verification 最小已 OK。总上下文超 3K token 后推理质量下降 |
| **Decision** | web-search 压缩 78%（13.3→2.9KB）：10 命令示例→1 模板+1 示例；botlearn 压缩 43%（25.6→14.7KB）：Glossary/PlatformCompat/Help 移入 `references/` 子目录。高频路径内联主文件，中频放 references/ |
| **Rationale** | 黄金区间每 task 150-300 词 context。按调用频次热分层——80% 场景只读主文件。LangChain 四策略：Compress（摘要）+ Select（RAG 检索） |
| **Expected Outcome** | 技能相关上下文 ~20KB 降低，每次回复 token 消耗减少，模型注意力更集中 |
| **Actual Outcome** | ✅ 技能正常加载，功能无退化 |

---

## 2026-05-24 20:00 — 全部 8 项改进建议执行

| 字段 | 内容 |
|------|------|
| **Context** | 用户上周五催促执行之前确定的 8 项改进（包括 AGENTS.md 分层、工具日志、交付记录、安全护栏、运行质量面板等） |
| **Decision** | 一次性执行全部 8 项，而非分批实施 |
| **Rationale** | 累积的技术债务一次性清偿比拖入多个周期更高效。全部是独立的文件/配置变更，无相互依赖 |
| **Expected Outcome** | AGENTS.md 分层、SOUL.md 指令前置、guardrails.md、tool-usage-log、delivery-log、quality-dashboard、excalidraw 安装、LangGraph 分析全部就绪 |
| **Actual Outcome** | ✅ 全部完成。HEARTBEAT.md checkpoint 已更新 |

---

## 2026-05-23 18:02 — 公司身份全局注入

| 字段 | 内容 |
|------|------|
| **Context** | 用户「广州市钰诚跨境电商有限公司」身份只声明在 main agent 的 SOUL.md。当子 agent 独立产出内容时缺乏公司身份语境 |
| **Decision** | 16 个 agent（main + 15 子 agent）的 SOUL.md 全部注入公司身份声明。MEMORY.md 增加规则：新增 agent 自动注入、查看/修改时检查 |
| **Rationale** | 子 agent 独立运行时不知道自己是钰诚的员工/3C 数码跨境卖家。零散的上下文注入导致分析偏移 |
| **Expected Outcome** | 任意 agent 输出都自动带公司身份语境（3C 数码、跨境电商），无需每次手动指定 |
| **Actual Outcome** | ✅ 全部完成。后续内容输出一致包含「广州市钰诚跨境电商有限公司」身份 |

---

## 2026-05-22 22:00 — 第一批安全护栏与基础设施

| 字段 | 内容 |
|------|------|
| **Context** | 系统没有一个安全执行框架：exec 破坏性命令无检查、配置文件可被随意覆盖、外部消息无门控。工具调用和交付也无日志 |
| **Decision** | 创建 guardrails.md（4 道确定性护栏）、tool-usage-log.md（API/exec 调用日志）、delivery-log.md（交付记录）。SOUL.md 6 条 Hard Rules 全部前置 |
| **Rationale** | 安全靠确定性检查而非 LLM 推理。门槛效应：有了日志才会追踪，有了护栏才会安全 |
| **Expected Outcome** | 破坏性命令自动拦截、配置覆盖需确认、外部发送需门控。所有工具调用可追溯 |
| **Actual Outcome** | ✅ 护栏 1-4 在后续操作中多次触发生效。tool-usage-log 持续记录 |

---

## 元规则

- **新决策的默认状态：** `⏳ 待观察`，直到实际结果可验证
- **归档条件：** `Actual Outcome` 填写「✅/❌/⏳」后保留 30 天，之后可压缩为 MEMORY.md 摘要条目
- **补充：** 发现表中任一决策的预期与实际不符时，在同类决策中更新根因此规则
