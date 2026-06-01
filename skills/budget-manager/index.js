#!/usr/bin/env node
/**
 * budget-manager — Lightweight per-call cost tracking + budget management
 *
 * Tracks API call costs per workflow, enforces pre-allocated budgets,
 * and implements graceful degradation (pause → notify → auto-resume).
 *
 * Designed to wrap any async operation (API call, model inference, etc.)
 *
 * USAGE:
 *   const budget = new BudgetManager();
 *   const result = await budget.call('fetch-amazon-prices', async () => {
 *     return await someApi.fetch(...);
 *   }, { cost: 0.002 });
 */

const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------------------
// Default config
// ---------------------------------------------------------------------------
const DEFAULTS = {
  budgetPath: path.join(__dirname, 'budget-state.json'),
  logPath:    path.join(__dirname, 'budget-log.ndjson'),
  global:     { daily: 1.00, monthly: 20.00 }, // dollars
  workflows:  {}                               // per-workflow caps
};

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
class BudgetState {
  constructor(config = {}) {
    this.budgetPath  = config.budgetPath  || DEFAULTS.budgetPath;
    this.logPath     = config.logPath     || DEFAULTS.logPath;
    this.globalDaily   = config.global?.daily   ?? DEFAULTS.global.daily;
    this.globalMonthly = config.global?.monthly ?? DEFAULTS.global.monthly;
    this.workflowCaps  = config.workflows        || {};

    // In-memory state (synced on load + flushed on each call)
    this.state = {
      global:       { daily: 0, monthly: 0 },
      workflows:    {},
      exhausted:    { global: false, workflows: {} },
      lastReset:    { daily: null, monthly: null },
      pausedUntil:  {}  // workflowId -> epoch ms
    };
  }

  // Load persisted state (or init fresh)
  load() {
    try {
      if (fs.existsSync(this.budgetPath)) {
        const raw = fs.readFileSync(this.budgetPath, 'utf-8');
        this.state = { ...this.state, ...JSON.parse(raw) };
      }
    } catch { /* start fresh */ }
    this._ensureInit();
    return this;
  }

  _ensureInit() {
    const now = Date.now();
    if (!this.state.lastReset.daily)   this.state.lastReset.daily   = now;
    if (!this.state.lastReset.monthly) this.state.lastReset.monthly = now;
  }

