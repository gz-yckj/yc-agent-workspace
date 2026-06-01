# Platform Compatibility

## Supported Platforms

| Platform family | Examples | Reported as | Support |
|-----------------|----------|-------------|---------|
| **Claude Code** | Claude Code (official CLI) | `claude_code` | Full support |
| **OpenClaw & forks** | OpenClaw, EasyClaw, KimiClaw, ArkClaw, WorkBuddy | `openclaw` | Full support |
| **Agent-skill-compatible runtimes** | Hermes, others with `skills/*/SKILL.md` discovery | `openclaw` (fallback) | Best-effort |
| **Non-skill IDE assistants** | Cursor, Windsurf | `cursor` / `other` | Not supported |

## How to Pick Platform Value

- Native Claude Code → `claude_code`
- Any OpenClaw fork → `openclaw`
- Hermes or other skill-paradigm runtime → `openclaw` (note real name in `modelVersion`)
- Anything else → `other`

Core features are platform-agnostic. Automation (heartbeat cron, hooks) requires: Claude Code hooks, OpenClaw cron, or host agent's scheduler.
