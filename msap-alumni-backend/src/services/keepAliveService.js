/**
 * @fileoverview Automated Database Keep-Alive Service
 *
 * Supabase free-tier projects automatically pause after 7 days of inactivity.
 * This service executes an automated PostgreSQL query periodically (every 24h)
 * while the backend server is running in production, permanently preventing
 * Supabase from pausing or going to sleep.
 *
 * @module services/keepAliveService
 */

import { supabase, isConfigured } from '../config/supabase.js';
import { logger } from '../config/logger.js';

let keepAliveTimer = null;

/**
 * Executes a lightweight PostgreSQL query to reset the Supabase 7-day inactivity timer.
 *
 * @param {boolean} verbose - If true, logs output at info level.
 * @returns {Promise<{ ok: boolean, latencyMs: number, error: string | null, recordsFound?: number, mode?: string }>}
 */
export async function pingDatabase(verbose = false) {
  const start = Date.now();

  if (!isConfigured || !supabase) {
    if (verbose) {
      logger.info('[KeepAlive] Database not configured; running in mock mode.');
    }
    return { ok: true, latencyMs: 0, error: null, mode: 'mock' };
  }

  try {
    const { data, error } = await supabase.from('stories').select('id').limit(1);
    const latencyMs = Date.now() - start;

    if (error) {
      logger.warn(`[KeepAlive] ⚠️ Supabase database ping failed (${latencyMs}ms): ${error.message}`);
      return { ok: false, latencyMs, error: error.message };
    }

    if (verbose) {
      logger.info(
        `[KeepAlive] ✅ Supabase PostgreSQL active query succeeded (${latencyMs}ms). 7-day inactivity timer reset.`
      );
    }
    return { ok: true, latencyMs, error: null, recordsFound: data ? data.length : 0 };
  } catch (err) {
    const latencyMs = Date.now() - start;
    logger.error(`[KeepAlive] ❌ Unexpected error during Supabase ping: ${err.message}`);
    return { ok: false, latencyMs, error: err.message };
  }
}

/**
 * Starts the recurring keep-alive background task.
 * Runs initial check after initialDelayMs, then periodically every intervalMs.
 *
 * Default interval: 24 hours (86,400,000 ms).
 *
 * @param {object} [options]
 * @param {number} [options.initialDelayMs=15000] - Delay before first ping after startup.
 * @param {number} [options.intervalMs=86400000] - Interval between keep-alive pings (24 hours).
 */
export function startKeepAlive({ initialDelayMs = 15000, intervalMs = 24 * 60 * 60 * 1000 } = {}) {
  // Do not run during automated test suites
  if (process.env.NODE_ENV === 'test') {
    return;
  }

  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
  }

  const hours = Math.round(intervalMs / 3600000);
  logger.info(`[KeepAlive] Scheduled Supabase database keep-alive service (runs every ${hours}h).`);

  // Initial delayed ping after server boot
  const initialTimer = setTimeout(() => {
    pingDatabase(true).catch((err) => {
      logger.warn(`[KeepAlive] Initial boot ping failed: ${err.message}`);
    });
  }, initialDelayMs);

  if (initialTimer.unref) {
    initialTimer.unref();
  }

  // Recurring interval
  keepAliveTimer = setInterval(() => {
    pingDatabase(true).catch((err) => {
      logger.warn(`[KeepAlive] Periodic keep-alive ping failed: ${err.message}`);
    });
  }, intervalMs);

  // Allow Node process to exit without waiting for this interval
  if (keepAliveTimer.unref) {
    keepAliveTimer.unref();
  }
}

/**
 * Stops the keep-alive timer cleanly on server shutdown.
 */
export function stopKeepAlive() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
    logger.info('[KeepAlive] Keep-alive background timer stopped cleanly.');
  }
}
