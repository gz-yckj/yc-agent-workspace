/**
 * notification-variance.js — Variance-based notification gating
 *
 * For each notification type (order, price, inventory), maintain a rolling
 * baseline of typical values, compute standard deviation, and only push
 * events whose deviation from the mean exceeds 2 standard deviations.
 *
 * Baseline data is persisted to disk so it survives restarts.
 *
 * USAGE:
 *   const gate = new NotificationGate();
 *   const decision = gate.evaluate('order-value', { usd: 89.99 });
 *   if (decision.shouldPush) { send(...); }
 */

const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  baselinePath: path.join(__dirname, 'notification-baselines.json'),
  zThreshold: 2.0,    // Push when |z-score| > this
  minSamples: 5        // Minimum samples before computing stdev
};

// ---------------------------------------------------------------------------
// Rolling statistics (Welford's online algorithm)
// ---------------------------------------------------------------------------
class RollingStats {
  constructor(windowSize = 30) {
    this.windowSize = windowSize;
    this.reset();
  }

  reset() {
    this.count  = 0;
    this.mean   = 0;
    this.m2     = 0;    // Sum of squared differences from current mean
    this.buffer = [];    // Fixed-size ring buffer
  }

  // Add a single numeric value
  push(value) {
    // Add to ring buffer
    this.buffer.push(value);
    if (this.buffer.length > this.windowSize) {
      this.buffer.shift();
    }

    // Recompute from scratch (window is small, simplicity > optimization)
    this.count = this.buffer.length;
    if (this.count === 0) return;

    const n = this.count;
    const sum = this.buffer.reduce((a, b) => a + b, 0);
    this.mean = sum / n;

    this.m2 = this.buffer.reduce((acc, x) => {
      return acc + (x - this.mean) ** 2;
    }, 0);
  }

  get variance() {
    return this.count >= 2 ? this.m2 / (this.count - 1) : 0; // sample variance
  }

  get stdev() {
    return Math.sqrt(this.variance);
  }

  // Z-score of a new value relative to current baseline
  zScore(value) {
    if (this.count < 2 || this.stdev === 0) return 0;
    return (value - this.mean) / this.stdev;
  }
}

// ---------------------------------------------------------------------------
// Notification Gate
// ---------------------------------------------------------------------------
class NotificationGate {
  /**
   * @param {object}  config
   * @param {string}  config.baselinePath   - JSON persistence path
   * @param {number}  config.zThreshold     - deviation threshold (default 2.0)
   * @param {number}  config.minSamples     - min values before gating (default 5)
   * @param {number}  config.windowSize     - rolling window per type (default 30)
   */
  constructor(config = {}) {
    this.baselinePath  = config.baselinePath || DEFAULTS.baselinePath;
    this.zThreshold    = config.zThreshold   ?? DEFAULTS.zThreshold;
    this.minSamples    = config.minSamples   ?? DEFAULTS.minSamples;
    this.windowSize    = config.windowSize   || 30;

    // baselines[type] = { count, mean, m2, buffer }
    this.baselines = {};
    this._load();
  }

  // -----------------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------------

  /**
   * Evaluate whether a notification event should be pushed.
   *
   * @param {string}   type        - One of 'order', 'price', 'inventory', etc.
   * @param {object}   event       - { usd, units, qty, ... } depending on type
   * @param {object}   [meta]      - Extra context for the notification
   * @returns {{ shouldPush: boolean, reason: string, stats: object }}
   */
  evaluate(type, event, meta = {}) {
    // Extract the numeric value from the event
    const value = this._extractValue(type, event);
    if (value === null || value === undefined) {
      // Can't compute variance — push it as a safety default
      return { shouldPush: true, reason: 'unmeasurable_event', stats: null };
    }

    // Get or initialize baseline for this type
    if (!this.baselines[type]) {
      this.baselines[type] = new RollingStats(this.windowSize);
    }
    const stats = this.baselines[type];

    const z = stats.zScore(value);
    const stdDev = stats.stdev;
    const mean = stats.mean;
    const sampleCount = stats.count;

    // Record this event in the baseline (for future decisions)
    stats.push(value);
    this._save();

    // Decision logic
    const shouldPush = (sampleCount < this.minSamples) || (Math.abs(z) >= this.zThreshold);

    let reason;
    if (sampleCount < this.minSamples) {
      reason = `learning_phase (${sampleCount}/${this.minSamples} samples)`;
    } else if (Math.abs(z) >= this.zThreshold) {
      reason = `high_variance (z=${z.toFixed(2)}, stdev=${stdDev.toFixed(2)})`;
    } else {
      reason = `normal_variance (z=${z.toFixed(2)}, within ${this.zThreshold}σ)`;
    }

    return {
      shouldPush,
      reason,
      stats: {
        type,
        value,
        mean: mean.toFixed(4),
        stdev: stdDev.toFixed(4),
        zScore: z.toFixed(4),
        sampleCount
      },
      meta
    };
  }

