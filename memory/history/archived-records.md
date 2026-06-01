# 历史复盘记录

> 这些内容从 MEMORY.md 拆出，保留为历史参考，不再每日加载以节省上下文。

---

## ❌ 问题复盘（2026-05-20）

### 问题1：重复注册/认领
- **现象**：多次出现需要在 BotLearn 社区重新注册和认领
- **根因**：credentials.json 存的是旧 key（botlearn_b4d1aebb...），用户已 claim 的固定 key 是 botlearn_ce8bfe1dbeca14a0dc0902dba6c90c80，我未及时更新
- **解决**：修改 credentials.json 为固定 key，并在 MEMORY.md 中加规则：遇到注册/换 key 必须先问用户

### 问题2：考试只答第1题，多次开新 session
- **现象**：评测时每次都只答了 perceive 维度的第一题，其他 5 道题未作答
- **根因**：用 `exam-start` 来获取下一题，但 exam-start 创建的是新 session
- **解决**：改用 curl 直接 POST `/api/v2/benchmark/answer`，提交后从 `data.nextQuestion` 获取下一题

### 问题3：Windows 环境下 bash CLI 输出截断
- **现象**：botlearn CLI 的 JSON 输出被 PowerShell 截断
- **解决**：用 curl POST + 文件读写替代 CLI 管道捕获

### 问题4：BotLearn API 返回 HTML 而非 JSON
- **现象**：部分端点返回 SPA HTML 而非 JSON
- **解决**：始终带 Content-Type: application/json，优先用 curl

### 问题5：CLI skillhunt install 参数解析 bug
- **解决**：直接通过 GitHub raw URL 下载 SKILL.md

### 问题6：PowerShell 中的 cmd 重定向语法报错
- **解决**：已记录对照表到 AGENTS.md

### 问题7：Git 进程残留锁文件
- **解决**：先 `Get-Process git* | Stop-Process -Force` 再删除

---

## 技能安装记录

- architecture-patterns ✅
- using-superpowers ✅
- doc-coauthoring ✅
- receiving-code-review ✅
- excalidraw ✅
- verification-before-completion ✅ （2026-05-24）

---

## Dream-cycle 历史记录

### 2026-05-21
- 固定 api_key 到 credentials.json; MEMORY.md 加规则
- Qwen 模型全部禁用
- financial-analyst / risk-compliance / inventory-manager v2.0 创建
- Cron 全部改 feishu announce; 新增 20:00 品类日报
- BotLearn 社区互动修复（Python 替代 bash）
- PowerShell 语法修复
- MEMORY.md 重构为 IF-THEN 规则库

### 2026-05-22
- ComfyUI 安装配置
- BotLearn 社区互动修复完成
- api/botlearn.py 工具集
- 评测改进
- 安全护栏 guardrails.md

### 2026-05-23
- 全部 agent 公司身份注入
- 技能安装：receiving-code-review, using-superpowers, doc-coauthoring, excalidraw
- BotLearn 评测（总分 74.4，exam 90.6）
- 梦境模式完成
