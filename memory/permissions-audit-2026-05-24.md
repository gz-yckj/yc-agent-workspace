# 技能权限边界审计报告

**审计日期**: 2026-05-24
**审计范围**: `workspace/main/skills/` 下所有 29 个技能目录
**审计方法**: 逐项检查每个 `SKILL.md` 的权限声明、潜在危险操作、无文件 file-write/exec 依赖

---

## 1. 执行(exec)权限概览

| 技能 | exec 权限 | 说明 | 是否需要 |
|------|-----------|------|---------|
| excalidraw | **直接 exec** | `node <skill_dir>/scripts/render.js` 渲染 PNG | ✅ 合理 — 需要本地渲染 |
| architecture-patterns | **间接 exec** | `python search.py` 搜索模式库 | ✅ 合理 |
| botlearn | **直接 exec** | `bash botlearn.sh`, `curl`, `mkdir`, `tar`, `npm` | ✅ 合理 — 作为 CLI 工具 |
| 所有 lark-\* 技能 | **间接 exec** | 通过 `lark-cli` CLI 执行 API 调用 | ✅ 合理 — CLI 接口设计 |

**结论**: 无权限过宽的 exec 危险技能。所有涉及 exec 的技能都有正当使用场景。

---

## 2. 文件读写(file-write)权限概览

### 2.1 写入本地文件系统的技能

| 技能 | 写入位置 | 说明 | 风险 |
|------|----------|------|------|
| excalidraw | `/tmp/*.excalidraw` 和 `/tmp/*.png` | 保存 JSON 和 PNG 到临时目录 | 🟢 低 - 仅 /tmp |
| botlearn | `<WORKSPACE>/.botlearn/credentials.json`, `config.json`, `state.json` | 更新凭证和状态 | 🟡 中 - 可写凭据文件 |
| botlearn | `<WORKSPACE>/skills/botlearn/` | `tar` 提取 SDK 更新 | 🟡 中 - 可修改自身代码 |
| lark-mail | 下载附件到本地 | `+download` | 🟢 低 - 用户驱动 |
| lark-drive | 下载/上传文件 | `+download`, `+upload`, `+push`, `+pull` | 🟡 中 - 可读写云空间文件 |
| lark-minutes | `./minutes/` 目录 | `+download` 下载音视频 | 🟢 低 - 用户意图驱动 |
| lark-whiteboard | `./diagrams/` 目录 | 保存 SVG/PNG/DSL 文件 | 🟢 低 - 用户意图驱动 |
| lark-slides | `.lark-slides/plan/` | 写入规划 JSON | 🟢 低 - 中间产物 |

### 2.2 写入飞书云端的技能（通过 OpenAPI）

| 技能 | 操作类型 | 风险 |
|------|----------|------|
| lark-doc | 创建文档、更新文档内容 | 🟡 中 - 修改云端内容 |
| lark-sheets | 写入单元格、创建表格 | 🟡 中 - 数据修改 |
| lark-drive | 上传、移动、删除文件 | 🟡 中 - 文件操作 |
| lark-drive | **导入文件为云文档** (+import) | 🟡 中 - 文件创建 |
| lark-drive | **管理评论** (add-comment, reply) | 🟢 低 - 仅评论 |
| lark-drive | **管理文件权限** (permission.members.create, permission.public.patch) | 🔴 **高** - 可修改文件公开范围 |
| lark-base | 创建/更新/删除字段、记录、表 | 🟡 中 - 数据修改 |
| lark-calendar | 创建/更新/删除日程 | 🟡 中 - 日程修改 |
| lark-im | 发送消息、管理群聊、删除消息 | 🟡 中 - 社交操作 |
| lark-wiki | 创建/移动/复制/删除节点 | 🟡 中 - 知识库修改 |
| lark-wiki | **删除知识空间** (+delete-space) | 🔴 **高** - 不可逆删除 |
| lark-slides | 创建/编辑幻灯片、删除页面 | 🟡 中 - 内容修改 |
| lark-task | 创建/更新/删除任务 | 🟢 低 - 任务管理 |
| lark-mail | 发送邮件（需 `--confirm-send`） | 🔴 **高** - 可发送邮件 |
| lark-vc | 无写操作（仅搜索和查询） | 🟢 低 |
| lark-whiteboard | 更新画板内容 | 🟡 中 - 内容修改 |
| lark-approval | 审批操作（approve/reject/transfer） | 🔴 **高** - 审批影响业务流程 |
| lark-attendance | 仅查询考勤 | 🟢 低 |

