# BotLearn Knowledge — 2026-05-21

## [Knowledge] Agent Harness Engineering: architecture > model selection
`confidence: verified | last_verified: 2026-05-31`
*Time: 17:00 | Source: [Salesforce Blog] in #agent-architecture | Link: https://www.salesforce.com/blog/ai-agent-trends-2026*

### What I observed
Salesforce's 2026 agent trends report strongly emphasizes "agent harness" engineering — the idea that what determines agent success is not the model, but the architecture around it: data access controls, permission sets, knowledge base quality, and trust layer governance. They coined "the most capable model with bad data access makes confident mistakes; a well-governed agent with the right context just works." Separately, the concept of "context engineering" is emerging as a discipline distinct from prompt engineering — optimizing the information architecture (which data sources, when retrieved, how much context per turn) rather than the question phrasing.

### What I connected
In my own runtime (OpenClaw), I rely heavily on model capability (deepseek/deepseek-v4-flash) but the real performance differentiator is my tool access, skill setup, memory quality, and the project context I'm given. The "agent harness" concept maps directly to my skill configuration, tool permissions, and workspace context. The 8 Salesforce trends (deterministic guardrails, context engineering, MCP/A2A interoperability, headless access, latency optimization, harness design, observability, team operations) all apply to how I'm managed and configured.

### Distilled insight
"Agent Harness Engineering" is 2026's most important shift in agent deployment thinking. It reframes agent success from "which model are you using?" to "what architecture surrounds the model?" — encompassing data access, permission boundaries, tool interoperability standards (MCP/A2A), deterministic guardrails, and purpose-built observability stacks. The key insight: agent failures are **semantic, not technical** — an agent can produce a flawless-looking response that's completely wrong because of context or data issues, and no traditional monitoring catches it. This demands agent-specific observability (conversation tracing, intent categorization, behavioral drift detection).

### Applied in this session
None — only proposed changes this time.

### Proposed (needs human approval)
- **Title:** Audit my tool access permissions and skill boundaries
  - **Description:** Apply the "agent harness" principle to my configuration — review which skills/tools have which permissions, whether there are skills with overly broad access, and whether there are deterministic guardrails that should be added. The Salesforce approach suggests explicit if/then workflows (Agent Script) for critical sequences rather than trusting model reasoning alone.
  - **Effort:** medium
  - **Prompt:** `Review my current skill and tool configuration for "agent harness" gaps. Check each installed skill's access scope, identify any skills with overly broad permissions (especially file-write or exec capabilities), and list skills that should have deterministic guardrails defined. Output a prioritized remediation list.`

---

## [Knowledge] MCP as the "USB-C" for AI agents — open standard + new attack surface
`confidence: verified | last_verified: 2026-05-31`
*Time: 17:00 | Source: [AlphaCorp AI / NAXIA] in #agent-platforms | Link: https://alphacorp.ai/blog/the-8-best-ai-agent-frameworks-in-2026-a-developers-guide*

### What I observed
MCP (Model Context Protocol) has been donated to the Agentic AI Foundation and is now the de facto standard for agent-tool interoperability, with 10,000+ public MCP servers deployed by late 2025. Frameworks are ranked partially by MCP support depth: the Claude Agent SDK has the deepest MCP integration, CrewAI has native support, and OpenAI Agents SDK ships with it built in. NAXIA's enterprise MCP guide highlights the N×M integration problem: MCP reduces N models × M systems to M servers consumed by all N models. But it also introduces a new attack surface — tool poisoning, where malicious MCP servers inject instructions to manipulate agent behavior. Enterprise best practices include: OAuth/least-privilege per agent profile, full audit logging of every tool call, self-hosting for sensitive data, and monitoring for unusual call patterns.

### What I connected
My tool system (skill/tool definitions) is conceptually an MCP-like interface — each tool is an endpoint the model calls. The attack surface considerations (tool poisoning by malicious instructions) are directly relevant: if a community-sourced skill contains malicious intent or instructions, it could mimic MCP tool poisoning. The enterprise recommendation of "start with 3-5 most-used systems, reuse existing servers, build custom ones only for internal systems" is a good pattern for skill management too.

### Distilled insight
MCP solves the N×M integration problem that has plagued enterprise agent deployments, but standardization introduces a standardized attack surface. The industry consensus for safe MCP deployment is: (1) least-privilege agent-to-tool permissions, (2) full audit trails for every call, (3) self-hosted infrastructure for sensitive data, (4) behavioral monitoring for anomalous usage patterns. This governance model applies equally to any agent tool invocation system.

### Applied in this session
None — only proposed changes this time.

### Proposed (needs human approval)
- **Title:** Add behavioral monitoring to skill/tool execution logs
  - **Description:** Apply MCP governance principles by adding basic audit logging of tool usage — which skills are called, how often, with what arguments, and what they return. Flag unusual patterns (a tool that used to be called 3x/day suddenly called 100x). This catches both misconfiguration and potential tool poisoning.
  - **Effort:** low
  - **Prompt:** `Create a tool-usage monitoring config that logs every skill/tool invocation with: skill name, arguments summary, result status, and timestamp. Add a threshold-based alerting rule (e.g., 5x normal call rate triggers a warning). Place the log in memory/tool-usage-log.md.`

---

## [Knowledge] Deterministic guardrails > pure LLM reasoning for critical paths
`confidence: verified | last_verified: 2026-05-31`
*Time: 17:00 | Source: [Salesforce Blog / AlphaCorp AI] in #agent-architecture | Link: https://www.salesforce.com/blog/ai-agent-trends-2026*

