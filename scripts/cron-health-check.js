/**
 * @fileoverview MSAP Alumni Automated Health Check & Supabase Keep-Alive Cron
 *
 * Used by GitHub Actions scheduled workflow and external monitors to:
 * 1. Execute authenticated PostgREST queries on Supabase PostgreSQL tables ('stories' & 'events').
 *    This actively resets Supabase's 7-day inactivity pause counter, preventing the database from sleeping.
 * 2. Probe backend API health and CSRF endpoints (if API_URL is provided).
 * 3. Generate detailed Markdown summary reports in GitHub Actions ($GITHUB_STEP_SUMMARY).
 */

import https from 'node:https';
import http from 'node:http';
import fs from 'node:fs';

const apiUrl = process.env.API_URL;
const supabaseUrl = (process.env.SUPABASE_URL || 'https://uyhjeveenzpgsveqkfpz.supabase.co').replace(/\/+$/, '');
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_04RFBoBXloGeGoEDnJJZRA_CLUH6KIm';

const summaryFile = process.env.GITHUB_STEP_SUMMARY;

function appendSummary(markdown) {
  if (summaryFile) {
    try {
      fs.appendFileSync(summaryFile, `${markdown}\n`);
    } catch {
      // Ignored if summary file write fails
    }
  }
}

async function request(urlStr, options = {}) {
  const start = Date.now();
  const url = new URL(urlStr);
  const client = url.protocol === 'https:' ? https : http;

  return new Promise((resolve) => {
    const req = client.request(
      urlStr,
      {
        method: options.method || 'GET',
        headers: {
          'User-Agent': 'MSAP-Alumni-KeepAlive-Cron/1.0',
          ...options.headers,
        },
        timeout: 12000,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 400,
            status: res.statusCode,
            latencyMs: Date.now() - start,
            body,
            error: null,
          });
        });
      }
    );

    req.on('error', (err) => {
      resolve({
        ok: false,
        status: 0,
        latencyMs: Date.now() - start,
        body: null,
        error: err.message,
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        ok: false,
        status: 408,
        latencyMs: Date.now() - start,
        body: null,
        error: 'Connection timed out after 12000ms',
      });
    });

    req.end();
  });
}