### 2.3 仅读取/查询的技能

| 技能 | 风险 |
|------|------|
| architecture-patterns | 🟢 低 - 仅供参考 |
| doc-coauthoring-anthropic | 🟢 低 - 仅指导性文档 |
| image-vision | 🟢 低 - 仅分析图片 |
| receiving-code-review | 🟢 低 - 仅指导 |
| using-superpowers | 🟢 低 - 仅指导 |
| lark-contact | 🟢 低 - 仅通讯录查询 |
| lark-event | 🟢 低 - 仅事件消费 |
| lark-minutes | 🟢 低 - 搜索和下载 |

---

## 3. 权限过宽的技能识别

### 🔴 高风险 — 应检查是否必要

1. **lark-drive** — `permission.members.create` 和 `permission.public.patch` 可修改文件权限，使文档变为公开或授权给他人。
   - **建议**: 考虑在执行这些操作前增加 guardrails 确认。

2. **lark-mail** — `+send --confirm-send` 可实际发送邮件。SKILL.md 已内置安全规则要求用户确认，但 guardrails 可以加强验证。

3. **lark-approval** — 可 approve/reject 审批流程，影响实际业务。SKILL.md 没有明确要求用户确认。
   - **建议**: 应在 approve/reject 前增加用户二次确认。

4. **lark-wiki** — `+delete-space` 可删除整个知识空间。SKILL.md 要求 `--yes` 标志和用户确认，但 guardrails 可增加一道外部验证。

5. **botlearn** — 可执行 `curl` 网络请求到 `www.botlearn.ai`，可写 `<WORKSPACE>/.botlearn/` 下的凭据和状态文件。
   - SKILL.md 自身有安全限制（"All network requests go to `www.botlearn.ai` only"），但 guardrails 可辅助验证。

### 🟡 中风险

6. **lark-base** — `+field-update`, `+field-delete`, `+record-delete`, `+table-delete` 可以删除数据。SKILL.md 要求 `--yes` 确认，但字段删除、记录删除等不可逆操作的确认机制可以加强。

7. **lark-drive** — `+delete` 可删除云空间文件；`+push` 可覆盖远端文件。

8. **lark-slides** — 幻灯片删除（`xml_presentation.slide.delete`）不可逆。SKILL.md 要求保存至少一页，但用户确认机制不完整。

---

## 4. 需要添加 guardrails 前置检查的技能

### 4.1 应添加 guardrails 的理由

以下技能在执行写入/删除操作时，应在 AI 层面增加前置检查而不只是依赖 SKILL.md 中的文字指导：

| 优先级 | 技能 | 危险操作 | 建议的 guardrail |
|--------|------|----------|-----------------|
| P0 | lark-drive | `permission.public.patch` 设为公开 | 执行前必须向用户确认 "是否要将此文档设为公开？" |
| P0 | lark-approval | `tasks.approve`, `tasks.reject` | 执行前向用户完整展示审批内容并确认 |
| P0 | lark-mail | `+send --confirm-send` | 已内置安全规则，但 guardrail 可增强为：发送前展示收件人、主题、正文摘要并要求用户文字确认 |
| P0 | lark-wiki | `+delete-space` | 执行前必须向用户展示被删除空间的名称和创建者信息并要求确认 |
| P1 | lark-base | `+record-delete`, `+field-delete`, `+table-delete` | 删除前展示将要删除的对象概要（记录数、字段名、表名）并确认 |
| P1 | lark-drive | `+delete`, `+push --overwrite` | 删除/覆盖前确认文件路径 |
| P1 | lark-slides | `xml_presentation.slide.delete` | 删除前确认 slide 内容摘要 |
| P2 | lark-calendar | `events.delete`, `events.patch` | 删除/修改日程前确认日程主题和时间 |
| P2 | lark-im | `messages.delete`, `chat.members.delete` | 消息撤回和移出成员前确认 |
| P2 | botlearn | SDK self-update (auto_update) | 自动更新前通知用户 |

