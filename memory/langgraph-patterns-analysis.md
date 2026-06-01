# LangGraph 调试模式适配性分析

> 研究目的：评估 LangGraph 的 checkpointing + time-travel debugging 模式是否能适配到当前非 LangGraph 的 OpenClaw agent 运行时环境。

---

## 一、LangGraph 的核心模式

### Checkpointing

LangGraph 在每次 node 执行后自动保存完整状态快照。每个 checkpoint 包含：

- **状态快照**：所有 reducer 状态字段的当前值
- **下一步**：下一个要执行的 node 列表（`next`）
- **parent_checkpoint_id**：父级 checkpoint 引用（形成链）
- **config**：包含 `thread_id` + `checkpoint_id`，用于恢复

### Time-Travel 的两种操作

| 操作 | 描述 | 实现方式 |
|:----:|------|---------|
| **Replay** | 从历史 checkpoint 重新执行 | 用 checkpoint 的 config 调用 `invoke()`，该 checkpoint 之前的 node 不重跑（结果已存），之后的 node 重新执行 |
| **Fork** | 从历史 checkpoint 分支，修改状态后探索替代路径 | `updateState(checkpoint_config, { topic: "新值" })` 创建新 checkpoint 作为分支，然后 `invoke(null, forkConfig)` 继续执行 |

### 关键机制

1. **每步一个 checkpoint** — 每个 node 执行前后（before/after）都保存
2. **`getStateHistory()`** — 遍历所有 checkpoint 找到目标
3. **`updateState()`** + **reducers** — 修改状态时通过 reducer 函数处理冲突
4. **subgraph 隔离** — 子图可以有自己的 checkpointer，实现细粒度 checkpoint

---

## 二、OpenClaw 运行时的对应关系

| OpenClaw 概念 | LangGraph 对应 | 分析 |
|:-------------:|:--------------:|:----:|
| Agent session | Thread | ✅ 类似 — 每 session 有唯一标识 |
| 工具调用 step | Node execution | ❌ 无自动 checkpoint — 每步不落盘 |
| 上下文窗口 | State | ⚠️ 不同 — LangGraph 显式 state，OpenClaw 隐式上下文 |
| HEARTBEAT.md Checkpoint | 手动 checkpoint | ⚠️ 已有部分实现（📍 Checkpoint 段落），但不是自动的 |
| tool-usage-log.md | 执行日志 | ✅ 最近添加，但只记录快照不记录增量 |

### 关键差异

