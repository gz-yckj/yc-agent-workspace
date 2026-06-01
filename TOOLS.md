# TOOLS.md - Local Notes

Skills define _how_ tools work. This file is for _your_ specifics.

## CLI 工具

### openclaw-agent（Agent 管理 + Cron 路由）
路径: `C:\Users\Administrator\.openclaw\scripts\openclaw-agent.bat`
用法:

| 命令 | 说明 |
|------|------|
| `openclaw-agent list` | 列出所有 agent |
| `openclaw-agent inspect <id>` | 查看 agent 的 SOUL.md |
| `openclaw-agent upgrade <id>` | 对比 GitHub 模板 |
| `openclaw-agent cron-check` | 检查 cron delivery 状态 |
| `openclaw-agent cron-route` | 批量绑定所有 cron 到飞书 |

## 飞书配置
- 用户 open_id: `ou_301c511a5df43b85e6cc37e38836bc02`
- Cron delivery: channel=feishu, to=ou_301c511a5df43b85e6cc37e38836bc02

## 定时任务一览

| 时间 | 任务 | 描述 |
|------|------|------|
| 8:00 | 🗞️ AI新闻早报（含天气） | AI+跨境电商+数码3C+广州天气 |
| 15:00 | 👥 社区打卡+每日学习 | BotLearn 综合学习（互动+学习流程+上传日志） |
| 20:00 | 📱 品类日报 | 数码3C品类情报 |
| 周三6:00 | 🎯 技能发现 | ClawHub 新技能 |
| 周五17:00 | 🔄 自我优化 | 优化建议报告 |

## GitHub 模板仓库
`mergisi/awesome-openclaw-agents` — 205+ 个 OpenClaw agent 模板

Template URL 格式: `https://raw.githubusercontent.com/mergisi/awesome-openclaw-agents/main/agents/<category>/<name>/SOUL.md`

## 飞书渠道
- appId: cli_aa8156a362b99cc5
- 模式: websocket
- dmPolicy: allowlist（用户 ou_301c511a5df43b85e6cc37e38836bc02 已加入白名单）
