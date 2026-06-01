---
name: budget-manager
description: Per-call cost tracking, budget enforcement, and graceful exhaustion handling for Agent workflows
---

# Budget Manager

Lightweight module that wraps async API calls in Agent workflows with transparent cost tracking and budget enforcement.

## Quick Start

```javascript
const { BudgetManager } = require('./skills/budget-manager/index.js');

const budget = new BudgetManager({
  global:      { daily: 5.00, monthly: 100.00 },
  workflows:   {
    'fetch-amazon-prices': { daily: 2.00, monthly: 40.00 },
    'analyze-competitor':  { daily: 1.00, monthly: 20.00 }
  }
});

// Wrap any API call
const result = await budget.call('fetch-amazon-prices', async () => {
  return await amazonApi.fetchPrices('bluetooth-earbuds');
}, { cost: 0.002, retries: 2 });
```

## How It Works

```
┌─────────────────┐     ┌──────────────────────────┐     ┌──────────────┐
│  Agent Workflow  │────▶│  BudgetManager.call()    │────▶│  Your API fn │
│                  │     │                          │     │              │
│  (any async op)  │◀────│  { ok, data/error,       │◀────│  (data/err)  │
│                  │     │    budget snapshot }      │     │              │
└─────────────────┘     └──────────────────────────┘     └──────────────┘
                                │
                    ┌───────────┴───────────┐
                    ▼                       ▼
            budget-state.json        budget-log.ndjson
            (persisted counters)     (audit trail)
```

### Decision Flow

```
BudgetManager.call(workflowId, fn, opts)
├── isExhausted(workflowId)?
│   ├── YES → return { ok: false, error: 'budget_exhausted', budget }
│   └── NO  → continue
├── Retry loop (0..maxRetries):
│   ├── state.record(workflowId, cost)        # deduct from budget
│   ├── fn()                                   # execute real API
│   │   ├── success → return { ok: true, data, budget }
│   │   └── error → log, exponential backoff, retry
├── All retries failed:
│   ├── onError callback
│   ├── maybeAutoPause (≥5/10 recent failures → 2min cooldown)
│   └── return { ok: false, error, budget }
```

## Configuration

| Option | Default | Description |
|--------|---------|-------------|
| `global.daily` | 1.00 | Global daily budget cap ($) |
| `global.monthly` | 20.00 | Global monthly budget cap ($) |
| `workflows.<id>.daily` | unlimited | Per-workflow daily cap ($) |
| `workflows.<id>.monthly` | unlimited | Per-workflow monthly cap ($) |
| `onBudgetExhausted` | console.warn | Callback when budget is hit |
| `onError` | console.error | Callback on call failure |

### Per-call options

| Option | Default | Description |
|--------|---------|-------------|
| `cost` | 0 | Dollar cost of this call |
| `retries` | 0 | Max retries on transient error |
| `retryDelay` | 1000 | Base retry delay (ms), exponential backoff |
| `chargeOnRetry` | true | Charge cost for retries too |

## State Machine

```
                  ┌──────────────────────────────────────┐
                  │                                      │
                  ▼                                      │
        ┌─────────────────┐     budget exhausted     ┌──────────┐
        │   ACTIVE         │────────────────────────▶│ EXHAUSTED │
        │                  │◀────────────────────────│          │
        └─────────────────┘     auto-resume on       └──────────┘
              │                 day/month rollover
              │ >=5/10 failures
              ▼
        ┌──────────────┐
        │  COOLDOWN     │── auto-resume after timeout → ACTIVE
        │  (2 min)      │
        └──────────────┘
```

## CLI

```bash
node skills/budget-manager/index.js snapshot [workflowId]
node skills/budget-manager/index.js reset
node skills/budget-manager/index.js test
```

## Audit Trail

All events logged to `budget-log.ndjson`:

```
{"t":"2026-05-26T14:30:00.000Z","w":"fetch-amazon-prices","e":"charge","c":0.002,"d":"0"}
{"t":"2026-05-26T14:30:01.000Z","w":"fetch-amazon-prices","e":"error","c":0.002,"d":"ECONNRESET"}
```

## Return Value

Every `call()` returns:

```javascript
{
  ok:     true,          // false if budget exhausted or all retries failed
  data:   <your-result>, // present when ok === true
  error:  "reason",      // present when ok === false
  budget: {
    timestamp,
    global:  { dailySpent, monthlySpent, dailyBudget, monthlyBudget, exhausted },
    workflow: { dailySpent, monthlySpent, dailyCap, monthlyCap, exhausted, pausedRemainingMs }
  }
}
```
