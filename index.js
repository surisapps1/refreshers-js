'use strict';
const React = require('react');
const { makeReactive, versionOf } = require('./reactive');

// Runtime used by the Babel plugin (babel.js). Components never call this directly.
// Returns a stable object holding the "refresher" variables; assigning to any
// property that actually changes schedules a re-render.
function useRefreshers(initial) {
  const [, force] = React.useReducer((n) => n + 1, 0);
  const ref = React.useRef(null);
  if (ref.current === null) {
    const wrap = makeReactive(force); // arrays/objects inside also re-render when changed in place
    ref.current = new Proxy(Object.assign({}, initial), {
      get: (target, key) => wrap(target[key]),
      set(target, key, value) {
        if (!Object.is(target[key], value)) {
          target[key] = value;
          force();
        }
        return true;
      },
    });
  }
  return ref.current;
}

// Marker only: the Babel plugin replaces every call. Reaching this means the plugin isn't set up.
function refreshers() {
  throw new Error(
    "refreshers-js: add 'refreshers-js/babel' to the plugins in babel.config.js (then restart with --clear)."
  );
}

// Run once after the first render. Return a function to clean up on unmount.
function executeOnce(effect) {
  React.useEffect(effect, []);
}

// Run after the first render and whenever any value in `deps` changes.
function executeOnChange(effect, deps) {
  React.useEffect(effect, deps);
}

// Cache helpers are disabled along with the cache (see request.js):
// const { invalidateCache, clearCache } = require('./request');

module.exports = { refreshers, executeOnce, executeOnChange, useRefreshers, versionOf /*, invalidateCache, clearCache */ };

// Lazy so non-React-Native users of the hooks don't need react-native installed.
Object.defineProperty(module.exports, 'AsyncView', {
  enumerable: true,
  get: () => require('./AsyncView').AsyncView,
});