async function runKeepAliveAudit() {
  console.log('='.repeat(70));
  console.log(`[${new Date().toISOString()}] Starting MSAP Alumni Health & Supabase Keep-Alive Cron`);
  console.log('='.repeat(70));

  const results = [];

  // ── 1. Supabase PostgreSQL Active Query Pings (Prevents 7-Day Inactivity Sleep) ─
  console.log('\n🗄️  [Layer 1] Supabase PostgreSQL Database Keep-Alive:');
  console.log(`   Target Project: ${supabaseUrl}`);

  if (supabaseUrl && supabaseKey) {
    // 1A. Query 'stories' table via PostgREST
    const storiesEndpoint = `${supabaseUrl}/rest/v1/stories?select=id,title&limit=1`;
    console.log(`   Executing PostgreSQL query: GET /rest/v1/stories (limit=1)...`);

    const storiesRes = await request(storiesEndpoint, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });

    let storiesCount = 0;
    try {
      if (storiesRes.body) {
        const parsed = JSON.parse(storiesRes.body);
        if (Array.isArray(parsed)) storiesCount = parsed.length;
      }
    } catch {}

    const storiesOk = storiesRes.ok;
    console.log(`   Status: ${storiesRes.status} (${storiesRes.latencyMs}ms) — Records: ${storiesCount}`);

    results.push({
      target: 'Supabase DB Query (stories)',
      status: storiesRes.status,
      latency: `${storiesRes.latencyMs}ms`,
      passed: storiesOk,
      note: storiesOk
        ? `PostgreSQL active query verified (${storiesCount} row returned). Inactivity reset!`
        : (storiesRes.error || `HTTP ${storiesRes.status}`),
    });

    // 1B. Query 'events' table via PostgREST
    const eventsEndpoint = `${supabaseUrl}/rest/v1/events?select=id,title&limit=1`;
    console.log(`   Executing PostgreSQL query: GET /rest/v1/events (limit=1)...`);

    const eventsRes = await request(eventsEndpoint, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });

    let eventsCount = 0;
    try {
      if (eventsRes.body) {
        const parsed = JSON.parse(eventsRes.body);
        if (Array.isArray(parsed)) eventsCount = parsed.length;
      }
    } catch {}

    const eventsOk = eventsRes.ok;
    console.log(`   Status: ${eventsRes.status} (${eventsRes.latencyMs}ms) — Records: ${eventsCount}`);

    results.push({
      target: 'Supabase DB Query (events)',
      status: eventsRes.status,
      latency: `${eventsRes.latencyMs}ms`,
      passed: eventsOk,
      note: eventsOk
        ? `PostgreSQL active query verified (${eventsCount} row returned).`
        : (eventsRes.error || `HTTP ${eventsRes.status}`),
    });
  } else {
    results.push({
      target: 'Supabase DB Keep-Alive',
      status: 0,
      latency: '0ms',
      passed: false,
      note: 'Missing SUPABASE_URL or API key',
    });
  }

  // ── 2. Supabase Cloud Gateway Reachability ───────────────────────────────────
  console.log('\n🌐 [Layer 2] Supabase Cloud Gateway Reachability:');
  const supaGatewayRes = await request(supabaseUrl);
  // Gateway returns 200 or 404 at root; both indicate gateway is online
  const isGatewayUp = supaGatewayRes.status > 0 && supaGatewayRes.status < 500;
  console.log(`   Status: ${supaGatewayRes.status} (${supaGatewayRes.latencyMs}ms)`);
  results.push({
    target: 'Supabase Cloud Gateway',
    status: supaGatewayRes.status,
    latency: `${supaGatewayRes.latencyMs}ms`,
    passed: isGatewayUp,
    note: isGatewayUp ? 'Edge gateway reachable' : (supaGatewayRes.error || 'Gateway unavailable'),
  });

  // ── 3. Live Backend API Health (if API_URL configured) ────────────────────────
  if (apiUrl) {
    const base = apiUrl.replace(/\/+$/, '');
    console.log(`\n🚀 [Layer 3] Live Backend API Auditing (${base}):`);

    // 3A. Basic Health
    const healthUrl = `${base}/health`;
    console.log(`   Probing ${healthUrl}...`);
    let healthRes = await request(healthUrl);
    if (!healthRes.ok) {
      healthRes = await request(`${base}/api/v1/health`);
    }
    console.log(`   Status: ${healthRes.status} (${healthRes.latencyMs}ms)`);
    results.push({
      target: 'Backend API Health',
      status: healthRes.status,
      latency: `${healthRes.latencyMs}ms`,
      passed: healthRes.ok,
      note: healthRes.error || (healthRes.ok ? 'Backend operational' : 'Unexpected status'),
    });

    // 3B. Dedicated Keep-Alive Route
    const keepAliveUrl = `${base}/health/keep-alive`;
    console.log(`   Probing ${keepAliveUrl}...`);
    const keepAliveRes = await request(keepAliveUrl);
    console.log(`   Status: ${keepAliveRes.status} (${keepAliveRes.latencyMs}ms)`);
    results.push({
      target: 'Backend /health/keep-alive',
      status: keepAliveRes.status,
      latency: `${keepAliveRes.latencyMs}ms`,
      passed: keepAliveRes.ok,
      note: keepAliveRes.error || (keepAliveRes.ok ? 'Database ping successful' : 'Keep-alive probe failed'),
    });

    // 3C. CSRF Token Endpoint
    const csrfUrl = `${base}/api/v1/auth/csrf-token`;
    console.log(`   Probing ${csrfUrl}...`);
    const csrfRes = await request(csrfUrl);
    console.log(`   Status: ${csrfRes.status} (${csrfRes.latencyMs}ms)`);
    results.push({
      target: 'CSRF Protection Endpoint',
      status: csrfRes.status,
      latency: `${csrfRes.latencyMs}ms`,
      passed: csrfRes.ok,
      note: csrfRes.error || (csrfRes.ok ? 'Token successfully issued' : 'Unexpected status'),
    });
  } else {
    console.log('\nℹ️  No remote API_URL configured. Direct Supabase PostgreSQL keep-alive audit completed.');
  }

  // ── 4. Print Summary Table ──────────────────────────────────────────────────
  console.log('\n--- Keep-Alive & Health Audit Summary ---');
  console.table(results);

  // ── 5. Generate GitHub Actions Step Summary ──────────────────────────────────
  appendSummary('## 💓 MSAP Alumni — Supabase Keep-Alive & Health Cron Report');
  appendSummary(`**Timestamp:** \`${new Date().toUTCString()}\`\n`);
  appendSummary('> **Why this matters:** Supabase free-tier databases pause automatically after 7 days of inactivity. This automated job executes active SQL queries across PostgreSQL tables via PostgREST, resetting the inactivity timer and keeping the platform continuously online.\n');
  appendSummary('| Check Target | Status Code | Latency | Result | Notes |');
  appendSummary('| :--- | :--- | :--- | :--- | :--- |');
  results.forEach((r) => {
    const icon = r.passed ? '✅ OK' : '⚠️ Warning';
    appendSummary(`| ${r.target} | \`${r.status}\` | ${r.latency} | ${icon} | ${r.note} |`);
  });

  const dbPassed = results.some((r) => r.target.includes('Supabase DB Query') && r.passed);

  if (dbPassed) {
    appendSummary('\n🎉 **Result: Supabase database is awake and active. 7-day inactivity countdown successfully reset.**');
    console.log('\n✅ Supabase Keep-Alive Succeeded: Active PostgreSQL queries executed. Database will NOT sleep.');
    process.exit(0);
  } else {
    appendSummary('\n❌ **Result: Supabase database queries failed. Please check project credentials and status.**');
    console.error('\n❌ Supabase Keep-Alive Failed: Database queries did not complete successfully.');
    process.exit(1);
  }
}

runKeepAliveAudit();
