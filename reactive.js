'use strict';
// Makes arrays and plain objects "live": changing them in place (items.push(x), user.name = 'A')
// tells the component to re-render. Everything else (numbers, strings, Map, Set, Date, class
// instances) is returned untouched: assign a new value for those.

const targets = new WeakMap(); // proxy -> the real object
const roots = new WeakMap(); // proxy -> the top-level object it belongs to
const versions = new WeakMap(); // top-level object -> number, goes up on every in-place change

const isPlain = (v) => {
  if (v === null || typeof v !== 'object') return false;
  if (Array.isArray(v)) return true;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};
const unwrap = (v) => (v !== null && typeof v === 'object' && targets.get(v)) || v;

// One maker per component. `onChange` re-renders that component.
function makeReactive(onChange) {
  const cache = new WeakMap(); // real object -> its proxy, so `items === items` stays true

  function wrap(value, root) {
    if (!isPlain(value)) return value;
    const raw = unwrap(value);
    let proxy = cache.get(raw);
    if (proxy) return proxy;
    const top = root || raw;
    proxy = new Proxy(raw, {
      get: (t, key) => wrap(Reflect.get(t, key), top),
      set(t, key, next) {
        const had = key in t;
        const old = t[key];
        const value = unwrap(next);
        const ok = Reflect.set(t, key, value);
        if (!had || !Object.is(old, value)) changed(top);
        return ok;
      },
      deleteProperty(t, key) {
        const had = key in t;
        const ok = Reflect.deleteProperty(t, key);
        if (had) changed(top);
        return ok;
      },
    });
    cache.set(raw, proxy);
    targets.set(proxy, raw);
    roots.set(proxy, top);
    return proxy;
  }

  function changed(top) {
    versions.set(top, (versions.get(top) || 0) + 1);
    onChange();
  }

  return wrap;
}

// Goes up every time the array/object (or anything inside it) is changed in place.
// AsyncView uses it so `refreshers={[{ refresher: items }]}` reloads on items.push(x).
function versionOf(value) {
  const top = value !== null && typeof value === 'object' ? roots.get(value) : undefined;
  return top ? versions.get(top) || 0 : 0;
}

module.exports = { makeReactive, versionOf };
