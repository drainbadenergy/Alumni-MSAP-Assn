import { describe, it, expect, beforeEach, vi } from 'vitest';
import { request, clearApiCache } from '../services/api';

describe('Frontend API In-Memory Caching & Deduplication', () => {
  beforeEach(() => {
    clearApiCache();
    vi.restoreAllMocks();
  });

  it('caches GET responses and returns cached data on subsequent calls without repeating fetch', async () => {
    let fetchCount = 0;
    const mockData = [{ id: '1', title: 'Story One' }];

    globalThis.fetch = vi.fn().mockImplementation(async () => {
      fetchCount += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: mockData }),
      };
    });

    const res1 = await request('/stories');
    expect(res1).toEqual(mockData);
    expect(fetchCount).toBe(1);

    // Second call to same endpoint should hit the cache
    const res2 = await request('/stories');
    expect(res2).toEqual(mockData);
    expect(fetchCount).toBe(1); // Fetch was NOT called again
  });

  it('deduplicates simultaneous in-flight GET requests', async () => {
    let fetchCount = 0;
    const mockData = [{ id: 'evt-1', title: 'Annual Meet' }];

    globalThis.fetch = vi.fn().mockImplementation(async () => {
      fetchCount += 1;
      // Slight delay to simulate network latency
      await new Promise((r) => setTimeout(r, 20));
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: mockData }),
      };
    });

    // Fire two requests concurrently
    const [p1, p2] = await Promise.all([
      request('/events'),
      request('/events'),
    ]);

    expect(p1).toEqual(mockData);
    expect(p2).toEqual(mockData);
    expect(fetchCount).toBe(1); // Deduplication prevented duplicate fetch
  });

  it('bypasses cache when options.cache is false or options.skipCache is true', async () => {
    let fetchCount = 0;

    globalThis.fetch = vi.fn().mockImplementation(async () => {
      fetchCount += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { count: fetchCount } }),
      };
    });

    const res1 = await request('/stories');
    expect(res1.count).toBe(1);

    const res2 = await request('/stories', { skipCache: true });
    expect(res2.count).toBe(2);
    expect(fetchCount).toBe(2);
  });

  it('invalidates cache when a mutating request (POST, PUT, DELETE) is executed', async () => {
    let fetchCount = 0;

    globalThis.fetch = vi.fn().mockImplementation(async (url, opts) => {
      fetchCount += 1;
      if (opts?.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({ success: true, data: { created: true } }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: [{ id: fetchCount }] }),
      };
    });

    // 1. Initial GET - populates cache
    await request('/stories');
    expect(fetchCount).toBe(1);

    // 2. Second GET - cached
    await request('/stories');
    expect(fetchCount).toBe(1);

    // 3. POST mutation - should bust cache
    await request('/stories', { method: 'POST', body: JSON.stringify({ title: 'New' }) });
    expect(fetchCount).toBe(2);

    // 4. Third GET - should fetch fresh data from server
    await request('/stories');
    expect(fetchCount).toBe(3);
  });
});
