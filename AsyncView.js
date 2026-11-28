'use strict';
const React = require('react');
const { View } = require('react-native');
const { versionOf } = require('./reactive');
const { runRequest /*, peekCache, subscribe */ } = require('./request');

// <AsyncView api loading error success style retries retryDelayMs refreshers />
// refreshers = [{ refresher, delayMs? }, ...]: refetch when any refresher changes; if the changed items have a
// delayMs, wait the longest of them first (debounce). delayMs defaults to 0.
// Calls api(signal), then renders exactly one of loading / error / success.
// (Caching is commented out for now: cache / cacheKey / cacheMs.)
function AsyncView({
  style,
  loading: Loading,
  error: ErrorView,
  success: Success,
  api,
  retries = 0,
  retryDelayMs = 1000,
  refreshers = [],
  // cache = false,
  // cacheKey,
  // cacheMs = 300000, // 5 minutes
}) {
  // --- cache (disabled) ---
  // const useCache = cache && !!cacheKey;
  // if (cache && !cacheKey && typeof __DEV__ !== 'undefined' && __DEV__) {
  //   console.warn('AsyncView: `cache` needs a `cacheKey`; caching is off.');
  // }
  // const effectiveCacheMs = useCache ? cacheMs : 0;

  const [state, setState] = React.useState({ status: 'loading' });
  // const [reload, setReload] = React.useState(0);
  const prevValues = React.useRef(null); // refreshers values at the last fetch

  // --- refetch when invalidateCache() is called (disabled) ---
  // React.useEffect(() => {
  //   if (!useCache) return;
  //   return subscribe((prefix) => {
  //     if (cacheKey.startsWith(prefix)) setReload((n) => n + 1);
  //   });
  // }, [useCache, cacheKey]);

  React.useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let timer;

    // The first fetch is immediate. After that, wait the longest delayMs among the refreshers that changed.
    const prev = prevValues.current;
    let delay = 0;
    if (prev) {
      refreshers.forEach((r, i) => {
        if (!Object.is(r.refresher, prev[i].value) || versionOf(r.refresher) !== prev[i].version) {
          delay = Math.max(delay, r.delayMs || 0);
        }
      });
    }
    prevValues.current = refreshers.map((r) => ({ value: r.refresher, version: versionOf(r.refresher) }));

    const start = () => {
      setState((s) => (s.status === 'loading' ? s : { status: 'loading' }));
      Promise.resolve()
        .then(() => runRequest({ api, signal: controller.signal, retries, retryDelayMs /*, cacheKey, cacheMs: effectiveCacheMs */ }))
        .then(
          (data) => active && setState({ status: 'success', data }),
          (err) => {
            if (!active || (err && err.name === 'AbortError')) return;
            setState({ status: 'error', message: err instanceof Error ? err.message : String(err) });
          }
        );
    };

    if (delay > 0) timer = setTimeout(start, delay);
    else start();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, refreshers.flatMap((r) => [r.refresher, versionOf(r.refresher)])); // keep the array length fixed

  let body;
  if (state.status === 'loading') body = React.createElement(Loading);
  else if (state.status === 'error') body = React.createElement(ErrorView, { error: state.message });
  else body = React.createElement(Success, { data: state.data });

  return React.createElement(View, { style }, body);
}

module.exports = { AsyncView };