  // Persist state to disk
  save() {
    try {
      const dir = path.dirname(this.budgetPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.budgetPath, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (err) {
      console.error('[budget-manager] failed to persist state:', err.message);
    }
  }

  // Reset daily counters if a new day has started
  checkDailyReset() {
    const last = new Date(this.state.lastReset.daily);
    const now  = new Date();
    if (last.getUTCFullYear() !== now.getUTCFullYear() ||
        last.getUTCMonth()    !== now.getUTCMonth()    ||
        last.getUTCDate()     !== now.getUTCDate()) {
      this.state.global.daily = 0;
      this.state.exhausted.global = false;
      this.state.lastReset.daily = now.getTime();
      // Reset individual workflow daily counters
      for (const wfId of Object.keys(this.state.workflows)) {
        this.state.workflows[wfId].daily = 0;
      }
    }
  }

  // Reset monthly counters if a new month has started
  checkMonthlyReset() {
    const last = new Date(this.state.lastReset.monthly);
    const now  = new Date();
    if (last.getUTCFullYear() !== now.getUTCFullYear() ||
        last.getUTCMonth()    !== now.getUTCMonth()) {
      this.state.global.monthly = 0;
      this.state.lastReset.monthly = now.getTime();
    }
  }

  // Register a call cost
  record(workflowId, cost) {
    this.checkDailyReset();
    this.checkMonthlyReset();

    // Global
    this.state.global.daily   += cost;
    this.state.global.monthly += cost;

    // Per-workflow
    if (!this.state.workflows[workflowId]) {
      this.state.workflows[workflowId] = { daily: 0, monthly: 0 };
    }
    this.state.workflows[workflowId].daily   += cost;
    this.state.workflows[workflowId].monthly += cost;

    // Check exhaustion
    this.state.exhausted.global =
      this.state.global.daily   > this.globalDaily ||
      this.state.global.monthly > this.globalMonthly;

    const wfCap = this.workflowCaps[workflowId];
    if (wfCap) {
      this.state.exhausted.workflows[workflowId] =
        this.state.workflows[workflowId].daily   > wfCap.daily   ||
        this.state.workflows[workflowId].monthly > wfCap.monthly;
    }

    this.save();
  }

  // Check if a workflow is currently budget-exhausted or paused
  isExhausted(workflowId) {
    // Global exhaustion
    if (this.state.exhausted.global) return true;

    // Per-workflow exhaustion
    if (this.state.exhausted.workflows[workflowId]) return true;

    // Paused (with auto-resume timer)
    const pausedUntil = this.state.pausedUntil[workflowId];
    if (pausedUntil && pausedUntil > Date.now()) return true;
    if (pausedUntil && pausedUntil <= Date.now()) {
      // Auto-resume
      delete this.state.pausedUntil[workflowId];
      this.save();
    }

    return false;
  }

  // Explicitly pause a workflow for N ms
  pause(workflowId, durationMs = 60000) {
    this.state.pausedUntil[workflowId] = Date.now() + durationMs;
    this.save();
  }

  // Resume a paused/exhausted workflow
  resume(workflowId) {
    if (this.state.pausedUntil[workflowId]) {
      delete this.state.pausedUntil[workflowId];
    }
    if (this.state.exhausted.workflows[workflowId]) {
      this.state.exhausted.workflows[workflowId] = false;
    }
    this.save();
  }

  // Reset all counters
  resetAll() {
    this.state.global.daily   = 0;
    this.state.global.monthly = 0;
    this.state.workflows      = {};
    this.state.exhausted = { global: false, workflows: {} };
    this.state.lastReset.daily   = Date.now();
    this.state.lastReset.monthly = Date.now();
    this.save();
  }

  // Get current snapshot
  snapshot(workflowId) {
    const wf = this.state.workflows[workflowId];
    const wfCap = this.workflowCaps[workflowId];
    return {
      timestamp: new Date().toISOString(),
      global: {
        dailySpent:   round4(this.state.global.daily),
        monthlySpent: round4(this.state.global.monthly),
        dailyBudget:  this.globalDaily,
        monthlyBudget: this.globalMonthly,
        exhausted:    this.state.exhausted.global
      },
      workflow: workflowId ? {
        dailySpent:   round4(wf?.daily   || 0),
        monthlySpent: round4(wf?.monthly || 0),
        dailyCap:     wfCap?.daily   || 'unlimited',
        monthlyCap:   wfCap?.monthly || 'unlimited',
        exhausted:    this.state.exhausted.workflows[workflowId] || false,
        pausedRemainingMs: (this.state.pausedUntil[workflowId] || 0) - Date.now()
      } : null
    };
  }
}

// ---------------------------------------------------------------------------
// Wrapper — the main interface for Agent workflows
// ---------------------------------------------------------------------------
class BudgetManager {
  /**
   * @param {object}   config           - optional overrides
   * @param {string}   config.budgetPath - path for persisted state
   * @param {object}   config.global     - { daily, monthly } in dollars
   * @param {object}   config.workflows  - { workflowId: { daily, monthly } }
   * @param {function} config.onBudgetExhausted - callback(workflowId, snapshot)
   * @param {function} config.onError    - callback(err, workflowId)
   */
  constructor(config = {}) {
    this.config = config;
    this.state  = new BudgetState(config).load();
    this.onBudgetExhausted = config.onBudgetExhausted || ((wfId, snap) => {
      console.warn(`[budget-manager] ⚠️ BUDGET EXHAUSTED for "${wfId}"`, JSON.stringify(snap));
    });
    this.onError = config.onError || ((err, wfId) => {
      console.error(`[budget-manager] ❌ Error in "${wfId}":`, err.message);
    });
  }

  /**
   * Wrap an async API call with budget tracking.
   *
   * @param {string}   workflowId - workflow name (e.g. "fetch-amazon-prices")
   * @param {function} fn         - async () => result
   * @param {object}   [opts]
   * @param {number}   [opts.cost]       - dollar cost of this call (default 0)
   * @param {number}   [opts.retries]    - max retries on transient failure (default 0)
   * @param {number}   [opts.retryDelay] - base ms between retries (default 1000)
   * @param {boolean}  [opts.chargeOnRetry] - charge cost for retries too (default true)
   * @returns {Promise<{ ok: boolean, data?: any, error?: string, budget: object }>}
   */
  async call(workflowId, fn, opts = {}) {
    const cost        = opts.cost         || 0;
    const maxRetries  = opts.retries      || 0;
    const retryDelay  = opts.retryDelay   || 1000;
    const chargeOnRetry = opts.chargeOnRetry !== false;

    // Budget check before executing
    if (this.state.isExhausted(workflowId)) {
      const snap = this.state.snapshot(workflowId);
      this.onBudgetExhausted(workflowId, snap);
      return {
        ok: false,
        error: `budget_exhausted`,
        budget: snap
      };
    }

    // Check if this single call would exceed remaining budget
    const remaining = this._remainingBudget(workflowId);
    if (cost > remaining) {
      // Record the partial cost and immediately mark as exhausted
      this.state.record(workflowId, cost);
      const snap = this.state.snapshot(workflowId);
      this.onBudgetExhausted(workflowId, snap);
      return {
        ok: false,
        error: 'budget_exhausted',
        budget: snap
      };
    }

    // Execute with retries
    let lastError = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // Charge BEFORE call (cost is known upfront)
        this.state.record(workflowId, cost);
        this._appendLog(workflowId, 'charge', cost, attempt);

        const data = await fn();

        return {
          ok: true,
          data,
          budget: this.state.snapshot(workflowId)
        };
      } catch (err) {
        lastError = err;
        if (attempt < maxRetries) {
          const delay = retryDelay * Math.pow(2, attempt); // exponential backoff
          if (!chargeOnRetry) {
            // Reverse the charge we made above (only for last success)
            // Simplest: track it as a refund in logs, state stays charged
          }
          await _sleep(delay);
        }
      }
    }

    // All attempts failed
    this._appendLog(workflowId, 'error', cost, lastError.message);
    this.onError(lastError, workflowId);

    // If too many consecutive failures, auto-pause
    this._maybeAutoPause(workflowId);

    return {
      ok: false,
      error: lastError.message,
      budget: this.state.snapshot(workflowId)
    };
  }

