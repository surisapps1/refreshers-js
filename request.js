'use strict';
// Request engine behind <AsyncView>: retries + in-memory cache + invalidation.
// Pure JS (no React), so it can be tested in plain Node.

const store = new Map(); // cacheKey -> { data, expiresAt }
const inflight = new Map(); // cacheKey -> Promise (shared by views with the same key)
const listeners = new Set(); // fn(prefix), called when entries are invalidated

function peekCache(key) {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry;
}

// Removes every cached (and in-flight) entry whose key starts with `prefix`.
// "post-7" removes that entry; "post-" removes all post entries.
function invalidateCache(prefix) {
  for (const key of [...store.keys()]) if (key.startsWith(prefix)) store.delete(key);
  for (const key of [...inflight.keys()]) if (key.startsWith(prefix)) inflight.delete(key);
  listeners.forEach((fn) => fn(prefix));
}

function clearCache() {
  invalidateCache('');
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      const e = new Error('Aborted');
      e.name = 'AbortError';
      reject(e);
    };
    const timer = setTimeout(() => {
      signal && signal.removeEventListener('abort', abort);
      resolve();
    }, ms);
    if (signal) {
      if (signal.aborted) return abort();
      signal.addEventListener('abort', abort, { once: true });
    }
  });
}

async function withRetries(fn, retries, delayMs, signal) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const aborted = (signal && signal.aborted) || (err && err.name === 'AbortError');
      if (aborted || attempt >= retries) throw err;
      await sleep(delayMs * 2 ** attempt, signal); // 1s, 2s, 4s ... with the default delay
    }
  }
}

function runRequest({ api, signal, retries = 0, retryDelayMs = 1000, cacheKey, cacheMs = 0 }) {
  const cached = !!cacheKey && cacheMs > 0;
  if (cached) {
    const hit = peekCache(cacheKey);
    if (hit) return Promise.resolve(hit.data);
    const running = inflight.get(cacheKey);
    if (running) return running;
  }
  // A shared/cached request must outlive the view that started it, so it ignores that view's abort.
  const reqSignal = cached ? new AbortController().signal : signal;
  const p = withRetries(() => api(reqSignal), retries, retryDelayMs, reqSignal);
  if (cached) {
    inflight.set(cacheKey, p);
    const done = (ok, data) => {
      if (inflight.get(cacheKey) !== p) return; // invalidated while running: don't cache
      inflight.delete(cacheKey);
      if (ok) store.set(cacheKey, { data, expiresAt: cacheMs === Infinity ? Infinity : Date.now() + cacheMs });
    };
    p.then((d) => done(true, d), () => done(false));
  }
  return p;
}

module.exports = { runRequest, peekCache, invalidateCache, clearCache, subscribe };