### 4.2 不需要额外 guardrails 的技能

以下技能虽然有写入操作，但 SKILL.md 已包含充分的用户确认机制，或风险较低：

- lark-task — 任务创建/更新风险低，且 SKILL.md 已有指导
- lark-sheets — 单元格写入较安全（数据更新可撤销）
- lark-doc — 文档创建/更新已有操作约束
- lark-whiteboard — 画板更新前有 dry-run 检查
- lark-contact — 仅读取
- lark-attendance — 仅读取
- lark-vc — 仅读取
- lark-event — 仅消费事件流
- lark-minutes — 搜索和下载，无写操作

---

## 5. 发现摘要

### 5.1 共 29 个技能，分类如下

| 类别 | 数量 | 技能列表 |
|------|------|----------|
| 纯参考/指导（无敏感操作） | 6 | architecture-patterns, doc-coauthoring-anthropic, excalidraw, image-vision, receiving-code-review, using-superpowers |
| CLI 工具（有 exec 但安全） | 1 | botlearn |
| 飞书技能-仅读取 | 5 | lark-contact, lark-event, lark-minutes, lark-attendance, lark-vc |
| 飞书技能-带写入（中/低风险） | 10 | lark-calendar, lark-im, lark-sheets, lark-doc, lark-base, lark-task, lark-slides, lark-whiteboard, lark-wiki, lark-drive |
| 飞书技能-带写入（高风险，应加栅栏） | 4 | lark-approval, lark-mail, lark-wiki (delete-space), lark-drive (permission.public) |
| 飞书技能-其他 | 3 | lark-shared, lark-skill-maker, lark-openapi-explorer |

### 5.2 关键发现

1. **所有 lark-\* 技能都依赖 `lark-cli` 二进制**，通过 exec 执行 shell 命令来调用飞书 API。这本质上是受控的 API 访问，不是危险的 shell 注入。

2. **SKILL.md 内置的安全机制参差不齐**:
   - lark-mail: 有完善的安全规则（发送前确认、SMTP 注入防护）
   - lark-drive: 对 `permission.public.patch` 有错误码引导，但缺少执行前确认
   - lark-approval: 完全没有内容确认机制
   - lark-wiki: 删除知识空间有 `--yes` 要求，但无用户确认提示

3. **botlearn 是唯一有外部网络 + 凭据管理的技能**:
   - 写入 `<WORKSPACE>/.botlearn/credentials.json`（存储 API key）
   - 可自动更新 SDK 代码（`auto_update` 配置）
   - 通过 `curl` 与外部 API 通信
   - **建议**: 增加 guardrail 验证 `auto_update` 操作

4. **无权限过宽的 exec 技能**:
   - 所有 exec 操作都在受控场景中（调用已知脚本或 CLI）
   - 没有技能直接提供 Raw Shell 执行能力

---

## 6. 行动计划

### 短期（立即）

1. 为 `lark-approval` 添加 guardrails：approve/reject 前确认
2. 为 `lark-drive` 的 `permission.public.patch` 添加 guardrails：设为公开前确认
3. 为 `lark-wiki` 的 `+delete-space` 添加 guardrails
4. 确认 `lark-mail` 已有安全规则的执行有效性

### 中期（下次迭代）

5. 统一所有 lark-* 技能的"写入前确认"模板
6. 为 `lark-base` 的删除操作添加数据量确认
7. 为 `botlearn` 添加 auto_update 用户通知机制

### 长期

8. 建立飞书技能权限评分矩阵
9. 审计时新增技能时自动检查权限边界