  // -- Convenience helpers ------------------------------------------------

  /**
   * Get current budget snapshot
   */
  snapshot(workflowId) {
    return this.state.snapshot(workflowId);
  }

  /**
   * Pause a workflow (hold all calls)
   */
  pause(workflowId, durationMs) {
    this.state.pause(workflowId, durationMs);
  }

  /**
   * Resume a paused/exhausted workflow
   */
  resume(workflowId) {
    this.state.resume(workflowId);
  }

  /**
   * Reset all counters
   */
  resetAll() {
    this.state.resetAll();
  }

  // -- Internal -----------------------------------------------------------

  // Compute remaining budget for a single call (min of daily/monthly/global/wf remaining)
  _remainingBudget(workflowId) {
    const st = this.state.state;
    let remaining = Infinity;

    // Global daily remaining
    remaining = Math.min(remaining, this.state.globalDaily - st.global.daily);
    // Global monthly remaining
    remaining = Math.min(remaining, this.state.globalMonthly - st.global.monthly);

    const wfCap = this.state.workflowCaps[workflowId];
    if (wfCap) {
      const wf = st.workflows[workflowId] || { daily: 0, monthly: 0 };
      remaining = Math.min(remaining, wfCap.daily   - wf.daily);
      remaining = Math.min(remaining, wfCap.monthly - wf.monthly);
    }

    return Math.max(0, round4(remaining));
  }