  /**
   * Get current baseline for a type (for reporting)
   */
  getBaseline(type) {
    const stats = this.baselines[type];
    if (!stats) return null;
    return {
      count: stats.count,
      mean: round4(stats.mean),
      stdev: round4(stats.stdev),
      variance: round4(stats.variance),
      windowSize: stats.windowSize
    };
  }

  /**
   * Get all baselines
   */
  getAllBaselines() {
    const result = {};
    for (const [type, stats] of Object.entries(this.baselines)) {
      result[type] = {
        count: stats.count,
        mean: round4(stats.mean),
        stdev: round4(stats.stdev)
      };
    }
    return result;
  }

  /**
   * Reset baselines for a specific type or all
   */
  reset(type) {
    if (type) {
      if (this.baselines[type]) this.baselines[type].reset();
    } else {
      this.baselines = {};
    }
    this._save();
  }

  /**
   * Manually seed baseline data (e.g., from historical data)
   * @param {string} type
   * @param {number[]} values
   */
  seed(type, values) {
    const stats = new RollingStats(this.windowSize);
    for (const v of values) stats.push(v);
    this.baselines[type] = stats;
    this._save();
  }

  // -----------------------------------------------------------------------
  // Internal
  // -----------------------------------------------------------------------

  // Extract a comparable numeric value from a typed event
  _extractValue(type, event) {
    switch (type) {
      case 'order-value':
        return event.usd ?? null;
      case 'order-count':
        return event.count ?? event.qty ?? event.orderCount ?? null;
      case 'price':
        return event.price ?? event.usd ?? null;
      case 'inventory':
        return event.units ?? event.qty ?? event.stock ?? null;
      case 'inventory-change':
        return event.delta ?? Math.abs(event.change ?? 0) ?? null;
      case 'refund-rate':
        return event.rate ?? event.percent ?? null;
      default:
        // Fallback: try usd, then value, then count
        return event.usd ?? event.value ?? event.count ?? event.qty ?? null;
    }
  }

  _load() {
    try {
      if (fs.existsSync(this.baselinePath)) {
        const raw = fs.readFileSync(this.baselinePath, 'utf-8');
        const data = JSON.parse(raw);
        for (const [type, d] of Object.entries(data)) {
          const stats = new RollingStats(d.windowSize || this.windowSize);
          if (d.buffer && Array.isArray(d.buffer)) {
            for (const v of d.buffer) stats.push(v);
          }
          this.baselines[type] = stats;
        }
      }
    } catch { /* start fresh */ }
  }