| 维度 | LangGraph | OpenClaw (当前) |
|:----:|-----------|-----------------|
| **自动 checkpoint** | 每 node 执行后自动保存 | 无自动 checkpoint |
| **状态显式性** | 显式 State 对象，所有字段有型别 | 隐式上下文窗口 + 文件 |
| **checkpoint 粒度** | 单 node 级别 | 整个 session（恢复 = 重新开始） |
| **分支/回退** | 原生支持 fork 和 replay | 无原生支持 |
| **持久化后端** | MemorySaver / SqliteSaver / PostgresSaver | 仅文件（MEMORY.md + memory/*） |

---

## 三、适配可行性评估

### 短期可行（低工作量，高收益）

| 模式 | 可行性 | 方案 |
|:----:|:------:|------|
| **🎯 每步 checkpoint** | ✅ 可行 | 在每个重大工具调用后，将当前状态（步骤编号 + 中间数据）写入 `memory/checkpoint-YYYY-MM-DD.md` |
| **🎯 checkpoint 恢复** | ✅ 已有部分实现 | HEARTBEAT.md 的 📍 Checkpoint 区块 + MEMORY.md 规则已定义，但需要完善「每个重大步骤后写入」的机制 |
| **🎯 工具调用可追溯** | ✅ 已有 | tool-usage-log.md 已定义，可扩展添加「调用前状态快照」字段 |

### 中期可行（中工作量）

| 模式 | 可行性 | 方案 |
|:----:|:------:|------|
| **🟡 Replay 能力** | 部分可行 | 可以通过记录「执行的命令序列 + 输入参数 + 输出结果」实现重放，但模型调用无法精确重放（非确定性的） |
| **🟡 Fork/分支** | 部分可行 | 可以通过 git branch + 不同 checkpoint 文件实现，但需要手动管理 |
| **🟡 子任务隔离** | 可行 | 类似 LangGraph subgraph，每个 cron 任务已经是隔离的 isolated session |

### 长期不可行（高工作量，架构级）

| 模式 | 可行性 | 障碍 |
|:----:|:------:|:----:|
| **🔴 任意点恢复** | ❌ 不可行 | OpenClaw 不是状态机，没有显式状态图；上下文窗口的内容取决于 AI 模型的推理路径，不是预定义的 node 序列 |
| **🔴 状态回退/undo** | ❌ 不可行 | 工具调用（写文件、发消息）有副作用，无法在非 LangGraph 环境中回退。即使 fork 了新路径，原始副作用已执行 |
| **🔴 自动 checkpoint** | ❌ 架构级 | 需要在 OpenClaw 运行时层面（gateway 级别）插入 checkpoint 逻辑，不能在 agent 层面完成 |

---

## 四、具体可行方案

### 方案 A：每步 checkpoint 文件化（推荐优先做）

在 HEARTBEAT.md 的 Checkpoint 基础上，为每个复杂任务在 `memory/` 下创建独立的 checkpoint 文件：

```markdown
# checkpoint-<task_name>-2026-05-22.md

## 任务状态
- **步骤 1/5**: ✅ 已完成 — [内容摘要]
- **步骤 2/5**: ⏳ 进行中 — [当前进度]
- **中间数据**: { ... }
- **下一步**: 步骤 3/5 — 启动 xx 分析

## 工具调用序列
| # | 时间 | 工具 | 输入摘要 | 输出摘要 |
|---|------|------|---------|---------|
...
```

**优缺点：**
- ✅ 纯文件，无需运行时改造
- ✅ 崩溃后恢复能力强（读取 checkpoint 可跳到中断前一步）
- ⚠️ 需要 agent 在每步后自觉更新（依赖模型遵循规则）
- ⚠️ 不能处理「AI 推理路径的回退」

### 方案 B：Git commit 作为 checkpoint 锚点

利用 git 作为 checkpoint 持久化后端：

| LangGraph 操作 | Git 对应 |
|:--------------:|:--------:|
| `checkpoint.save()` | `git add . && git commit -m "checkpoint: step X"` |
| `replay(from)` | `git checkout <commit>` |
| `fork(from, state)` | `git branch <branch> <commit> && git checkout <branch> && 文件修改` |

**优缺点：**
- ✅ Git 天然支持分支和回退
- ✅ 可以查看历史状态（`git diff`）
- ❌ 文件内存在冲突（多个 agent 同时写）
- ❌ 恢复后需要 agent 重新读取 git 状态并恢复上下文

### 方案 C：优化现有 HEARTBEAT.md + tool-usage-log.md（立即做）

这是目前已有且成本最低的方案：

1. HEARTBEAT.md 已增加 📍 Checkpoint，记录已完成步骤和待恢复步骤
2. tool-usage-log.md 已增加调用记录，可追溯执行路径
3. **每完成一个 major 步骤** → 更新 Checkpoint + 追加 tool-usage-log
4. **session 崩溃重启** → 读 Checkpoint 提示用户「上次进行到第 X 步」

---

## 五、总结建议

| 优先级 | 方案 | 工作量 | 收益 | 说明 |
|:------:|:----:|:------:|:----:|:------|
| 🔴 1 | **方案 C** — 优化 Checkpoint + tool-usage 联动 | 0（已有） | 高 | 已实现，只需养成「每步更新」的习惯 |
| 🟡 2 | **方案 B** — Git commit 辅助 | 低 | 中 | 每次重大更改或完成 cron 任务后 git commit，天然 checkpoint |
| 🟢 3 | **方案 A** — 复杂任务独立 checkpoint 文件 | 中 | 中 | 多步骤分析场景使用（如供应链评估） |
| ⚪ 4 | 完整 LangGraph 模式移植 | 高 | 低 | OpenClaw 不是状态机，强行移植得不偿失 |

**核心结论：** OpenClaw 环境中无法直接复制 LangGraph 的自动 checkpoint + time-travel 模式（架构差异太大），但可以通过 **3 层渐进方案** 获得类似效果：文件级 checkpoint + git 锚点 + tool-usage 追踪。目前 3 层的基础都已搭建完成，核心差距在于「每步自觉更新」的习惯化。

---

*生成: 2026-05-22 22:36 CST*
*来源参考: docs.langchain.com (Use time-travel)*