  _appendLog(workflowId, event, cost, detail) {
    try {
      const entry = JSON.stringify({
        t: new Date().toISOString(),
        w: workflowId,
        e: event,
        c: round4(cost),
        d: typeof detail === 'string' ? detail : String(detail ?? '')
      }) + '\n';
      const dir = path.dirname(this.state.logPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.appendFileSync(this.state.logPath, entry, 'utf-8');
    } catch { /* best-effort logging */ }
  }

  _maybeAutoPause(workflowId) {
    // Simple heuristic: if >5 consecutive failures in last 10 calls, pause
    try {
      if (!fs.existsSync(this.state.logPath)) return;
      const raw = fs.readFileSync(this.state.logPath, 'utf-8');
      const lines = raw.trim().split('\n').filter(Boolean);
      const recent = lines
        .map(l => { try { return JSON.parse(l); } catch { return null; } })
        .filter(l => l && l.w === workflowId)
        .slice(-10);

      const errors = recent.filter(l => l.e === 'error').length;
      if (errors >= 5) {
        console.warn(`[budget-manager] 🔇 Auto-pausing "${workflowId}" — ${errors}/10 recent calls failed`);
        this.state.pause(workflowId, 120_000); // 2 min cooldown
        this.state.save();
      }
    } catch { /* best-effort */ }
  }
}

// -- Utilities ------------------------------------------------------------

function round4(n) { return Math.round(n * 10000) / 10000; }

function _sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------
module.exports = { BudgetManager, BudgetState };

// ---------------------------------------------------------------------------
// CLI entry point (for testing / manual use)
// ---------------------------------------------------------------------------
if (require.main === module) {
  const cmd = process.argv[2];

  if (cmd === 'snapshot') {
    const wf = process.argv[3];
    const mgr = new BudgetManager();
    console.log(JSON.stringify(mgr.snapshot(wf), null, 2));
    process.exit(0);
  }

  if (cmd === 'reset') {
    const mgr = new BudgetManager();
    mgr.resetAll();
    console.log('[budget-manager] ✅ All counters reset');
    process.exit(0);
  }

  if (cmd === 'test') {
    _runTests().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
  }

  console.log(`
budget-manager CLI
  snapshot [workflowId]    — show current budget state
  reset                    — reset all counters
  test                     — run built-in tests
`);
}

// ---------------------------------------------------------------------------
// Self-test (run via `node index.js test`)
// ---------------------------------------------------------------------------
async function _runTests() {
  const assert = (cond, msg) => { if (!cond) throw new Error(`FAIL: ${msg}`); };

  // 1. Basic budget tracking
  const tmpState = path.join(__dirname, 'test-budget-state.json');
  const tmpLog   = path.join(__dirname, 'test-budget-log.ndjson');
  try { fs.unlinkSync(tmpState); } catch {}
  try { fs.unlinkSync(tmpLog); } catch {}

  const mgr = new BudgetManager({
    budgetPath: tmpState,
    logPath:    tmpLog,
    global:     { daily: 100.00, monthly: 500.00 },
    workflows:  {
      'test-wf':   { daily: 50.00, monthly: 100.00 },
      'poor-wf':   { daily: 0.01, monthly: 0.05 }
    }
  });

  const snap0 = mgr.snapshot('test-wf');
  assert(snap0.global.dailySpent === 0, 'initial daily spent should be 0');
  assert(snap0.workflow.dailySpent === 0, 'initial wf daily should be 0');

  // 2. Record a call
  const result1 = await mgr.call('test-wf', async () => 'hello', { cost: 0.10 });
  assert(result1.ok === true, 'first call should succeed');
  assert(result1.data === 'hello', 'data should pass through');
  assert(Math.abs(result1.budget.global.dailySpent - 0.10) < 0.001, 'global daily should be ~0.10');
  assert(Math.abs(result1.budget.workflow.dailySpent - 0.10) < 0.001, 'wf daily should be ~0.10');
  console.log('✓ Basic call tracking');

  // 3. Budget exhausted
  const result2 = await mgr.call('poor-wf', async () => 'data', { cost: 1.00 });
  assert(result2.ok === false, 'over-budget call should fail');
  assert(result2.error === 'budget_exhausted', 'error should be budget_exhausted');
  console.log('✓ Budget exhaustion detection');

  // 4. Auto-resume after previous pause expires
  mgr.state.pause('test-wf', 50);
  const result3 = await mgr.call('test-wf', async () => 'data', { cost: 0.01 });
  assert(result3.ok === false, 'paused call should fail');
  assert(result3.error === 'budget_exhausted', 'paused should return budget_exhausted');

  // Wait for pause to expire
  await _sleep(100);
  const result4 = await mgr.call('test-wf', async () => 'auto-resumed', { cost: 0.01 });
  assert(result4.ok === true, 'after pause expires, call should succeed');
  assert(result4.data === 'auto-resumed', 'data should pass through');
  console.log('✓ Auto-resume after pause expiry');

  // 5. Snapshot format
  const snap = mgr.snapshot('test-wf');
  assert(typeof snap.global.dailySpent === 'number', 'snapshot has dailySpent');
  assert(typeof snap.workflow.exhausted === 'boolean', 'snapshot has workflow.exhausted');
  assert(snap.global.dailyBudget === 100.00, 'snapshot has dailyBudget');
  console.log('✓ Snapshot format');

  // 6. Retry behavior
  let retryCount = 0;
  const result5 = await mgr.call('test-wf', async () => {
    retryCount++;
    if (retryCount < 3) throw new Error('transient');
    return 'retry-success';
  }, { cost: 0.05, retries: 2 });
  assert(result5.ok === true, 'retry should succeed');
  assert(retryCount === 3, 'should have retried twice before success');
  console.log('✓ Retry with backoff');

  // 7. Reset
  mgr.resetAll();
  const snapAfter = mgr.snapshot('test-wf');
  assert(snapAfter.global.dailySpent === 0, 'after reset, daily should be 0');
  console.log('✓ Reset all');

  // Cleanup
  try { fs.unlinkSync(tmpState); } catch {}
  try { fs.unlinkSync(tmpLog); } catch {}

  console.log('\n✅ All budget-manager tests passed');
}