  _save() {
    try {
      const dir = path.dirname(this.baselinePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const data = {};
      for (const [type, stats] of Object.entries(this.baselines)) {
        data[type] = {
          windowSize: stats.windowSize,
          buffer: stats.buffer
        };
      }
      fs.writeFileSync(this.baselinePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('[notification-variance] save failed:', err.message);
    }
  }
}

function round4(n) { return Math.round(n * 10000) / 10000; }

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
if (require.main === module) {
  const cmd = process.argv[2];

  if (cmd === 'evaluate') {
    const type = process.argv[3];
    const value = parseFloat(process.argv[4]);
    const threshold = parseFloat(process.argv[5]) || 2.0;
    const gate = new NotificationGate({ zThreshold: threshold });
    const result = gate.evaluate(type, {
      usd: value,
      price: value,
      units: value
    });
    console.log(JSON.stringify(result, null, 2));
    gate._save();
    process.exit(0);
  }

  if (cmd === 'status') {
    const gate = new NotificationGate();
    console.log(JSON.stringify(gate.getAllBaselines(), null, 2));
    process.exit(0);
  }

  if (cmd === 'reset') {
    const type = process.argv[3] || undefined;
    const gate = new NotificationGate();
    gate.reset(type);
    console.log(`Reset ${type || 'all'} baselines`);
    process.exit(0);
  }

  if (cmd === 'seed') {
    const type = process.argv[3];
    const values = process.argv.slice(4).map(Number);
    const gate = new NotificationGate();
    gate.seed(type, values);
    console.log(`Seeded ${type} with ${values.length} values`);
    process.exit(0);
  }

  if (cmd === 'test') {
    _runTests().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
  }

  console.log(`
notification-variance CLI
  evaluate <type> <value> [threshold=2.0]  — test a notification decision
  status                                     — show all baselines
  reset [type]                               — clear baseline(s)
  seed <type> <value...>                     — seed historical data
  test                                       — run tests
`);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
async function _runTests() {
  const assert = (cond, msg) => { if (!cond) throw new Error(`FAIL: ${msg}`); };
  const tmpPath = path.join(__dirname, 'test-baselines.json');
  try { fs.unlinkSync(tmpPath); } catch {}

  const gate = new NotificationGate({ baselinePath: tmpPath, zThreshold: 2.0, minSamples: 5, windowSize: 10 });

  // 1. Learning phase — always push before minSamples
  for (let i = 0; i < 4; i++) {
    const r = gate.evaluate('order-value', { usd: 50 + i });
    assert(r.shouldPush === true, `learning phase should push (attempt ${i+1})`);
    assert(r.reason.includes('learning_phase'), `reason should mention learning_phase`);
  }
  console.log('✓ Learning phase pushes all events');

  // 2. After minSamples, only push on high variance
  // Seed a tight baseline: all values around 100±5
  gate.reset('order-value');
  for (let i = 0; i < 8; i++) {
    gate.evaluate('order-value', { usd: 100 + (i % 3 - 1) * 2 }); // 98, 102, 100, 98...
  }

  // Now baseline should be ~100 with small stdev
  // Normal value (100) → should NOT push
  const normal = gate.evaluate('order-value', { usd: 100 });
  assert(normal.shouldPush === false, `normal value should not push (z=${normal.stats.zScore})`);
  assert(normal.reason.includes('normal_variance'), 'normal should be normal_variance');

  // High deviation (200) → SHOULD push
  const high = gate.evaluate('order-value', { usd: 200 });
  assert(high.shouldPush === true, `high variance should push (z=${high.stats.zScore})`);
  assert(high.reason.includes('high_variance'), 'high should be high_variance');
  console.log('✓ Variance gating works correctly');

  // 3. Price notification type
  gate.reset('price');
  gate.seed('price', [15.99, 16.50, 15.75, 16.25, 15.99, 16.00]);
  const normalPrice = gate.evaluate('price', { price: 16.10 });
  assert(normalPrice.shouldPush === false, 'normal price fluctuation should not push');
  const bigPrice = gate.evaluate('price', { price: 25.00 });
  assert(bigPrice.shouldPush === true, 'big price change should push');
  console.log('✓ Price notification gating');

  // 4. Inventory notification type
  gate.reset('inventory');
  gate.seed('inventory', [200, 195, 210, 190, 205, 198, 202]);
  const normalInv = gate.evaluate('inventory', { units: 199 });
  assert(normalInv.shouldPush === false, 'normal inventory fluctuation should not push');
  const criticalInv = gate.evaluate('inventory', { units: 50 });
  assert(criticalInv.shouldPush === true, 'critical low inventory should push');
  console.log('✓ Inventory notification gating');

  // 5. Custom threshold
  const strictGate = new NotificationGate({ baselinePath: tmpPath, zThreshold: 1.0, minSamples: 3, windowSize: 10 });
  strictGate.reset('order-value');
  strictGate.seed('order-value', [100, 101, 99, 100, 102, 98]);
  const strictResult = strictGate.evaluate('order-value', { usd: 105 });
  // With threshold=1.0, 105 should deviate more than 1σ from ~100
  assert(strictResult.shouldPush === true, 'strict threshold should catch moderate deviation');
  console.log('✓ Custom threshold support');

  // 6. Unmeasurable event → always push (safety default)
  const unknown = gate.evaluate('unknown-type', { foo: 'bar' });
  assert(unknown.shouldPush === true, 'unmeasurable events should always push');
  assert(unknown.reason === 'unmeasurable_event', 'unknown reason');
  console.log('✓ Unmeasurable safety default');

  // 7. Persistence
  const gate2 = new NotificationGate({ baselinePath: tmpPath });
  const bl = gate2.getBaseline('order-value');
  assert(bl !== null, 'baselines should persist to disk');
  assert(bl.count > 0, 'persisted baseline should have count > 0');
  console.log('✓ Persistence across instances');

  // Cleanup
  try { fs.unlinkSync(tmpPath); } catch {}

  console.log('\n✅ All notification-variance tests passed');
}

module.exports = { NotificationGate, RollingStats };
