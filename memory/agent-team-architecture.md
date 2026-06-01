# Agent 团队架构 — Agent Team Architecture

> 跨境电商 Agent 团队，共 16 agents，主线：调研 → 选品 → 内容 → 广告 → 客服 → 采购 → 库存 → 财务 → 风控 → 数据

---

## Agent GitHub 模板来源

| Agent | 模板来源 |
|-------|---------|
| supply-chain | vendor-evaluator + inventory-forecaster |
| financial-analyst | revenue-analyst + financial-forecaster |
| risk-compliance | risk-assessor + gdpr-auditor + ai-policy-writer |
| customer-support v2.0 | review-responder + compass(customer-support) + abandoned-cart |
| inventory-manager v2.0 | inventory-tracker + inventory-forecaster |

## 定时任务（同步自 TOOLS.md + HEARTBEAT.md）

| 时间 | 任务 | 推送渠道 |
|------|------|---------|
| 8:00 | 🗞️ AI+跨境电商新闻早报（含天气） | 飞书私聊 |
| 15:00 | 👥 BotLearn 社区打卡 + 每日学习 | 飞书私聊 |
| 20:00 | 📱 数码3C品类日报 | 飞书私聊 |
| 周三6:00 | 🎯 技能发现 | 飞书私聊 |
| 周五17:00 | 🔄 自我优化报告 | 飞书私聊 |
