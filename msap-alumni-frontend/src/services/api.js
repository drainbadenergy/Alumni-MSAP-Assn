const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

// In-memory cache storage and in-flight deduplication
const responseCache = new Map();
const inFlightRequests = new Map();
const DEFAULT_TTL_MS = 60 * 1000; // 60 seconds

function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
  return match ? decodeURIComponent(match[3]) : null;
}

/**
 * Purges cached API responses.
 * If endpointPrefix is provided, only entries matching the prefix are purged.
 * Otherwise, the entire response cache is wiped.
 *
 * @param {string} [endpointPrefix='']
 */
export function clearApiCache(endpointPrefix = '') {
  if (!endpointPrefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.includes(endpointPrefix)) {
      responseCache.delete(key);
    }
  }
}

export async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const csrfToken = getCookie('csrf_token') || getCookie('XSRF-TOKEN');

  const token = typeof window !== 'undefined'
    ? (sessionStorage.getItem('msap_admin_token') || sessionStorage.getItem('msap_alumni_token'))
    : null;

  // On write/mutation requests, invalidate cached data to ensure subsequent GETs are fresh
  if (method !== 'GET') {
    clearApiCache();
  }

  const useCache = method === 'GET' && options.cache !== false && !options.skipCache;
  const ttl = typeof options.cacheTtl === 'number' ? options.cacheTtl : DEFAULT_TTL_MS;
  const cacheKey = `${token || 'anon'}:${url}`;

  if (useCache) {
    const cached = responseCache.get(cacheKey);
    const now = Date.now();
    if (cached && (now - cached.timestamp < ttl)) {
      return cached.data;
    }

    // In-flight request deduplication: reuse active promise for identical concurrent GETs
    if (inFlightRequests.has(cacheKey)) {
      return inFlightRequests.get(cacheKey);
    }
  }

  const remainingOptions = { ...options };
  delete remainingOptions.cache;
  delete remainingOptions.cacheTtl;
  delete remainingOptions.skipCache;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...remainingOptions.headers,
  };

  const config = {
    headers,
    credentials: 'include', // Sends & receives secure HttpOnly auth and CSRF cookies
    ...remainingOptions,
  };

  const executeFetch = async () => {
    try {
      const response = await fetch(url, config);
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        const details = Array.isArray(result?.errors) && result.errors.length > 0
          ? result.errors.map((e) => e.message).filter(Boolean).join(', ')
          : '';
        const errorMessage = details
          ? `${result?.message ? `${result.message}: ` : ''}${details}`
          : (result?.message || `Request failed with status ${response.status}`);

        const error = new Error(errorMessage);
        error.status = response.status;
        error.data = result;
        error.errors = result?.errors;
        throw error;
      }

      const data = result?.data;

      if (useCache && data !== undefined) {
        responseCache.set(cacheKey, { timestamp: Date.now(), data });
      }

      return data;
    } catch (error) {
      // Stale-while-revalidate fallback: If network drops or 5xx occurs and we have stale cached data, serve it gracefully
      if (useCache && (!error.status || error.status >= 500)) {
        const stale = responseCache.get(cacheKey);
        if (stale && stale.data !== undefined) {
          console.warn(`[API Cache Fallback] Network request failed for ${url}. Serving stale cached data.`);
          return stale.data;
        }
      }

      // Fallback error formatting
      if (!error.status) {
        console.warn(`[API Connection Note] Could not connect to backend at ${url}. Operating in local offline fallback.`);
      }
      throw error;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  };

  if (useCache) {
    const fetchPromise = executeFetch();
    inFlightRequests.set(cacheKey, fetchPromise);
    return fetchPromise;
  }

  return executeFetch();
}