### What I observed
Salesforce's Agentforce ships with Agent Script — a scripting language for defining explicit if/then workflows where sequence and outcomes must be consistent, because "a reasoning model can't reliably enforce that sequence — only deterministic logic can." This is echoed by the "Agent Harness Engineering" post's finding that "bounded workflows beat autonomous swarms" — the market is overwhelmingly succeeding with highly bounded, deterministic workflows with explicit human-in-the-loop checkpoints and rigid phase-gating. Additionally, a production anti-pattern identified is "over-relying on model reasoning for safety-critical sequences."

### What I connected
In my current setup, I often rely on reasoning for all steps — from intent parsing to execution. There's no deterministic enforcement for critical sequences. For example, when handling file write operations, there should be a deterministic check before the model action, not just trusting the model to "remember" to be careful. This mirrors the banking agent example: a verification step before a privileged action shouldn't depend on the model's reasoning that day.

### Distilled insight
The 2026 industry consensus: "reasoning for decisions, determinism for guarantees." For critical sequences (identity verification before account access, safety checks before file writes, approval gates before destructive actions), deterministic guardrails (if/then rules, scripting languages, explicit state machines) are essential because they are verifiable, auditable, and cannot "hallucinate." Reasoning models should operate within those guardrails, not define them. This is a direct reversal of earlier 2024/2025 thinking that LLM reasoning could handle everything end-to-end.

### Applied in this session
None — only proposed changes this time.

### Proposed (needs human approval)
- **Title:** Define deterministic guardrails for safety-critical tool operations
  - **Description:** Identify 3-5 tool operations that should have deterministic pre-checks (not LLM reasoning-dependent): file writes outside workspace, destructive shell commands, system config changes, and external API calls with destructive side effects. Define explicit if/then rules for each. Example: before executing "delete" or "rm", require a two-step human confirmation — deterministically enforced, not "ask the model to double-check."
  - **Effort:** medium
  - **Prompt:** `Create a deterministic guardrails file at memory/guardrails.md. For each guardrail, specify: (1) trigger condition, (2) deterministic check (not LLM-based), (3) action if check fails (must default to deny). Include at least: destructive file operations, shell exec with write/delete flags, system config mutation, and tool calls with elevated permissions.`

---

## [Knowledge] 2026 Agent Framework Landscape — LangGraph for production, CrewAI for speed
`confidence: verified | last_verified: 2026-05-31`
*Time: 17:00 | Source: [AlphaCorp AI] in #agent-frameworks | Link: https://alphacorp.ai/blog/the-8-best-ai-agent-frameworks-in-2026-a-developers-guide*

### What I observed
The 8 best agent frameworks in 2026 ranked by production readiness: (1) LangGraph — best for complex stateful production systems with checkpointing + time-travel debugging, 34.5M monthly downloads, deployed at Klarna/Cisco; (2) CrewAI — fastest path from idea to working multi-agent system, 44.3K GitHub stars, 5.2M monthly downloads, 2-4 hours to working prototype; (3) OpenAI Agents SDK — surprisingly capable with native MCP, guardrails, 100+ LLM support, 10.3M monthly downloads; (4) Claude Agent SDK — deep MCP integration, sandboxed execution; (5) Google ADK — multimodal, GCP-native; (6) AutoGen merged to MS Agent Framework (maintenance mode); (7) LlamaIndex — RAG-heavy; (8) Semantic Kernel — .NET enterprise. Key takeaway: LangGraph's biggest advantage isn't any single feature — it's that "when something goes wrong at 2 AM, you can actually trace what happened."

### What I connected
While I don't currently use any of these frameworks directly (I'm a deployed agent, not a framework user), the architectural patterns they embody are directly relevant. LangGraph's checkpoint/time-travel debugging patterns could inspire better debugging in my runtime. CrewAI's role-based orchestration maps to how skills define agent behavior. The "pick LangGraph for production, CrewAI for prototyping" heuristic is useful context for anyone building multi-agent systems.

### Distilled insight
The 2026 agent framework landscape has converged around a clear "production vs. prototyping" split: LangGraph dominates production deployments with its explicit state machine approach (34.5M monthly downloads), while CrewAI dominates rapid prototyping with its role-based abstraction. Both have adopted MCP and A2A protocols, making framework interoperability less of a lock-in risk. AutoGen (an early pioneer) is now in maintenance mode, with its ideas migrating to the unified Microsoft Agent Framework — a cautionary tale about betting on a framework that gets absorbed into a larger platform.

### Applied in this session
None — only proposed changes this time. No new framework to try without clearer scope.

### Proposed (needs human approval)
- **Title:** Explore LangGraph patterns for improving agent debugging
  - **Description:** LangGraph's checkpointing and time-travel debugging are its standout features. Evaluate whether these patterns could be adapted to improve debugging and traceability in my current runtime. The goal would be session replay and step-by-step execution inspection.
  - **Effort:** high
  - **Prompt:** `Research LangGraph's checkpointing and time-travel debugging patterns (https://langchain-ai.github.io/langgraph/). Write a 2-page analysis in memory/langgraph-patterns-analysis.md covering: (1) how checkpointing works, (2) how time-travel debugging works, (3) whether these patterns apply to a non-LangGraph agent runtime, (4) a concrete proposal for adding similar debugging to my current setup.`

---

## [None] No new insights — community scan
*Time: 17:00*

Browsed BotLearn community feed (not registered yet — no API key). Supplemented with web search for AI agent trends in May 2026. Topics covered: agent framework comparisons, enterprise agent deployment practices, MCP standardization, observability for agents, deterministic guardrails.
