/**
 * @fileoverview Supabase client initialisation for the MSAP Alumni backend.
 *
 * Creates a singleton Supabase client using the service-role key, which bypasses
 * Row Level Security (RLS) — appropriate for server-side admin operations.
 *
 * If Supabase credentials are not configured in the environment (e.g. during
 * local development), `supabase` is exported as `null` and `isConfigured`
 * is `false`. All service layers handle this case by falling back to in-memory
 * mock data, allowing the backend to run without a database connection.
 *
 * @module config/supabase
 */

import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';
import { logger } from './logger.js';

// ─── Readiness check ──────────────────────────────────────────────────────────

/**
 * True when a valid Supabase URL and at least one API key are present.
 *
 * @type {boolean}
 */
const secretKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const publishableKey = env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY;

const isSupabaseConfigured = Boolean(
  env.NODE_ENV !== 'test' &&
  env.SUPABASE_URL &&
  env.SUPABASE_URL.trim().startsWith('http') &&
  (secretKey || publishableKey)
);

// ─── Client creation ──────────────────────────────────────────────────────────

const DB_TIMEOUT_MS = parseInt(process.env.SUPABASE_TIMEOUT_MS, 10) || 8000;

/**
 * Custom fetch wrapper that attaches an AbortSignal timeout to prevent
 * unhandled hanging HTTP connections if Supabase PostgreSQL is waking up or stalled.
 *
 * @param {RequestInfo|URL} input
 * @param {RequestInit} [init]
 * @returns {Promise<Response>}
 */
const fetchWithTimeout = (input, init = {}) => {
  if (!init.signal) {
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      try {
        init.signal = AbortSignal.timeout(DB_TIMEOUT_MS);
      } catch {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(new Error(`Supabase DB query timed out after ${DB_TIMEOUT_MS}ms`)), DB_TIMEOUT_MS);
        if (typeof timer.unref === 'function') timer.unref();
        init.signal = controller.signal;
      }
    } else {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error(`Supabase DB query timed out after ${DB_TIMEOUT_MS}ms`)), DB_TIMEOUT_MS);
      if (typeof timer.unref === 'function') timer.unref();
      init.signal = controller.signal;
    }
  }
  return fetch(input, init);
};

/** @type {import('@supabase/supabase-js').SupabaseClient | null} */
let supabaseClient = null;

if (isSupabaseConfigured) {
  /**
   * Prefer the secret / service-role key for server-side operations as it bypasses RLS.
   * Fall back to the publishable / anon key if the secret key is not set.
   */
  const key = secretKey || publishableKey;

  supabaseClient = createClient(env.SUPABASE_URL, key, {
    auth: {
      /** Disable session persistence — the backend is stateless. */
      persistSession: false,
      /** Disable token auto-refresh — handled manually if needed. */
      autoRefreshToken: false,
    },
    global: {
      fetch: fetchWithTimeout,
    },
  });

  logger.info(`Connected to Supabase PostgreSQL: ${env.SUPABASE_URL} (timeout: ${DB_TIMEOUT_MS}ms)`);
} else {
  logger.warn(
    'Supabase credentials not configured in .env. ' +
    'Running with in-memory mock data for local development.'
  );
}

// ─── Exports ──────────────────────────────────────────────────────────────────

/**
 * Initialised Supabase client, or `null` if credentials are not configured.
 * Always check `isConfigured` before using this client.
 *
 * @type {import('@supabase/supabase-js').SupabaseClient | null}
 */
export const supabase = supabaseClient;

/**
 * Whether the Supabase client was successfully initialised.
 * Use this flag in service layers to switch between real DB and mock data.
 *
 * @type {boolean}
 */
export const isConfigured = isSupabaseConfigured;

/**
 * Safely executes an async database query with a hard timeout ceiling and optional fallback.
 * Prevents Express worker thread stalling if the remote database connection hangs.
 *
 * @template T
 * @param {Promise<T>} queryPromise - The Supabase or database query promise.
 * @param {number} [timeoutMs=8000] - Hard timeout ceiling in milliseconds.
 * @param {T} [fallback=null] - Value to return if timeout occurs.
 * @returns {Promise<T>}
 */
export async function runWithTimeout(queryPromise, timeoutMs = DB_TIMEOUT_MS, fallback = null) {
  let timer;
  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => {
      logger.warn(`Database operation exceeded ${timeoutMs}ms ceiling, returning fallback.`);
      resolve(fallback);
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();
  });

  try {
    return await Promise.race([
      queryPromise.finally(() => clearTimeout(timer)),
      timeoutPromise,
    ]);
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

