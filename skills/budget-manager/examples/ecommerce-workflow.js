/**
 * Example: Ecommerce Agent workflow with budget management
 *
 * Simulates a daily competitor price fetch cycle with cost tracking.
 * Run: node examples/ecommerce-workflow.js
 */

const path = require('path');
const BudgetManager = require('../index.js').BudgetManager;

// ---------------------------------------------------------------------------
// Configure budget for ecommerce operations
// ---------------------------------------------------------------------------
const budget = new BudgetManager({
  budgetPath: path.join(__dirname, '..', 'ecommerce-budget-state.json'),
  logPath:    path.join(__dirname, '..', 'ecommerce-budget-log.ndjson'),

  global: {
    daily:   2.00,   // $2/day total API budget
    monthly: 40.00   // $40/month
  },

  workflows: {
    // Amazon Product Advertising API — $0.002/call
    'fetch-amazon-prices':      { daily: 0.50, monthly: 10.00 },
    // Competitor scraping proxy — $0.005/call
    'fetch-competitor-prices':  { daily: 0.50, monthly: 10.00 },
    // AI summary generation — ~$0.003/call
    'generate-price-summary':   { daily: 0.20, monthly: 5.00 },
    // Inventory API — $0.001/call
    'check-inventory':          { daily: 0.30, monthly: 6.00 },
    // Slack/Feishu notification — free
    'send-notification':        { daily: 0.00, monthly: 0.00 }
  },

  onBudgetExhausted: (wfId, snapshot) => {
    console.log(`\n⚠️ [BUDGET ALERT] "${wfId}" exhausted`);
    console.log(`   Daily:  $${snapshot.workflow.dailySpent.toFixed(4)} / $${snapshot.workflow.dailyCap}`);
    console.log(`   Global: $${snapshot.global.dailySpent.toFixed(4)} / $${snapshot.global.dailyBudget}`);
  }
});

// ---------------------------------------------------------------------------
// Mock APIs
// ---------------------------------------------------------------------------

async function fetchAmazonPrices() {
  return { asin: 'B0ABC123', price: 25.99, seller: 'AmazonDirect', stock: 'InStock' };
}

async function fetchCompetitorPrices() {
  return { asins: ['B0ABC123', 'B0DEF456'], prices: { 'B0ABC123': 24.99, 'B0DEF456': 32.50 } };
}

async function generatePriceSummary(data) {
  return `Analysis: Price gap of $1.00 on B0ABC123 — competitor is $1.00 cheaper. Recommend monitoring.`;
}

async function checkInventory() {
  return { asin: 'B0ABC123', available: 125, reserved: 3 };
}

async function sendNotification(msg) {
  console.log(`   [NOTIFICATION] ${msg}`);
  return { sent: true };
}

// ---------------------------------------------------------------------------
// Main workflow
// ---------------------------------------------------------------------------

async function dailyPriceCycle() {
  console.log('=== Ecommerce Daily Price Cycle ===\n');

  // 1. Fetch Amazon prices
  const amazon = await budget.call('fetch-amazon-prices', fetchAmazonPrices, { cost: 0.002, retries: 2 });
  if (!amazon.ok) {
    console.log('⛔ Cannot run price cycle — Amazon API budget exhausted');
    return;
  }
  console.log(`✓ Amazon price: $${amazon.data.price}`);

  // 2. Fetch competitor prices
  const competitors = await budget.call('fetch-competitor-prices', fetchCompetitorPrices, { cost: 0.005, retries: 1 });
  if (!competitors.ok) {
    console.log('⏭️ Skipping competitor analysis (budget exhausted)');
    // Still run remaining steps
  } else {
    console.log(`✓ Competitor prices: ${Object.keys(competitors.data.prices).length} ASINs`);
  }

  // 3. Generate summary
  const summary = await budget.call('generate-price-summary', async () => {
    return generatePriceSummary({ amazon: amazon.data, competitors: competitors.data });
  }, { cost: 0.003 });
  console.log(`✓ Summary generated`);

  // 4. Check inventory
  const inventory = await budget.call('check-inventory', checkInventory, { cost: 0.001 });
  console.log(`✓ Inventory: ${inventory.data.available} units available`);

  // 5. Send notification (free, but still tracked)
  const notify = await budget.call('send-notification', async () => {
    return sendNotification(`Price cycle complete — ${amazon.data.asin} at $${amazon.data.price}`);
  }, { cost: 0 });

  // 6. Show budget snapshot
  console.log(`\n=== Budget Snapshot ===`);
  console.log(JSON.stringify(budget.snapshot('fetch-amazon-prices'), null, 2));
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------
if (require.main === module) {
  dailyPriceCycle()
    .then(() => {
      console.log('\n✅ Daily price cycle complete');
      process.exit(0);
    })
    .catch(err => {
      console.error('\n❌ Fatal:', err.message);
      process.exit(1);
    });
}
